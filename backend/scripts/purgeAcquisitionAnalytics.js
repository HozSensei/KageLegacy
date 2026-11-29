import { analyticsPool, purgeAnalytics } from '../src/services/acquisitionAnalytics.js';

try {
  if (!(await purgeAnalytics())) process.exitCode = 1;
} finally {
  await analyticsPool.end();
}
