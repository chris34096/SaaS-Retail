import { Router, Response, NextFunction } from 'express';
import { body, validationResult } from 'express-validator';
import { requireCustomerAuth, AuthRequest } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';
import { prisma } from '../../utils/prisma';

export const surveyRouter = Router();

// ─── GET /surveys/pending ─────────────────────────────────────────────────────
// Retourne le prochain micro-sondage à afficher au client
surveyRouter.get(
  '/pending',
  requireCustomerAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { storeId, id: customerId } = req.customer!;

      // Find an unanswered active survey for this customer
      const alreadyAnswered = await prisma.surveyResponse.findMany({
        where: { customerId },
        select: { surveyId: true },
      });
      const answeredIds = alreadyAnswered.map((r) => r.surveyId);

      const survey = await prisma.survey.findFirst({
        where: {
          storeId,
          isActive: true,
          id: { notIn: answeredIds },
        },
      });

      res.json({ survey: survey ?? null });
    } catch (err) {
      next(err);
    }
  },
);

// ─── POST /surveys/:id/respond ─────────────────────────────────────────────────
// Soumet une réponse au micro-sondage
surveyRouter.post(
  '/:id/respond',
  requireCustomerAuth,
  [
    body('selectedOption').isString().notEmpty(),
    body('productId').isUUID().optional(),
    body('freeText').isString().optional(),
  ],
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) throw new AppError(400, 'Réponse invalide', 'VALIDATION_ERROR');

      const { id: customerId } = req.customer!;
      const { selectedOption, productId, freeText } = req.body;

      await prisma.surveyResponse.create({
        data: {
          surveyId: req.params.id,
          customerId,
          productId: productId ?? null,
          selectedOption,
          freeText: freeText ?? null,
        },
      });

      res.json({ submitted: true });
    } catch (err) {
      next(err);
    }
  },
);
