/**
 * Analytics API — Dashboard Marque
 *
 * Endpoints réservés aux managers/owners de magasin.
 * Fournit les insights comportementaux agrégés.
 */

import { Router, Response, NextFunction } from 'express';
import { query } from 'express-validator';
import { requireApiKey, AuthRequest } from '../middlewares/auth';
import { prisma } from '../../utils/prisma';
import { generateDailySnapshot } from '../../services/analytics/behaviorTracker';

export const analyticsRouter = Router();

// All analytics routes require API key (store backend)
analyticsRouter.use(requireApiKey);

// ─── GET /analytics/dashboard ─────────────────────────────────────────────────
analyticsRouter.get(
  '/dashboard',
  [
    query('from').isISO8601().optional(),
    query('to').isISO8601().optional(),
  ],
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const storeId = req.store!.id;
      const from = req.query.from ? new Date(req.query.from as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const to = req.query.to ? new Date(req.query.to as string) : new Date();

      const snapshots = await prisma.analyticsSnapshot.findMany({
        where: { storeId, date: { gte: from, lte: to } },
        orderBy: { date: 'asc' },
      });

      // Aggregate over period
      const totals = snapshots.reduce(
        (acc, snap) => {
          const m = snap.metrics as Record<string, number>;
          return {
            totalScans: acc.totalScans + (m.totalScans ?? 0),
            uniqueVisitors: acc.uniqueVisitors + (m.uniqueVisitors ?? 0),
            outfitsGenerated: acc.outfitsGenerated + (m.outfitsGenerated ?? 0),
            totalPurchases: acc.totalPurchases + (m.totalPurchases ?? 0),
            totalRevenue: acc.totalRevenue + (m.totalRevenue ?? 0),
          };
        },
        { totalScans: 0, uniqueVisitors: 0, outfitsGenerated: 0, totalPurchases: 0, totalRevenue: 0 },
      );

      // Top abandon reasons across period
      const allAbandonReasons = snapshots.reduce<Record<string, number>>((acc, snap) => {
        const reasons = snap.abandonReasons as Record<string, number>;
        Object.entries(reasons).forEach(([key, count]) => {
          acc[key] = (acc[key] ?? 0) + count;
        });
        return acc;
      }, {});

      res.json({
        period: { from, to },
        totals,
        conversionRate: totals.uniqueVisitors > 0
          ? Math.round((totals.totalPurchases / totals.uniqueVisitors) * 100) / 100
          : 0,
        outfitEngagementRate: totals.totalScans > 0
          ? Math.round((totals.outfitsGenerated / totals.totalScans) * 100) / 100
          : 0,
        abandonReasons: allAbandonReasons,
        timeline: snapshots,
      });
    } catch (err) {
      next(err);
    }
  },
);

// ─── GET /analytics/style-insights ───────────────────────────────────────────
// Insights agrégés sur les préférences de style des clients
analyticsRouter.get(
  '/style-insights',
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const storeId = req.store!.id;

      // Aggregate style profiles of all customers
      const profiles = await prisma.styleProfile.findMany({
        where: { customer: { storeId } },
        select: {
          dominantColors: true,
          stylePersonas: true,
          brandAffinities: true,
          categoryWeights: true,
          priceRangeLow: true,
          priceRangeHigh: true,
          confidenceScore: true,
        },
      });

      // Color frequency across all customers
      const colorFreq = new Map<string, number>();
      profiles.forEach((p) => {
        (p.dominantColors as Array<{ color: string; weight: number }>).forEach(({ color, weight }) => {
          colorFreq.set(color, (colorFreq.get(color) ?? 0) + weight);
        });
      });

      const topColors = [...colorFreq.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([color, score]) => ({ color, score: Math.round(score) }));

      // Persona distribution
      const personaFreq = new Map<string, number>();
      profiles.forEach((p) => {
        (p.stylePersonas as string[]).forEach((persona) => {
          personaFreq.set(persona, (personaFreq.get(persona) ?? 0) + 1);
        });
      });

      const personaDistribution = [...personaFreq.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([persona, count]) => ({ persona, count, pct: Math.round((count / profiles.length) * 100) }));

      // Price range distribution
      const priceRanges = profiles
        .filter((p) => p.priceRangeLow && p.priceRangeHigh)
        .map((p) => ({ low: p.priceRangeLow!, high: p.priceRangeHigh! }));

      const avgPriceLow = priceRanges.length > 0
        ? priceRanges.reduce((s, r) => s + r.low, 0) / priceRanges.length
        : null;
      const avgPriceHigh = priceRanges.length > 0
        ? priceRanges.reduce((s, r) => s + r.high, 0) / priceRanges.length
        : null;

      res.json({
        profileCount: profiles.length,
        topColors,
        personaDistribution,
        priceInsights: {
          avgLow: avgPriceLow ? Math.round(avgPriceLow) : null,
          avgHigh: avgPriceHigh ? Math.round(avgPriceHigh) : null,
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

// ─── POST /analytics/snapshots/generate ──────────────────────────────────────
// Déclenche manuellement la génération d'un snapshot (cron job)
analyticsRouter.post(
  '/snapshots/generate',
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const storeId = req.store!.id;
      const date = req.body.date ? new Date(req.body.date) : new Date();

      await generateDailySnapshot(storeId, date);

      res.json({ generated: true, date });
    } catch (err) {
      next(err);
    }
  },
);
