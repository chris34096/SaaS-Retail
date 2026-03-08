'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { fetchStyleInsights } from '@/lib/api';

const COLORS = ['#4F46E5', '#7C3AED', '#EC4899', '#F59E0B', '#10B981', '#3B82F6', '#EF4444', '#8B5CF6'];

const COLOR_HEX: Record<string, string> = {
  navy: '#001F5B', white: '#F9FAFB', black: '#111827', beige: '#D4B896',
  camel: '#C19A6B', grey: '#9CA3AF', red: '#DC2626', green: '#16A34A',
  blue: '#2563EB', pink: '#EC4899', burgundy: '#800020', cream: '#FFFDD0',
  olive: '#6B7F3A', brown: '#92400E',
};

export default function AnalyticsPage() {
  const [apiKey, setApiKey] = useState('');

  useEffect(() => {
    setApiKey(sessionStorage.getItem('styleai_api_key') ?? '');
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ['style-insights', apiKey],
    queryFn: () => fetchStyleInsights(apiKey),
    enabled: !!apiKey,
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full text-gray-400 text-sm">
          Chargement des insights...
        </div>
      </DashboardLayout>
    );
  }

  const topColors = data?.topColors ?? [];
  const personaDistribution = data?.personaDistribution ?? [];
  const priceInsights = data?.priceInsights ?? {};
  const profileCount = data?.profileCount ?? 0;

  const radarData = personaDistribution.slice(0, 8).map((p: any) => ({
    subject: p.persona,
    A: p.pct,
  }));

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Style Insights</h1>
          <p className="text-sm text-gray-500 mt-1">
            Analyse agrégée de {profileCount} profils stylistiques clients
          </p>
        </div>

        {/* Price insights */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-xl p-5 border border-gray-100">
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Budget moyen bas</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">
              {priceInsights.avgLow ? `€${priceInsights.avgLow}` : '—'}
            </p>
          </div>
          <div className="bg-white rounded-xl p-5 border border-gray-100">
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Budget moyen haut</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">
              {priceInsights.avgHigh ? `€${priceInsights.avgHigh}` : '—'}
            </p>
          </div>
        </div>

        {/* Top colors */}
        {topColors.length > 0 && (
          <div className="bg-white rounded-xl p-5 border border-gray-100">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">
              Couleurs préférées de vos clients
            </h2>
            <div className="flex flex-wrap gap-4">
              {topColors.map((c: any, i: number) => (
                <div key={c.color} className="flex flex-col items-center gap-2">
                  <div
                    className="w-14 h-14 rounded-full border-2 border-gray-200 shadow-sm"
                    style={{ backgroundColor: COLOR_HEX[c.color.toLowerCase()] ?? '#E5E7EB' }}
                  />
                  <span className="text-xs font-medium capitalize text-gray-700">{c.color}</span>
                  <span className="text-xs text-gray-400">#{i + 1}</span>
                </div>
              ))}
            </div>

            {/* Color bar chart */}
            <div className="mt-6">
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={topColors.slice(0, 8)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="color" tick={{ fontSize: 11 }} width={60} />
                  <Tooltip />
                  <Bar dataKey="score" radius={[0, 4, 4, 0]} name="Score">
                    {topColors.slice(0, 8).map((c: any, index: number) => (
                      <Cell key={c.color} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Style personas */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {personaDistribution.length > 0 && (
            <div className="bg-white rounded-xl p-5 border border-gray-100">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">Distribution des styles</h2>
              <div className="space-y-3">
                {personaDistribution.map((p: any, i: number) => (
                  <div key={p.persona} className="flex items-center gap-3">
                    <span className="text-xs font-medium text-gray-600 w-28 capitalize truncate">{p.persona}</span>
                    <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${p.pct}%`,
                          backgroundColor: COLORS[i % COLORS.length],
                        }}
                      />
                    </div>
                    <span className="text-xs text-gray-500 w-10 text-right">{p.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Radar chart */}
          {radarData.length > 2 && (
            <div className="bg-white rounded-xl p-5 border border-gray-100">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">Radar style</h2>
              <ResponsiveContainer width="100%" height={240}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#E5E7EB" />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10 }} />
                  <Radar dataKey="A" stroke="#4F46E5" fill="#4F46E5" fillOpacity={0.25} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Empty state */}
        {profileCount === 0 && (
          <div className="bg-white rounded-xl p-12 border border-gray-100 text-center">
            <div className="text-5xl mb-4">🤖</div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Pas encore de données</h3>
            <p className="text-sm text-gray-400">
              Les insights apparaissent dès que vos clients utilisent l'app et accumulent des interactions
            </p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
