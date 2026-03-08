/**
 * Public Store Routes
 *
 * Endpoint public (pas d'auth) pour charger les infos d'un magasin
 * depuis un QR code à l'entrée.
 *
 * Le QR encode : styleai://store/{storeId}
 * L'app mobile résout le storeId → GET /stores/{storeId}/public
 */

import { Router, Request, Response, NextFunction } from 'express';
import { param } from 'express-validator';
import { AppError } from '../middlewares/errorHandler';
import { prisma } from '../../utils/prisma';

export const storesRouter = Router();

// ─── GET /stores/:storeId/public ──────────────────────────────────────────────
storesRouter.get(
  '/:storeId/public',
  param('storeId').isUUID(),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const store = await prisma.store.findUnique({
        where: { id: req.params.storeId },
        select: {
          id: true,
          name: true,
          logoUrl: true,
          address: true,
          city: true,
          currency: true,
          subscriptionStatus: true,
          zones: { select: { id: true, name: true, floor: true } },
        },
      });

      if (!store) throw new AppError(404, 'Magasin introuvable', 'STORE_NOT_FOUND');

      if (store.subscriptionStatus === 'CANCELLED') {
        throw new AppError(403, 'Ce magasin n\'utilise plus StyleAI', 'STORE_INACTIVE');
      }

      res.json({ store });
    } catch (err) {
      next(err);
    }
  },
);

// ─── GET /stores/by-slug/:slug ────────────────────────────────────────────────
storesRouter.get(
  '/by-slug/:slug',
  param('slug').isString(),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const store = await prisma.store.findUnique({
        where: { slug: req.params.slug },
        select: {
          id: true,
          name: true,
          logoUrl: true,
          address: true,
          city: true,
          currency: true,
        },
      });

      if (!store) throw new AppError(404, 'Magasin introuvable', 'STORE_NOT_FOUND');

      res.json({ store });
    } catch (err) {
      next(err);
    }
  },
);
