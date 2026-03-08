import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { requireCustomerAuth, AuthRequest } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';
import { prisma } from '../../utils/prisma';

export const scanRouter = Router();

// ─── POST /scans/lookup ───────────────────────────────────────────────────────
// Résolution code-barres → fiche produit
// Appelé au moment du scan AVANT la génération de tenue
scanRouter.post(
  '/lookup',
  requireCustomerAuth,
  [
    body('barcode').isString().notEmpty(),
    body('sessionId').isString().optional(),
  ],
  async (req: AuthRequest, res: Response, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) throw new AppError(400, 'Code-barres requis', 'VALIDATION_ERROR');

      const { barcode, sessionId } = req.body;
      const { storeId } = req.customer!;

      const product = await prisma.product.findFirst({
        where: {
          storeId,
          barcode,
          isActive: true,
        },
        include: {
          zone: true,
        },
      });

      if (!product) {
        throw new AppError(404, 'Produit non trouvé dans ce magasin', 'PRODUCT_NOT_FOUND');
      }

      // Check stock availability
      const stockBySize = product.stockBySize as Record<string, number>;
      const hasStock = Object.values(stockBySize).some((qty) => qty > 0);

      res.json({
        product: {
          id: product.id,
          name: product.name,
          brand: product.brand,
          description: product.description,
          category: product.category,
          colors: product.colors,
          sizes: product.sizes,
          price: product.price,
          salePrice: product.salePrice,
          imageUrls: product.imageUrls,
          thumbnailUrl: product.thumbnailUrl,
          stockBySize,
          hasStock,
          zone: product.zone
            ? {
                name: product.zone.name,
                floor: product.zone.floor,
                mapData: product.zone.mapData,
              }
            : null,
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

// ─── POST /scans/dwell ────────────────────────────────────────────────────────
// Enregistre le temps passé sur une fiche produit (signal comportemental)
scanRouter.post(
  '/dwell',
  requireCustomerAuth,
  [
    body('productId').isUUID(),
    body('dwellTimeMs').isInt({ min: 0 }),
    body('sessionId').isString().optional(),
  ],
  async (req: AuthRequest, res: Response, next) => {
    try {
      const { productId, dwellTimeMs, sessionId } = req.body;
      const { storeId, id: customerId } = req.customer!;

      await prisma.scanEvent.create({
        data: {
          storeId,
          customerId,
          productId,
          sessionId,
          dwellTimeMs,
        },
      });

      res.json({ recorded: true });
    } catch (err) {
      next(err);
    }
  },
);
