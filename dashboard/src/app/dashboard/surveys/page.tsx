'use client';

import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { fetchSurveys, createSurvey } from '@/lib/api';

const TRIGGER_LABELS: Record<string, string> = {
  AFTER_SCAN_NO_PURCHASE: 'Après scan sans achat',
  AFTER_OUTFIT_VIEW: 'Après consultation de tenue',
  AFTER_SAVE_NO_PURCHASE: 'Après sauvegarde sans achat',
  PERIODIC: 'Périodique',
};

export default function SurveysPage() {
  const [apiKey, setApiKey] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    trigger: 'AFTER_SCAN_NO_PURCHASE',
    question: '',
    options: [
      { id: 'price', label: 'Prix trop élevé', emoji: '💸' },
      { id: 'size', label: 'Pas ma taille', emoji: '📏' },
      { id: 'style', label: 'Style inadapté', emoji: '🎨' },
      { id: 'found_better', label: "Trouvé mieux ailleurs", emoji: '👀' },
    ],
  });

  const queryClient = useQueryClient();

  useEffect(() => {
    setApiKey(sessionStorage.getItem('styleai_api_key') ?? '');
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ['surveys', apiKey],
    queryFn: () => fetchSurveys(apiKey),
    enabled: !!apiKey,
  });

  const createMutation = useMutation({
    mutationFn: () => createSurvey(apiKey, form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['surveys'] });
      setShowForm(false);
    },
  });

  const surveys = data?.surveys ?? [];

  return (
    <DashboardLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Micro-sondages</h1>
            <p className="text-sm text-gray-500 mt-1">
              Collectez les raisons d'abandon pour optimiser vos ventes
            </p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="text-sm bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
          >
            + Nouveau sondage
          </button>
        </div>

        {/* Create form */}
        {showForm && (
          <div className="bg-white rounded-xl border border-gray-100 p-5 space-y-4 shadow-sm">
            <h2 className="font-semibold text-gray-900">Créer un sondage</h2>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Déclencheur</label>
              <select
                value={form.trigger}
                onChange={(e) => setForm({ ...form, trigger: e.target.value })}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white"
              >
                {Object.entries(TRIGGER_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Question</label>
              <input
                type="text"
                value={form.question}
                onChange={(e) => setForm({ ...form, question: e.target.value })}
                placeholder="Qu'est-ce qui vous a fait hésiter ?"
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => createMutation.mutate()}
                disabled={!form.question || createMutation.isPending}
                className="text-sm bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                {createMutation.isPending ? 'Création...' : 'Créer'}
              </button>
              <button
                onClick={() => setShowForm(false)}
                className="text-sm text-gray-500 px-4 py-2 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
            </div>
          </div>
        )}

        {/* Survey list */}
        {isLoading ? (
          <div className="text-center text-gray-400 text-sm py-12">Chargement...</div>
        ) : surveys.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <div className="text-4xl mb-3">💬</div>
            <p className="text-gray-500 text-sm">Aucun sondage créé. Créez votre premier micro-sondage.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {surveys.map((survey: any) => (
              <div key={survey.id} className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                        survey.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-400'
                      }`}>
                        {survey.isActive ? '● Actif' : '○ Inactif'}
                      </span>
                      <span className="text-xs text-gray-400">
                        {TRIGGER_LABELS[survey.trigger] ?? survey.trigger}
                      </span>
                    </div>
                    <p className="font-medium text-gray-900">{survey.question}</p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {(survey.options as any[]).map((opt) => (
                        <span key={opt.id} className="text-xs bg-gray-50 border border-gray-100 px-2 py-1 rounded-lg text-gray-600">
                          {opt.emoji} {opt.label}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="text-right ml-4">
                    <p className="text-2xl font-bold text-gray-900">{survey._count?.responses ?? 0}</p>
                    <p className="text-xs text-gray-400">réponses</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
