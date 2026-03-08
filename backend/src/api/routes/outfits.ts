import { Router, Response } from 'express';
import { body, param, validationResult } from 'express-validator';
import { requireCustomerAuth, AuthRequest } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';
import { prisma } from '../../utils/prisma';
import { generateOutfit } from '../../services/ai/styleEngine';
import { queueProfileUpdate } from '../../services/analytics/profileQueue';

export const outfitRouter = Router();

// ─── POST /outfits/generate ───────────────────────────────────────────────────
// Génère une tenue IA à partir d'un scan de code-barres
outfitRouter.post(
  '/generate',
  requireCustomerAuth,
  body('productId').isUUID(),
  async (req: AuthRequest, res: Response, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) throw new AppError(400, 'Paramètres invalides', 'VALIDATION_ERROR');

      const { productId } = req.body;
      const { storeId, id: customerId } = req.customer!;

      // Generate outfit via AI
      const result = await generateOutfit(storeId, productId, customerId);

      // Persist the generated outfit
      const outfit = await prisma.outfit.create({
        data: {
          storeId,
          triggerProductId: productId,
          outfitName: result.outfitName,
          aiRationale: result.rationale,
          aiModel: 'claude-sonnet-4-6',
          occasion: result.occasion,
          season: result.season,
          totalPrice: result.totalPrice,
          isAiGenerated: true,
          items: {
            create: result.items.map((item) => ({
              productId: item.productId,
              role: item.role as any,
              sizeRecommended: item.sizeRecommended ?? null,
            })),
          },
        },
        include: {
          items: {
            include: {
              product: {
                include: { zone: true },
              },
            },
          },
        },
      });

      // Track scan event asynchronously
      prisma.scanEvent.create({
        data: {
          storeId,
          customerId,
          productId,
          outfitGeneratedId: outfit.id,
        },
      }).catch(() => {});

      // Queue profile update (non-blocking)
      queueProfileUpdate(customerId);

      res.status(201).json({
        outfit: {
          id: outfit.id,
          name: outfit.outfitName,
          rationale: outfit.aiRationale,
          occasion: outfit.occasion,
          season: outfit.season,
          totalPrice: outfit.totalPrice,
          voteScore: outfit.voteScore,
          items: outfit.items.map((item) => ({
            role: item.role,
            reason: result.items.find((r) => r.productId === item.productId)?.reason,
            product: {
              id: item.product.id,
              name: item.product.name,
              brand: item.product.brand,
              price: item.product.price,
              salePrice: item.product.salePrice,
              colors: item.product.colors,
              imageUrls: item.product.imageUrls,
              zone: item.product.zone
                ? { name: item.product.zone.name, floor: item.product.zone.floor }
                : null,
            },
          })),
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

// ─── GET /outfits/:id ─────────────────────────────────────────────────────────
outfitRouter.get(
  '/:id',
  requireCustomerAuth,
  param('id').isUUID(),
  async (req: AuthRequest, res: Response, next) => {
    try {
      const outfit = await prisma.outfit.findFirst({
        where: { id: req.params.id, storeId: req.customer!.storeId },
        include: {
          items: { include: { product: { include: { zone: true } } } },
          _count: { select: { votes: true, savedBy: true } },
        },
      });

      if (!outfit) throw new AppError(404, 'Tenue introuvable', 'OUTFIT_NOT_FOUND');

      // Track view
      prisma.outfit.update({
        where: { id: outfit.id },
        data: { viewCount: { increment: 1 } },
      }).catch(() => {});

      res.json({ outfit });
    } catch (err) {
      next(err);
    }
  },
);

// ─── POST /outfits/:id/save ───────────────────────────────────────────────────
outfitRouter.post(
  '/:id/save',
  requireCustomerAuth,
  param('id').isUUID(),
  async (req: AuthRequest, res: Response, next) => {
    try {
      const { id: customerId } = req.customer!;

      await prisma.savedOutfit.upsert({
        where: { customerId_outfitId: { customerId, outfitId: req.params.id } },
        create: { customerId, outfitId: req.params.id },
        update: {},
      });

      await prisma.outfit.update({
        where: { id: req.params.id },
        data: { saveCount: { increment: 1 } },
      });

      queueProfileUpdate(customerId);

      res.json({ saved: true });
    } catch (err) {
      next(err);
    }
  },
);

// ─── DELETE /outfits/:id/save ─────────────────────────────────────────────────
outfitRouter.delete(
  '/:id/save',
  requireCustomerAuth,
  param('id').isUUID(),
  async (req: AuthRequest, res: Response, next) => {
    try {
      const { id: customerId } = req.customer!;

      await prisma.savedOutfit.deleteMany({
        where: { customerId, outfitId: req.params.id },
      });

      res.json({ saved: false });
    } catch (err) {
      next(err);
    }
  },
);

// ─── POST /outfits/:id/vote ───────────────────────────────────────────────────
outfitRouter.post(
  '/:id/vote',
  requireCustomerAuth,
  [param('id').isUUID(), body('value').isIn(['UP', 'DOWN'])],
  async (req: AuthRequest, res: Response, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) throw new AppError(400, 'Vote invalide', 'VALIDATION_ERROR');

      const { id: customerId } = req.customer!;
      const { value } = req.body;

      const existing = await prisma.vote.findUnique({
        where: { customerId_outfitId: { customerId, outfitId: req.params.id } },
      });

      if (existing) {
        if (existing.value === value) {
          // Cancel vote (toggle)
          await prisma.vote.delete({ where: { id: existing.id } });
          await prisma.outfit.update({
            where: { id: req.params.id },
            data: { voteScore: { increment: value === 'UP' ? -1 : 1 } },
          });
          return res.json({ voted: false, value: null });
        }
        // Change vote
        await prisma.vote.update({ where: { id: existing.id }, data: { value } });
        await prisma.outfit.update({
          where: { id: req.params.id },
          data: { voteScore: { increment: value === 'UP' ? 2 : -2 } },
        });
      } else {
        await prisma.vote.create({
          data: { customerId, outfitId: req.params.id, value },
        });
        await prisma.outfit.update({
          where: { id: req.params.id },
          data: { voteScore: { increment: value === 'UP' ? 1 : -1 } },
        });
      }

      res.json({ voted: true, value });
    } catch (err) {
      next(err);
    }
  },
);

// ─── GET /outfits/saved ───────────────────────────────────────────────────────
outfitRouter.get(
  '/me/saved',
  requireCustomerAuth,
  async (req: AuthRequest, res: Response, next) => {
    try {
      const saved = await prisma.savedOutfit.findMany({
        where: { customerId: req.customer!.id },
        include: {
          outfit: {
            include: { items: { include: { product: true } } },
          },
        },
        orderBy: { savedAt: 'desc' },
        take: 50,
      });

      res.json({ outfits: saved.map((s) => ({ ...s.outfit, savedAt: s.savedAt })) });
    } catch (err) {
      next(err);
    }
  },
);
