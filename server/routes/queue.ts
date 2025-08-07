import express from 'express';
import mongoose from 'mongoose';
import { QueueEntry, Barbershop, Service, QueueHistory } from '../models';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Join queue (customer only)
router.post('/join', authenticate, authorize('customer'), async (req: AuthRequest, res) => {
  try {
    const { barbershopId, serviceId, notes } = req.body;
    const customerId = req.user._id;

    // Check if customer already has an active queue entry
    const existingEntry = await QueueEntry.findOne({
      customer: customerId,
      status: { $in: ['pending', 'accepted', 'in_progress'] }
    });

    if (existingEntry) {
      return res.status(400).json({ error: 'You are already in a queue. Please leave your current queue first.' });
    }

    // Validate barbershop and service
    const barbershop = await Barbershop.findById(barbershopId);
    if (!barbershop || !barbershop.isActive) {
      return res.status(404).json({ error: 'Barbershop not found or not active' });
    }

    const service = await Service.findById(serviceId);
    if (!service || service.barbershop.toString() !== barbershopId) {
      return res.status(404).json({ error: 'Service not found or not available at this barbershop' });
    }

    // Check current queue size
    const currentQueueSize = await QueueEntry.countDocuments({
      barbershop: barbershopId,
      status: { $in: ['pending', 'accepted', 'in_progress'] }
    });

    if (currentQueueSize >= barbershop.settings.maxQueueSize) {
      return res.status(400).json({ error: 'Queue is full. Please try again later.' });
    }

    // Calculate position and estimated wait time
    const position = currentQueueSize + 1;
    const estimatedWaitTime = position * barbershop.settings.estimatedServiceTime;

    // Create queue entry
    const queueEntry = new QueueEntry({
      customer: customerId,
      barbershop: barbershopId,
      service: serviceId,
      position,
      status: barbershop.settings.requiresApproval ? 'pending' : 'accepted',
      estimatedWaitTime,
      notes
    });

    await queueEntry.save();

    const populatedEntry = await QueueEntry.findById(queueEntry._id)
      .populate('customer', 'profile')
      .populate('barbershop', 'name address')
      .populate('service', 'name duration price');

    res.status(201).json({
      message: 'Successfully joined the queue',
      queueEntry: populatedEntry
    });
  } catch (error: any) {
    console.error('Join queue error:', error);
    res.status(500).json({ error: 'Server error joining queue' });
  }
});

// Get customer's current queue status
router.get('/my-status', authenticate, authorize('customer'), async (req: AuthRequest, res) => {
  try {
    const customerId = req.user._id;

    const queueEntry = await QueueEntry.findOne({
      customer: customerId,
      status: { $in: ['pending', 'accepted', 'in_progress'] }
    })
    .populate('barbershop', 'name address contact')
    .populate('service', 'name duration price');

    if (!queueEntry) {
      return res.json({ queueEntry: null });
    }

    // Update estimated wait time based on current position
    const currentPosition = await QueueEntry.countDocuments({
      barbershop: queueEntry.barbershop._id,
      status: { $in: ['accepted', 'in_progress'] },
      position: { $lt: queueEntry.position }
    }) + 1;

    const barbershop = await Barbershop.findById(queueEntry.barbershop._id);
    const estimatedWaitTime = Math.max(0, (currentPosition - 1) * (barbershop?.settings.estimatedServiceTime || 30));

    res.json({
      queueEntry: {
        ...queueEntry.toObject(),
        currentPosition,
        estimatedWaitTime
      }
    });
  } catch (error: any) {
    console.error('Get queue status error:', error);
    res.status(500).json({ error: 'Server error fetching queue status' });
  }
});

// Leave queue (customer only)
router.post('/leave', authenticate, authorize('customer'), async (req: AuthRequest, res) => {
  try {
    const customerId = req.user._id;

    const queueEntry = await QueueEntry.findOne({
      customer: customerId,
      status: { $in: ['pending', 'accepted', 'in_progress'] }
    });

    if (!queueEntry) {
      return res.status(404).json({ error: 'No active queue entry found' });
    }

    // Update status to cancelled
    queueEntry.status = 'cancelled';
    queueEntry.completedAt = new Date();
    await queueEntry.save();

    // Create history entry
    const queueHistory = new QueueHistory({
      customer: queueEntry.customer,
      barbershop: queueEntry.barbershop,
      service: queueEntry.service,
      finalStatus: 'cancelled',
      waitTime: Math.floor((Date.now() - queueEntry.joinedAt.getTime()) / (1000 * 60)),
      joinedAt: queueEntry.joinedAt,
      completedAt: new Date()
    });
    await queueHistory.save();

    // Update positions for remaining customers
    await updateQueuePositions(queueEntry.barbershop);

    res.json({ message: 'Successfully left the queue' });
  } catch (error: any) {
    console.error('Leave queue error:', error);
    res.status(500).json({ error: 'Server error leaving queue' });
  }
});

// Get barbershop queue (barber only)
router.get('/barbershop/:id', authenticate, authorize('barber'), async (req: AuthRequest, res) => {
  try {
    const barbershopId = req.params.id;

    // Verify ownership
    const barbershop = await Barbershop.findById(barbershopId);
    if (!barbershop || barbershop.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to view this queue' });
    }

    // Get current queue (accepted and in_progress)
    const currentQueue = await QueueEntry.find({
      barbershop: barbershopId,
      status: { $in: ['accepted', 'in_progress'] }
    })
    .populate('customer', 'profile')
    .populate('service', 'name duration price')
    .sort('position');

    // Get pending requests
    const pendingRequests = await QueueEntry.find({
      barbershop: barbershopId,
      status: 'pending'
    })
    .populate('customer', 'profile')
    .populate('service', 'name duration price')
    .sort('createdAt');

    // Get completed today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const completedToday = await QueueEntry.find({
      barbershop: barbershopId,
      status: 'completed',
      completedAt: { $gte: today }
    })
    .populate('customer', 'profile')
    .populate('service', 'name duration price')
    .sort('-completedAt');

    res.json({
      currentQueue,
      pendingRequests,
      completedToday,
      stats: {
        currentQueueSize: currentQueue.length,
        pendingRequestsCount: pendingRequests.length,
        completedTodayCount: completedToday.length
      }
    });
  } catch (error: any) {
    console.error('Get barbershop queue error:', error);
    res.status(500).json({ error: 'Server error fetching queue' });
  }
});

// Accept queue request (barber only)
router.post('/accept/:entryId', authenticate, authorize('barber'), async (req: AuthRequest, res) => {
  try {
    const entryId = req.params.entryId;

    const queueEntry = await QueueEntry.findById(entryId).populate('barbershop');
    if (!queueEntry) {
      return res.status(404).json({ error: 'Queue entry not found' });
    }

    // Verify ownership
    if (queueEntry.barbershop.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to manage this queue' });
    }

    if (queueEntry.status !== 'pending') {
      return res.status(400).json({ error: 'Can only accept pending requests' });
    }

    // Update status and position
    queueEntry.status = 'accepted';
    queueEntry.acceptedAt = new Date();
    await queueEntry.save();

    // Update queue positions
    await updateQueuePositions(queueEntry.barbershop._id);

    res.json({ message: 'Queue request accepted successfully' });
  } catch (error: any) {
    console.error('Accept queue error:', error);
    res.status(500).json({ error: 'Server error accepting queue request' });
  }
});

// Decline queue request (barber only)
router.post('/decline/:entryId', authenticate, authorize('barber'), async (req: AuthRequest, res) => {
  try {
    const entryId = req.params.entryId;

    const queueEntry = await QueueEntry.findById(entryId).populate('barbershop');
    if (!queueEntry) {
      return res.status(404).json({ error: 'Queue entry not found' });
    }

    // Verify ownership
    if (queueEntry.barbershop.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to manage this queue' });
    }

    if (queueEntry.status !== 'pending') {
      return res.status(400).json({ error: 'Can only decline pending requests' });
    }

    // Update status
    queueEntry.status = 'cancelled';
    queueEntry.completedAt = new Date();
    await queueEntry.save();

    // Create history entry
    const queueHistory = new QueueHistory({
      customer: queueEntry.customer,
      barbershop: queueEntry.barbershop._id,
      service: queueEntry.service,
      finalStatus: 'cancelled',
      waitTime: Math.floor((Date.now() - queueEntry.joinedAt.getTime()) / (1000 * 60)),
      joinedAt: queueEntry.joinedAt,
      completedAt: new Date()
    });
    await queueHistory.save();

    res.json({ message: 'Queue request declined' });
  } catch (error: any) {
    console.error('Decline queue error:', error);
    res.status(500).json({ error: 'Server error declining queue request' });
  }
});

// Complete customer service (barber only)
router.post('/complete/:entryId', authenticate, authorize('barber'), async (req: AuthRequest, res) => {
  try {
    const entryId = req.params.entryId;
    const { serviceTime, barberNotes } = req.body;

    const queueEntry = await QueueEntry.findById(entryId).populate('barbershop');
    if (!queueEntry) {
      return res.status(404).json({ error: 'Queue entry not found' });
    }

    // Verify ownership
    if (queueEntry.barbershop.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to manage this queue' });
    }

    if (!['accepted', 'in_progress'].includes(queueEntry.status)) {
      return res.status(400).json({ error: 'Can only complete accepted or in-progress services' });
    }

    // Update queue entry
    queueEntry.status = 'completed';
    queueEntry.completedAt = new Date();
    queueEntry.barberNotes = barberNotes;
    
    if (queueEntry.acceptedAt) {
      queueEntry.actualWaitTime = Math.floor((Date.now() - queueEntry.acceptedAt.getTime()) / (1000 * 60));
    }

    await queueEntry.save();

    // Create history entry
    const queueHistory = new QueueHistory({
      customer: queueEntry.customer,
      barbershop: queueEntry.barbershop._id,
      service: queueEntry.service,
      finalStatus: 'completed',
      waitTime: queueEntry.actualWaitTime || 0,
      serviceTime: serviceTime,
      joinedAt: queueEntry.joinedAt,
      completedAt: new Date()
    });
    await queueHistory.save();

    // Update queue positions
    await updateQueuePositions(queueEntry.barbershop._id);

    res.json({ message: 'Service completed successfully' });
  } catch (error: any) {
    console.error('Complete service error:', error);
    res.status(500).json({ error: 'Server error completing service' });
  }
});

// Remove from queue (barber only)
router.post('/remove/:entryId', authenticate, authorize('barber'), async (req: AuthRequest, res) => {
  try {
    const entryId = req.params.entryId;
    const { reason = 'removed by barber' } = req.body;

    const queueEntry = await QueueEntry.findById(entryId).populate('barbershop');
    if (!queueEntry) {
      return res.status(404).json({ error: 'Queue entry not found' });
    }

    // Verify ownership
    if (queueEntry.barbershop.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to manage this queue' });
    }

    // Update status
    queueEntry.status = 'cancelled';
    queueEntry.completedAt = new Date();
    queueEntry.barberNotes = reason;
    await queueEntry.save();

    // Create history entry
    const queueHistory = new QueueHistory({
      customer: queueEntry.customer,
      barbershop: queueEntry.barbershop._id,
      service: queueEntry.service,
      finalStatus: 'cancelled',
      waitTime: queueEntry.acceptedAt ? 
        Math.floor((Date.now() - queueEntry.acceptedAt.getTime()) / (1000 * 60)) : 0,
      joinedAt: queueEntry.joinedAt,
      completedAt: new Date()
    });
    await queueHistory.save();

    // Update queue positions
    await updateQueuePositions(queueEntry.barbershop._id);

    res.json({ message: 'Customer removed from queue' });
  } catch (error: any) {
    console.error('Remove from queue error:', error);
    res.status(500).json({ error: 'Server error removing from queue' });
  }
});

// Helper function to update queue positions
async function updateQueuePositions(barbershopId: mongoose.Types.ObjectId) {
  const queueEntries = await QueueEntry.find({
    barbershop: barbershopId,
    status: { $in: ['accepted', 'in_progress'] }
  }).sort('acceptedAt');

  for (let i = 0; i < queueEntries.length; i++) {
    queueEntries[i].position = i + 1;
    await queueEntries[i].save();
  }
}

export default router;
