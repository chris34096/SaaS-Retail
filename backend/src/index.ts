import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import { config } from './config';
import { logger } from './utils/logger';
import { errorHandler } from './api/middlewares/errorHandler';
import { apiRouter } from './api/routes';

const app = express();

// ─── Security middleware ───────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: config.NODE_ENV === 'production'
    ? ['https://app.styleai.io', 'https://dashboard.styleai.io']
    : '*',
  credentials: true,
}));

// ─── Performance middleware ────────────────────────────────────────────────────
app.use(compression());
app.use(express.json({ limit: '10mb' })); // allow image uploads as base64
app.use(express.urlencoded({ extended: true }));

// ─── Logging ──────────────────────────────────────────────────────────────────
app.use(morgan('combined', {
  stream: { write: (msg) => logger.http(msg.trim()) },
  skip: (req) => req.path === '/health',
}));

// ─── Rate limiting ────────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de requêtes. Veuillez réessayer plus tard.' },
});
app.use('/api/', limiter);

// ─── AI endpoint gets a stricter limiter (coûts LLM) ─────────────────────────
const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  message: { error: 'Limite de suggestions IA atteinte. Réessayez dans une minute.' },
});
app.use('/api/v1/outfits/generate', aiLimiter);

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', version: '1.0.0', env: config.NODE_ENV });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/v1', apiRouter);

// ─── Error handler (must be last) ─────────────────────────────────────────────
app.use(errorHandler);

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(config.PORT, () => {
  logger.info(`StyleAI backend running on port ${config.PORT} [${config.NODE_ENV}]`);
});

export default app;
