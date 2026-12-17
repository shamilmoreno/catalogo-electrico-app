import React, { useState, useRef, useEffect } from 'react';

const VIEW_TITLES = {
  catalog: 'Catálogo de Materiales',
  dashboard: 'Resumen Técnico',
  proveedores: 'Proveedores',
};

export default function TopBar({
  activeView = 'catalog',
  sidebarCollapsed = false,
  onToggleSidebar,
  onOpenMobileDrawer,
  searchQuery = '',
  onSearchChange,
  searchInputRef,
  mobileSearchOpen = false,
  onToggleMobileSearch,
  totalCount = 0,
  familiasCount = 0,
  reqCount = 0,
  currentUser,
  onLogout,
  onOpenUsersModal,
  onOpenFamiliasModal,
  onOpenCreateModal,
  onOpenRequisitionModal,
  onPrintCatalog,
}) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handlePrint = () => {
    if (!currentUser?.puede_exportar) {
      alert('Tu perfil de usuario no tiene permisos para descargar o imprimir el catálogo.');
      return;
    }
    setUserMenuOpen(false);
    if (onPrintCatalog) {
      onPrintCatalog();
    } else {
      window.print();
    }
  };

  const initials = (currentUser?.nombre_completo || currentUser?.username || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-zinc-200/90 shadow-2xs no-print">
      {/* Acento superior de marca Servimeta */}
      <div className="h-[2px] bg-gradient-to-r from-servimeta-900 via-servimeta-600 to-servimeta-400" />

      <div className="px-3 sm:px-5 lg:px-6">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2.5 sm:gap-4">
          {/* ZONA IZQUIERDA: Toggle Sidebar + Hamburguesa Móvil + Título de Vista */}
          <div className="flex items-center gap-2.5 min-w-0 shrink-0">
            {/* Hamburguesa en móvil (< md) */}
            <button
              type="button"
              onClick={onOpenMobileDrawer}
              className="md:hidden w-9 h-9 rounded-xl bg-zinc-100 hover:bg-zinc-200/80 text-zinc-700 border border-zinc-200/80 flex items-center justify-center cursor-pointer transition shrink-0"
              aria-label="Abrir menú de navegación"
              title="Menú"
            >
              <i className="fa-solid fa-bars text-sm" />
            </button>

            {/* Toggle colapsar/expandir sidebar en Tablet/Escritorio (md+) */}
            <button
              type="button"
              onClick={onToggleSidebar}
              className="hidden md:inline-flex w-9 h-9 rounded-xl bg-zinc-100/90 hover:bg-servimeta-50 text-zinc-600 hover:text-servimeta-800 border border-zinc-200/80 hover:border-servimeta-200 items-center justify-center cursor-pointer transition shrink-0"
              aria-label={
                sidebarCollapsed
                  ? 'Expandir barra lateral'
                  : 'Colapsar barra lateral'
              }
              title={
                sidebarCollapsed
                  ? 'Expandir barra lateral'
                  : 'Colapsar barra lateral'
              }
            >
              <i
                className={`fa-solid ${
                  sidebarCollapsed ? 'fa-indent' : 'fa-outdent'
                } text-sm`}
              />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-sm sm:text-[15px] font-extrabold tracking-tight text-zinc-900 truncate">
                  {VIEW_TITLES[activeView] || 'Catálogo de Materiales'}
                </h1>
                <span className="hidden xl:inline-flex items-center gap-1.5 bg-zinc-100 text-zinc-700 text-[11px] px-2 py-0.5 rounded-full border border-zinc-200/80 font-mono font-semibold tabular-nums shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>{totalCount} ítems</span>
                </span>
              </div>
              <p className="hidden lg:block text-[10px] text-zinc-500 truncate">
                Servimeta C.A. • Gestión Técnica y Procura
              </p>
            </div>
          </div>

          {/* ZONA CENTRAL: Buscador Global (sm+) */}
          <div className="hidden sm:flex flex-1 max-w-xl mx-2">
            <div className="relative w-full group">
              <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-servimeta-700 text-xs transition-colors pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar por código, descripción, categoría o proveedor..."
                aria-label="Buscador global de materiales"
                className="w-full pl-9 pr-14 py-2 bg-zinc-100/80 hover:bg-zinc-100 focus:bg-white border border-zinc-200/90 rounded-xl text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 transition-all"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 p-1 rounded-md hover:bg-zinc-200/70 cursor-pointer transition"
                  title="Limpiar búsqueda"
                >
                  <i className="fa-solid fa-xmark text-xs" />
                </button>
              ) : (
                <kbd
                  className="hidden md:inline-flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-zinc-400 bg-white border border-zinc-200 rounded-md shadow-2xs pointer-events-none"
                  title="Presiona / o Ctrl+K para buscar rápido"
                >
                  /
                </kbd>
              )}
            </div>
          </div>

          {/* ZONA DERECHA: Botón Buscar (móvil) + Nuevo Material + Cómputos + Perfil */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Toggle buscador rápido en móviles muy pequeños (< sm) */}
            <button
              type="button"
              onClick={onToggleMobileSearch}
              className={`sm:hidden w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition ${
                mobileSearchOpen || searchQuery
                  ? 'bg-servimeta-50 text-servimeta-800 border-servimeta-200'
                  : 'bg-zinc-100 text-zinc-600 border-zinc-200/80 hover:bg-zinc-200/80'
              }`}
              aria-label="Buscar material"
              title="Buscar"
            >
              <i className="fa-solid fa-magnifying-glass text-xs" />
            </button>

            {/* Cómputos acceso rápido en header */}
            {currentUser?.puede_computos && (
              <button
                type="button"
                onClick={onOpenRequisitionModal}
                className={`px-2.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer border ${
                  reqCount > 0
                    ? 'bg-servimeta-50 hover:bg-servimeta-100 text-servimeta-900 border-servimeta-200'
                    : 'bg-zinc-100/90 hover:bg-zinc-200/70 text-zinc-700 border-zinc-200/80'
                }`}
                title="Abrir Planilla de Cómputos Métricos"
              >
                <i className="fa-solid fa-clipboard-list text-servimeta-700 text-xs" />
                <span className="hidden xl:inline">Cómputos</span>
                <span
                  className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono font-bold tabular-nums ${
                    reqCount > 0
                      ? 'bg-amber-400 text-zinc-950'
                      : 'bg-zinc-200/80 text-zinc-600'
                  }`}
                >
                  {reqCount}
                </span>
              </button>
            )}

            {/* Botón Primario Destacado: + Nuevo Material */}
            {currentUser?.puede_crear && (
              <button
                type="button"
                onClick={onOpenCreateModal}
                className="bg-servimeta-800 hover:bg-servimeta-700 active:scale-[0.98] text-white px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                title="Registrar nuevo material eléctrico"
              >
                <i className="fa-solid fa-plus text-[11px]" />
                <span className="hidden sm:inline">Nuevo Material</span>
                <span className="sm:hidden">Nuevo</span>
              </button>
            )}

            {/* Indicador Solo Lectura para perfiles sin exportación */}
            {!currentUser?.puede_exportar && (
              <span
                className="hidden lg:inline-flex items-center gap-1.5 bg-amber-50 text-amber-800 border border-amber-200/80 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold"
                title="Perfil de solo visualización (sin descarga)"
              >
                <i className="fa-solid fa-lock text-amber-600 text-[10px]" />
                <span className="hidden xl:inline">Solo Lectura</span>
              </span>
            )}

            {/* Menú Desplegable de Usuario */}
            {currentUser && (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className={`flex items-center gap-2 bg-zinc-50 hover:bg-zinc-100 border pl-1.5 pr-2 sm:pr-2.5 py-1 rounded-xl transition cursor-pointer ${
                    userMenuOpen
                      ? 'border-servimeta-600 ring-2 ring-servimeta-600/15'
                      : 'border-zinc-200/90'
                  }`}
                  aria-expanded={userMenuOpen}
                  aria-label="Menú de usuario"
                >
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-servimeta-700 to-servimeta-950 text-white font-bold text-xs flex items-center justify-center shadow-inner">
                    {initials}
                  </div>
                  <div className="hidden lg:block text-left leading-tight">
                    <div className="text-xs font-bold text-zinc-900 max-w-[125px] truncate">
                      {currentUser.nombre_completo}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-zinc-500">
                      <span className="text-servimeta-700 font-bold">
                        {currentUser.rol}
                      </span>
                      <span>•</span>
                      <span className="truncate max-w-[80px]">
                        @{currentUser.username}
                      </span>
                    </div>
                  </div>
                  <i
                    className={`fa-solid fa-chevron-down text-[10px] text-zinc-400 transition-transform duration-200 hidden sm:inline ${
                      userMenuOpen ? 'rotate-180 text-zinc-700' : ''
                    }`}
                  />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-white text-zinc-800 rounded-2xl shadow-float border border-zinc-200/90 overflow-hidden z-50 animate-scale-in origin-top-right">
                    <div className="bg-zinc-950 text-white p-4 border-b border-zinc-800">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-servimeta-600 to-servimeta-900 text-white font-bold text-sm flex items-center justify-center shrink-0 border border-servimeta-400/30">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white truncate">
                            {currentUser.nombre_completo}
                          </p>
                          <p className="text-xs text-zinc-400 truncate">
                            {currentUser.email || `@${currentUser.username}`}
                          </p>
                          <span className="inline-flex items-center gap-1 mt-1.5 text-[10px] font-mono font-bold bg-servimeta-500/20 text-servimeta-200 border border-servimeta-500/30 px-2 py-0.5 rounded-md">
                            ROL: {currentUser.rol}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="p-2 space-y-1">
                      {currentUser.puede_usuarios && (
                        <button
                          type="button"
                          onClick={() => {
                            setUserMenuOpen(false);
                            onOpenUsersModal();
                          }}
                          className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-zinc-700 hover:bg-servimeta-50 hover:text-servimeta-800 flex items-center justify-between transition cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5">
                            <i className="fa-solid fa-users-gear text-servimeta-700 w-4 text-center" />
                            <span>Usuarios, Roles y Permisos</span>
                          </span>
                          <span className="text-[10px] bg-servimeta-100 text-servimeta-800 px-1.5 py-0.5 rounded-md font-bold">
                            ADMIN
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          onOpenFamiliasModal();
                        }}
                        className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-zinc-700 hover:bg-servimeta-50 hover:text-servimeta-800 flex items-center justify-between transition cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <i className="fa-solid fa-layer-group text-servimeta-700 w-4 text-center" />
                          <span>Administrar Familias (CRUD)</span>
                        </span>
                        <span className="text-[10px] bg-zinc-100 text-zinc-700 px-1.5 py-0.5 rounded-md font-mono font-bold tabular-nums">
                          {familiasCount}
                        </span>
                      </button>

                      {currentUser.puede_exportar && (
                        <button
                          type="button"
                          onClick={handlePrint}
                          className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-zinc-700 hover:bg-zinc-100 flex items-center gap-2.5 transition cursor-pointer"
                        >
                          <i className="fa-solid fa-print text-zinc-600 w-4 text-center" />
                          <span>Imprimir / Exportar Catálogo PDF</span>
                        </button>
                      )}
                    </div>

                    <div className="p-2 border-t border-zinc-100 bg-zinc-50/80">
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          onLogout();
                        }}
                        className="w-full px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-100/80 flex items-center justify-center gap-2 transition cursor-pointer"
                      >
                        <i className="fa-solid fa-right-from-bracket" />
                        <span>Cerrar Sesión</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Barra de búsqueda móvil desplegable (< sm) */}
        {(mobileSearchOpen || searchQuery) && (
          <div className="sm:hidden pb-3 pt-0.5 animate-fade-in">
            <div className="relative w-full group">
              <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-servimeta-700 text-xs pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar código, material, categoría..."
                aria-label="Buscador móvil de materiales"
                autoFocus={mobileSearchOpen}
                className="w-full pl-9 pr-9 py-2 bg-zinc-100 focus:bg-white border border-zinc-200 rounded-xl text-xs text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 p-1 cursor-pointer"
                  aria-label="Limpiar búsqueda"
                >
                  <i className="fa-solid fa-xmark text-xs" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
