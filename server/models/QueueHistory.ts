import mongoose, { Document, Schema } from 'mongoose';

export interface IQueueHistory extends Document {
  customer: mongoose.Types.ObjectId;
  barbershop: mongoose.Types.ObjectId;
  service: mongoose.Types.ObjectId;
  finalStatus: 'completed' | 'cancelled' | 'no_show';
  waitTime: number; // actual wait time in minutes
  serviceTime?: number; // actual service duration in minutes
  rating?: {
    customerRating?: number;
    customerReview?: string;
    barberRating?: number;
    barberNotes?: string;
  };
  joinedAt: Date;
  completedAt: Date;
  createdAt: Date;
}

const QueueHistorySchema = new Schema<IQueueHistory>({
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
  finalStatus: {
    type: String,
    required: true,
    enum: ['completed', 'cancelled', 'no_show']
  },
  waitTime: {
    type: Number,
    required: true,
    min: 0
  },
  serviceTime: {
    type: Number,
    min: 0
  },
  rating: {
    customerRating: {
      type: Number,
      min: 1,
      max: 5
    },
    customerReview: {
      type: String,
      trim: true,
      maxlength: 1000
    },
    barberRating: {
      type: Number,
      min: 1,
      max: 5
    },
    barberNotes: {
      type: String,
      trim: true,
      maxlength: 500
    }
  },
  joinedAt: {
    type: Date,
    required: true
  },
  completedAt: {
    type: Date,
    required: true
  }
}, {
  timestamps: true
});

// Indexes
QueueHistorySchema.index({ barbershop: 1, completedAt: 1 });
QueueHistorySchema.index({ customer: 1, completedAt: 1 });

export default mongoose.model<IQueueHistory>('QueueHistory', QueueHistorySchema);
