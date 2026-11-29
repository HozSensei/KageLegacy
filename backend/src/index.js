import { finishAnalytics, startAnalyticsPurge } from './services/acquisitionAnalytics.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import app from './app.js';
import { isSchedulerEnabled, startScheduler, stopScheduler } from './services/scheduler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const PORT = Number(process.env.PORT || 3000);

const server = app.listen(PORT, () => {
  console.log(`🦅 Kagekuni API — http://localhost:${PORT}`);
  if (isSchedulerEnabled()) {
    startScheduler();
  }
  startAnalyticsPurge();
});

function shutdown(signal) {
  console.log(`\n${signal} — arrêt en cours…`);
  stopScheduler();
  server.close(async () => {
    await finishAnalytics();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
