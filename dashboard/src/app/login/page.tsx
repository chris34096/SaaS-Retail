'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchStoreInfo } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [apiKey, setApiKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) return;

    setLoading(true);
    setError('');

    try {
      // Validate API key by fetching store info
      const { store } = await fetchStoreInfo(apiKey.trim());
      // Store in sessionStorage (simple auth for demo — use next-auth in production)
      sessionStorage.setItem('styleai_api_key', apiKey.trim());
      sessionStorage.setItem('styleai_store_name', store.name);
      router.push('/dashboard/overview');
    } catch {
      setError('Clé API invalide ou magasin inactif');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="text-4xl font-bold text-indigo-600 mb-2">✦ StyleAI</div>
          <p className="text-gray-500 text-sm">Dashboard marque</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Clé API du magasin
            </label>
            <input
              type="text"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-store-..."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
              autoFocus
            />
            <p className="text-xs text-gray-400 mt-2">
              Démo : <code className="bg-gray-100 px-1 py-0.5 rounded">sk-store-demo-paris-marais-001</code>
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !apiKey.trim()}
            className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Connexion...' : 'Accéder au dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
