import React, { useMemo } from 'react';
import { getFamiliaBadgeClasses } from './FamiliasModal';

export default function DashboardSummary({
  materials = [],
  familias = [],
  filterCounts = {},
  reqItems = [],
  onNavigateToCatalog,
  onOpenCreateModal,
  onOpenRequisitionModal,
  onOpenAdminTools,
  canCreate = false,
  canEdit = false,
  canAudit = false,
  canComputos = false,
}) {
  const total = materials.length || 0;
  const inStock = filterCounts.inStock || 0;
  const outOfStock = filterCounts.outOfStock || 0;
  const withPhoto = filterCounts.withPhoto || 0;
  const withoutPhoto = filterCounts.withoutPhoto || 0;
  const withDrawing = filterCounts.withDrawing || 0;
  const withoutDrawing = filterCounts.withoutDrawing || 0;
  const withPdf = filterCounts.withPdf || 0;
  const withoutPrice = filterCounts.withoutPrice || 0;
  const withoutSupplier = filterCounts.withoutSupplier || 0;

  const stockPct = total > 0 ? Math.round((inStock / total) * 100) : 0;
  const photoPct = total > 0 ? Math.round((withPhoto / total) * 100) : 0;

  // Distribución por familia ordenada por cantidad de materiales
  const familyBreakdown = useMemo(() => {
    const counts = {};
    for (const m of materials) {
      const cat = m.category || 'Sin Familia';
      counts[cat] = (counts[cat] || 0) + 1;
    }

    const colorMap = {};
    for (const f of familias) {
      if (f?.nombre && f?.color_badge) {
        colorMap[f.nombre] = f.color_badge;
      }
    }

    return Object.entries(counts)
      .map(([nombre, count]) => ({
        nombre,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
        color: colorMap[nombre] || 'servimeta',
      }))
      .sort((a, b) => b.count - a.count);
  }, [materials, familias, total]);

  // Proveedores únicos detectados
  const suppliersCount = useMemo(() => {
    const set = new Set();
    for (const m of materials) {
      if (m.proveedor_nombre && m.proveedor_nombre.trim()) {
        set.add(m.proveedor_nombre.trim());
      }
    }
    return set.size;
  }, [materials]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Encabezado de Resumen */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-extrabold text-zinc-900">
            Resumen Técnico de Inventario
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Estado consolidado del catálogo de materiales eléctricos, cobertura documental y disponibilidad.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canEdit && onOpenAdminTools && (
            <button
              type="button"
              onClick={() => onOpenAdminTools('bulk')}
              className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold transition flex items-center gap-2 cursor-pointer"
            >
              <i className="fa-solid fa-images text-indigo-600" />
              <span>Carga Masiva</span>
            </button>
          )}
          {canAudit && onOpenAdminTools && (
            <button
              type="button"
              onClick={() => onOpenAdminTools('audit')}
              className="px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200/80 text-zinc-800 text-xs font-bold transition flex items-center gap-2 cursor-pointer"
            >
              <i className="fa-solid fa-shield-halved text-servimeta-700" />
              <span>Auditoría</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigateToCatalog({})}
            className="px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200/80 text-zinc-800 text-xs font-bold transition flex items-center gap-2 cursor-pointer"
          >
            <i className="fa-solid fa-table-list text-servimeta-700" />
            <span>Ver Tabla Completa</span>
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="px-3.5 py-2 rounded-xl bg-servimeta-800 hover:bg-servimeta-700 text-white text-xs font-bold transition flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <i className="fa-solid fa-plus" />
              <span>Nuevo Material</span>
            </button>
          )}
        </div>
      </div>

      {/* Tarjetas KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Total Materiales */}
        <button
          type="button"
          onClick={() => onNavigateToCatalog({ status: 'ALL', category: 'ALL' })}
          className="text-left bg-white hover:border-servimeta-300 rounded-2xl border border-zinc-200/80 shadow-card p-5 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">
              Total Materiales
            </span>
            <div className="w-9 h-9 rounded-xl bg-servimeta-50 text-servimeta-800 border border-servimeta-100 flex items-center justify-center group-hover:bg-servimeta-800 group-hover:text-white transition">
              <i className="fa-solid fa-boxes-stacked text-sm" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-2xl font-extrabold text-zinc-900 tabular-nums">
              {total}
            </span>
            <span className="text-[11px] text-zinc-500">
              en {familias.length || familyBreakdown.length} familias
            </span>
          </div>
        </button>

        {/* En Stock */}
        <button
          type="button"
          onClick={() => onNavigateToCatalog({ status: 'IN_STOCK' })}
          className="text-left bg-white hover:border-emerald-300 rounded-2xl border border-zinc-200/80 shadow-card p-5 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">
              Disponibles en Stock
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition">
              <i className="fa-solid fa-circle-check text-sm" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="font-display text-2xl font-extrabold text-zinc-900 tabular-nums">
              {inStock}
            </span>
            <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              {stockPct}%
            </span>
          </div>
          <div className="mt-2.5 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all"
              style={{ width: `${stockPct}%` }}
            />
          </div>
        </button>

        {/* Agotados */}
        <button
          type="button"
          onClick={() => onNavigateToCatalog({ status: 'OUT_OF_STOCK' })}
          className="text-left bg-white hover:border-rose-300 rounded-2xl border border-zinc-200/80 shadow-card p-5 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">
              Materiales Agotados
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 border border-rose-100 flex items-center justify-center group-hover:bg-rose-600 group-hover:text-white transition">
              <i className="fa-solid fa-ban text-sm" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-2xl font-extrabold text-zinc-900 tabular-nums">
              {outOfStock}
            </span>
            <span className="text-[11px] text-rose-600 font-medium">
              Clic para auditar
            </span>
          </div>
        </button>

        {/* Cobertura Técnica */}
        <button
          type="button"
          onClick={() => onNavigateToCatalog({ status: 'WITH_PDF' })}
          className="text-left bg-white hover:border-amber-300 rounded-2xl border border-zinc-200/80 shadow-card p-5 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">
              Cobertura Técnica
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-100 flex items-center justify-center group-hover:bg-amber-500 group-hover:text-white transition">
              <i className="fa-solid fa-file-pdf text-sm" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="font-display text-2xl font-extrabold text-zinc-900 tabular-nums">
              {photoPct}%
            </span>
            <span className="text-[11px] text-zinc-500 font-mono tabular-nums">
              {withPhoto} fotos • {withDrawing} planos • {withPdf} PDFs
            </span>
          </div>
          <div className="mt-2.5 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-servimeta-700 rounded-full transition-all"
              style={{ width: `${photoPct}%` }}
            />
          </div>
        </button>
      </div>

      {/* Distribución por Familias + Accesos de Auditoría */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Familias */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-zinc-200/80 shadow-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-sm font-extrabold text-zinc-900 flex items-center gap-2">
              <i className="fa-solid fa-layer-group text-servimeta-700" />
              <span>Distribución por Familia Eléctrica</span>
            </h3>
            <span className="text-[11px] text-zinc-400">
              Clic para filtrar en catálogo
            </span>
          </div>

          <div className="space-y-3">
            {familyBreakdown.map((fam) => {
              const badgeClasses = getFamiliaBadgeClasses(fam.color);
              return (
                <button
                  key={fam.nombre}
                  type="button"
                  onClick={() =>
                    onNavigateToCatalog({ category: fam.nombre, status: 'ALL' })
                  }
                  className="w-full text-left group cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-xs mb-1">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase truncate max-w-[75%] ${badgeClasses}`}
                    >
                      {fam.nombre}
                    </span>
                    <span className="font-mono font-bold text-zinc-700 group-hover:text-servimeta-800 tabular-nums shrink-0">
                      {fam.count} ítems ({fam.pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-servimeta-700 group-hover:bg-servimeta-600 rounded-full transition-all"
                      style={{ width: `${Math.max(fam.pct, 2)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Panel de Auditoría y Accesos Rápidos */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card p-5 space-y-3">
            <h3 className="font-display text-sm font-extrabold text-zinc-900 flex items-center gap-2">
              <i className="fa-solid fa-clipboard-check text-servimeta-700" />
              <span>Auditoría Rápida</span>
            </h3>

            <button
              type="button"
              onClick={() => onNavigateToCatalog({ status: 'WITHOUT_PHOTO' })}
              className="w-full p-3 rounded-xl bg-amber-50/70 hover:bg-amber-50 border border-amber-200/80 flex items-center justify-between text-xs transition cursor-pointer"
            >
              <span className="flex items-center gap-2.5 font-semibold text-amber-900">
                <i className="fa-solid fa-image text-amber-600" />
                <span>Materiales sin fotografía</span>
              </span>
              <span className="font-mono font-extrabold text-amber-800 bg-white px-2 py-0.5 rounded-md border border-amber-200 tabular-nums">
                {withoutPhoto}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateToCatalog({ status: 'WITHOUT_DRAWING' })}
              className="w-full p-3 rounded-xl bg-indigo-50/70 hover:bg-indigo-50 border border-indigo-200/80 flex items-center justify-between text-xs transition cursor-pointer"
            >
              <span className="flex items-center gap-2.5 font-semibold text-indigo-900">
                <i className="fa-solid fa-compass-drafting text-indigo-600" />
                <span>Sin dibujo técnico / plano</span>
              </span>
              <span className="font-mono font-extrabold text-indigo-800 bg-white px-2 py-0.5 rounded-md border border-indigo-200 tabular-nums">
                {withoutDrawing}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateToCatalog({ status: 'WITHOUT_PRICE' })}
              className="w-full p-3 rounded-xl bg-zinc-50 hover:bg-zinc-100 border border-zinc-200/80 flex items-center justify-between text-xs transition cursor-pointer"
            >
              <span className="flex items-center gap-2.5 font-semibold text-zinc-700">
                <i className="fa-solid fa-dollar-sign text-zinc-500" />
                <span>Sin precio de referencia</span>
              </span>
              <span className="font-mono font-extrabold text-zinc-800 bg-white px-2 py-0.5 rounded-md border border-zinc-200 tabular-nums">
                {withoutPrice}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateToCatalog({ status: 'WITHOUT_SUPPLIER' })}
              className="w-full p-3 rounded-xl bg-zinc-50 hover:bg-zinc-100 border border-zinc-200/80 flex items-center justify-between text-xs transition cursor-pointer"
            >
              <span className="flex items-center gap-2.5 font-semibold text-zinc-700">
                <i className="fa-solid fa-store-slash text-zinc-500" />
                <span>Sin proveedor asignado</span>
              </span>
              <span className="font-mono font-extrabold text-zinc-800 bg-white px-2 py-0.5 rounded-md border border-zinc-200 tabular-nums">
                {withoutSupplier}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateToCatalog({ status: 'OUT_OF_STOCK' })}
              className="w-full p-3 rounded-xl bg-rose-50/70 hover:bg-rose-50 border border-rose-200/80 flex items-center justify-between text-xs transition cursor-pointer"
            >
              <span className="flex items-center gap-2.5 font-semibold text-rose-900">
                <i className="fa-solid fa-triangle-exclamation text-rose-600" />
                <span>Sin stock disponible</span>
              </span>
              <span className="font-mono font-extrabold text-rose-800 bg-white px-2 py-0.5 rounded-md border border-rose-200 tabular-nums">
                {outOfStock}
              </span>
            </button>

            <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200/80 flex items-center justify-between text-xs">
              <span className="flex items-center gap-2.5 font-semibold text-zinc-700">
                <i className="fa-solid fa-truck-field text-servimeta-700" />
                <span>Proveedores registrados</span>
              </span>
              <span className="font-mono font-extrabold text-zinc-900 bg-white px-2 py-0.5 rounded-md border border-zinc-200 tabular-nums">
                {suppliersCount}
              </span>
            </div>
          </div>

          {canComputos && (
            <div className="bg-zinc-950 text-white rounded-2xl border border-zinc-800 shadow-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-servimeta-300">
                  Planilla Activa
                </span>
                <span className="bg-amber-400 text-zinc-950 px-2 py-0.5 rounded-md text-[10px] font-mono font-extrabold tabular-nums">
                  {reqItems.length} ítems
                </span>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Prepara requisiciones técnicas y cómputos métricos listos para exportar o guardar en PostgreSQL.
              </p>
              <button
                type="button"
                onClick={onOpenRequisitionModal}
                className="w-full py-2.5 px-3 rounded-xl bg-servimeta-700 hover:bg-servimeta-600 text-white text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <i className="fa-solid fa-clipboard-list" />
                <span>Abrir Cómputos Métricos</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
