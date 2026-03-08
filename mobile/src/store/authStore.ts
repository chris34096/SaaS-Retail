/**
 * Auth Store — Zustand
 * Gère l'état d'authentification global de l'app
 */

import { create } from 'zustand';
import { MMKV } from 'react-native-mmkv';
import { authApi, profileApi } from '../services/api';

const storage = new MMKV();

interface Customer {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  isAnonymous: boolean;
}

interface AuthState {
  customer: Customer | null;
  token: string | null;
  storeId: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  // Actions
  loginAnonymous: (storeId: string) => Promise<void>;
  login: (email: string, password: string, storeId: string) => Promise<void>;
  register: (data: {
    email: string;
    password: string;
    storeId: string;
    firstName?: string;
    lastName?: string;
  }) => Promise<void>;
  logout: () => void;
  setStore: (storeId: string) => void;
  loadFromStorage: () => void;
}

// Generate a stable device ID
function getDeviceId(): string {
  let id = storage.getString('device_id');
  if (!id) {
    id = `device_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    storage.set('device_id', id);
  }
  return id;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  customer: null,
  token: null,
  storeId: null,
  isLoading: false,
  isAuthenticated: false,

  loadFromStorage: () => {
    const token = storage.getString('auth_token');
    const storeId = storage.getString('store_id');
    const customerJson = storage.getString('customer');

    if (token && storeId && customerJson) {
      try {
        const customer = JSON.parse(customerJson);
        set({ token, storeId, customer, isAuthenticated: true });
      } catch {
        // corrupt storage — reset
        storage.clearAll();
      }
    }
  },

  setStore: (storeId: string) => {
    storage.set('store_id', storeId);
    set({ storeId });
  },

  loginAnonymous: async (storeId: string) => {
    set({ isLoading: true });
    try {
      const deviceId = getDeviceId();
      const { data } = await authApi.anonymous(storeId, deviceId);

      storage.set('auth_token', data.token);
      storage.set('store_id', storeId);
      storage.set('customer', JSON.stringify({ id: data.customerId, isAnonymous: true }));

      set({
        token: data.token,
        storeId,
        customer: { id: data.customerId, email: null, firstName: null, lastName: null, avatarUrl: null, isAnonymous: true },
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  login: async (email: string, password: string, storeId: string) => {
    set({ isLoading: true });
    try {
      const { data } = await authApi.login(email, password, storeId);

      storage.set('auth_token', data.token);
      storage.set('store_id', storeId);
      storage.set('customer', JSON.stringify(data.customer));

      set({
        token: data.token,
        storeId,
        customer: { ...data.customer, isAnonymous: false },
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  register: async (payload) => {
    set({ isLoading: true });
    try {
      const { data } = await authApi.register(payload);

      storage.set('auth_token', data.token);
      storage.set('store_id', payload.storeId);
      storage.set('customer', JSON.stringify(data.customer));

      set({
        token: data.token,
        storeId: payload.storeId,
        customer: { ...data.customer, isAnonymous: false },
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  logout: () => {
    storage.delete('auth_token');
    storage.delete('customer');
    // Keep store_id and device_id
    set({ customer: null, token: null, isAuthenticated: false });
  },
}));
