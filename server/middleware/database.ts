import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';

export const requireDatabase = (req: Request, res: Response, next: NextFunction) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ 
      error: 'Database not available',
      message: 'Please configure MongoDB connection. See docs/mongodb-setup.md for setup instructions.'
    });
  }
  next();
};
