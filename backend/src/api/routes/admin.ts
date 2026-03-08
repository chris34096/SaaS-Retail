/**
 * Admin Routes — Gestion du catalogue et des magasins
 *
 * Authentification : API Key (staff/owner)
 * Utilisé par :
 * - Dashboard web marque
 * - Scripts d'import CSV
 * - Intégrations ERP/PIM
 */

import { Router, Response, NextFunction } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { requireApiKey, AuthRequest } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';
import { prisma } from '../../utils/prisma';
import { ProductCategory, Gender } from '@prisma/client';

export const adminRouter = Router();

adminRouter.use(requireApiKey);

// ─── GET /admin/products ──────────────────────────────────────────────────────
adminRouter.get(
  '/products',
  [
    query('page').isInt({ min: 1 }).optional().default(1),
    query('limit').isInt({ min: 1, max: 100 }).optional().default(50),
    query('category').isString().optional(),
    query('q').isString().optional(),
  ],
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const storeId = req.store!.id;
      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 50);
      const { category, q } = req.query;

      const [products, total] = await Promise.all([
        prisma.product.findMany({
          where: {
            storeId,
            ...(category ? { category: category as ProductCategory } : {}),
            ...(q ? {
              OR: [
                { name: { contains: String(q), mode: 'insensitive' } },
                { sku: { contains: String(q), mode: 'insensitive' } },
                { brand: { contains: String(q), mode: 'insensitive' } },
              ],
            } : {}),
          },
          include: { zone: true, _count: { select: { scans: true } } },
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { createdAt: 'desc' },
        }),
        prisma.product.count({ where: { storeId } }),
      ]);

      res.json({ products, total, page, pages: Math.ceil(total / limit) });
    } catch (err) { next(err); }
  },
);

// ─── POST /admin/products ─────────────────────────────────────────────────────
adminRouter.post(
  '/products',
  [
    body('sku').isString().notEmpty(),
    body('name').isString().notEmpty(),
    body('category').isIn(Object.values(ProductCategory)),
    body('price').isFloat({ min: 0 }),
    body('colors').isArray({ min: 1 }),
    body('sizes').isArray({ min: 1 }),
    body('barcode').isString().optional(),
    body('brand').isString().optional(),
    body('zoneId').isUUID().optional(),
  ],
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) throw new AppError(400, 'Données produit invalides', 'VALIDATION_ERROR');

      const storeId = req.store!.id;

      const product = await prisma.product.create({
        data: {
          storeId,
          sku: req.body.sku,
          barcode: req.body.barcode,
          name: req.body.name,
          brand: req.body.brand,
          category: req.body.category,
          gender: (req.body.gender ?? 'UNISEX') as Gender,
          colors: req.body.colors,
          sizes: req.body.sizes,
          price: req.body.price,
          salePrice: req.body.salePrice ?? null,
          tags: req.body.tags ?? [],
          styleAttributes: req.body.styleAttributes ?? {},
          stockBySize: req.body.stockBySize ?? {},
          imageUrls: req.body.imageUrls ?? [],
          zoneId: req.body.zoneId ?? null,
        },
        include: { zone: true },
      });

      res.status(201).json({ product });
    } catch (err) { next(err); }
  },
);

// ─── PUT /admin/products/:id ──────────────────────────────────────────────────
adminRouter.put(
  '/products/:id',
  param('id').isUUID(),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const storeId = req.store!.id;

      const existing = await prisma.product.findFirst({ where: { id: req.params.id, storeId } });
      if (!existing) throw new AppError(404, 'Produit introuvable', 'NOT_FOUND');

      const {
        name, brand, price, salePrice, colors, sizes, tags,
        styleAttributes, stockBySize, imageUrls, zoneId, isActive, barcode,
      } = req.body;

      const product = await prisma.product.update({
        where: { id: req.params.id },
        data: {
          ...(name && { name }),
          ...(brand !== undefined && { brand }),
          ...(price !== undefined && { price }),
          ...(salePrice !== undefined && { salePrice }),
          ...(colors && { colors }),
          ...(sizes && { sizes }),
          ...(tags && { tags }),
          ...(styleAttributes && { styleAttributes }),
          ...(stockBySize && { stockBySize }),
          ...(imageUrls && { imageUrls }),
          ...(zoneId !== undefined && { zoneId }),
          ...(isActive !== undefined && { isActive }),
          ...(barcode !== undefined && { barcode }),
        },
        include: { zone: true },
      });

      res.json({ product });
    } catch (err) { next(err); }
  },
);

// ─── DELETE /admin/products/:id ───────────────────────────────────────────────
adminRouter.delete(
  '/products/:id',
  param('id').isUUID(),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const storeId = req.store!.id;
      const existing = await prisma.product.findFirst({ where: { id: req.params.id, storeId } });
      if (!existing) throw new AppError(404, 'Produit introuvable', 'NOT_FOUND');

      // Soft delete
      await prisma.product.update({ where: { id: req.params.id }, data: { isActive: false } });

      res.json({ deleted: true });
    } catch (err) { next(err); }
  },
);

// ─── POST /admin/products/bulk-import ─────────────────────────────────────────
// Import en lot depuis CSV parsé côté client (max 500 produits)
adminRouter.post(
  '/products/bulk-import',
  body('products').isArray({ min: 1, max: 500 }),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const storeId = req.store!.id;
      const products: any[] = req.body.products;

      let created = 0;
      let updated = 0;
      const errors: string[] = [];

      for (const p of products) {
        try {
          await prisma.product.upsert({
            where: { storeId_sku: { storeId, sku: p.sku } },
            create: {
              storeId,
              sku: p.sku,
              barcode: p.barcode ?? null,
              name: p.name,
              brand: p.brand ?? null,
              category: p.category,
              gender: p.gender ?? 'UNISEX',
              colors: p.colors ?? [],
              sizes: p.sizes ?? [],
              price: Number(p.price),
              salePrice: p.salePrice ? Number(p.salePrice) : null,
              tags: p.tags ?? [],
              styleAttributes: p.styleAttributes ?? {},
              stockBySize: p.stockBySize ?? {},
              imageUrls: p.imageUrls ?? [],
              isActive: true,
            },
            update: {
              name: p.name,
              price: Number(p.price),
              salePrice: p.salePrice ? Number(p.salePrice) : null,
              stockBySize: p.stockBySize ?? {},
              isActive: true,
            },
          });
          created++;
        } catch (e: any) {
          errors.push(`SKU ${p.sku}: ${e.message}`);
          updated++;
        }
      }

      res.json({ created, updated, errors, total: products.length });
    } catch (err) { next(err); }
  },
);

// ─── GET /admin/zones ─────────────────────────────────────────────────────────
adminRouter.get('/zones', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const zones = await prisma.storeZone.findMany({
      where: { storeId: req.store!.id },
      include: { _count: { select: { products: true } } },
    });
    res.json({ zones });
  } catch (err) { next(err); }
});

// ─── POST /admin/zones ────────────────────────────────────────────────────────
adminRouter.post(
  '/zones',
  [body('name').isString().notEmpty(), body('floor').isInt().optional()],
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const zone = await prisma.storeZone.create({
        data: {
          storeId: req.store!.id,
          name: req.body.name,
          floor: req.body.floor ?? 0,
          mapData: req.body.mapData ?? null,
        },
      });
      res.status(201).json({ zone });
    } catch (err) { next(err); }
  },
);

// ─── GET /admin/store ─────────────────────────────────────────────────────────
adminRouter.get('/store', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const store = await prisma.store.findUnique({
      where: { id: req.store!.id },
      include: {
        _count: {
          select: { products: true, customers: true, outfits: true, purchases: true },
        },
      },
    });
    res.json({ store });
  } catch (err) { next(err); }
});

// ─── GET /admin/surveys ───────────────────────────────────────────────────────
adminRouter.get('/surveys', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const surveys = await prisma.survey.findMany({
      where: { storeId: req.store!.id },
      include: { _count: { select: { responses: true } } },
    });
    res.json({ surveys });
  } catch (err) { next(err); }
});

// ─── POST /admin/surveys ──────────────────────────────────────────────────────
adminRouter.post(
  '/surveys',
  [
    body('trigger').isString().notEmpty(),
    body('question').isString().notEmpty(),
    body('options').isArray({ min: 2, max: 6 }),
  ],
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const survey = await prisma.survey.create({
        data: {
          storeId: req.store!.id,
          trigger: req.body.trigger,
          question: req.body.question,
          options: req.body.options,
          isActive: req.body.isActive ?? true,
        },
      });
      res.status(201).json({ survey });
    } catch (err) { next(err); }
  },
);

// ─── GET /admin/staff ─────────────────────────────────────────────────────────
adminRouter.get('/staff', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const staff = await prisma.staffMember.findMany({
      where: { storeId: req.store!.id },
      select: {
        id: true, email: true, role: true,
        firstName: true, lastName: true, isActive: true, createdAt: true,
      },
    });
    res.json({ staff });
  } catch (err) { next(err); }
});
