import http from 'node:http';
import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { initializeSocketIO } from './sockets';
import { deactivateExpiredOffers } from './utils/offerExpiry';

const app = createApp();
const server = http.createServer(app);

initializeSocketIO(server);

// Run automatic offer expiry check every 60 seconds
const expiryInterval = setInterval(async () => {
  try {
    const count = await deactivateExpiredOffers();
    if (count > 0) {
      console.log(`⏰ Automatically deactivated ${count} expired offer(s).`);
    }
  } catch (err) {
    console.error('Offer expiry scheduler error:', err);
  }
}, 60 * 1000);

async function start() {
  try {
    await prisma.$connect();
    await deactivateExpiredOffers();
    server.listen(env.PORT, () => {
      console.log('===============================================');
      console.log(`🚀 VendorConnect Backend running on port ${env.PORT}`);
      console.log(`📡 API Base URL:   http://localhost:${env.PORT}/api`);
      console.log(`📚 Swagger Docs:   http://localhost:${env.PORT}/api-docs`);
      console.log(`💾 Database:       SQLite (${env.DATABASE_URL})`);
      console.log('===============================================');
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

async function shutdown() {
  console.log('\nGracefully shutting down VendorConnect backend...');
  clearInterval(expiryInterval);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start();
