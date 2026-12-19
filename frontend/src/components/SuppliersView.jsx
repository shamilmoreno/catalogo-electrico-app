import React, { useMemo, useState } from 'react';
import { safeExternalUrl } from '../utils/api';

export default function SuppliersView({
  materials = [],
  onFilterBySupplier,
}) {
  const [localSearch, setLocalSearch] = useState('');

  const suppliers = useMemo(() => {
    const map = new Map();
    for (const m of materials) {
      const name = m.proveedor_nombre?.trim();
      if (!name) continue;
      if (!map.has(name)) {
        map.set(name, {
          nombre: name,
          contacto: m.proveedor_contacto || '',
          url: m.proveedor_url || '',
          total: 0,
          inStock: 0,
          categories: new Set(),
        });
      }
      const entry = map.get(name);
      entry.total += 1;
      if (m.en_stock !== false) entry.inStock += 1;
      if (m.category) entry.categories.add(m.category);
      if (!entry.contacto && m.proveedor_contacto) {
        entry.contacto = m.proveedor_contacto;
      }
      if (!entry.url && m.proveedor_url) {
        entry.url = m.proveedor_url;
      }
    }

    return Array.from(map.values())
      .map((s) => ({
        ...s,
        categories: Array.from(s.categories),
      }))
      .sort((a, b) => b.total - a.total);
  }, [materials]);

  const filteredSuppliers = useMemo(() => {
    const q = localSearch.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(
      (s) =>
        s.nombre.toLowerCase().includes(q) ||
        s.contacto.toLowerCase().includes(q) ||
        s.categories.some((c) => c.toLowerCase().includes(q))
    );
  }, [suppliers, localSearch]);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-extrabold text-zinc-900">
            Directorio de Proveedores
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            {suppliers.length} proveedores asociados a los materiales registrados en el catálogo.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-xs pointer-events-none" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Filtrar proveedor o familia..."
            className="w-full pl-8 pr-8 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 transition"
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => setLocalSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
            >
              <i className="fa-solid fa-xmark text-xs" />
            </button>
          )}
        </div>
      </div>

      {filteredSuppliers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto mb-3">
            <i className="fa-solid fa-truck-field text-xl" />
          </div>
          <h3 className="font-display text-base font-bold text-zinc-900">
            Sin proveedores para mostrar
          </h3>
          <p className="text-xs text-zinc-500 mt-1">
            No se encontraron proveedores que coincidan con tu filtro.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-zinc-200/85 shadow-card overflow-hidden">
          <div className="overflow-x-auto w-full">
            <table className="w-full min-w-[720px] text-left border-collapse">
              <thead>
                <tr className="bg-zinc-50/90 border-b border-zinc-200/80 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-4">Proveedor</th>
                  <th className="py-3 px-3">Familias Suministradas</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">
                    Materiales
                  </th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">
                    En Stock
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-xs">
                {filteredSuppliers.map((sup) => (
                  <tr
                    key={sup.nombre}
                    className="hover:bg-zinc-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-4 align-top">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/70 flex items-center justify-center shrink-0">
                          <i className="fa-solid fa-store text-xs" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-zinc-900">
                            {sup.nombre}
                          </div>
                          {sup.contacto && (
                            <p className="text-[11px] text-zinc-500 mt-0.5">
                              {sup.contacto}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 align-middle">
                      <div className="flex flex-wrap gap-1 max-w-md">
                        {sup.categories.slice(0, 3).map((cat) => (
                          <span
                            key={cat}
                            className="inline-block px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700 border border-zinc-200/80 text-[10px] font-semibold"
                          >
                            {cat}
                          </span>
                        ))}
                        {sup.categories.length > 3 && (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-servimeta-50 text-servimeta-800 text-[10px] font-bold">
                            +{sup.categories.length - 3}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-center align-middle whitespace-nowrap">
                      <span className="font-mono font-bold text-zinc-800 bg-zinc-100 px-2.5 py-1 rounded-lg tabular-nums">
                        {sup.total}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-center align-middle whitespace-nowrap">
                      <span className="font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2.5 py-1 rounded-lg tabular-nums">
                        {sup.inStock}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right align-middle whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {safeExternalUrl(sup.url) && (
                          <a
                            href={safeExternalUrl(sup.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-[11px] font-semibold transition inline-flex items-center gap-1"
                            title="Abrir sitio web del proveedor"
                          >
                            <i className="fa-solid fa-arrow-up-right-from-square text-[10px]" />
                            <span>Web</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onFilterBySupplier(sup.nombre)}
                          className="px-3 py-1.5 rounded-lg bg-servimeta-50 hover:bg-servimeta-800 text-servimeta-800 hover:text-white border border-servimeta-200 text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <i className="fa-solid fa-filter text-[10px]" />
                          <span>Ver materiales</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
