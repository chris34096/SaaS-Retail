import { Router, Response, NextFunction } from 'express';
import { requireCustomerAuth, AuthRequest } from '../middlewares/auth';
import { prisma } from '../../utils/prisma';

export const customerRouter = Router();

// ─── GET /customers/me ────────────────────────────────────────────────────────
customerRouter.get(
  '/me',
  requireCustomerAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id: customerId } = req.customer!;

      const customer = await prisma.customer.findUnique({
        where: { id: customerId },
        include: {
          styleProfile: true,
          _count: {
            select: {
              savedOutfits: true,
              scans: true,
              votes: true,
              purchases: true,
            },
          },
        },
      });

      res.json({ customer });
    } catch (err) {
      next(err);
    }
  },
);

// ─── GET /customers/me/style-profile ──────────────────────────────────────────
customerRouter.get(
  '/me/style-profile',
  requireCustomerAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.styleProfile.findUnique({
        where: { customerId: req.customer!.id },
      });

      res.json({ profile: profile ?? null });
    } catch (err) {
      next(err);
    }
  },
);
