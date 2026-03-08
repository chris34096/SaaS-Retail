'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { fetchDashboard, generateSnapshot } from '@/lib/api';
import { format, subDays } from 'date-fns';
import { fr } from 'date-fns/locale';

const ABANDON_COLORS = ['#4F46E5', '#7C3AED', '#EC4899', '#F59E0B'];

function StatCard({
  label, value, sub, emoji, trend,
}: {
  label: string;
  value: string | number;
  sub?: string;
  emoji: string;
  trend?: number;
}) {
  return (
    <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
        </div>
        <span className="text-2xl">{emoji}</span>
      </div>
      {trend !== undefined && (
        <div className={`text-xs font-medium mt-3 ${trend >= 0 ? 'text-green-600' : 'text-red-500'}`}>
          {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}% vs mois précédent
        </div>
      )}
    </div>
  );
}

export default function OverviewPage() {
  const [apiKey, setApiKey] = useState('');
  const [period, setPeriod] = useState(30);

  useEffect(() => {
    setApiKey(sessionStorage.getItem('styleai_api_key') ?? '');
  }, []);

  const from = format(subDays(new Date(), period), 'yyyy-MM-dd');
  const to = format(new Date(), 'yyyy-MM-dd');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['dashboard', apiKey, from, to],
    queryFn: () => fetchDashboard(apiKey, from, to),
    enabled: !!apiKey,
  });

  const handleGenerateSnapshot = async () => {
    await generateSnapshot(apiKey);
    refetch();
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-gray-400 text-sm">Chargement des données...</div>
        </div>
      </DashboardLayout>
    );
  }

  const totals = data?.totals ?? {};
  const timeline = data?.timeline ?? [];
  const abandonReasons = data?.abandonReasons ?? {};

  const abandonPieData = Object.entries(abandonReasons).map(([name, value]) => ({
    name: {
      price: '💸 Prix',
      size: '📏 Taille',
      style: '🎨 Style',
      found_better: '👀 Concurrent',
    }[name] ?? name,
    value,
  }));

  const timelineChart = timeline.map((snap: any) => ({
    date: format(new Date(snap.date), 'd MMM', { locale: fr }),
    scans: snap.metrics?.totalScans ?? 0,
    visiteurs: snap.metrics?.uniqueVisitors ?? 0,
    achats: snap.metrics?.totalPurchases ?? 0,
    tenues: snap.metrics?.outfitsGenerated ?? 0,
  }));

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Vue d'ensemble</h1>
            <p className="text-sm text-gray-500 mt-1">
              {format(subDays(new Date(), period), 'd MMM', { locale: fr })} –{' '}
              {format(new Date(), 'd MMM yyyy', { locale: fr })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={period}
              onChange={(e) => setPeriod(Number(e.target.value))}
              className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white"
            >
              <option value={7}>7 jours</option>
              <option value={30}>30 jours</option>
              <option value={90}>90 jours</option>
            </select>
            <button
              onClick={handleGenerateSnapshot}
              className="text-sm bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              ↻ Actualiser
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Scans totaux" value={totals.totalScans ?? 0} emoji="📷" />
          <StatCard label="Visiteurs uniques" value={totals.uniqueVisitors ?? 0} emoji="👤" />
          <StatCard
            label="Taux de conversion"
            value={`${((data?.conversionRate ?? 0) * 100).toFixed(1)}%`}
            emoji="🎯"
          />
          <StatCard
            label="Chiffre d'affaires"
            value={`€${(totals.totalRevenue ?? 0).toFixed(0)}`}
            emoji="💶"
          />
          <StatCard
            label="Tenues générées"
            value={totals.outfitsGenerated ?? 0}
            emoji="✨"
          />
          <StatCard
            label="Engagement tenues"
            value={`${((data?.outfitEngagementRate ?? 0) * 100).toFixed(0)}%`}
            sub="tenues / scans"
            emoji="❤️"
          />
          <StatCard label="Achats" value={totals.totalPurchases ?? 0} emoji="🛍️" />
          <StatCard
            label="Panier moyen"
            value={totals.totalPurchases > 0
              ? `€${(totals.totalRevenue / totals.totalPurchases).toFixed(0)}`
              : '—'}
            emoji="🧺"
          />
        </div>

        {/* Timeline chart */}
        {timelineChart.length > 0 && (
          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Activité dans le temps</h2>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={timelineChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="scans" stroke="#4F46E5" fill="#EEF2FF" name="Scans" />
                <Area type="monotone" dataKey="visiteurs" stroke="#7C3AED" fill="#F5F3FF" name="Visiteurs" />
                <Area type="monotone" dataKey="tenues" stroke="#EC4899" fill="#FDF2F8" name="Tenues" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Bottom row: abandon reasons + bar chart */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Abandon reasons pie */}
          {abandonPieData.length > 0 && (
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">
                Raisons d'abandon
                <span className="text-xs text-gray-400 font-normal ml-2">
                  (données micro-sondages)
                </span>
              </h2>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={abandonPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                  >
                    {abandonPieData.map((_entry, index) => (
                      <Cell key={index} fill={ABANDON_COLORS[index % ABANDON_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Daily purchases bar */}
          {timelineChart.length > 0 && (
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">Achats quotidiens</h2>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={timelineChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="achats" fill="#4F46E5" radius={[4, 4, 0, 0]} name="Achats" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
