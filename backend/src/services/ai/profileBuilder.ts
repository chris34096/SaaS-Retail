/**
 * StyleAI Profile Builder
 *
 * Construit et met à jour le profil stylistique d'un client
 * à partir de ses interactions (scans, achats, votes, sauvegardes).
 *
 * Utilise Claude pour synthétiser le profil en langage naturel
 * et enrichir les insights qualitatifs.
 */

import Anthropic from '@anthropic-ai/sdk';
import { config } from '../../config';
import { logger } from '../../utils/logger';
import { prisma } from '../../utils/prisma';

const anthropic = new Anthropic({ apiKey: config.ANTHROPIC_API_KEY });

// ─── Signal weights ───────────────────────────────────────────────────────────
// Les achats comptent 3x plus que les scans (signal fort vs faible)
const SIGNAL_WEIGHTS = {
  SCAN: 1,
  OUTFIT_SAVE: 2,
  OUTFIT_VOTE_UP: 1.5,
  PURCHASE: 3,
} as const;

// ─── Profile update ───────────────────────────────────────────────────────────

export async function updateStyleProfile(customerId: string): Promise<void> {
  logger.info('Updating style profile', { customerId });

  // Gather all behavioral signals
  const [scans, purchases, savedOutfits, votes] = await Promise.all([
    prisma.scanEvent.findMany({
      where: { customerId },
      include: { product: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    }),
    prisma.purchase.findMany({
      where: { customerId },
      include: { items: { include: { product: true } } },
      orderBy: { purchasedAt: 'desc' },
      take: 100,
    }),
    prisma.savedOutfit.findMany({
      where: { customerId },
      include: { outfit: { include: { items: { include: { product: true } } } } },
      take: 50,
    }),
    prisma.vote.findMany({
      where: { customerId, value: 'UP' },
      include: { outfit: { include: { items: { include: { product: true } } } } },
      take: 100,
    }),
  ]);

  if (scans.length + purchases.length === 0) return;

  // ── Build weighted color map ────────────────────────────────────────────────
  const colorMap = new Map<string, number>();

  const addColorsWithWeight = (colors: string[], weight: number) => {
    colors.forEach((color) => {
      colorMap.set(color, (colorMap.get(color) ?? 0) + weight);
    });
  };

  scans.forEach((s) => addColorsWithWeight(s.product.colors, SIGNAL_WEIGHTS.SCAN));
  purchases.forEach((p) =>
    p.items.forEach((i) =>
      i.product && addColorsWithWeight(i.product.colors, SIGNAL_WEIGHTS.PURCHASE),
    ),
  );

  const dominantColors = [...colorMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([color, score]) => ({
      color,
      weight: Math.min(1, score / 10), // normalise 0-1
    }));

  // ── Build brand affinities ──────────────────────────────────────────────────
  const brandMap = new Map<string, number>();

  const addBrandWithWeight = (brand: string | null, weight: number) => {
    if (!brand) return;
    brandMap.set(brand, (brandMap.get(brand) ?? 0) + weight);
  };

  scans.forEach((s) => addBrandWithWeight(s.product.brand, SIGNAL_WEIGHTS.SCAN));
  purchases.forEach((p) =>
    p.items.forEach((i) =>
      i.product && addBrandWithWeight(i.product.brand, SIGNAL_WEIGHTS.PURCHASE),
    ),
  );

  const brandAffinities = [...brandMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([brand, score]) => ({ brand, score: Math.min(1, score / 8) }));

  // ── Price range ─────────────────────────────────────────────────────────────
  const purchasedPrices = purchases
    .flatMap((p) => p.items.map((i) => i.unitPrice))
    .filter((price) => price > 0);

  let priceRangeLow: number | null = null;
  let priceRangeHigh: number | null = null;

  if (purchasedPrices.length > 0) {
    purchasedPrices.sort((a, b) => a - b);
    priceRangeLow = purchasedPrices[Math.floor(purchasedPrices.length * 0.1)];
    priceRangeHigh = purchasedPrices[Math.floor(purchasedPrices.length * 0.9)];
  }

  // ── Category weights ────────────────────────────────────────────────────────
  const categoryMap = new Map<string, number>();

  scans.forEach((s) =>
    categoryMap.set(s.product.category, (categoryMap.get(s.product.category) ?? 0) + SIGNAL_WEIGHTS.SCAN),
  );
  purchases.forEach((p) =>
    p.items.forEach((i) => {
      if (i.product) {
        categoryMap.set(i.product.category, (categoryMap.get(i.product.category) ?? 0) + SIGNAL_WEIGHTS.PURCHASE);
      }
    }),
  );

  const totalCategoryScore = [...categoryMap.values()].reduce((a, b) => a + b, 0);
  const categoryWeights = Object.fromEntries(
    [...categoryMap.entries()].map(([cat, score]) => [cat, score / totalCategoryScore]),
  );

  // ── Confidence score ────────────────────────────────────────────────────────
  const totalInteractions =
    scans.length +
    purchases.flatMap((p) => p.items).length * 3 +
    savedOutfits.length * 2 +
    votes.length;

  const confidenceScore = Math.min(1, totalInteractions / 50);

  // ── AI persona synthesis (only when enough data) ───────────────────────────
  let stylePersonas: string[] = [];

  if (confidenceScore > 0.3) {
    try {
      const topTags = [...new Set(
        scans.flatMap((s) => s.product.tags).concat(
          purchases.flatMap((p) => p.items.flatMap((i) => i.product?.tags ?? [])),
        ),
      )].slice(0, 20);

      const personaPrompt = `Tu es un expert en style de mode.
Voici les données comportementales d'un client :
- Couleurs favorites : ${dominantColors.slice(0, 5).map((c) => c.color).join(', ')}
- Marques préférées : ${brandAffinities.slice(0, 5).map((b) => b.brand).join(', ')}
- Budget typique : ${priceRangeLow}–${priceRangeHigh} EUR
- Tags produits fréquents : ${topTags.join(', ')}

Identifie 2 à 3 personas stylistiques qui correspondent à ce profil parmi :
casual-chic, minimalist, streetwear, boho, preppy, sportswear, rock, classic, romantic, maximalist, workwear, avant-garde

Réponds avec un JSON strict : {"personas": ["persona1", "persona2"]}`;

      const msg = await anthropic.messages.create({
        model: 'claude-haiku-4-5-20251001', // modèle rapide/économique pour cette tâche
        max_tokens: 100,
        messages: [{ role: 'user', content: personaPrompt }],
      });

      const text = (msg.content[0] as { type: string; text: string }).text;
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        stylePersonas = result.personas ?? [];
      }
    } catch (err) {
      logger.warn('Persona synthesis failed, skipping', { error: err });
    }
  }

  // ── Upsert profile ──────────────────────────────────────────────────────────
  await prisma.styleProfile.upsert({
    where: { customerId },
    create: {
      customerId,
      dominantColors,
      brandAffinities,
      priceRangeLow,
      priceRangeHigh,
      categoryWeights,
      stylePersonas,
      confidenceScore,
      totalInteractions,
    },
    update: {
      dominantColors,
      brandAffinities,
      priceRangeLow,
      priceRangeHigh,
      categoryWeights,
      stylePersonas,
      confidenceScore,
      totalInteractions,
      lastUpdated: new Date(),
    },
  });

  logger.info('Style profile updated', { customerId, confidenceScore, totalInteractions });
}
