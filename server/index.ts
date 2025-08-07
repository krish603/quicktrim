import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import connectDB from "./config/database";
import { requireDatabase } from "./middleware/database";
import authRoutes from "./routes/auth";
import barbershopRoutes from "./routes/barbershops";
import queueRoutes from "./routes/queue";
import { handleDemo } from "./routes/demo";

export function createServer() {
  const app = express();

  // Connect to MongoDB (non-blocking)
  connectDB().catch(console.error);

  // Middleware
  app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:8080",
    credentials: true
  }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Health check
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "pong";
    const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    res.json({
      message: ping,
      timestamp: new Date().toISOString(),
      database: dbStatus
    });
  });

  // Database status endpoint
  app.get("/api/status", (_req, res) => {
    const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    res.json({
      database: dbStatus,
      message: dbStatus === 'connected'
        ? 'All systems operational'
        : 'Running in development mode - database not connected'
    });
  });

  // API Routes (with database requirement)
  app.use("/api/auth", requireDatabase, authRoutes);
  app.use("/api/barbershops", requireDatabase, barbershopRoutes);
  app.use("/api/queue", requireDatabase, queueRoutes);

  // Legacy demo route (works without database)
  app.get("/api/demo", handleDemo);

  // Error handling middleware
  app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Server error:', err);
    res.status(500).json({
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
    });
  });

  // 404 handler for API routes
  app.use('/api/*', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  return app;
}
