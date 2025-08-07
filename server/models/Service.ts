import mongoose, { Document, Schema } from 'mongoose';

export interface IService extends Document {
  name: string;
  description?: string;
  duration: number; // in minutes
  price: number;
  barbershop: mongoose.Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceSchema = new Schema<IService>({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  duration: {
    type: Number,
    required: true,
    min: 5, // minimum 5 minutes
    max: 180 // maximum 3 hours
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  barbershop: {
    type: Schema.Types.ObjectId,
    ref: 'Barbershop',
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
ServiceSchema.index({ barbershop: 1, isActive: 1 });

export default mongoose.model<IService>('Service', ServiceSchema);
