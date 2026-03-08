'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { fetchStoreInfo } from '@/lib/api';

const PLAN_LABELS: Record<string, { label: string; color: string }> = {
  STARTER: { label: 'Starter', color: 'bg-gray-100 text-gray-700' },
  GROWTH: { label: 'Growth', color: 'bg-indigo-50 text-indigo-700' },
  ENTERPRISE: { label: 'Enterprise', color: 'bg-purple-50 text-purple-700' },
};

export default function SettingsPage() {
  const [apiKey, setApiKey] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setApiKey(sessionStorage.getItem('styleai_api_key') ?? '');
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ['store-info', apiKey],
    queryFn: () => fetchStoreInfo(apiKey),
    enabled: !!apiKey,
  });

  const store = data?.store;
  const plan = PLAN_LABELS[store?.subscriptionPlan ?? 'STARTER'];

  const copyApiKey = () => {
    navigator.clipboard.writeText(apiKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <DashboardLayout>
      <div className="p-6 space-y-5 max-w-2xl">
        <h1 className="text-2xl font-bold text-gray-900">Paramètres</h1>

        {isLoading ? (
          <div className="text-center text-gray-400 text-sm py-12">Chargement...</div>
        ) : store && (
          <>
            {/* Store info */}
            <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm space-y-4">
              <h2 className="font-semibold text-gray-900">Informations du magasin</h2>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Nom</p>
                  <p className="font-medium text-gray-900">{store.name}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Identifiant</p>
                  <p className="font-mono text-xs text-gray-600">{store.id}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Adresse</p>
                  <p className="text-gray-700">{store.address ?? '—'}, {store.city ?? ''}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Plan</p>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${plan.color}`}>
                    {plan.label}
                  </span>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
              <h2 className="font-semibold text-gray-900 mb-4">Statistiques globales</h2>
              <div className="grid grid-cols-4 gap-4">
                {[
                  { label: 'Produits', value: store._count?.products ?? 0 },
                  { label: 'Clients', value: store._count?.customers ?? 0 },
                  { label: 'Tenues', value: store._count?.outfits ?? 0 },
                  { label: 'Achats', value: store._count?.purchases ?? 0 },
                ].map(({ label, value }) => (
                  <div key={label} className="text-center">
                    <p className="text-2xl font-bold text-gray-900">{value}</p>
                    <p className="text-xs text-gray-500">{label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* API Key */}
            <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
              <h2 className="font-semibold text-gray-900 mb-3">Clé API</h2>
              <p className="text-xs text-gray-500 mb-3">
                Utilisez cette clé pour les intégrations POS (webhook achats), l'import catalogue, et l'accès au dashboard.
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs font-mono text-gray-700 truncate">
                  {apiKey}
                </code>
                <button
                  onClick={copyApiKey}
                  className="text-xs bg-indigo-600 text-white px-3 py-2 rounded-lg hover:bg-indigo-700 transition-colors shrink-0"
                >
                  {copied ? '✓ Copié' : 'Copier'}
                </button>
              </div>
            </div>

            {/* QR Code info */}
            <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
              <h2 className="font-semibold text-gray-900 mb-3">QR Code magasin</h2>
              <p className="text-xs text-gray-500 mb-3">
                Affichez ce QR code à l'entrée de votre magasin. Les clients le scannent pour démarrer l'app StyleAI.
              </p>
              <div className="bg-gray-50 rounded-lg p-4 font-mono text-xs text-gray-600 border border-gray-200">
                URL encodée : <span className="text-indigo-600">styleai://store/{store.id}</span>
              </div>
              <p className="text-xs text-gray-400 mt-2">
                Générez un QR code depuis n'importe quel générateur en ligne avec cette URL.
              </p>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
