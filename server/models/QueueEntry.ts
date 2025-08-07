import mongoose, { Document, Schema } from 'mongoose';

export interface IQueueEntry extends Document {
  customer: mongoose.Types.ObjectId;
  barbershop: mongoose.Types.ObjectId;
  service: mongoose.Types.ObjectId;
  position: number;
  status: 'pending' | 'accepted' | 'in_progress' | 'completed' | 'cancelled';
  estimatedWaitTime: number; // in minutes
  actualWaitTime?: number; // in minutes
  joinedAt: Date;
  acceptedAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
  notes?: string;
  barberNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const QueueEntrySchema = new Schema<IQueueEntry>({
  customer: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  barbershop: {
    type: Schema.Types.ObjectId,
    ref: 'Barbershop',
    required: true
  },
  service: {
    type: Schema.Types.ObjectId,
    ref: 'Service',
    required: true
  },
  position: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    required: true,
    enum: ['pending', 'accepted', 'in_progress', 'completed', 'cancelled'],
    default: 'pending'
  },
  estimatedWaitTime: {
    type: Number,
    required: true,
    min: 0
  },
  actualWaitTime: {
    type: Number,
    min: 0
  },
  joinedAt: {
    type: Date,
    default: Date.now
  },
  acceptedAt: {
    type: Date
  },
  startedAt: {
    type: Date
  },
  completedAt: {
    type: Date
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 500
  },
  barberNotes: {
    type: String,
    trim: true,
    maxlength: 500
  }
}, {
  timestamps: true
});

// Indexes
QueueEntrySchema.index({ barbershop: 1, status: 1, position: 1 });
QueueEntrySchema.index({ status: 1, createdAt: 1 });

// Prevent duplicate active queue entries for same customer
QueueEntrySchema.index(
  { customer: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['pending', 'accepted', 'in_progress'] }
    }
  }
);

export default mongoose.model<IQueueEntry>('QueueEntry', QueueEntrySchema);
