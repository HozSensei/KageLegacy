import { analyticsPool, purgeAnalytics } from '../src/services/acquisitionAnalytics.js';

try {
  await purgeAnalytics();
} finally {
  await analyticsPool.end();
}
