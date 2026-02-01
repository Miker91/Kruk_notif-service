import express from 'express';
import { eventConsumer } from './events/EventConsumer';

const app = express();
const PORT = process.env.PORT || 3004;

app.use(express.json());

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'notif-service' });
});

// Notification stats endpoint
app.get('/api/notifications/stats', (_req, res) => {
  res.json({
    success: true,
    data: {
      totalSent: 0,
      pendingQueue: 0,
      lastProcessed: new Date().toISOString(),
    },
  });
});

async function start(): Promise<void> {
  try {
    await eventConsumer.connect();
    await eventConsumer.startConsuming();

    app.listen(PORT, () => {
      console.log(`Notification Service running on port ${PORT}`);
    });

    process.on('SIGTERM', async () => {
      console.log('Shutting down...');
      await eventConsumer.disconnect();
      process.exit(0);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();
