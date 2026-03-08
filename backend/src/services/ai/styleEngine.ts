/**
 * StyleAI Engine — Coeur de la génération de tenues IA
 *
 * Flux :
 *   1. Reçoit le produit scanné + inventaire dispo + profil client
 *   2. Construit un prompt structuré pour Claude
 *   3. Parse la réponse JSON de Claude
 *   4. Retourne une liste ordonnée de produits à combiner
 */

import Anthropic from '@anthropic-ai/sdk';
import { config } from '../../config';
import { logger } from '../../utils/logger';
import { prisma } from '../../utils/prisma';
import { AppError } from '../../api/middlewares/errorHandler';

const anthropic = new Anthropic({ apiKey: config.ANTHROPIC_API_KEY });

// ─── Types ────────────────────────────────────────────────────────────────────

interface ProductContext {
  id: string;
  sku: string;
  name: string;
  brand: string | null;
  category: string;
  colors: string[];
  price: number;
  tags: string[];
  styleAttributes: Record<string, string>;
  zone?: string | null;
}

interface StyleProfileContext {
  dominantColors: Array<{ color: string; weight: number }>;
  stylePersonas: string[];
  priceRangeLow: number | null;
  priceRangeHigh: number | null;
  brandAffinities: Array<{ brand: string; score: number }>;
  confidenceScore: number;
}

interface GeneratedOutfitItem {
  productId: string;
  role: string;
  reason: string;
  sizeRecommended?: string;
}

interface OutfitGenerationResult {
  items: GeneratedOutfitItem[];
  outfitName: string;
  rationale: string;
  occasion: string;
  season: string;
  totalPrice: number;
}

// ─── Prompt builder ───────────────────────────────────────────────────────────

function buildOutfitPrompt(
  scannedProduct: ProductContext,
  availableProducts: ProductContext[],
  styleProfile: StyleProfileContext | null,
  storeContext: { name: string; currency: string },
): string {
  const profileBlock = styleProfile
    ? `
## Profil stylistique du client (confiance : ${Math.round(styleProfile.confidenceScore * 100)}%)
- Couleurs dominantes : ${styleProfile.dominantColors.map((c) => `${c.color} (${Math.round(c.weight * 100)}%)`).join(', ')}
- Personas style : ${styleProfile.stylePersonas.join(', ')}
- Budget habituel : ${styleProfile.priceRangeLow}–${styleProfile.priceRangeHigh} ${storeContext.currency}
- Marques affines : ${styleProfile.brandAffinities.slice(0, 5).map((b) => b.brand).join(', ')}
`
    : '## Profil client : non disponible (premier scan ou anonyme)\n';

  const inventoryBlock = availableProducts
    .map((p) => JSON.stringify({
      id: p.id,
      name: p.name,
      brand: p.brand,
      category: p.category,
      colors: p.colors,
      price: p.price,
      tags: p.tags,
      style: p.styleAttributes,
      zone: p.zone,
    }))
    .join('\n');

  return `Tu es StyleAI, un personal shopper expert en mode pour le magasin "${storeContext.name}".

## Pièce scannée par le client
${JSON.stringify({
  id: scannedProduct.id,
  name: scannedProduct.name,
  brand: scannedProduct.brand,
  category: scannedProduct.category,
  colors: scannedProduct.colors,
  price: scannedProduct.price,
  tags: scannedProduct.tags,
  style: scannedProduct.styleAttributes,
}, null, 2)}

${profileBlock}

## Inventaire disponible (${availableProducts.length} articles)
${inventoryBlock}

## Ta mission
Compose 1 tenue complète et harmonieuse autour de la pièce scannée.

### Règles impératives
1. UTILISE UNIQUEMENT des produits de l'inventaire ci-dessus (par leur id exact)
2. La pièce scannée DOIT être incluse avec le role "HERO"
3. Complète avec 3 à 5 pièces complémentaires (rôles : TOP, BOTTOM, SHOES, BAG, ACCESSORY, OUTERWEAR)
4. Respecte la cohérence colorimétrique et stylistique
5. Tiens compte du profil client si disponible (couleurs préférées, budget)
6. Ne dépasse pas 150% du budget habituel si connu
7. Explique brièvement le choix stylistique de chaque pièce

### Format de réponse (JSON strict, aucun texte avant ou après)
{
  "outfitName": "Nom accrocheur de la tenue",
  "rationale": "Explication globale du style (2-3 phrases max)",
  "occasion": "casual | work | evening | sport | weekend",
  "season": "spring | summer | fall | winter | all-season",
  "totalPrice": 0,
  "items": [
    {
      "productId": "uuid-exact",
      "role": "HERO | TOP | BOTTOM | SHOES | BAG | ACCESSORY | OUTERWEAR",
      "reason": "Pourquoi cette pièce (1 phrase)",
      "sizeRecommended": null
    }
  ]
}`;
}

// ─── Main service function ────────────────────────────────────────────────────

export async function generateOutfit(
  storeId: string,
  scannedProductId: string,
  customerId?: string,
): Promise<OutfitGenerationResult> {
  // 1. Fetch scanned product
  const scannedProduct = await prisma.product.findFirst({
    where: { id: scannedProductId, storeId, isActive: true },
    include: { zone: true },
  });

  if (!scannedProduct) {
    throw new AppError(404, 'Produit introuvable dans cet inventaire', 'PRODUCT_NOT_FOUND');
  }

  // 2. Fetch store context
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { name: true, currency: true },
  });

  if (!store) throw new AppError(404, 'Magasin introuvable', 'STORE_NOT_FOUND');

  // 3. Fetch available inventory (max 80 items for token efficiency)
  const availableProducts = await prisma.product.findMany({
    where: {
      storeId,
      isActive: true,
      id: { not: scannedProductId },
    },
    include: { zone: true },
    take: 80,
    orderBy: { updatedAt: 'desc' },
  });

  // 4. Fetch customer style profile (if authenticated)
  let styleProfile: StyleProfileContext | null = null;
  if (customerId) {
    const profile = await prisma.styleProfile.findUnique({
      where: { customerId },
    });
    if (profile && profile.confidenceScore > 0.1) {
      styleProfile = {
        dominantColors: profile.dominantColors as Array<{ color: string; weight: number }>,
        stylePersonas: profile.stylePersonas as string[],
        priceRangeLow: profile.priceRangeLow,
        priceRangeHigh: profile.priceRangeHigh,
        brandAffinities: profile.brandAffinities as Array<{ brand: string; score: number }>,
        confidenceScore: profile.confidenceScore,
      };
    }
  }

  // 5. Build contexts
  const scannedCtx: ProductContext = {
    id: scannedProduct.id,
    sku: scannedProduct.sku,
    name: scannedProduct.name,
    brand: scannedProduct.brand,
    category: scannedProduct.category,
    colors: scannedProduct.colors,
    price: scannedProduct.price,
    tags: scannedProduct.tags,
    styleAttributes: scannedProduct.styleAttributes as Record<string, string>,
    zone: scannedProduct.zone?.name,
  };

  const inventoryCtx: ProductContext[] = availableProducts.map((p) => ({
    id: p.id,
    sku: p.sku,
    name: p.name,
    brand: p.brand,
    category: p.category,
    colors: p.colors,
    price: p.price,
    tags: p.tags,
    styleAttributes: p.styleAttributes as Record<string, string>,
    zone: p.zone?.name,
  }));

  // 6. Call Claude API
  const prompt = buildOutfitPrompt(scannedCtx, inventoryCtx, styleProfile, store);

  logger.info('Calling Claude API for outfit generation', {
    storeId,
    productId: scannedProductId,
    customerId,
    inventorySize: inventoryCtx.length,
  });

  let rawResponse: string;
  try {
    const message = await anthropic.messages.create({
      model: config.CLAUDE_MODEL,
      max_tokens: 1500,
      messages: [{ role: 'user', content: prompt }],
    });

    rawResponse = (message.content[0] as { type: string; text: string }).text;
  } catch (err) {
    logger.error('Claude API call failed', { error: err });
    throw new AppError(503, "Le service IA est temporairement indisponible", 'AI_UNAVAILABLE');
  }

  // 7. Parse and validate Claude response
  let parsed: OutfitGenerationResult;
  try {
    // Extract JSON even if Claude adds surrounding text
    const jsonMatch = rawResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in response');
    parsed = JSON.parse(jsonMatch[0]);
  } catch (err) {
    logger.error('Failed to parse Claude response', { rawResponse, error: err });
    throw new AppError(500, 'Erreur lors de la génération de tenue', 'AI_PARSE_ERROR');
  }

  // 8. Validate that all product IDs exist in inventory
  const validProductIds = new Set([
    scannedProductId,
    ...availableProducts.map((p) => p.id),
  ]);

  parsed.items = parsed.items.filter((item) => {
    if (!validProductIds.has(item.productId)) {
      logger.warn('Claude hallucinated product ID, filtering out', { productId: item.productId });
      return false;
    }
    return true;
  });

  // 9. Recalculate total price from actual products
  const allProducts = [scannedProduct, ...availableProducts];
  parsed.totalPrice = parsed.items.reduce((sum, item) => {
    const product = allProducts.find((p) => p.id === item.productId);
    return sum + (product?.price ?? 0);
  }, 0);

  logger.info('Outfit generated successfully', {
    outfitName: parsed.outfitName,
    itemCount: parsed.items.length,
    totalPrice: parsed.totalPrice,
  });

  return parsed;
}
