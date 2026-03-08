'use client';

import { useEffect, useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { fetchProducts, deleteProduct, bulkImportProducts, fetchZones } from '@/lib/api';

const CATEGORIES = [
  'ALL', 'TOPS', 'BOTTOMS', 'DRESSES', 'OUTERWEAR',
  'SHOES', 'BAGS', 'ACCESSORIES', 'SPORTSWEAR',
];

export default function ProductsPage() {
  const [apiKey, setApiKey] = useState('');
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    setApiKey(sessionStorage.getItem('styleai_api_key') ?? '');
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ['products', apiKey, page, category, search],
    queryFn: () => fetchProducts(apiKey, {
      page,
      limit: 25,
      category: category !== 'ALL' ? category : undefined,
      q: search || undefined,
    }),
    enabled: !!apiKey,
  });

  const { data: zonesData } = useQuery({
    queryKey: ['zones', apiKey],
    queryFn: () => fetchZones(apiKey),
    enabled: !!apiKey,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteProduct(apiKey, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
  });

  const handleCSVImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setImportResult(null);

    const text = await file.text();
    const lines = text.split('\n').filter(Boolean);
    const headers = lines[0].split(',').map((h) => h.trim().replace(/"/g, ''));

    const products = lines.slice(1).map((line) => {
      const values = line.split(',').map((v) => v.trim().replace(/"/g, ''));
      const obj: Record<string, any> = {};
      headers.forEach((h, i) => { obj[h] = values[i] ?? ''; });

      return {
        sku: obj.sku,
        name: obj.name,
        brand: obj.brand || null,
        category: obj.category,
        price: parseFloat(obj.price) || 0,
        colors: obj.colors ? obj.colors.split('|') : [],
        sizes: obj.sizes ? obj.sizes.split('|') : [],
        barcode: obj.barcode || null,
        tags: obj.tags ? obj.tags.split('|') : [],
      };
    }).filter((p) => p.sku && p.name && p.category && p.price > 0);

    try {
      const result = await bulkImportProducts(apiKey, products);
      setImportResult(`✓ ${result.created} produits importés${result.errors.length > 0 ? ` (${result.errors.length} erreurs)` : ''}`);
      queryClient.invalidateQueries({ queryKey: ['products'] });
    } catch {
      setImportResult('✗ Erreur lors de l\'import');
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const products = data?.products ?? [];
  const total = data?.total ?? 0;
  const pages = data?.pages ?? 1;

  return (
    <DashboardLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Catalogue produits</h1>
            <p className="text-sm text-gray-500 mt-1">{total} articles</p>
          </div>
          <div className="flex items-center gap-3">
            {importResult && (
              <span className="text-sm text-green-700 bg-green-50 px-3 py-1 rounded-lg">{importResult}</span>
            )}
            <input
              ref={fileRef}
              type="file"
              accept=".csv"
              onChange={handleCSVImport}
              className="hidden"
              id="csv-import"
            />
            <label
              htmlFor="csv-import"
              className="cursor-pointer text-sm bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
            >
              {importing ? 'Import...' : '⬆ Import CSV'}
            </label>
          </div>
        </div>

        {/* CSV format hint */}
        <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3">
          <p className="text-xs text-indigo-700 font-medium">Format CSV attendu :</p>
          <code className="text-xs text-indigo-600 font-mono">
            sku,name,brand,category,price,colors,sizes,barcode,tags
            <br />
            TOP-001,"Pull mohair",Zara,TOPS,79.95,navy|cream,XS|S|M|L,3400936000049,casual|autumn
          </code>
        </div>

        {/* Filters */}
        <div className="flex gap-3">
          <input
            type="search"
            placeholder="Rechercher nom, SKU, marque..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="flex-1 px-4 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <select
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white"
          >
            {CATEGORIES.map((c) => <option key={c} value={c}>{c === 'ALL' ? 'Toutes catégories' : c}</option>)}
          </select>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm">
          {isLoading ? (
            <div className="p-12 text-center text-gray-400 text-sm">Chargement...</div>
          ) : products.length === 0 ? (
            <div className="p-12 text-center">
              <div className="text-4xl mb-3">📦</div>
              <p className="text-gray-500 text-sm">Aucun produit trouvé. Importez votre catalogue CSV.</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Produit</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">SKU</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Catégorie</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Zone</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Prix</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Scans</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Statut</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {products.map((p: any) => (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900 truncate max-w-[200px]">{p.name}</div>
                      {p.brand && <div className="text-xs text-gray-400">{p.brand}</div>}
                    </td>
                    <td className="px-4 py-3 text-gray-500 font-mono text-xs">{p.sku}</td>
                    <td className="px-4 py-3">
                      <span className="bg-indigo-50 text-indigo-700 text-xs px-2 py-1 rounded-full font-medium">
                        {p.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{p.zone?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-right font-medium text-gray-900">
                      €{p.price.toFixed(2)}
                      {p.salePrice && (
                        <span className="text-xs text-red-500 ml-1">→ €{p.salePrice.toFixed(2)}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-500">{p._count?.scans ?? 0}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                        p.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-400'
                      }`}>
                        {p.isActive ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => {
                          if (confirm(`Désactiver "${p.name}" ?`)) deleteMutation.mutate(p.id);
                        }}
                        className="text-xs text-red-400 hover:text-red-600 transition-colors"
                      >
                        Désactiver
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">{total} produits au total</p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50"
              >
                ← Précédent
              </button>
              <span className="px-3 py-1.5 text-sm text-gray-500">{page} / {pages}</span>
              <button
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                disabled={page === pages}
                className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50"
              >
                Suivant →
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
