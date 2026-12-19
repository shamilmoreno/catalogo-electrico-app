import React from 'react';

const DEFAULT_FAMILIAS = [
  'AISLADORES / Insulators',
  'BARRAS Y PLETINAS / Busbars and Flat Bars',
  'CINTAS / Tapes',
  'CONECTORES / Connectors & Lugs',
  'CONTACTORES / Contactors',
  'CORTACORRIENTES / Dropout Fuse Cutouts',
  'EQUIPOS / Equipment & Tools',
  'FERRETERIA / Hardware & Fasteners',
  'FUSIBLES / Fuses',
  'HERRAJES / Poleline Hardware & Fittings',
  'HERRAMIENTAS / Tools & Come-Along Clamps',
  'INTERRUPTORES / Circuit Breakers & Switches',
  'LUMINARIAS / Luminaires & Streetlights',
  'PARARAYOS / Surge Arresters',
  'POSTES / Poles',
  'PREMOLDEADOS / Pre-molded Cable Accessories',
  'SECCIONADORES / Disconnect Switches',
];

export default function SearchAndFilters({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  statusFilter = 'ALL',
  onStatusFilterChange,
  sortBy = 'id_asc',
  onSortChange,
  viewMode = 'grid',
  onViewModeChange,
  itemsPerPage,
  onLimitChange,
  totalItemsCount = 0,
  filterCounts = {},
  familias = [],
  onOpenFamiliasModal,
}) {
  const familyOptions =
    familias && familias.length > 0
      ? familias.map((f) => (typeof f === 'string' ? { nombre: f } : f))
      : DEFAULT_FAMILIAS.map((nombre) => ({ nombre }));

  const STATUS_PILLS = [
    { id: 'ALL', label: 'Todos', count: totalItemsCount, icon: 'fa-border-all' },
    { id: 'IN_STOCK', label: 'En Stock', count: filterCounts.inStock, icon: 'fa-circle-check text-emerald-600' },
    { id: 'OUT_OF_STOCK', label: 'Agotados', count: filterCounts.outOfStock, icon: 'fa-ban text-rose-600' },
    { id: 'WITH_PHOTO', label: 'Con Foto', count: filterCounts.withPhoto, icon: 'fa-camera text-servimeta-700' },
    { id: 'WITHOUT_PHOTO', label: 'Sin Foto', count: filterCounts.withoutPhoto, icon: 'fa-image text-amber-600' },
    { id: 'WITH_DRAWING', label: 'Con Plano', count: filterCounts.withDrawing, icon: 'fa-compass-drafting text-indigo-600' },
    { id: 'WITHOUT_DRAWING', label: 'Sin Plano', count: filterCounts.withoutDrawing, icon: 'fa-ruler-combined text-zinc-500' },
    { id: 'WITH_PDF', label: 'Con Ficha PDF', count: filterCounts.withPdf, icon: 'fa-file-pdf text-rose-600' },
  ];

  const hasActiveFilters =
    Boolean(searchQuery) || selectedCategory !== 'ALL' || statusFilter !== 'ALL';

  return (
    <div className="bg-white p-3.5 sm:p-4 rounded-2xl shadow-card border border-zinc-200/80 mb-5 space-y-3 no-print">
      {/* Fila Técnica: Familia + Orden + Límite + Toggle Grid/Tabla */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        {/* Filtro por Familia + Botón rápido para CRUD de Familias */}
        <div className="flex items-center gap-1.5 flex-1 min-w-0 lg:max-w-md">
          <div className="relative flex-grow min-w-0">
            <i className="fa-solid fa-layer-group absolute left-3 top-1/2 -translate-y-1/2 text-servimeta-700 text-xs pointer-events-none" />
            <select
              value={selectedCategory}
              onChange={(e) => onCategoryChange(e.target.value)}
              aria-label="Filtrar por familia de material"
              className="w-full pl-8 pr-7 py-2 bg-zinc-50/80 hover:bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs text-zinc-800 focus:outline-none focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 appearance-none cursor-pointer font-semibold truncate transition"
            >
              <option value="ALL">Todas las Familias ({totalItemsCount})</option>
              {familyOptions.map((fam) => (
                <option key={fam.nombre} value={fam.nombre}>
                  {fam.codigo ? `[${fam.codigo}] ` : ''}
                  {fam.nombre}
                  {fam.total_materiales != null ? ` (${fam.total_materiales})` : ''}
                </option>
              ))}
            </select>
            <i className="fa-solid fa-chevron-down absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 text-[10px] pointer-events-none" />
          </div>

          {onOpenFamiliasModal && (
            <button
              type="button"
              onClick={onOpenFamiliasModal}
              className="px-2.5 py-2 bg-zinc-100 hover:bg-servimeta-800 text-zinc-700 hover:text-white border border-zinc-200 hover:border-servimeta-800 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shrink-0 cursor-pointer"
              title="Gestionar Familias (Crear, Editar o Eliminar)"
            >
              <i className="fa-solid fa-sliders text-xs" />
              <span className="hidden sm:inline">Familias</span>
            </button>
          )}
        </div>

        {/* Selector de Orden + Límite + Toggle Grid/Tabla */}
        <div className="flex flex-wrap items-center gap-2 justify-between sm:justify-end">
          {/* Ordenamiento */}
          {onSortChange && (
            <div className="relative flex-grow sm:flex-grow-0 min-w-[145px]">
              <i className="fa-solid fa-arrow-up-wide-short absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-[11px] pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value)}
                aria-label="Ordenar materiales"
                className="w-full pl-8 pr-7 py-2 bg-zinc-50/80 hover:bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs text-zinc-700 focus:outline-none focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 appearance-none cursor-pointer font-semibold transition"
              >
                <option value="id_asc">Código #ID</option>
                <option value="code_asc">Código Interno</option>
                <option value="sap_asc">Código SAP</option>
                <option value="title_asc">Nombre A–Z</option>
                <option value="price_asc">Precio menor</option>
                <option value="price_desc">Precio mayor</option>
                <option value="stock_first">En stock primero</option>
              </select>
              <i className="fa-solid fa-chevron-down absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 text-[10px] pointer-events-none" />
            </div>
          )}

          {/* Límite por página */}
          <div className="relative shrink-0">
            <select
              value={itemsPerPage}
              onChange={(e) => onLimitChange(e.target.value)}
              aria-label="Cantidad por página"
              className="pl-3 pr-7 py-2 bg-zinc-50/80 hover:bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs text-zinc-700 focus:outline-none focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 appearance-none cursor-pointer font-semibold transition tabular-nums"
            >
              <option value="24">24 / pág.</option>
              <option value="48">48 / pág.</option>
              <option value="100">100 / pág.</option>
              <option value="ALL">Todos ({totalItemsCount})</option>
            </select>
            <i className="fa-solid fa-chevron-down absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 text-[10px] pointer-events-none" />
          </div>

          {/* Toggle Vista Cuadrícula / Tabla Técnica */}
          {onViewModeChange && (
            <div
              className="flex items-center bg-zinc-100 p-1 rounded-xl border border-zinc-200/80 shrink-0"
              role="group"
              aria-label="Cambiar modo de vista"
            >
              <button
                type="button"
                onClick={() => onViewModeChange('grid')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'grid'
                    ? 'bg-white text-servimeta-800 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
                title="Vista en Tarjetas (Cuadrícula)"
              >
                <i className="fa-solid fa-grip" />
                <span className="hidden xl:inline text-[11px]">Tarjetas</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('table')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'table'
                    ? 'bg-white text-servimeta-800 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
                title="Vista en Lista Técnica (Tabla)"
              >
                <i className="fa-solid fa-table-list" />
                <span className="hidden xl:inline text-[11px]">Tabla</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filtros rápidos de estado y auditoría + chip de búsqueda activa */}
      {onStatusFilterChange && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-zinc-100">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 max-w-full">
            {STATUS_PILLS.map((pill) => {
              const active = statusFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => onStatusFilterChange(pill.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                    active
                      ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                      : 'bg-zinc-50/80 hover:bg-zinc-100 text-zinc-600 border-zinc-200/80 hover:border-zinc-300'
                  }`}
                >
                  <i
                    className={`fa-solid ${pill.icon} ${
                      active ? '!text-servimeta-300' : ''
                    } text-[11px]`}
                  />
                  <span>{pill.label}</span>
                  {pill.count != null && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold tabular-nums ${
                        active
                          ? 'bg-white/15 text-white'
                          : 'bg-zinc-200/70 text-zinc-700'
                      }`}
                    >
                      {pill.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {searchQuery && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 border border-zinc-200 text-xs text-zinc-700 max-w-[200px]">
                <i className="fa-solid fa-magnifying-glass text-[10px] text-servimeta-700 shrink-0" />
                <span className="truncate font-medium">"{searchQuery}"</span>
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="text-zinc-400 hover:text-zinc-800 cursor-pointer shrink-0"
                  aria-label="Quitar búsqueda"
                >
                  <i className="fa-solid fa-xmark text-[10px]" />
                </button>
              </span>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onCategoryChange('ALL');
                  onStatusFilterChange('ALL');
                }}
                className="px-2.5 py-1 rounded-lg bg-servimeta-50 hover:bg-servimeta-100 text-servimeta-800 border border-servimeta-200/80 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition shrink-0"
              >
                <i className="fa-solid fa-rotate-left text-[10px]" />
                <span>Restablecer</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
