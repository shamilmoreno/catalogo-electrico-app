import React from 'react';
import ProductCard, { CategorySVG } from './ProductCard';
import { getFamiliaBadgeClasses } from './FamiliasModal';
import { resolveMediaUrl } from '../utils/api';

export default function CatalogGrid({
  items,
  customImages,
  familiasColorMap = {},
  currentUser,
  reqItemsMap = {},
  viewMode = 'grid',
  hasActiveFilters = false,
  onResetFilters,
  onAddToReq,
  onUpdateReqQty,
  onOpenImageModal,
  onOpenDatasheet,
  onEditMaterial,
  onDeleteMaterial,
  onToggleStock,
}) {
  if (!items || items.length === 0) {
    return (
      <div className="text-center py-16 px-4 bg-white rounded-2xl border border-zinc-200/80 shadow-card mt-2 no-print">
        <div className="w-16 h-16 bg-servimeta-50 text-servimeta-700 border border-servimeta-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <i className="fa-solid fa-box-open text-2xl"></i>
        </div>
        <h3 className="font-display text-lg font-bold text-zinc-900">
          No se encontraron materiales
        </h3>
        <p className="text-xs sm:text-sm text-zinc-500 max-w-md mx-auto mt-1.5 leading-relaxed">
          No hay coincidencias con los filtros o términos de búsqueda actuales.
        </p>
        {hasActiveFilters && onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 px-4 py-2 bg-servimeta-800 hover:bg-servimeta-700 text-white text-xs font-semibold rounded-xl shadow-sm transition inline-flex items-center gap-2 cursor-pointer"
          >
            <i className="fa-solid fa-rotate-left text-[11px]"></i>
            <span>Restablecer todos los filtros</span>
          </button>
        )}
      </div>
    );
  }

  if (viewMode === 'table') {
    const canEdit = Boolean(currentUser?.puede_editar);
    const canDelete = Boolean(currentUser?.puede_eliminar);
    const canComputos = Boolean(currentUser?.puede_computos);

    return (
      <div className="bg-white rounded-2xl border border-zinc-200/85 shadow-card overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full min-w-[820px] text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50/90 border-b border-zinc-200/80 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                <th className="py-3 px-4 w-16 whitespace-nowrap">ID</th>
                <th className="py-3 px-3 min-w-[280px]">Material y Especificaciones</th>
                <th className="py-3 px-3 whitespace-nowrap">Familia</th>
                <th className="py-3 px-3 text-center whitespace-nowrap">Estado</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Ref. USD</th>
                <th className="py-3 px-4 text-right whitespace-nowrap no-print">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-xs">
              {items.map((item) => {
                const activeImage = resolveMediaUrl(
                  item.imagen_url || customImages[item.title]
                );
                const reqItem = reqItemsMap[item.id];
                const badgeClasses = familiasColorMap[item.category]
                  ? getFamiliaBadgeClasses(familiasColorMap[item.category])
                  : 'bg-servimeta-50 text-servimeta-800 border-servimeta-200';
                const hasPrice =
                  item.precio_referencia != null &&
                  Number(item.precio_referencia) > 0;

                return (
                  <tr
                    key={item.id}
                    className={`transition-colors ${
                      reqItem
                        ? 'bg-servimeta-50/40 hover:bg-servimeta-50/70'
                        : 'hover:bg-zinc-50/80'
                    }`}
                  >
                    <td className="py-3 px-4 align-top whitespace-nowrap">
                      <span
                        className="inline-block font-mono text-[11px] font-bold text-zinc-700 bg-zinc-100 px-2 py-0.5 rounded-md tabular-nums"
                        title={`ID interno BD #${item.id}`}
                      >
                        {item.codigo_interno || `#${item.id}`}
                      </span>
                      {item.codigo_sap && (
                        <div className="text-[9.5px] font-mono text-zinc-400 mt-1">
                          SAP: {item.codigo_sap}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-start gap-3">
                        <div
                          onClick={() => onOpenDatasheet(item)}
                          className="w-11 h-11 rounded-xl bg-zinc-50 border border-zinc-200/70 flex items-center justify-center shrink-0 overflow-hidden cursor-pointer"
                        >
                          {activeImage ? (
                            <img
                              src={activeImage}
                              alt={item.title}
                              loading="lazy"
                              className="w-full h-full object-contain p-1"
                            />
                          ) : (
                            <div className="w-10 h-10">
                              <CategorySVG category={item.category} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onOpenDatasheet(item)}
                              className="font-display font-bold text-zinc-900 hover:text-servimeta-700 text-left transition cursor-pointer"
                            >
                              {item.title}
                            </button>
                            {item.dibujo_tecnico_url && (
                              <span
                                className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-bold px-1.5 py-0.2 rounded inline-flex items-center gap-0.5"
                                title="Contiene dibujo técnico / plano acotado"
                              >
                                <i className="fa-solid fa-compass-drafting text-[8px]"></i>
                                <span>PLANO</span>
                              </span>
                            )}
                            {item.datasheet_url && (
                              <span className="bg-rose-50 text-rose-700 border border-rose-200 text-[9px] font-bold px-1.5 py-0.2 rounded">
                                PDF
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-500 line-clamp-1 mt-0.5">
                            {item.titulo_en
                              ? `EN: ${item.titulo_en}`
                              : item.specs || item.description}
                          </p>
                          {item.titulo_cn && (
                            <p className="text-[10.5px] text-zinc-400 line-clamp-1">
                              CN: {item.titulo_cn}
                            </p>
                          )}
                          {item.proveedor_nombre && (
                            <p className="text-[10px] text-zinc-400 mt-0.5 truncate">
                              <i className="fa-solid fa-store text-amber-500 mr-1"></i>
                              {item.proveedor_nombre}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3 align-middle whitespace-nowrap">
                      <span
                        className={`inline-block text-[10px] uppercase font-bold px-2 py-0.5 rounded-md border max-w-[180px] truncate ${badgeClasses}`}
                        title={item.category}
                      >
                        {item.category}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-center align-middle whitespace-nowrap">
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => canEdit && onToggleStock(item)}
                        className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2.5 py-1 rounded-full border transition ${
                          canEdit ? 'cursor-pointer hover:opacity-80' : 'cursor-default'
                        } ${
                          item.en_stock !== false
                            ? 'text-emerald-700 bg-emerald-50 border-emerald-200/80'
                            : 'text-rose-700 bg-rose-50 border-rose-200/80'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.en_stock !== false ? 'bg-emerald-500' : 'bg-rose-500'
                          }`}
                        />
                        <span>{item.en_stock !== false ? 'Stock' : 'Agotado'}</span>
                      </button>
                    </td>

                    <td className="py-3 px-3 text-right align-middle font-mono font-bold tabular-nums whitespace-nowrap">
                      {hasPrice ? (
                        <span className="text-emerald-700">
                          ${Number(item.precio_referencia).toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-zinc-300">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4 align-middle whitespace-nowrap no-print">
                      <div className="flex items-center justify-end gap-1.5">
                        {canComputos &&
                          (reqItem ? (
                            <div className="flex items-center gap-1 bg-servimeta-50 border border-servimeta-200 rounded-lg p-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateReqQty(item.id, reqItem.cantidad - 1)
                                }
                                className="w-5 h-5 rounded bg-white hover:bg-servimeta-100 text-servimeta-800 font-bold flex items-center justify-center cursor-pointer"
                              >
                                −
                              </button>
                              <span className="px-1 font-mono font-bold text-servimeta-950 text-[11px] tabular-nums">
                                {reqItem.cantidad}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateReqQty(item.id, reqItem.cantidad + 1)
                                }
                                className="w-5 h-5 rounded bg-white hover:bg-servimeta-100 text-servimeta-800 font-bold flex items-center justify-center cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onAddToReq(item)}
                              className="px-2 py-1 bg-servimeta-50 hover:bg-servimeta-800 text-servimeta-800 hover:text-white border border-servimeta-200 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                              title="Agregar a Cómputo"
                            >
                              <i className="fa-solid fa-plus"></i>
                            </button>
                          ))}

                        <button
                          type="button"
                          onClick={() => onOpenDatasheet(item)}
                          className="px-2.5 py-1 bg-zinc-100 hover:bg-servimeta-50 text-zinc-700 hover:text-servimeta-800 border border-zinc-200 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                          title="Ficha Técnica"
                        >
                          Ficha
                        </button>

                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => onOpenImageModal(item)}
                            className="w-7 h-7 rounded-lg text-zinc-400 hover:text-servimeta-700 hover:bg-servimeta-50 flex items-center justify-center transition cursor-pointer"
                            title="Cambiar Foto"
                          >
                            <i className="fa-solid fa-camera text-xs"></i>
                          </button>
                        )}
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => onEditMaterial(item)}
                            className="w-7 h-7 rounded-lg text-zinc-400 hover:text-amber-600 hover:bg-amber-50 flex items-center justify-center transition cursor-pointer"
                            title="Editar"
                          >
                            <i className="fa-solid fa-pen-to-square text-xs"></i>
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteMaterial(item)}
                            className="w-7 h-7 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition cursor-pointer"
                            title="Eliminar"
                          >
                            <i className="fa-solid fa-trash-can text-xs"></i>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 grid-print">
      {items.map((item) => (
        <ProductCard
          key={item.id}
          item={item}
          customImg={customImages[item.title]}
          familiaColor={familiasColorMap[item.category]}
          currentUser={currentUser}
          reqItem={reqItemsMap[item.id]}
          onAddToReq={onAddToReq}
          onUpdateReqQty={onUpdateReqQty}
          onOpenImageModal={onOpenImageModal}
          onOpenDatasheet={onOpenDatasheet}
          onEditMaterial={onEditMaterial}
          onDeleteMaterial={onDeleteMaterial}
          onToggleStock={onToggleStock}
        />
      ))}
    </div>
  );
}
