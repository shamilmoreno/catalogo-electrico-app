import React from 'react';

export default function MobileBottomNav({
  activeView = 'catalog',
  onSelectCatalog,
  onTriggerSearch,
  onOpenCreateModal,
  onOpenRequisitionModal,
  onOpenFamiliasModal,
  onOpenDrawer,
  canCreate = false,
  canComputos = false,
  reqCount = 0,
}) {
  return (
    <nav
      aria-label="Navegación rápida móvil"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-zinc-200/90 shadow-[0_-4px_20px_-4px_rgba(15,23,42,0.08)] px-2 py-1.5 no-print"
    >
      <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
        {/* 1. Catálogo */}
        <button
          type="button"
          onClick={onSelectCatalog}
          className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
            activeView === 'catalog'
              ? 'text-servimeta-800 bg-servimeta-50/90'
              : 'text-zinc-500 hover:text-zinc-900'
          }`}
        >
          <i className="fa-solid fa-boxes-stacked text-sm mb-0.5" />
          <span>Catálogo</span>
        </button>

        {/* 2. Buscar */}
        <button
          type="button"
          onClick={onTriggerSearch}
          className="flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold text-zinc-500 hover:text-servimeta-800 hover:bg-zinc-100/80 transition cursor-pointer"
        >
          <i className="fa-solid fa-magnifying-glass text-sm mb-0.5" />
          <span>Buscar</span>
        </button>

        {/* 3. + Agregar (o Cómputos / Familias si es perfil solo lectura) */}
        {canCreate ? (
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold text-white bg-servimeta-800 hover:bg-servimeta-700 shadow-sm transition cursor-pointer"
          >
            <i className="fa-solid fa-plus text-sm mb-0.5" />
            <span>Agregar</span>
          </button>
        ) : canComputos ? (
          <button
            type="button"
            onClick={onOpenRequisitionModal}
            className="relative flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold text-zinc-600 hover:text-servimeta-800 hover:bg-zinc-100/80 transition cursor-pointer"
          >
            <i className="fa-solid fa-clipboard-list text-sm mb-0.5" />
            <span>Cómputos</span>
            {reqCount > 0 && (
              <span className="absolute top-1 right-4 px-1 min-w-[16px] h-4 rounded-full bg-amber-400 text-zinc-950 text-[9px] font-mono font-extrabold flex items-center justify-center">
                {reqCount}
              </span>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenFamiliasModal}
            className="flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold text-zinc-600 hover:text-servimeta-800 hover:bg-zinc-100/80 transition cursor-pointer"
          >
            <i className="fa-solid fa-layer-group text-sm mb-0.5" />
            <span>Familias</span>
          </button>
        )}

        {/* 4. Menú (Drawer) */}
        <button
          type="button"
          onClick={onOpenDrawer}
          className="flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100/80 transition cursor-pointer"
        >
          <i className="fa-solid fa-bars text-sm mb-0.5" />
          <span>Menú</span>
        </button>
      </div>
    </nav>
  );
}
