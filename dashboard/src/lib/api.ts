/**
 * Dashboard API Client
 * Appelle le backend StyleAI avec la clé API du magasin
 */

import axios from 'axios';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

export function createApiClient(apiKey: string) {
  return axios.create({
    baseURL: BASE_URL,
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': apiKey,
    },
    timeout: 15000,
  });
}

// ─── Dashboard API calls ──────────────────────────────────────────────────────

export async function fetchDashboard(
  apiKey: string,
  from?: string,
  to?: string,
) {
  const client = createApiClient(apiKey);
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const { data } = await client.get(`/analytics/dashboard?${params}`);
  return data;
}

export async function fetchStyleInsights(apiKey: string) {
  const client = createApiClient(apiKey);
  const { data } = await client.get('/analytics/style-insights');
  return data;
}

export async function fetchProducts(
  apiKey: string,
  params?: { page?: number; limit?: number; category?: string; q?: string },
) {
  const client = createApiClient(apiKey);
  const { data } = await client.get('/admin/products', { params });
  return data;
}

export async function createProduct(apiKey: string, product: any) {
  const client = createApiClient(apiKey);
  const { data } = await client.post('/admin/products', product);
  return data;
}

export async function updateProduct(apiKey: string, id: string, updates: any) {
  const client = createApiClient(apiKey);
  const { data } = await client.put(`/admin/products/${id}`, updates);
  return data;
}

export async function deleteProduct(apiKey: string, id: string) {
  const client = createApiClient(apiKey);
  const { data } = await client.delete(`/admin/products/${id}`);
  return data;
}

export async function bulkImportProducts(apiKey: string, products: any[]) {
  const client = createApiClient(apiKey);
  const { data } = await client.post('/admin/products/bulk-import', { products });
  return data;
}

export async function fetchZones(apiKey: string) {
  const client = createApiClient(apiKey);
  const { data } = await client.get('/admin/zones');
  return data;
}

export async function fetchStoreInfo(apiKey: string) {
  const client = createApiClient(apiKey);
  const { data } = await client.get('/admin/store');
  return data;
}

export async function fetchSurveys(apiKey: string) {
  const client = createApiClient(apiKey);
  const { data } = await client.get('/admin/surveys');
  return data;
}

export async function createSurvey(apiKey: string, survey: any) {
  const client = createApiClient(apiKey);
  const { data } = await client.post('/admin/surveys', survey);
  return data;
}

export async function fetchStaff(apiKey: string) {
  const client = createApiClient(apiKey);
  const { data } = await client.get('/admin/staff');
  return data;
}

export async function generateSnapshot(apiKey: string, date?: string) {
  const client = createApiClient(apiKey);
  const { data } = await client.post('/analytics/snapshots/generate', { date });
  return data;
}
