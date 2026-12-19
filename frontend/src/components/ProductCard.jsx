import React from 'react';
import { getFamiliaBadgeClasses } from './FamiliasModal';
import { resolveMediaUrl, safeExternalUrl } from '../utils/api';

export function CategorySVG({ category }) {
  const c = String(category || '').toUpperCase();

  if (c.includes('AISLADOR') || c.includes('INSULATOR')) {
    return (
      <svg className="w-full h-full p-5" viewBox="0 0 200 160" fill="none">
        <path d="M 100 20 V 136" stroke="#52525b" strokeWidth="5" strokeLinecap="round" />
        <path d="M 52 50 C 52 38, 148 38, 148 50 C 128 62, 72 62, 52 50 Z" fill="#9e2626" stroke="#4a1111" strokeWidth="2" />
        <path d="M 58 76 C 58 64, 142 64, 142 76 C 124 88, 76 88, 58 76 Z" fill="#601717" stroke="#27272a" strokeWidth="2" />
        <text x="100" y="150" textAnchor="middle" fontSize="9" fill="#71717a" fontFamily="monospace" fontWeight="bold" letterSpacing="1">
          AISLADOR
        </text>
      </svg>
    );
  }
  if (c.includes('HERRAJE') || c.includes('ABRAZADERA') || c.includes('POLELINE')) {
    return (
      <svg className="w-full h-full p-5" viewBox="0 0 200 160" fill="none">
        <path d="M 60 110 V 50 C 60 25, 140 25, 140 50 V 110" stroke="#601717" strokeWidth="11" strokeLinecap="round" />
        <path d="M 60 110 V 50 C 60 25, 140 25, 140 50 V 110" stroke="#27272a" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="42" y="110" width="116" height="11" rx="3" fill="#a1a1aa" stroke="#27272a" strokeWidth="2" />
        <text x="100" y="146" textAnchor="middle" fontSize="9" fill="#71717a" fontFamily="monospace" fontWeight="bold" letterSpacing="1">
          HERRAJE
        </text>
      </svg>
    );
  }
  if (c.includes('FUSIBLE') || c.includes('CORTACORRIENTE') || c.includes('SECCIONADOR') || c.includes('CUTOUT') || c.includes('DISCONNECT')) {
    return (
      <svg className="w-full h-full p-5" viewBox="0 0 200 160" fill="none">
        <path d="M 60 32 H 140" stroke="#71717a" strokeWidth="5" strokeLinecap="round" />
        <path d="M 60 40 V 118" stroke="#9e2626" strokeWidth="7" strokeLinecap="round" />
        <line x1="60" y1="40" x2="138" y2="118" stroke="#27272a" strokeWidth="9" strokeLinecap="round" />
        <text x="100" y="148" textAnchor="middle" fontSize="9" fill="#71717a" fontFamily="monospace" fontWeight="bold" letterSpacing="1">
          PROTECCIÓN
        </text>
      </svg>
    );
  }
  if (c.includes('CONECTOR') || c.includes('PREMOLDEADO') || c.includes('LUG')) {
    return (
      <svg className="w-full h-full p-5" viewBox="0 0 200 160" fill="none">
        <circle cx="100" cy="72" r="18" fill="#601717" stroke="#27272a" strokeWidth="2" />
        <circle cx="66" cy="72" r="16" fill="#9e2626" stroke="#27272a" strokeWidth="2" />
        <circle cx="134" cy="72" r="16" fill="#9e2626" stroke="#27272a" strokeWidth="2" />
        <text x="100" y="142" textAnchor="middle" fontSize="9" fill="#71717a" fontFamily="monospace" fontWeight="bold" letterSpacing="1">
          {c.includes('PREMOLDEADO') ? 'PREMOLDEADO' : 'CONECTOR'}
        </text>
      </svg>
    );
  }
  if (c.includes('POSTE') || c.includes('POLE')) {
    return (
      <svg className="w-full h-full p-5" viewBox="0 0 200 160" fill="none">
        <polygon points="92,140 108,140 103,20 97,20" fill="#a1a1aa" stroke="#27272a" strokeWidth="2" />
        <rect x="42" y="42" width="116" height="10" rx="3" fill="#601717" stroke="#27272a" strokeWidth="2" />
        <text x="100" y="152" textAnchor="middle" fontSize="9" fill="#71717a" fontFamily="monospace" fontWeight="bold" letterSpacing="1">
          POSTE / ESTRUCTURA
        </text>
      </svg>
    );
  }
  if (c.includes('BARRA') || c.includes('PLETINA') || c.includes('BUSBAR')) {
    return (
      <svg className="w-full h-full p-5" viewBox="0 0 200 160" fill="none">
        <rect x="34" y="64" width="132" height="22" rx="4" fill="#b45309" stroke="#27272a" strokeWidth="2.5" />
        <circle cx="56" cy="75" r="4" fill="#fafafa" />
        <circle cx="100" cy="75" r="4" fill="#fafafa" />
        <circle cx="144" cy="75" r="4" fill="#fafafa" />
        <text x="100" y="146" textAnchor="middle" fontSize="9" fill="#71717a" fontFamily="monospace" fontWeight="bold" letterSpacing="1">
          BARRA / PLETINA
        </text>
      </svg>
    );
  }
  if (c.includes('CINTA') || c.includes('TAPE')) {
    return (
      <svg className="w-full h-full p-5" viewBox="0 0 200 160" fill="none">
        <circle cx="100" cy="74" r="34" fill="#27272a" stroke="#09090b" strokeWidth="2" />
        <circle cx="100" cy="74" r="15" fill="#fafafa" stroke="#52525b" strokeWidth="2" />
        <path d="M 100 108 H 152" stroke="#27272a" strokeWidth="6" strokeLinecap="round" />
        <text x="100" y="146" textAnchor="middle" fontSize="9" fill="#71717a" fontFamily="monospace" fontWeight="bold" letterSpacing="1">
          CINTA AISLANTE
        </text>
      </svg>
    );
  }
  if (c.includes('INTERRUPTOR') || c.includes('CONTACTOR') || c.includes('BREAKER')) {
    return (
      <svg className="w-full h-full p-5" viewBox="0 0 200 160" fill="none">
        <rect x="64" y="34" width="72" height="88" rx="8" fill="#52525b" stroke="#27272a" strokeWidth="2.5" />
        <rect x="86" y="54" width="28" height="44" rx="4" fill="#18181b" />
        <rect x="92" y="64" width="16" height="12" rx="2" fill="#9e2626" />
        <text x="100" y="146" textAnchor="middle" fontSize="9" fill="#71717a" fontFamily="monospace" fontWeight="bold" letterSpacing="1">
          {c.includes('CONTACTOR') ? 'CONTACTOR' : 'INTERRUPTOR'}
        </text>
      </svg>
    );
  }
  if (c.includes('PARARAYO') || c.includes('ARRESTER')) {
    return (
      <svg className="w-full h-full p-5" viewBox="0 0 200 160" fill="none">
        <path d="M 100 22 V 124" stroke="#52525b" strokeWidth="8" strokeLinecap="round" />
        <rect x="76" y="42" width="48" height="10" rx="5" fill="#7c3aed" stroke="#27272a" strokeWidth="1.5" />
        <rect x="76" y="62" width="48" height="10" rx="5" fill="#7c3aed" stroke="#27272a" strokeWidth="1.5" />
        <rect x="76" y="82" width="48" height="10" rx="5" fill="#7c3aed" stroke="#27272a" strokeWidth="1.5" />
        <text x="100" y="146" textAnchor="middle" fontSize="9" fill="#71717a" fontFamily="monospace" fontWeight="bold" letterSpacing="1">
          PARARAYOS
        </text>
      </svg>
    );
  }
  if (c.includes('LUMINARIA') || c.includes('STREETLIGHT')) {
    return (
      <svg className="w-full h-full p-5" viewBox="0 0 200 160" fill="none">
        <path d="M 46 116 V 52 C 46 42, 60 40, 74 44 L 118 54" stroke="#52525b" strokeWidth="6" strokeLinecap="round" />
        <rect x="108" y="46" width="48" height="18" rx="6" fill="#27272a" />
        <ellipse cx="132" cy="68" rx="16" ry="6" fill="#fde047" />
        <text x="100" y="146" textAnchor="middle" fontSize="9" fill="#71717a" fontFamily="monospace" fontWeight="bold" letterSpacing="1">
          LUMINARIA
        </text>
      </svg>
    );
  }
  if (c.includes('HERRAMIENTA') || c.includes('EQUIPO') || c.includes('TOOL') || c.includes('FERRETERIA')) {
    return (
      <svg className="w-full h-full p-5" viewBox="0 0 200 160" fill="none">
        <rect x="72" y="40" width="56" height="76" rx="8" fill="#71717a" stroke="#27272a" strokeWidth="2" />
        <line x1="72" y1="62" x2="128" y2="62" stroke="#27272a" strokeWidth="2" />
        <text x="100" y="146" textAnchor="middle" fontSize="9" fill="#71717a" fontFamily="monospace" fontWeight="bold" letterSpacing="1">
          {c.includes('FERRETERIA') ? 'FERRETERÍA' : c.includes('EQUIPO') ? 'EQUIPO' : 'HERRAMIENTA'}
        </text>
      </svg>
    );
  }

  return (
    <svg className="w-full h-full p-5" viewBox="0 0 200 160" fill="none">
      <rect x="52" y="44" width="96" height="68" rx="12" fill="#601717" stroke="#27272a" strokeWidth="2.5" />
      <path d="M 103 58 L 91 79 H 101 L 97 98 L 111 75 H 101 L 103 58 Z" fill="#fde047" />
      <text x="100" y="146" textAnchor="middle" fontSize="9" fill="#71717a" fontFamily="monospace" fontWeight="bold" letterSpacing="1">
        MATERIAL ELÉCTRICO
      </text>
    </svg>
  );
}

function getCategoryBadgeClass(category) {
  const c = String(category || '').toUpperCase();
  if (c.includes('AISLADOR')) return 'bg-amber-50 text-amber-800 border-amber-200/80';
  if (c.includes('BARRA') || c.includes('PLETINA')) return 'bg-orange-50 text-orange-800 border-orange-200/80';
  if (c.includes('CINTA')) return 'bg-stone-50 text-stone-700 border-stone-200/80';
  if (c.includes('CONECTOR')) return 'bg-emerald-50 text-emerald-800 border-emerald-200/80';
  if (c.includes('CONTACTOR')) return 'bg-indigo-50 text-indigo-800 border-indigo-200/80';
  if (c.includes('CORTACORRIENTE') || c.includes('FUSIBLE')) return 'bg-rose-50 text-rose-800 border-rose-200/80';
  if (c.includes('EQUIPO') || c.includes('PARARAYO')) return 'bg-violet-50 text-violet-800 border-violet-200/80';
  if (c.includes('FERRETERIA') || c.includes('POSTE')) return 'bg-slate-100 text-slate-800 border-slate-200/90';
  if (c.includes('HERRAMIENTA') || c.includes('SECCIONADOR')) return 'bg-cyan-50 text-cyan-800 border-cyan-200/80';
  if (c.includes('HERRAJE')) return 'bg-blue-50 text-blue-800 border-blue-200/80';
  if (c.includes('INTERRUPTOR')) return 'bg-teal-50 text-teal-800 border-teal-200/80';
  if (c.includes('LUMINARIA')) return 'bg-amber-50 text-amber-800 border-amber-200/80';
  if (c.includes('PREMOLDEADO')) return 'bg-sky-50 text-sky-800 border-sky-200/80';
  return 'bg-servimeta-50 text-servimeta-800 border-servimeta-200/80';
}

export default function ProductCard({
  item,
  customImg,
  familiaColor,
  currentUser,
  reqItem,
  onAddToReq,
  onUpdateReqQty,
  onOpenImageModal,
  onOpenDatasheet,
  onEditMaterial,
  onDeleteMaterial,
  onToggleStock,
}) {
  const activeImage = resolveMediaUrl(item.imagen_url || customImg);
  const canEdit = Boolean(currentUser?.puede_editar);
  const canDelete = Boolean(currentUser?.puede_eliminar);
  const canComputos = Boolean(currentUser?.puede_computos);
  const badgeClasses = familiaColor
    ? getFamiliaBadgeClasses(familiaColor)
    : getCategoryBadgeClass(item.category);

  const googleSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(
    'material electrico ' + item.title
  )}&tbm=isch`;

  const hasPrice =
    item.precio_referencia != null && Number(item.precio_referencia) > 0;

  return (
    <article
      className={`bg-white rounded-2xl overflow-hidden transition-all duration-200 flex flex-col card-print group/card ${
        reqItem
          ? 'border border-servimeta-500 ring-2 ring-servimeta-500/15 shadow-card-hover'
          : 'border border-zinc-200/85 shadow-card hover:shadow-card-hover hover:border-zinc-300 hover:-translate-y-0.5'
      }`}
    >
      {/* Área Visual / Media */}
      <div className="h-44 bg-gradient-to-b from-zinc-50 to-zinc-100/70 bg-tech-dots-light border-b border-zinc-100 relative overflow-hidden flex items-center justify-center">
        {/* Badges Superiores */}
        <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5 flex-wrap max-w-[80%]">
          <span
            className="bg-zinc-950/85 backdrop-blur-sm text-white text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md shadow-xs tabular-nums"
            title={item.codigo_sap ? `ID #${item.id} • SAP: ${item.codigo_sap}` : `ID #${item.id}`}
          >
            {item.codigo_interno || `#${item.id}`}
          </span>
          {item.dibujo_tecnico_url && (
            <span
              className="bg-indigo-600/95 backdrop-blur-sm text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md shadow-xs flex items-center gap-1"
              title="Contiene dibujo técnico / plano acotado adjunto"
            >
              <i className="fa-solid fa-compass-drafting text-[9px]"></i>
              <span>PLANO</span>
            </span>
          )}
          {item.datasheet_url && (
            <span
              className="bg-rose-600/95 backdrop-blur-sm text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md shadow-xs flex items-center gap-1"
              title="Contiene Hoja de Datos PDF del fabricante adjunta"
            >
              <i className="fa-solid fa-file-pdf text-[9px]"></i>
              <span>PDF</span>
            </span>
          )}
        </div>

        {/* Indicador si está en la planilla de cómputos */}
        {reqItem && canComputos && (
          <span className="absolute top-2.5 right-2.5 z-10 bg-servimeta-800 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-sm flex items-center gap-1 tabular-nums">
            <i className="fa-solid fa-check text-[9px] text-amber-300"></i>
            <span>
              {reqItem.cantidad} {reqItem.unidad}
            </span>
          </span>
        )}

        {/* Imagen o Esquema Vectorial */}
        <div
          onClick={() => onOpenDatasheet(item)}
          className="w-full h-full flex items-center justify-center cursor-pointer"
        >
          {activeImage ? (
            <img
              src={activeImage}
              alt={item.title}
              loading="lazy"
              className="w-full h-full object-contain p-3 transition-transform duration-300 group-hover/card:scale-105"
            />
          ) : (
            <div className="w-full h-full transition-transform duration-300 group-hover/card:scale-[1.03]">
              <CategorySVG category={item.category} />
            </div>
          )}
        </div>

        {/* Barra flotante sutil al hacer hover */}
        <div className="absolute inset-x-2.5 bottom-2.5 z-10 flex items-center justify-center gap-1.5 opacity-0 translate-y-1.5 group-hover/card:opacity-100 group-hover/card:translate-y-0 transition-all duration-200 pointer-events-none group-hover/card:pointer-events-auto no-print">
          <button
            type="button"
            onClick={() => onOpenDatasheet(item)}
            className="bg-zinc-950/90 hover:bg-zinc-900 backdrop-blur-md text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-xl shadow-lg flex items-center gap-1.5 transition cursor-pointer border border-white/10"
            title="Ver Ficha Técnica Detallada"
          >
            <i className="fa-solid fa-file-invoice text-servimeta-400"></i>
            <span>Ficha</span>
          </button>
          <a
            href={googleSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white/95 hover:bg-white backdrop-blur-md text-zinc-800 text-[11px] font-semibold px-2.5 py-1.5 rounded-xl shadow-lg flex items-center gap-1.5 transition border border-zinc-200/80"
            title="Buscar referencia en Google Imágenes"
          >
            <i className="fa-solid fa-magnifying-glass text-servimeta-700"></i>
            <span>Web</span>
          </a>
          {canEdit && (
            <button
              type="button"
              onClick={() => onOpenImageModal(item)}
              className="bg-servimeta-800/95 hover:bg-servimeta-700 backdrop-blur-md text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-xl shadow-lg flex items-center gap-1.5 transition cursor-pointer border border-servimeta-500/30"
              title="Subir foto o dibujo técnico desde tu PC o URL"
            >
              <i className="fa-solid fa-camera"></i>
              <span>Foto / Plano</span>
            </button>
          )}
        </div>
      </div>

      {/* Contenido de la Tarjeta */}
      <div className="p-4 flex flex-col flex-grow gap-2.5">
        {/* Fila superior: Categoría + Stock */}
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-[10px] uppercase tracking-wide font-bold px-2 py-0.5 rounded-md border truncate ${badgeClasses}`}
            title={item.category}
          >
            {item.category}
          </span>
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => canEdit && onToggleStock(item)}
            title={
              canEdit
                ? 'Clic para cambiar disponibilidad en PostgreSQL'
                : 'Disponibilidad en almacén'
            }
            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border transition flex items-center gap-1.5 shrink-0 ${
              canEdit ? 'cursor-pointer hover:opacity-80' : 'cursor-default'
            } ${
              item.en_stock !== false
                ? 'text-emerald-700 bg-emerald-50/90 border-emerald-200/80'
                : 'text-rose-700 bg-rose-50/90 border-rose-200/80'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                item.en_stock !== false ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
            <span>{item.en_stock !== false ? 'Stock' : 'Agotado'}</span>
          </button>
        </div>

        {/* Título */}
        <div className="space-y-0.5">
          <h3
            onClick={() => onOpenDatasheet(item)}
            className="font-display text-[13px] font-bold text-zinc-900 hover:text-servimeta-700 cursor-pointer leading-snug line-clamp-2 transition-colors"
            title={item.title}
          >
            {item.title}
          </h3>
          {item.titulo_en && (
            <p
              className="text-[10.5px] font-medium text-indigo-700/90 line-clamp-1"
              title={`[EN] ${item.titulo_en}`}
            >
              EN: {item.titulo_en}
            </p>
          )}
          {item.titulo_cn && (
            <p
              className="text-[10.5px] font-medium text-zinc-500 line-clamp-1"
              title={`[CN] ${item.titulo_cn}`}
            >
              CN: {item.titulo_cn}
            </p>
          )}
        </div>

        {/* Descripción limpia sin caja pesada */}
        <p
          className="text-xs text-zinc-500 leading-relaxed line-clamp-2"
          title={item.description}
        >
          {item.description}
        </p>

        {/* Identificadores / Unidad compactos */}
        <div
          className="bg-zinc-50/90 border border-zinc-200/60 rounded-xl px-2.5 py-2 text-[11px] text-zinc-700 leading-snug"
          title={item.specs}
        >
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-servimeta-800 mb-0.5">
            <span className="flex items-center gap-1.5">
              <i className="fa-solid fa-barcode text-[9px]"></i>
              <span>Especificaciones</span>
            </span>
            {(item.unidad_medida || item.unidad_medida_cn) && (
              <span className="font-mono text-[9.5px] text-zinc-600 bg-white border border-zinc-200 px-1.5 py-0.2 rounded normal-case">
                {[item.unidad_medida, item.unidad_medida_cn].filter(Boolean).join(' / ')}
              </span>
            )}
          </div>
          <p className="line-clamp-2 text-zinc-600 font-mono text-[10.5px]">
            {item.specs}
          </p>
        </div>

        {/* Proveedor + Precio Referencia alineado al fondo del cuerpo */}
        <div className="mt-auto pt-1 flex items-center justify-between gap-2 text-[11px]">
          <div className="min-w-0 flex items-center gap-1.5 text-zinc-500">
            <i className="fa-solid fa-store text-amber-600/90 text-[10px] shrink-0"></i>
            <span
              className="truncate font-medium text-zinc-700"
              title={
                item.proveedor_nombre ||
                'Distribuidor Autorizado de Materiales Eléctricos'
              }
            >
              {item.proveedor_nombre || 'Distribuidor Autorizado'}
            </span>
            {safeExternalUrl(item.proveedor_url) && (
              <a
                href={safeExternalUrl(item.proveedor_url)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-servimeta-700 hover:text-servimeta-900 shrink-0 no-print"
                title="Ir a tienda / cotizar"
              >
                <i className="fa-solid fa-arrow-up-right-from-square text-[9px]"></i>
              </a>
            )}
          </div>

          {hasPrice && (
            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-mono font-bold px-2 py-0.5 rounded-md text-[11px] tabular-nums shrink-0">
              ${Number(item.precio_referencia).toFixed(2)}
            </span>
          )}
        </div>

        {/* Barra inferior de Acciones */}
        <div className="pt-2.5 border-t border-zinc-100 flex items-center justify-between gap-2 text-xs no-print">
          {canComputos ? (
            reqItem ? (
              <div className="flex items-center gap-1 bg-servimeta-50 border border-servimeta-200 rounded-xl p-0.5">
                <button
                  type="button"
                  onClick={() => onUpdateReqQty(item.id, reqItem.cantidad - 1)}
                  className="w-6 h-6 rounded-lg bg-white hover:bg-servimeta-100 text-servimeta-800 font-bold flex items-center justify-center shadow-2xs cursor-pointer transition"
                  aria-label="Disminuir cantidad"
                >
                  −
                </button>
                <span className="px-1.5 font-mono font-bold text-servimeta-950 text-[11px] tabular-nums">
                  {reqItem.cantidad} {reqItem.unidad}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateReqQty(item.id, reqItem.cantidad + 1)}
                  className="w-6 h-6 rounded-lg bg-white hover:bg-servimeta-100 text-servimeta-800 font-bold flex items-center justify-center shadow-2xs cursor-pointer transition"
                  aria-label="Aumentar cantidad"
                >
                  +
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onAddToReq(item)}
                className="bg-servimeta-50 hover:bg-servimeta-800 text-servimeta-800 hover:text-white border border-servimeta-200/90 hover:border-servimeta-800 font-semibold px-2.5 py-1.5 rounded-xl text-[11px] flex items-center gap-1.5 transition cursor-pointer"
              >
                <i className="fa-solid fa-plus text-[10px]"></i>
                <span>Cómputo</span>
              </button>
            )
          ) : (
            <span className="text-[11px] text-zinc-400 font-medium">
              Solo consulta
            </span>
          )}

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onOpenDatasheet(item)}
              className="text-zinc-700 hover:text-servimeta-800 bg-zinc-100/80 hover:bg-servimeta-50 border border-zinc-200/80 hover:border-servimeta-200 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer"
              title="Ver Ficha Técnica Detallada"
            >
              <i className="fa-solid fa-file-lines text-servimeta-700"></i>
              <span>Ficha</span>
            </button>
            {canEdit && (
              <button
                type="button"
                onClick={() => onEditMaterial(item)}
                className="w-7 h-7 rounded-xl text-zinc-400 hover:text-amber-600 hover:bg-amber-50 flex items-center justify-center transition cursor-pointer"
                title="Editar material"
              >
                <i className="fa-solid fa-pen-to-square text-xs"></i>
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => onDeleteMaterial(item)}
                className="w-7 h-7 rounded-xl text-zinc-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition cursor-pointer"
                title="Eliminar material"
              >
                <i className="fa-solid fa-trash-can text-xs"></i>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
