import dotenv from 'dotenv';
dotenv.config();

import { assertJwtSecret } from './utils/jwt';
import app from './app';
import { prisma } from './config/prisma';

// Fail fast if JWT_SECRET is missing or too short before accepting any traffic
assertJwtSecret();

const PORT = process.env.PORT || 5000;

// Start Server
const server = app.listen(PORT, () => {
  console.log(`⚡ Solis EV Platform Server running on port ${PORT}`);
  console.log(`🔌 Health check available at http://localhost:${PORT}/api/health`);
  console.log(`🚀 API mounted at http://localhost:${PORT}/api/v1`);
});

// Graceful Shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(async () => {
    await prisma.$disconnect();
    console.log('HTTP server closed, DB disconnected');
  });
});

export default app;
