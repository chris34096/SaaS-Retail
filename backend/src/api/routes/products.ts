import { Router, Response, NextFunction } from 'express';
import { query } from 'express-validator';
import { requireCustomerAuth, AuthRequest } from '../middlewares/auth';
import { prisma } from '../../utils/prisma';

export const productRouter = Router();

// ─── GET /products ────────────────────────────────────────────────────────────
productRouter.get(
  '/',
  requireCustomerAuth,
  [query('category').isString().optional(), query('q').isString().optional()],
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { storeId } = req.customer!;
      const { category, q } = req.query;

      const products = await prisma.product.findMany({
        where: {
          storeId,
          isActive: true,
          ...(category ? { category: category as any } : {}),
          ...(q
            ? {
                OR: [
                  { name: { contains: q as string, mode: 'insensitive' } },
                  { brand: { contains: q as string, mode: 'insensitive' } },
                  { tags: { has: q as string } },
                ],
              }
            : {}),
        },
        include: { zone: true },
        take: 50,
        orderBy: { updatedAt: 'desc' },
      });

      res.json({ products });
    } catch (err) {
      next(err);
    }
  },
);
