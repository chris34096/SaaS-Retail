/**
 * StyleAI API Client
 * Centralise tous les appels vers le backend
 */

import axios from 'axios';
import { MMKV } from 'react-native-mmkv';

const storage = new MMKV();

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Inject JWT token on every request
apiClient.interceptors.request.use((config) => {
  const token = storage.getString('auth_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string, storeId: string) =>
    apiClient.post('/auth/login', { email, password, storeId }),

  register: (data: {
    email: string;
    password: string;
    storeId: string;
    firstName?: string;
    lastName?: string;
  }) => apiClient.post('/auth/register', data),

  anonymous: (storeId: string, deviceId: string) =>
    apiClient.post('/auth/anonymous', { storeId, deviceId }),
};

// ─── Scans ────────────────────────────────────────────────────────────────────
export const scanApi = {
  lookup: (barcode: string, sessionId?: string) =>
    apiClient.post('/scans/lookup', { barcode, sessionId }),

  trackDwell: (productId: string, dwellTimeMs: number, sessionId?: string) =>
    apiClient.post('/scans/dwell', { productId, dwellTimeMs, sessionId }),
};

// ─── Outfits ──────────────────────────────────────────────────────────────────
export const outfitApi = {
  generate: (productId: string) =>
    apiClient.post('/outfits/generate', { productId }),

  getById: (outfitId: string) =>
    apiClient.get(`/outfits/${outfitId}`),

  getSaved: () =>
    apiClient.get('/outfits/me/saved'),

  save: (outfitId: string) =>
    apiClient.post(`/outfits/${outfitId}/save`),

  unsave: (outfitId: string) =>
    apiClient.delete(`/outfits/${outfitId}/save`),

  vote: (outfitId: string, value: 'UP' | 'DOWN') =>
    apiClient.post(`/outfits/${outfitId}/vote`, { value }),
};

// ─── Purchases ────────────────────────────────────────────────────────────────
export const purchaseApi = {
  submitReceipt: (data: {
    receiptNumber: string;
    items: Array<{
      sku: string;
      productName: string;
      quantity: number;
      unitPrice: number;
      sizeChosen?: string;
    }>;
    totalAmount: number;
    purchasedAt: string;
  }) => apiClient.post('/purchases/receipt-scan', data),
};

// ─── Profile ──────────────────────────────────────────────────────────────────
export const profileApi = {
  getMe: () => apiClient.get('/customers/me'),
  getStyleProfile: () => apiClient.get('/customers/me/style-profile'),
};

// ─── Surveys ──────────────────────────────────────────────────────────────────
export const surveyApi = {
  getPending: () => apiClient.get('/surveys/pending'),
  respond: (surveyId: string, selectedOption: string, productId?: string, freeText?: string) =>
    apiClient.post(`/surveys/${surveyId}/respond`, { selectedOption, productId, freeText }),
};
