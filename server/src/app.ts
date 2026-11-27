import path from 'path';
import fs from 'fs';
import express from 'express';
import cors from 'cors';
import apiRoutes from './routes';
import { errorHandler } from './middleware/error.middleware';

const app = express();

// Middleware
app.use(
  cors({
    origin: '*',
    credentials: true,
  })
);
app.use(express.json());

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Voltix EV Charging Platform API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/v1', apiRoutes);
// Serve frontend static build if present (production / single-container Docker)
const publicPath = path.resolve(__dirname, '../public');
const clientDistPath = path.resolve(__dirname, '../../client/dist');
const staticDir = fs.existsSync(publicPath)
  ? publicPath
  : fs.existsSync(clientDistPath)
  ? clientDistPath
  : null;

if (staticDir) {
  app.use(express.static(staticDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    res.sendFile(path.join(staticDir, 'index.html'));
  });
}

// 404 Fallback for unhandled API or non-static routes
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found on this server`,
  });
});

// Central Error Handler
app.use(errorHandler);

export default app;
