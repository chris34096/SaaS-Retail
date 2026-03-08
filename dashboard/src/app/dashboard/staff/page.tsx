'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { fetchStaff } from '@/lib/api';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const ROLE_LABELS: Record<string, string> = {
  OWNER: '👑 Owner',
  MANAGER: '🔑 Manager',
  STAFF: '👤 Staff',
  ANALYST: '📊 Analyste',
};

export default function StaffPage() {
  const [apiKey, setApiKey] = useState('');

  useEffect(() => {
    setApiKey(sessionStorage.getItem('styleai_api_key') ?? '');
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ['staff', apiKey],
    queryFn: () => fetchStaff(apiKey),
    enabled: !!apiKey,
  });

  const staff = data?.staff ?? [];

  return (
    <DashboardLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Équipe</h1>
            <p className="text-sm text-gray-500 mt-1">{staff.length} membres</p>
          </div>
          <button className="text-sm bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 opacity-50 cursor-not-allowed" disabled>
            + Inviter (bientôt)
          </button>
        </div>

        {isLoading ? (
          <div className="text-center text-gray-400 text-sm py-12">Chargement...</div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Membre</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Rôle</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Ajouté le</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {staff.map((member: any) => (
                  <tr key={member.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold text-sm">
                          {(member.firstName?.[0] ?? member.email[0]).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">
                            {member.firstName ? `${member.firstName} ${member.lastName ?? ''}`.trim() : '—'}
                          </div>
                          <div className="text-xs text-gray-400">{member.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{ROLE_LABELS[member.role] ?? member.role}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {format(new Date(member.createdAt), 'd MMM yyyy', { locale: fr })}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                        member.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-400'
                      }`}>
                        {member.isActive ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
