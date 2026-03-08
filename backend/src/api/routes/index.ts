import { Router } from 'express';
import { outfitRouter } from './outfits';
import { scanRouter } from './scans';
import { productRouter } from './products';
import { customerRouter } from './customers';
import { purchaseRouter } from './purchases';
import { surveyRouter } from './surveys';
import { analyticsRouter } from './analytics';
import { authRouter } from './auth';
import { adminRouter } from './admin';
import { storesRouter } from './stores';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/stores', storesRouter);
apiRouter.use('/customers', customerRouter);
apiRouter.use('/outfits', outfitRouter);
apiRouter.use('/scans', scanRouter);
apiRouter.use('/products', productRouter);
apiRouter.use('/purchases', purchaseRouter);
apiRouter.use('/surveys', surveyRouter);
apiRouter.use('/analytics', analyticsRouter);
apiRouter.use('/admin', adminRouter);
