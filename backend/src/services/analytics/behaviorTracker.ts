/**
 * Behavioral Data Tracker
 *
 * Centralise la collecte des signaux comportementaux :
 * - Temps passé sur une fiche produit (dwell time)
 * - Patterns de navigation en session
 * - Agrégation quotidienne pour les dashboards marques
 */

import { prisma } from '../../utils/prisma';
import { logger } from '../../utils/logger';

interface SessionMetrics {
  storeId: string;
  customerId?: string;
  sessionId: string;
  productId: string;
  dwellTimeMs: number;
  outfitGeneratedId?: string;
}

export async function trackProductInteraction(metrics: SessionMetrics): Promise<void> {
  try {
    await prisma.scanEvent.create({
      data: {
        storeId: metrics.storeId,
        customerId: metrics.customerId,
        productId: metrics.productId,
        sessionId: metrics.sessionId,
        dwellTimeMs: metrics.dwellTimeMs,
        outfitGeneratedId: metrics.outfitGeneratedId,
      },
    });
  } catch (err) {
    logger.error('Failed to track product interaction', { error: err, metrics });
  }
}

export async function generateDailySnapshot(storeId: string, date: Date): Promise<void> {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  const [scans, outfits, purchases, surveys] = await Promise.all([
    prisma.scanEvent.findMany({
      where: { storeId, createdAt: { gte: startOfDay, lte: endOfDay } },
      include: { product: true },
    }),
    prisma.outfit.findMany({
      where: { storeId, createdAt: { gte: startOfDay, lte: endOfDay } },
    }),
    prisma.purchase.findMany({
      where: { storeId, purchasedAt: { gte: startOfDay, lte: endOfDay } },
      include: { items: true },
    }),
    prisma.surveyResponse.findMany({
      where: {
        survey: { storeId },
        respondedAt: { gte: startOfDay, lte: endOfDay },
      },
    }),
  ]);

  // ── Unique visitors ─────────────────────────────────────────────────────────
  const uniqueVisitors = new Set(
    scans.map((s) => s.customerId ?? s.sessionId).filter(Boolean),
  ).size;

  // ── Top scanned products ────────────────────────────────────────────────────
  const productScanCounts = scans.reduce<Record<string, { count: number; name: string }>>(
    (acc, scan) => {
      const key = scan.productId;
      acc[key] = acc[key] ?? { count: 0, name: scan.product.name };
      acc[key].count += 1;
      return acc;
    },
    {},
  );

  const topProducts = Object.entries(productScanCounts)
    .sort(([, a], [, b]) => b.count - a.count)
    .slice(0, 10)
    .map(([productId, { count, name }]) => ({ productId, name, scanCount: count }));

  // ── Outfit save rate ────────────────────────────────────────────────────────
  const totalOutfitViews = outfits.reduce((s, o) => s + o.viewCount, 0);
  const totalOutfitSaves = outfits.reduce((s, o) => s + o.saveCount, 0);
  const saveRate = totalOutfitViews > 0 ? totalOutfitSaves / totalOutfitViews : 0;

  // ── Vote ratio ──────────────────────────────────────────────────────────────
  const upvotes = outfits.reduce((s, o) => s + Math.max(0, o.voteScore), 0);
  const voteRatio = outfits.length > 0 ? upvotes / outfits.length : 0;

  // ── Revenue ─────────────────────────────────────────────────────────────────
  const totalRevenue = purchases.reduce((s, p) => s + p.totalAmount, 0);
  const avgBasket =
    purchases.length > 0 ? totalRevenue / purchases.length : 0;

  // ── Abandon reasons ─────────────────────────────────────────────────────────
  const abandonReasons = surveys.reduce<Record<string, number>>((acc, r) => {
    acc[r.selectedOption] = (acc[r.selectedOption] ?? 0) + 1;
    return acc;
  }, {});

  const metrics = {
    totalScans: scans.length,
    uniqueVisitors,
    outfitsGenerated: outfits.length,
    outfitSaveRate: Math.round(saveRate * 100) / 100,
    outfitVoteRatio: Math.round(voteRatio * 100) / 100,
    totalPurchases: purchases.length,
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    avgBasket: Math.round(avgBasket * 100) / 100,
    conversionRate: uniqueVisitors > 0 ? purchases.length / uniqueVisitors : 0,
  };

  await prisma.analyticsSnapshot.upsert({
    where: { storeId_date: { storeId, date: startOfDay } },
    create: {
      storeId,
      date: startOfDay,
      metrics,
      topProducts,
      abandonReasons,
    },
    update: {
      metrics,
      topProducts,
      abandonReasons,
    },
  });

  logger.info('Daily snapshot generated', { storeId, date: startOfDay, metrics });
}
