import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../../config';
import { AppError } from './errorHandler';
import { prisma } from '../../utils/prisma';

export interface AuthRequest extends Request {
  customer?: { id: string; storeId: string };
  store?: { id: string; apiKey: string };
}

// Customer JWT auth (mobile app)
export async function requireCustomerAuth(
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) throw new AppError(401, 'Token manquant', 'UNAUTHORIZED');

    const payload = jwt.verify(token, config.JWT_SECRET) as {
      customerId: string;
      storeId: string;
    };

    const session = await prisma.customerSession.findUnique({
      where: { token },
    });

    if (!session || session.expiresAt < new Date()) {
      throw new AppError(401, 'Session expirée', 'SESSION_EXPIRED');
    }

    req.customer = { id: payload.customerId, storeId: payload.storeId };
    next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    next(new AppError(401, 'Token invalide', 'INVALID_TOKEN'));
  }
}

// Store API key auth (POS / backend integration)
export async function requireApiKey(
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const apiKey = req.headers['x-api-key'] as string;
  if (!apiKey) return next(new AppError(401, 'Clé API manquante', 'MISSING_API_KEY'));

  const store = await prisma.store.findUnique({ where: { apiKey } });
  if (!store || store.subscriptionStatus === 'CANCELLED') {
    return next(new AppError(403, 'Clé API invalide ou abonnement inactif', 'INVALID_API_KEY'));
  }

  req.store = { id: store.id, apiKey: store.apiKey };
  next();
}
