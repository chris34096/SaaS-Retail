/**
 * Shared types between backend and mobile
 * Import these in both codebases for type safety
 */

// ─── API Response envelopes ───────────────────────────────────────────────────

export interface ApiSuccess<T> {
  data: T;
}

export interface ApiError {
  error: string;
  code: string;
}

// ─── Domain types ─────────────────────────────────────────────────────────────

export type ProductCategory =
  | 'TOPS' | 'BOTTOMS' | 'DRESSES' | 'OUTERWEAR'
  | 'SHOES' | 'BAGS' | 'ACCESSORIES' | 'SPORTSWEAR'
  | 'UNDERWEAR' | 'SWIMWEAR';

export type OutfitRole =
  | 'HERO' | 'TOP' | 'BOTTOM' | 'DRESS'
  | 'OUTERWEAR' | 'SHOES' | 'BAG' | 'ACCESSORY';

export type Gender = 'MALE' | 'FEMALE' | 'UNISEX';
export type VoteValue = 'UP' | 'DOWN';
export type PurchaseChannel = 'IN_STORE' | 'APP' | 'ONLINE';

export interface StyleColor {
  color: string;
  weight: number; // 0-1
}

export interface BrandAffinity {
  brand: string;
  score: number; // 0-1
}

export interface StyleProfilePublic {
  dominantColors: StyleColor[];
  stylePersonas: string[];
  priceRangeLow: number | null;
  priceRangeHigh: number | null;
  brandAffinities: BrandAffinity[];
  confidenceScore: number;
  totalInteractions: number;
}

export interface OutfitSummary {
  id: string;
  name: string;
  rationale: string;
  occasion: string;
  season: string;
  totalPrice: number;
  voteScore: number;
  saveCount: number;
  viewCount: number;
  items: OutfitItemSummary[];
}

export interface OutfitItemSummary {
  role: OutfitRole;
  reason?: string;
  product: ProductSummary;
}

export interface ProductSummary {
  id: string;
  name: string;
  brand: string | null;
  price: number;
  salePrice: number | null;
  colors: string[];
  imageUrls: string[];
  zone: { name: string; floor: number } | null;
}
