import React, { useEffect } from 'react';

export default function Sidebar({
  activeView = 'catalog',
  onSelectView,
  collapsed = false,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
  currentUser,
  totalCount = 0,
  familiasCount = 0,
  reqCount = 0,
  onOpenCreateModal,
  onOpenFamiliasModal,
  onOpenRequisitionModal,
  onOpenUsersModal,
  onPrintCatalog,
  onLogout,
}) {
  // Cerrar drawer móvil con Escape
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCloseMobile?.();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const initials = (currentUser?.nombre_completo || currentUser?.username || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  const handleNavAction = (callback) => {
    callback?.();
    onCloseMobile?.();
  };

  const primaryLinks = [
    {
      id: 'catalog',
      label: 'Catálogo',
      icon: 'fa-boxes-stacked',
      badge: totalCount,
      badgeTone: 'default',
      onClick: () => handleNavAction(() => onSelectView('catalog')),
    },
    {
      id: 'dashboard',
      label: 'Resumen',
      icon: 'fa-chart-pie',
      onClick: () => handleNavAction(() => onSelectView('dashboard')),
    },
    {
      id: 'proveedores',
      label: 'Proveedores',
      icon: 'fa-truck-field',
      onClick: () => handleNavAction(() => onSelectView('proveedores')),
    },
  ];

  const managementLinks = [
    {
      id: 'familias',
      label: 'Familias',
      icon: 'fa-layer-group',
      badge: familiasCount,
      badgeTone: 'default',
      onClick: () => handleNavAction(onOpenFamiliasModal),
    },
    ...(currentUser?.puede_computos
      ? [
          {
            id: 'computos',
            label: 'Cómputos',
            icon: 'fa-clipboard-list',
            badge: reqCount,
            badgeTone: reqCount > 0 ? 'amber' : 'default',
            onClick: () => handleNavAction(onOpenRequisitionModal),
          },
        ]
      : []),
    ...(currentUser?.puede_exportar
      ? [
          {
            id: 'pdf',
            label: 'Exportar PDF',
            icon: 'fa-file-pdf',
            onClick: () => handleNavAction(onPrintCatalog),
          },
        ]
      : []),
  ];

  const adminLinks = currentUser?.puede_usuarios
    ? [
        {
          id: 'usuarios',
          label: 'Usuarios y Roles',
          icon: 'fa-users-gear',
          badge: 'ADMIN',
          badgeTone: 'brand',
          onClick: () => handleNavAction(onOpenUsersModal),
        },
      ]
    : [];

  const renderBadge = (badge, tone, isRail) => {
    if (badge === undefined || badge === null) return null;
    if (isRail) {
      if (tone === 'amber' && Number(badge) > 0) {
        return (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-amber-400 text-zinc-950 text-[9px] font-mono font-extrabold flex items-center justify-center ring-2 ring-zinc-950 tabular-nums">
            {badge}
          </span>
        );
      }
      return null;
    }

    const toneClass =
      tone === 'amber'
        ? 'bg-amber-400 text-zinc-950'
        : tone === 'brand'
        ? 'bg-servimeta-500/25 text-servimeta-200 border border-servimeta-400/30'
        : 'bg-zinc-800/90 text-zinc-300 border border-zinc-700/70';

    return (
      <span
        className={`ml-auto px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold tabular-nums shrink-0 ${toneClass}`}
      >
        {badge}
      </span>
    );
  };

  const renderNavItem = (item, isActive, isRail) => (
    <button
      key={item.id}
      type="button"
      onClick={item.onClick}
      aria-current={isActive ? 'page' : undefined}
      title={isRail ? item.label : undefined}
      className={`group/nav relative w-full flex items-center rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer border ${
        isRail ? 'justify-center px-0 py-2.5' : 'gap-3 px-3 py-2.5'
      } ${
        isActive
          ? 'bg-gradient-to-r from-servimeta-800 to-servimeta-700 text-white border-servimeta-500/40 shadow-sm'
          : 'text-zinc-400 hover:text-white hover:bg-zinc-900 border-transparent hover:border-zinc-800/80'
      }`}
    >
      {/* Indicador lateral activo */}
      {isActive && !isRail && (
        <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-servimeta-300" />
      )}

      <div
        className={`relative flex items-center justify-center shrink-0 ${
          isRail ? 'w-8 h-8' : 'w-5 h-5'
        }`}
      >
        <i
          className={`fa-solid ${item.icon} text-sm transition-colors ${
            isActive
              ? 'text-white'
              : 'text-zinc-400 group-hover/nav:text-servimeta-300'
          }`}
        />
        {renderBadge(item.badge, item.badgeTone, isRail)}
      </div>

      {!isRail && (
        <>
          <span className="truncate">{item.label}</span>
          {renderBadge(item.badge, item.badgeTone, false)}
        </>
      )}

      {/* Tooltip flotante en modo colapsado (rail) */}
      {isRail && (
        <span
          role="tooltip"
          className="pointer-events-none opacity-0 translate-x-1 group-hover/nav:opacity-100 group-hover/nav:translate-x-0 transition-all duration-150 absolute left-full ml-3 z-50 whitespace-nowrap bg-zinc-900 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg shadow-float border border-zinc-700/80 flex items-center gap-2"
        >
          <span>{item.label}</span>
          {item.badge !== undefined && item.badge !== null && (
            <span className="bg-servimeta-800 text-servimeta-100 px-1.5 py-0.2 rounded text-[10px] font-mono tabular-nums">
              {item.badge}
            </span>
          )}
        </span>
      )}
    </button>
  );

  const renderSidebarContent = (isRail, isMobileDrawer = false) => (
    <div className="flex flex-col h-full bg-zinc-950 text-zinc-100 select-none">
      {/* Línea superior corporativa Servimeta */}
      <div className="h-[2px] bg-gradient-to-r from-servimeta-950 via-servimeta-500 to-servimeta-800 shrink-0" />

      {/* Cabecera de Marca */}
      <div
        className={`h-16 flex items-center border-b border-zinc-800/90 shrink-0 ${
          isRail ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <button
          type="button"
          onClick={() => handleNavAction(() => onSelectView('catalog'))}
          className={`flex items-center gap-3 min-w-0 cursor-pointer text-left ${
            isRail ? 'justify-center' : ''
          }`}
          title="Ir al Catálogo"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-servimeta-600 to-servimeta-900 border border-servimeta-400/30 flex items-center justify-center shadow-inner shrink-0">
            <i className="fa-solid fa-bolt text-sm text-white" />
          </div>
          {!isRail && (
            <div className="min-w-0">
              <div className="font-display text-sm font-extrabold tracking-tight text-white truncate">
                Servimeta C.A.
              </div>
              <div className="text-[10px] font-mono text-zinc-400 truncate">
                RIF: J-30786992-5
              </div>
            </div>
          )}
        </button>

        {isMobileDrawer && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="w-8 h-8 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 flex items-center justify-center cursor-pointer transition"
            aria-label="Cerrar menú lateral"
          >
            <i className="fa-solid fa-xmark text-sm" />
          </button>
        )}
      </div>

      {/* Botón rápido + Nuevo Material dentro del Drawer Móvil */}
      {isMobileDrawer && currentUser?.puede_crear && (
        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={() => handleNavAction(onOpenCreateModal)}
            className="w-full bg-servimeta-700 hover:bg-servimeta-600 text-white py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm border border-servimeta-500/40 cursor-pointer transition"
          >
            <i className="fa-solid fa-plus text-xs" />
            <span>Nuevo Material</span>
          </button>
        </div>
      )}

      {/* Grupos de Navegación (overflow-x-visible permite que tooltips en rail nunca se recorten) */}
      <nav
        aria-label="Navegación principal"
        className={`flex-1 py-4 space-y-5 ${
          isRail ? 'px-2 overflow-visible' : 'px-3 overflow-y-auto'
        }`}
      >
        {/* Principal */}
        <div className="space-y-1">
          {!isRail && (
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Principal
            </div>
          )}
          {primaryLinks.map((item) =>
            renderNavItem(item, activeView === item.id, isRail)
          )}
        </div>

        {/* Gestión y Procura */}
        <div className="space-y-1 pt-3 border-t border-zinc-800/80">
          {!isRail && (
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Gestión y Procura
            </div>
          )}
          {managementLinks.map((item) => renderNavItem(item, false, isRail))}
        </div>

        {/* Administración */}
        {adminLinks.length > 0 && (
          <div className="space-y-1 pt-3 border-t border-zinc-800/80">
            {!isRail && (
              <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Administración
              </div>
            )}
            {adminLinks.map((item) => renderNavItem(item, false, isRail))}
          </div>
        )}
      </nav>

      {/* Pie del Sidebar: Perfil resumido / Colapsar / Cerrar Sesión */}
      <div className="p-2.5 border-t border-zinc-800/90 space-y-2 shrink-0 bg-zinc-950">
        {isMobileDrawer && currentUser && (
          <div className="flex items-center justify-between gap-2 bg-zinc-900/90 p-2.5 rounded-xl border border-zinc-800">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-servimeta-600 to-servimeta-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">
                  {currentUser.nombre_completo}
                </p>
                <p className="text-[10px] font-mono text-servimeta-300 truncate">
                  {currentUser.rol}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleNavAction(onLogout)}
              className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-600 text-rose-300 hover:text-white transition cursor-pointer shrink-0"
              title="Cerrar Sesión"
            >
              <i className="fa-solid fa-right-from-bracket text-xs" />
            </button>
          </div>
        )}

        {!isMobileDrawer && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={isRail ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
            className={`group/nav relative w-full flex items-center rounded-xl py-2 text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-900 border border-transparent hover:border-zinc-800 transition-all cursor-pointer ${
              isRail ? 'justify-center px-0' : 'gap-3 px-3'
            }`}
          >
            <i
              className={`fa-solid ${
                isRail ? 'fa-angles-right' : 'fa-angles-left'
              } text-xs text-zinc-400 group-hover/nav:text-servimeta-300`}
            />
            {!isRail && <span className="truncate">Colapsar menú</span>}
            {isRail && (
              <span
                role="tooltip"
                className="pointer-events-none opacity-0 translate-x-1 group-hover/nav:opacity-100 group-hover/nav:translate-x-0 transition-all duration-150 absolute left-full ml-3 z-50 whitespace-nowrap bg-zinc-900 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg shadow-float border border-zinc-700/80"
              >
                Expandir menú
              </span>
            )}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Sidebar fijo / colapsable para Tablet y Escritorio (md+) */}
      <aside
        className={`hidden md:flex flex-col shrink-0 sticky top-0 h-screen z-40 border-r border-zinc-800/90 transition-all duration-300 ease-in-out no-print ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderSidebarContent(collapsed, false)}
      </aside>

      {/* Drawer deslizable para Móvil (< md) */}
      <div
        className={`md:hidden fixed inset-0 z-50 transition-opacity duration-300 no-print ${
          mobileOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!mobileOpen}
      >
        {/* Backdrop oscuro semitransparente */}
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-zinc-950/65 backdrop-blur-[2px]"
        />

        {/* Panel lateral deslizable */}
        <aside
          className={`relative w-72 max-w-[85vw] h-full shadow-2xl border-r border-zinc-800 transition-transform duration-300 ease-out ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {renderSidebarContent(false, true)}
        </aside>
      </div>
    </>
  );
}
