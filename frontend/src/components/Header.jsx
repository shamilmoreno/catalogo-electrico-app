import React, { useState, useRef, useEffect } from 'react';

export default function Header({
  totalCount = 613,
  familiasCount = 11,
  reqCount = 0,
  currentUser,
  onLogout,
  onOpenUsersModal,
  onOpenFamiliasModal,
  onOpenCreateModal,
  onOpenRequisitionModal,
  onPrintCatalog,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Cerrar menú desplegable de usuario al hacer clic fuera o presionar Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setUserMenuOpen(false);
        setMobileMenuOpen(false);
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
    setMobileMenuOpen(false);
    if (onPrintCatalog) {
      onPrintCatalog();
    } else {
      window.print();
    }
  };

  // Iniciales del usuario para el avatar
  const initials = (currentUser?.nombre_completo || currentUser?.username || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <header className="bg-zinc-950/95 backdrop-blur-xl text-white sticky top-0 z-50 border-b border-zinc-800/90 shadow-lg no-print">
      {/* Línea superior sutil corporativa */}
      <div className="h-[2px] bg-gradient-to-r from-servimeta-950 via-servimeta-500 to-servimeta-900" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* ZONA IZQUIERDA: Identidad Corporativa Servimeta C.A. */}
          <div className="flex items-center gap-3 min-w-0">
            {/* Logo de Servimeta oculto temporalmente
            <div className="bg-white px-2.5 py-1.5 rounded-xl flex items-center justify-center shadow-md border border-zinc-200/80 shrink-0">
              <img
                src="/logo-servimeta.png"
                alt="Servimeta C.A. - RIF: J-30786992-5"
                className="h-8 sm:h-9 w-auto object-contain"
              />
            </div>
            */}
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-servimeta-600 to-servimeta-900 border border-servimeta-400/30 flex items-center justify-center shadow-inner shrink-0">
              <i className="fa-solid fa-bolt text-sm text-white"></i>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                  Catálogo de Materiales Eléctricos
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1.5 bg-white/5 text-zinc-200 text-[11px] px-2.5 py-0.5 rounded-full border border-white/10 font-mono font-semibold tabular-nums shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  <span>{totalCount} ítems</span>
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 truncate hidden sm:flex items-center gap-1.5">
                <span className="text-servimeta-300 font-semibold">Servimeta C.A.</span>
                <span className="text-zinc-600">•</span>
                <span className="font-mono text-[10px] text-zinc-400">RIF: J-30786992-5</span>
                <span className="text-zinc-600 hidden md:inline">•</span>
                <span className="hidden md:inline text-zinc-400">Gestión Técnica, Cómputos y Procura</span>
              </p>
            </div>
          </div>

          {/* ZONA DERECHA (ESCRITORIO lg+): Acciones + Menú de Perfil */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 bg-zinc-900/90 p-1 rounded-xl border border-zinc-800/90">
              {/* 1. Crear Nuevo Material */}
              {currentUser?.puede_crear && (
                <button
                  type="button"
                  onClick={onOpenCreateModal}
                  className="bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                  title="Registrar nuevo material eléctrico"
                >
                  <i className="fa-solid fa-plus text-[11px]"></i>
                  <span>Nuevo Material</span>
                </button>
              )}

              {/* 2. Gestión de Familias (CRUD) */}
              <button
                type="button"
                onClick={onOpenFamiliasModal}
                className="bg-transparent hover:bg-zinc-800 text-zinc-200 hover:text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                title="Administrar Familias de Materiales (Crear, Editar, Eliminar)"
              >
                <i className="fa-solid fa-layer-group text-servimeta-400 text-[11px]"></i>
                <span>Familias</span>
                <span className="bg-zinc-950/80 text-zinc-300 px-1.5 py-0.2 rounded-md text-[10px] font-mono font-bold border border-zinc-800 tabular-nums">
                  {familiasCount}
                </span>
              </button>

              {/* 3. Cómputos Métricos / Requisición */}
              {currentUser?.puede_computos && (
                <button
                  type="button"
                  onClick={onOpenRequisitionModal}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                    reqCount > 0
                      ? 'bg-servimeta-700 hover:bg-servimeta-600 text-white shadow-sm border border-servimeta-500/40'
                      : 'bg-zinc-800/80 hover:bg-zinc-700/80 text-zinc-200 border border-zinc-700/50'
                  }`}
                  title="Abrir Planilla de Cómputos Métricos y Requisición"
                >
                  <i className="fa-solid fa-clipboard-list text-[11px]"></i>
                  <span>Cómputos</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono font-bold tabular-nums ${
                      reqCount > 0
                        ? 'bg-amber-400 text-zinc-950'
                        : 'bg-zinc-950/80 text-zinc-400'
                    }`}
                  >
                    {reqCount}
                  </span>
                </button>
              )}
            </div>

            {/* Botón Rápido de PDF o Indicador Solo Lectura */}
            {currentUser?.puede_exportar ? (
              <button
                type="button"
                onClick={handlePrint}
                className="bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-white border border-zinc-800 hover:border-zinc-700 px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                title="Imprimir o guardar catálogo completo en PDF"
              >
                <i className="fa-solid fa-file-pdf text-servimeta-400"></i>
                <span className="hidden xl:inline">PDF</span>
              </button>
            ) : (
              <span
                className="bg-zinc-900/80 text-zinc-400 border border-zinc-800 px-2.5 py-2 rounded-xl text-[11px] font-semibold flex items-center gap-1.5"
                title="Perfil de solo visualización (sin descarga)"
              >
                <i className="fa-solid fa-lock text-amber-400 text-[11px]"></i>
                <span className="hidden xl:inline">Solo Lectura</span>
              </span>
            )}

            {/* Menú Desplegable de Usuario y Administración */}
            {currentUser && (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className={`flex items-center gap-2.5 bg-zinc-900 hover:bg-zinc-800 border pl-1.5 pr-3 py-1 rounded-xl transition cursor-pointer ${
                    userMenuOpen
                      ? 'border-servimeta-600 ring-2 ring-servimeta-600/20'
                      : 'border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-servimeta-600 to-servimeta-900 text-white font-bold text-xs flex items-center justify-center shadow-inner border border-servimeta-400/30">
                    {initials}
                  </div>
                  <div className="text-left leading-tight">
                    <div className="text-xs font-semibold text-white max-w-[140px] truncate">
                      {currentUser.nombre_completo}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-zinc-400">
                      <span className="text-servimeta-300 font-semibold">{currentUser.rol}</span>
                      <span className="text-zinc-600">•</span>
                      <span className="truncate max-w-[85px]">@{currentUser.username}</span>
                    </div>
                  </div>
                  <i
                    className={`fa-solid fa-chevron-down text-[10px] text-zinc-500 transition-transform duration-200 ${
                      userMenuOpen ? 'rotate-180 text-white' : ''
                    }`}
                  ></i>
                </button>

                {/* Dropdown Flotante de Usuario y Herramientas Administrativas */}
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
                          <span className="inline-flex items-center gap-1 mt-1.5 text-[10px] font-mono font-bold bg-servimeta-500/15 text-servimeta-200 border border-servimeta-500/30 px-2 py-0.5 rounded-md">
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
                            <i className="fa-solid fa-users-gear text-servimeta-700 w-4 text-center"></i>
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
                          <i className="fa-solid fa-layer-group text-servimeta-700 w-4 text-center"></i>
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
                          <i className="fa-solid fa-print text-zinc-600 w-4 text-center"></i>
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
                        <i className="fa-solid fa-right-from-bracket"></i>
                        <span>Cerrar Sesión</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ZONA DERECHA (MÓVIL Y TABLET < lg) */}
          <div className="flex lg:hidden items-center gap-2">
            {currentUser?.puede_computos && (
              <button
                type="button"
                onClick={onOpenRequisitionModal}
                className="bg-servimeta-700 hover:bg-servimeta-600 text-white px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow border border-servimeta-500/40 cursor-pointer"
                title="Cómputos Métricos"
              >
                <i className="fa-solid fa-clipboard-list"></i>
                <span className="bg-amber-400 text-zinc-950 px-1.5 rounded-md text-[10px] font-mono tabular-nums">
                  {reqCount}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 focus:outline-none cursor-pointer transition"
              aria-label="Abrir menú de navegación"
            >
              <i
                className={`fa-solid ${
                  mobileMenuOpen ? 'fa-xmark' : 'fa-bars'
                } text-base w-5 text-center`}
              ></i>
            </button>
          </div>
        </div>
      </div>

      {/* PANEL DESPLEGABLE RESPONSIVE PARA MÓVIL Y TABLET (< lg) */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-zinc-950 border-t border-zinc-800 px-4 pt-3 pb-5 space-y-4 shadow-2xl animate-fade-in">
          {currentUser && (
            <div className="flex items-center justify-between bg-zinc-900/90 p-3 rounded-2xl border border-zinc-800">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-servimeta-600 to-servimeta-900 text-white font-bold text-sm flex items-center justify-center shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                    <span>{currentUser.nombre_completo}</span>
                    <span className="text-[10px] font-mono bg-servimeta-500/20 text-servimeta-200 border border-servimeta-500/30 px-1.5 py-0.2 rounded">
                      {currentUser.rol}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    {currentUser.email || `@${currentUser.username}`}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onLogout}
                className="px-3 py-2 bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <i className="fa-solid fa-right-from-bracket"></i>
                <span>Salir</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {currentUser?.puede_crear && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenCreateModal();
                }}
                className="bg-emerald-600 hover:bg-emerald-500 text-white p-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow cursor-pointer"
              >
                <i className="fa-solid fa-plus text-sm"></i>
                <span>Nuevo Material</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenFamiliasModal();
              }}
              className="bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-800 p-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <i className="fa-solid fa-layer-group text-servimeta-400 text-sm"></i>
              <span>Familias ({familiasCount})</span>
            </button>

            {currentUser?.puede_computos && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenRequisitionModal();
                }}
                className="bg-servimeta-800 hover:bg-servimeta-700 text-white p-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow cursor-pointer"
              >
                <i className="fa-solid fa-clipboard-list text-sm"></i>
                <span>Cómputos ({reqCount})</span>
              </button>
            )}

            {currentUser?.puede_usuarios && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenUsersModal();
                }}
                className="bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-700 p-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow cursor-pointer"
              >
                <i className="fa-solid fa-users-gear text-servimeta-400 text-sm"></i>
                <span>Usuarios y Roles</span>
              </button>
            )}

            {currentUser?.puede_exportar && (
              <button
                type="button"
                onClick={handlePrint}
                className="bg-servimeta-700 hover:bg-servimeta-600 text-white p-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow cursor-pointer"
              >
                <i className="fa-solid fa-print text-sm"></i>
                <span>Catálogo PDF</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
