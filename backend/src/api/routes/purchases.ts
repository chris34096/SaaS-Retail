/**
 * Purchase / Ticket de caisse API
 *
 * Deux modes d'ingestion :
 * 1. Scan QR code ticket (client scanne son reçu)
 * 2. Intégration POS (le système caisse push via API Key)
 */

import { Router, Response, NextFunction } from 'express';
import { body, validationResult } from 'express-validator';
import { requireCustomerAuth, requireApiKey, AuthRequest } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';
import { prisma } from '../../utils/prisma';
import { queueProfileUpdate } from '../../services/analytics/profileQueue';

export const purchaseRouter = Router();

// ─── POST /purchases/receipt-scan ─────────────────────────────────────────────
// Client scanne son ticket de caisse QR code
purchaseRouter.post(
  '/receipt-scan',
  requireCustomerAuth,
  [
    body('receiptNumber').isString().notEmpty(),
    body('items').isArray({ min: 1 }),
    body('items.*.sku').isString(),
    body('items.*.productName').isString(),
    body('items.*.quantity').isInt({ min: 1 }),
    body('items.*.unitPrice').isFloat({ min: 0 }),
    body('items.*.sizeChosen').isString().optional(),
    body('totalAmount').isFloat({ min: 0 }),
    body('purchasedAt').isISO8601(),
  ],
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) throw new AppError(400, 'Données de ticket invalides', 'VALIDATION_ERROR');

      const { storeId, id: customerId } = req.customer!;
      const { receiptNumber, items, totalAmount, purchasedAt } = req.body;

      // Check for duplicate receipt
      const existing = await prisma.purchase.findFirst({
        where: { storeId, receiptNumber },
      });
      if (existing) {
        return res.json({ purchase: existing, alreadyRegistered: true });
      }

      // Match items to products in inventory
      const skus = items.map((i: { sku: string }) => i.sku);
      const matchedProducts = await prisma.product.findMany({
        where: { storeId, sku: { in: skus } },
        select: { id: true, sku: true },
      });
      const skuToId = new Map(matchedProducts.map((p) => [p.sku, p.id]));

      const purchase = await prisma.purchase.create({
        data: {
          storeId,
          customerId,
          receiptNumber,
          totalAmount,
          purchasedAt: new Date(purchasedAt),
          channel: 'IN_STORE',
          items: {
            create: items.map((item: {
              sku: string;
              productName: string;
              quantity: number;
              unitPrice: number;
              sizeChosen?: string;
            }) => ({
              productId: skuToId.get(item.sku) ?? null,
              productSku: item.sku,
              productName: item.productName,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              sizeChosen: item.sizeChosen,
            })),
          },
        },
        include: { items: true },
      });

      // Purchase is the strongest signal → update profile
      queueProfileUpdate(customerId);

      // Trigger post-purchase micro-survey (async)
      triggerPostPurchaseSurvey(storeId, customerId, purchase.id).catch(() => {});

      res.status(201).json({
        purchase: {
          id: purchase.id,
          receiptNumber: purchase.receiptNumber,
          totalAmount: purchase.totalAmount,
          itemCount: purchase.items.length,
          purchasedAt: purchase.purchasedAt,
        },
        pointsEarned: Math.floor(totalAmount), // gamification hook for phase 2
      });
    } catch (err) {
      next(err);
    }
  },
);

// ─── POST /purchases/pos-webhook ──────────────────────────────────────────────
// Intégration POS : le système caisse push automatiquement
purchaseRouter.post(
  '/pos-webhook',
  requireApiKey,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { storeId } = req.store!;
      const { customerId, receiptNumber, items, totalAmount, purchasedAt } = req.body;

      const purchase = await prisma.purchase.create({
        data: {
          storeId,
          customerId: customerId ?? null,
          receiptNumber,
          totalAmount,
          purchasedAt: new Date(purchasedAt),
          channel: 'IN_STORE',
          receiptData: req.body,
          items: {
            create: (items ?? []).map((item: any) => ({
              productSku: item.sku,
              productName: item.name,
              quantity: item.qty ?? 1,
              unitPrice: item.price,
              sizeChosen: item.size,
            })),
          },
        },
      });

      if (customerId) queueProfileUpdate(customerId);

      res.json({ received: true, purchaseId: purchase.id });
    } catch (err) {
      next(err);
    }
  },
);

// ─── Helper ───────────────────────────────────────────────────────────────────
async function triggerPostPurchaseSurvey(
  storeId: string,
  customerId: string,
  _purchaseId: string,
): Promise<void> {
  // Find active post-purchase survey for this store
  await prisma.survey.findFirst({
    where: { storeId, trigger: 'PERIODIC', isActive: true },
  });
  // In production, this would push a notification to the mobile app
}
