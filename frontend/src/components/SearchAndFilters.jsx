import React from 'react';

const DEFAULT_FAMILIAS = [
  'Abrazaderas',
  'Aisladores y Accesorios',
  'Anclas, Guayas, Flejes y Herrajes de Línea',
  'Cables, Conductores y Cintas',
  'Conectores y Terminales',
  'Fusibles, Seccionadores y Protección',
  'Postes, Crucetas, Estructuras y Soportes',
  'Sistemas de Puesta a Tierra y Equipos',
  'Tapas, Tanquillas y Cajas',
  'Tornillería y Fijación',
  'Tubos, Conduits y Ductos',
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
  totalItemsCount = 613,
  filterCounts = {},
  familias = [],
  onOpenFamiliasModal,
  searchInputRef,
}) {
  const familyOptions =
    familias && familias.length > 0
      ? familias.map((f) => (typeof f === 'string' ? { nombre: f } : f))
      : DEFAULT_FAMILIAS.map((nombre) => ({ nombre }));

  const STATUS_PILLS = [
    { id: 'ALL', label: 'Todos', count: totalItemsCount, dot: 'bg-zinc-400', icon: 'fa-border-all' },
    { id: 'IN_STOCK', label: 'En Stock', count: filterCounts.inStock, dot: 'bg-emerald-500', icon: 'fa-circle-check text-emerald-600' },
    { id: 'OUT_OF_STOCK', label: 'Agotados', count: filterCounts.outOfStock, dot: 'bg-rose-500', icon: 'fa-ban text-rose-600' },
    { id: 'WITH_PHOTO', label: 'Con Foto', count: filterCounts.withPhoto, dot: 'bg-servimeta-600', icon: 'fa-camera text-servimeta-700' },
    { id: 'WITHOUT_PHOTO', label: 'Sin Foto', count: filterCounts.withoutPhoto, dot: 'bg-amber-500', icon: 'fa-image text-amber-600' },
    { id: 'WITH_PDF', label: 'Con Ficha PDF', count: filterCounts.withPdf, dot: 'bg-rose-600', icon: 'fa-file-pdf text-rose-600' },
  ];

  const hasActiveFilters =
    Boolean(searchQuery) || selectedCategory !== 'ALL' || statusFilter !== 'ALL';

  return (
    <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-card border border-zinc-200/80 mb-6 space-y-3.5 no-print">
      {/* Fila Principal: Búsqueda + Familia + Orden + Vista + Límite */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
        {/* Buscador por texto con indicador de atajo "/" */}
        <div className="md:col-span-12 lg:col-span-5 relative group">
          <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-servimeta-700 text-xs transition-colors"></i>
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar material, código, calibre o proveedor..."
            className="w-full pl-9 pr-14 py-2.5 bg-zinc-50/80 hover:bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 transition-all"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 p-1 rounded-md hover:bg-zinc-200/60 cursor-pointer transition"
              title="Limpiar búsqueda"
            >
              <i className="fa-solid fa-xmark text-xs"></i>
            </button>
          ) : (
            <kbd
              className="hidden sm:inline-flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-zinc-400 bg-white border border-zinc-200 rounded-md shadow-2xs pointer-events-none"
              title="Presiona / para buscar rápido"
            >
              /
            </kbd>
          )}
        </div>

        {/* Filtro por Familia + Botón rápido para CRUD de Familias */}
        <div className="md:col-span-6 lg:col-span-3 flex items-center gap-1.5">
          <div className="relative flex-grow min-w-0">
            <i className="fa-solid fa-layer-group absolute left-3 top-1/2 -translate-y-1/2 text-servimeta-700 text-xs pointer-events-none"></i>
            <select
              value={selectedCategory}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="w-full pl-8 pr-7 py-2.5 bg-zinc-50/80 hover:bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs text-zinc-800 focus:outline-none focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 appearance-none cursor-pointer font-semibold truncate transition"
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
            <i className="fa-solid fa-chevron-down absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 text-[10px] pointer-events-none"></i>
          </div>

          {onOpenFamiliasModal && (
            <button
              type="button"
              onClick={onOpenFamiliasModal}
              className="px-2.5 py-2.5 bg-zinc-100 hover:bg-servimeta-800 text-zinc-700 hover:text-white border border-zinc-200 hover:border-servimeta-800 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shrink-0 cursor-pointer"
              title="Gestionar Familias (Crear, Editar o Eliminar)"
            >
              <i className="fa-solid fa-sliders text-xs"></i>
            </button>
          )}
        </div>

        {/* Selector de Orden + Límite + Toggle Grid/Tabla */}
        <div className="md:col-span-6 lg:col-span-4 flex items-center gap-2 justify-between sm:justify-end">
          {/* Ordenamiento */}
          {onSortChange && (
            <div className="relative flex-grow sm:flex-grow-0 min-w-[130px]">
              <i className="fa-solid fa-arrow-up-wide-short absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-[11px] pointer-events-none"></i>
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value)}
                aria-label="Ordenar materiales"
                className="w-full pl-8 pr-7 py-2.5 bg-zinc-50/80 hover:bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs text-zinc-700 focus:outline-none focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 appearance-none cursor-pointer font-semibold transition"
              >
                <option value="id_asc">Código #ID</option>
                <option value="title_asc">Nombre A–Z</option>
                <option value="price_asc">Precio menor</option>
                <option value="price_desc">Precio mayor</option>
                <option value="stock_first">En stock primero</option>
              </select>
              <i className="fa-solid fa-chevron-down absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 text-[10px] pointer-events-none"></i>
            </div>
          )}

          {/* Límite por página */}
          <div className="relative shrink-0">
            <select
              value={itemsPerPage}
              onChange={(e) => onLimitChange(e.target.value)}
              aria-label="Cantidad por página"
              className="pl-3 pr-7 py-2.5 bg-zinc-50/80 hover:bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs text-zinc-700 focus:outline-none focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 appearance-none cursor-pointer font-semibold transition tabular-nums"
            >
              <option value="24">24 / pág.</option>
              <option value="48">48 / pág.</option>
              <option value="100">100 / pág.</option>
              <option value="ALL">Todos ({totalItemsCount})</option>
            </select>
            <i className="fa-solid fa-chevron-down absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 text-[10px] pointer-events-none"></i>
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
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1 ${
                  viewMode === 'grid'
                    ? 'bg-white text-servimeta-800 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
                title="Vista en Tarjetas (Cuadrícula)"
              >
                <i className="fa-solid fa-grip"></i>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('table')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1 ${
                  viewMode === 'table'
                    ? 'bg-white text-servimeta-800 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
                title="Vista en Lista Técnica (Tabla)"
              >
                <i className="fa-solid fa-list"></i>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filtros rápidos de estado y auditoría */}
      {onStatusFilterChange && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-zinc-100">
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
                  ></i>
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
              <i className="fa-solid fa-rotate-left text-[10px]"></i>
              <span>Restablecer</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
