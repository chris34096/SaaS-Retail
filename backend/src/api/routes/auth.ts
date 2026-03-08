import { Router, Request, Response, NextFunction } from 'express';
import { body, validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../../config';
import { prisma } from '../../utils/prisma';
import { AppError } from '../middlewares/errorHandler';

export const authRouter = Router();

// ─── POST /auth/register ──────────────────────────────────────────────────────
authRouter.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }),
    body('storeId').isUUID(),
    body('firstName').isString().optional(),
    body('lastName').isString().optional(),
  ],
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) throw new AppError(400, 'Données invalides', 'VALIDATION_ERROR');

      const { email, password, storeId, firstName, lastName } = req.body;

      const existing = await prisma.customer.findUnique({
        where: { storeId_email: { storeId, email } },
      });
      if (existing) throw new AppError(409, 'Email déjà utilisé', 'EMAIL_TAKEN');

      const hashedPassword = await bcrypt.hash(password, 12);

      const customer = await prisma.customer.create({
        data: {
          storeId,
          email,
          hashedPassword,
          firstName,
          lastName,
        },
      });

      const { token, expiresAt } = await createSession(customer.id, storeId);

      res.status(201).json({
        customer: { id: customer.id, email: customer.email, firstName: customer.firstName },
        token,
        expiresAt,
      });
    } catch (err) {
      next(err);
    }
  },
);

// ─── POST /auth/login ─────────────────────────────────────────────────────────
authRouter.post(
  '/login',
  [body('email').isEmail(), body('password').notEmpty(), body('storeId').isUUID()],
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password, storeId } = req.body;

      const customer = await prisma.customer.findUnique({
        where: { storeId_email: { storeId, email: email.toLowerCase() } },
      });

      if (!customer || !customer.hashedPassword) {
        throw new AppError(401, 'Identifiants invalides', 'INVALID_CREDENTIALS');
      }

      const valid = await bcrypt.compare(password, customer.hashedPassword);
      if (!valid) throw new AppError(401, 'Identifiants invalides', 'INVALID_CREDENTIALS');

      const { token, expiresAt } = await createSession(customer.id, storeId);

      res.json({
        customer: {
          id: customer.id,
          email: customer.email,
          firstName: customer.firstName,
          lastName: customer.lastName,
          avatarUrl: customer.avatarUrl,
        },
        token,
        expiresAt,
      });
    } catch (err) {
      next(err);
    }
  },
);

// ─── POST /auth/anonymous ─────────────────────────────────────────────────────
// Crée une session anonyme (scan sans compte)
authRouter.post(
  '/anonymous',
  body('storeId').isUUID(),
  body('deviceId').isString(),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { storeId, deviceId } = req.body;

      let customer = await prisma.customer.findFirst({
        where: { storeId, deviceId, isAnonymous: true },
      });

      if (!customer) {
        customer = await prisma.customer.create({
          data: { storeId, deviceId, isAnonymous: true },
        });
      }

      const { token, expiresAt } = await createSession(customer.id, storeId, '24h');

      res.json({ customerId: customer.id, token, expiresAt, isAnonymous: true });
    } catch (err) {
      next(err);
    }
  },
);

// ─── Helper ───────────────────────────────────────────────────────────────────
async function createSession(
  customerId: string,
  storeId: string,
  expiresIn = config.JWT_EXPIRES_IN,
): Promise<{ token: string; expiresAt: Date }> {
  const token = jwt.sign({ customerId, storeId }, config.JWT_SECRET, { expiresIn } as any);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await prisma.customerSession.create({
    data: { customerId, token, expiresAt },
  });

  return { token, expiresAt };
}
