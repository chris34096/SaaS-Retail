/**
 * Profile Update Queue
 *
 * Découple la mise à jour du profil stylistique des requêtes HTTP.
 * Utilise Bull (Redis-backed) pour les jobs asynchrones.
 *
 * Chaque interaction déclenche une mise à jour de profil différée,
 * avec deduplication pour éviter les appels LLM excessifs.
 */

import Bull from 'bull';
import { config } from '../../config';
import { updateStyleProfile } from '../ai/profileBuilder';
import { logger } from '../../utils/logger';

const profileQueue = new Bull('style-profile-updates', config.REDIS_URL, {
  defaultJobOptions: {
    delay: 5000,       // attendre 5s (debounce)
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: true,
    removeOnFail: false,
  },
});

profileQueue.process(async (job) => {
  const { customerId } = job.data;
  await updateStyleProfile(customerId);
});

profileQueue.on('failed', (job, err) => {
  logger.error('Profile update job failed', { jobId: job.id, customerId: job.data.customerId, error: err.message });
});

// Exported function used by routes
export function queueProfileUpdate(customerId: string): void {
  // JobId = customerId ensures deduplication (one pending update per user)
  profileQueue
    .add({ customerId }, { jobId: `profile-${customerId}` })
    .catch((err) => logger.warn('Failed to queue profile update', { customerId, error: err.message }));
}

export { profileQueue };
