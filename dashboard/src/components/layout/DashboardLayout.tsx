'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';

const NAV_ITEMS = [
  { href: '/dashboard/overview', label: 'Vue d\'ensemble', icon: '📊' },
  { href: '/dashboard/analytics', label: 'Analytics', icon: '📈' },
  { href: '/dashboard/products', label: 'Catalogue', icon: '👗' },
  { href: '/dashboard/outfits', label: 'Tenues', icon: '✨' },
  { href: '/dashboard/surveys', label: 'Sondages', icon: '💬' },
  { href: '/dashboard/staff', label: 'Équipe', icon: '👥' },
  { href: '/dashboard/settings', label: 'Paramètres', icon: '⚙️' },
];

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [storeName, setStoreName] = useState('');

  useEffect(() => {
    const apiKey = sessionStorage.getItem('styleai_api_key');
    if (!apiKey) { router.push('/login'); return; }
    setStoreName(sessionStorage.getItem('styleai_store_name') ?? '');
  }, [router]);

  const handleLogout = () => {
    sessionStorage.clear();
    router.push('/login');
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-60 bg-white border-r border-gray-100 flex flex-col">
        {/* Brand */}
        <div className="p-5 border-b border-gray-100">
          <div className="text-lg font-bold text-indigo-600">✦ StyleAI</div>
          <div className="text-xs text-gray-500 mt-1 truncate">{storeName}</div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <span className="text-base">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-gray-100">
          <button
            onClick={handleLogout}
            className="w-full text-left px-3 py-2 text-sm text-gray-500 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
          >
            🚪 Se déconnecter
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
