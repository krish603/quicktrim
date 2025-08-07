import mongoose, { Document, Schema } from 'mongoose';

export interface IBarbershop extends Document {
  name: string;
  description?: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    coordinates: {
      lat: number;
      lng: number;
    };
  };
  contact: {
    phone: string;
    email?: string;
    website?: string;
  };
  owner: mongoose.Types.ObjectId;
  operatingHours: {
    monday: { open: string; close: string; isClosed: boolean };
    tuesday: { open: string; close: string; isClosed: boolean };
    wednesday: { open: string; close: string; isClosed: boolean };
    thursday: { open: string; close: string; isClosed: boolean };
    friday: { open: string; close: string; isClosed: boolean };
    saturday: { open: string; close: string; isClosed: boolean };
    sunday: { open: string; close: string; isClosed: boolean };
  };
  services: mongoose.Types.ObjectId[];
  rating: {
    average: number;
    totalReviews: number;
  };
  settings: {
    maxQueueSize: number;
    estimatedServiceTime: number;
    acceptsWalkIns: boolean;
    requiresApproval: boolean;
  };
  images: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const operatingHoursSchema = {
  open: { type: String, default: '09:00' },
  close: { type: String, default: '18:00' },
  isClosed: { type: Boolean, default: false }
};

const BarbershopSchema = new Schema<IBarbershop>({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zipCode: { type: String, required: true },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true }
    }
  },
  contact: {
    phone: { type: String, required: true },
    email: { type: String },
    website: { type: String }
  },
  owner: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  operatingHours: {
    monday: operatingHoursSchema,
    tuesday: operatingHoursSchema,
    wednesday: operatingHoursSchema,
    thursday: operatingHoursSchema,
    friday: operatingHoursSchema,
    saturday: operatingHoursSchema,
    sunday: { ...operatingHoursSchema, isClosed: { type: Boolean, default: true } }
  },
  services: [{
    type: Schema.Types.ObjectId,
    ref: 'Service'
  }],
  rating: {
    average: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0 }
  },
  settings: {
    maxQueueSize: { type: Number, default: 10, min: 1 },
    estimatedServiceTime: { type: Number, default: 30, min: 10 },
    acceptsWalkIns: { type: Boolean, default: true },
    requiresApproval: { type: Boolean, default: true }
  },
  images: [{ type: String }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
BarbershopSchema.index({ owner: 1 });
BarbershopSchema.index({ 'address.coordinates': '2dsphere' });
BarbershopSchema.index({ isActive: 1 });

export default mongoose.model<IBarbershop>('Barbershop', BarbershopSchema);
