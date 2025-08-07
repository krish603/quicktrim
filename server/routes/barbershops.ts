import express from 'express';
import { Barbershop, Service, QueueEntry } from '../models';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get all barbershops (public)
router.get('/', async (req, res) => {
  try {
    const { lat, lng, radius = 10 } = req.query;
    let query: any = { isActive: true };

    // If coordinates provided, search by location
    if (lat && lng) {
      query['address.coordinates'] = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng as string), parseFloat(lat as string)]
          },
          $maxDistance: parseInt(radius as string) * 1000 // Convert km to meters
        }
      };
    }

    const barbershops = await Barbershop.find(query)
      .populate('services')
      .populate('owner', 'profile.firstName profile.lastName')
      .select('-owner.password');

    // Get current queue count for each barbershop
    const barbershopsWithQueue = await Promise.all(
      barbershops.map(async (shop) => {
        const currentQueue = await QueueEntry.countDocuments({
          barbershop: shop._id,
          status: { $in: ['accepted', 'in_progress'] }
        });

        return {
          ...shop.toObject(),
          currentQueue,
          avgWaitTime: currentQueue * shop.settings.estimatedServiceTime
        };
      })
    );

    res.json(barbershopsWithQueue);
  } catch (error: any) {
    console.error('Get barbershops error:', error);
    res.status(500).json({ error: 'Server error fetching barbershops' });
  }
});

// Get single barbershop
router.get('/:id', async (req, res) => {
  try {
    const barbershop = await Barbershop.findById(req.params.id)
      .populate('services')
      .populate('owner', 'profile.firstName profile.lastName');

    if (!barbershop) {
      return res.status(404).json({ error: 'Barbershop not found' });
    }

    // Get current queue count
    const currentQueue = await QueueEntry.countDocuments({
      barbershop: barbershop._id,
      status: { $in: ['accepted', 'in_progress'] }
    });

    res.json({
      ...barbershop.toObject(),
      currentQueue,
      avgWaitTime: currentQueue * barbershop.settings.estimatedServiceTime
    });
  } catch (error: any) {
    console.error('Get barbershop error:', error);
    res.status(500).json({ error: 'Server error fetching barbershop' });
  }
});

// Create barbershop (barber only)
router.post('/', authenticate, authorize('barber'), async (req: AuthRequest, res) => {
  try {
    const barbershopData = {
      ...req.body,
      owner: req.user._id
    };

    const barbershop = new Barbershop(barbershopData);
    await barbershop.save();

    // Create default services
    const defaultServices = [
      { name: 'Haircut', duration: 30, price: 25, barbershop: barbershop._id },
      { name: 'Beard Trim', duration: 15, price: 15, barbershop: barbershop._id },
      { name: 'Haircut & Beard', duration: 45, price: 35, barbershop: barbershop._id }
    ];

    const services = await Service.insertMany(defaultServices);
    barbershop.services = services.map(s => s._id);
    await barbershop.save();

    const populatedBarbershop = await Barbershop.findById(barbershop._id)
      .populate('services')
      .populate('owner', 'profile.firstName profile.lastName');

    res.status(201).json({
      message: 'Barbershop created successfully',
      barbershop: populatedBarbershop
    });
  } catch (error: any) {
    console.error('Create barbershop error:', error);
    res.status(500).json({ error: 'Server error creating barbershop' });
  }
});

// Update barbershop (owner only)
router.put('/:id', authenticate, authorize('barber'), async (req: AuthRequest, res) => {
  try {
    const barbershop = await Barbershop.findById(req.params.id);

    if (!barbershop) {
      return res.status(404).json({ error: 'Barbershop not found' });
    }

    if (barbershop.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to update this barbershop' });
    }

    const updatedBarbershop = await Barbershop.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('services').populate('owner', 'profile.firstName profile.lastName');

    res.json({
      message: 'Barbershop updated successfully',
      barbershop: updatedBarbershop
    });
  } catch (error: any) {
    console.error('Update barbershop error:', error);
    res.status(500).json({ error: 'Server error updating barbershop' });
  }
});

// Get barbershop services
router.get('/:id/services', async (req, res) => {
  try {
    const services = await Service.find({ 
      barbershop: req.params.id, 
      isActive: true 
    });

    res.json(services);
  } catch (error: any) {
    console.error('Get services error:', error);
    res.status(500).json({ error: 'Server error fetching services' });
  }
});

// Add service to barbershop (owner only)
router.post('/:id/services', authenticate, authorize('barber'), async (req: AuthRequest, res) => {
  try {
    const barbershop = await Barbershop.findById(req.params.id);

    if (!barbershop) {
      return res.status(404).json({ error: 'Barbershop not found' });
    }

    if (barbershop.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to manage this barbershop' });
    }

    const service = new Service({
      ...req.body,
      barbershop: req.params.id
    });

    await service.save();

    // Add to barbershop services array
    barbershop.services.push(service._id);
    await barbershop.save();

    res.status(201).json({
      message: 'Service added successfully',
      service
    });
  } catch (error: any) {
    console.error('Add service error:', error);
    res.status(500).json({ error: 'Server error adding service' });
  }
});

// Update service (owner only)
router.put('/:id/services/:serviceId', authenticate, authorize('barber'), async (req: AuthRequest, res) => {
  try {
    const barbershop = await Barbershop.findById(req.params.id);

    if (!barbershop) {
      return res.status(404).json({ error: 'Barbershop not found' });
    }

    if (barbershop.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to manage this barbershop' });
    }

    const service = await Service.findByIdAndUpdate(
      req.params.serviceId,
      req.body,
      { new: true, runValidators: true }
    );

    if (!service) {
      return res.status(404).json({ error: 'Service not found' });
    }

    res.json({
      message: 'Service updated successfully',
      service
    });
  } catch (error: any) {
    console.error('Update service error:', error);
    res.status(500).json({ error: 'Server error updating service' });
  }
});

// Get my barbershops (barber only)
router.get('/my/shops', authenticate, authorize('barber'), async (req: AuthRequest, res) => {
  try {
    const barbershops = await Barbershop.find({ owner: req.user._id })
      .populate('services')
      .sort('-createdAt');

    res.json(barbershops);
  } catch (error: any) {
    console.error('Get my barbershops error:', error);
    res.status(500).json({ error: 'Server error fetching barbershops' });
  }
});

export default router;
