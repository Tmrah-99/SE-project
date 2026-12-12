import path from 'path';
import fs from 'fs';
import express from 'express';
import cors from 'cors';
import apiRoutes from './routes';
import { errorHandler } from './middleware/error.middleware';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Security Headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()');
  next();
});

// Configurable CORS (supports comma-separated CORS_ORIGIN / CLIENT_URL; reflects origin cleanly)
const allowedOrigins = (process.env.CORS_ORIGIN || process.env.CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin requests, server-to-server requests, or local dev when no explicit allowlist is set
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Solis EV Charging Platform API',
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
