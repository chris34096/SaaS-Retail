/**
 * Cron Jobs — Tâches planifiées
 *
 * Génère les snapshots analytiques quotidiens pour tous les magasins.
 * À lancer avec node-cron ou via un scheduler externe (AWS EventBridge).
 *
 * Usage standalone : ts-node src/services/analytics/cronJobs.ts
 */

import { prisma } from '../../utils/prisma';
import { generateDailySnapshot } from './behaviorTracker';
import { logger } from '../../utils/logger';

export async function runDailySnapshotJob(targetDate?: Date): Promise<void> {
  const date = targetDate ?? new Date();
  // Run for yesterday (day is complete)
  date.setDate(date.getDate() - 1);

  logger.info('Running daily snapshot job', { date });

  const stores = await prisma.store.findMany({
    where: { subscriptionStatus: { in: ['ACTIVE', 'TRIALING'] } },
    select: { id: true, name: true },
  });

  logger.info(`Processing ${stores.length} stores`);

  const results = await Promise.allSettled(
    stores.map((store) =>
      generateDailySnapshot(store.id, date).then(() =>
        logger.info(`Snapshot done for ${store.name}`),
      ),
    ),
  );

  const failed = results.filter((r) => r.status === 'rejected');
  if (failed.length > 0) {
    logger.error(`${failed.length} stores failed snapshot generation`);
  }

  logger.info('Daily snapshot job completed', {
    total: stores.length,
    success: results.length - failed.length,
    failed: failed.length,
  });
}

// Run directly if called as script
if (require.main === module) {
  runDailySnapshotJob()
    .catch((err) => { logger.error('Cron job failed', { error: err }); process.exit(1); })
    .finally(() => prisma.$disconnect());
}
