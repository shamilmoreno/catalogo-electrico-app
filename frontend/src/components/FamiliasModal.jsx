import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';

const BADGE_COLORS = [
  { id: 'servimeta', label: 'Vino Servimeta', classes: 'bg-servimeta-50 text-servimeta-800 border-servimeta-200/80' },
  { id: 'rose', label: 'Rojo / Protección', classes: 'bg-rose-50 text-rose-800 border-rose-200/80' },
  { id: 'amber', label: 'Ámbar / Oro', classes: 'bg-amber-50 text-amber-800 border-amber-200/80' },
  { id: 'emerald', label: 'Verde Esmeralda', classes: 'bg-emerald-50 text-emerald-800 border-emerald-200/80' },
  { id: 'slate', label: 'Gris Estructural', classes: 'bg-slate-100 text-slate-800 border-slate-200/90' },
  { id: 'stone', label: 'Bronce / Conductores', classes: 'bg-stone-100 text-stone-800 border-stone-200/90' },
  { id: 'orange', label: 'Naranja / Civil', classes: 'bg-orange-50 text-orange-800 border-orange-200/80' },
  { id: 'teal', label: 'Turquesa / Ductos', classes: 'bg-teal-50 text-teal-800 border-teal-200/80' },
  { id: 'blue', label: 'Azul Técnico', classes: 'bg-blue-50 text-blue-800 border-blue-200/80' },
  { id: 'sky', label: 'Celeste / Red', classes: 'bg-sky-50 text-sky-800 border-sky-200/80' },
  { id: 'indigo', label: 'Índigo Industrial', classes: 'bg-indigo-50 text-indigo-800 border-indigo-200/80' },
  { id: 'violet', label: 'Violeta Técnico', classes: 'bg-violet-50 text-violet-800 border-violet-200/80' },
  { id: 'cyan', label: 'Cian / Líneas', classes: 'bg-cyan-50 text-cyan-800 border-cyan-200/80' },
];

export function getFamiliaBadgeClasses(colorId) {
  const found = BADGE_COLORS.find((c) => c.id === colorId);
  return found ? found.classes : 'bg-servimeta-50 text-servimeta-800 border-servimeta-200/80';
}

export default function FamiliasModal({
  isOpen,
  onClose,
  familias = [],
  currentUser,
  onFamiliasChanged,
  onSelectFamiliaFilter,
  apiBaseUrl = 'http://localhost:3000/api',
}) {
  const [editingId, setEditingId] = useState(null);
  const [nombre, setNombre] = useState('');
  const [codigo, setCodigo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [proveedorSugerido, setProveedorSugerido] = useState('');
  const [colorBadge, setColorBadge] = useState('servimeta');

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);
  const [searchFam, setSearchFam] = useState('');
  const [reassignTarget, setReassignTarget] = useState({});

  const canManage = Boolean(
    currentUser?.puede_crear || currentUser?.puede_editar || currentUser?.puede_usuarios
  );
  const canDelete = Boolean(currentUser?.puede_eliminar || currentUser?.puede_usuarios);

  const resetForm = () => {
    setEditingId(null);
    setNombre('');
    setCodigo('');
    setDescripcion('');
    setProveedorSugerido('');
    setColorBadge('servimeta');
  };

  useEffect(() => {
    if (isOpen) {
      setStatusMsg(null);
      resetForm();
      const handleEsc = (e) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleEsc);
      return () => window.removeEventListener('keydown', handleEsc);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSelectEdit = (fam) => {
    setEditingId(fam.id);
    setNombre(fam.nombre || '');
    setCodigo(fam.codigo || '');
    setDescripcion(fam.descripcion || '');
    setProveedorSugerido(fam.proveedor_sugerido || '');
    setColorBadge(fam.color_badge || 'servimeta');
    setStatusMsg(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) {
      setStatusMsg({
        type: 'error',
        text: 'El nombre de la Familia es obligatorio.',
      });
      return;
    }

    setSaving(true);
    setStatusMsg(null);
    try {
      const url = editingId ? `/familias/${editingId}` : '/familias';
      const method = editingId ? 'PUT' : 'POST';

      const res = await apiFetch(url, {
        method,
        body: JSON.stringify({
          nombre: nombre.trim(),
          codigo: codigo.trim().toUpperCase(),
          descripcion: descripcion.trim(),
          proveedor_sugerido: proveedorSugerido.trim(),
          color_badge: colorBadge,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo guardar la Familia.');
      }

      setStatusMsg({
        type: 'success',
        text: data.message || 'Familia guardada correctamente en PostgreSQL.',
      });
      resetForm();
      if (onFamiliasChanged) {
        await onFamiliasChanged(data.old_nombre, data.familia?.nombre);
      }
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.message,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (fam) => {
    const count = Number(fam.total_materiales) || 0;
    let query = '';

    if (count > 0) {
      const targetName = reassignTarget[fam.id];
      if (!targetName) {
        setStatusMsg({
          type: 'error',
          text: `La familia "${fam.nombre}" tiene ${count} materiales. Selecciona en el desplegable a qué familia deseas moverlos antes de eliminarla.`,
        });
        return;
      }
      if (
        !window.confirm(
          `¿Eliminar la familia "${fam.nombre}" y mover sus ${count} materiales a la familia "${targetName}"?`
        )
      ) {
        return;
      }
      query = `?reasignar_a=${encodeURIComponent(targetName)}`;
    } else {
      if (!window.confirm(`¿Estás seguro de eliminar la familia "${fam.nombre}"?`)) {
        return;
      }
    }

    try {
      const res = await apiFetch(`/familias/${fam.id}${query}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo eliminar la familia.');
      }

      setStatusMsg({
        type: 'success',
        text: data.message || 'Familia eliminada correctamente.',
      });
      if (editingId === fam.id) resetForm();
      if (onFamiliasChanged) {
        await onFamiliasChanged();
      }
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.message,
      });
    }
  };

  const filteredFamilias = familias.filter((f) => {
    const q = searchFam.toLowerCase().trim();
    if (!q) return true;
    return (
      (f.nombre || '').toLowerCase().includes(q) ||
      (f.codigo || '').toLowerCase().includes(q) ||
      (f.descripcion || '').toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 bg-zinc-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-5 no-print overflow-y-auto animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-6xl w-full shadow-float border border-zinc-200/80 overflow-hidden my-4 flex flex-col max-h-[92vh] animate-scale-in">
        {/* Cabecera */}
        <div className="bg-zinc-950 text-white px-5 sm:px-6 py-4 flex items-center justify-between border-b-2 border-servimeta-800 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-servimeta-600 to-servimeta-900 flex items-center justify-center text-white shadow border border-servimeta-400/30 shrink-0">
              <i className="fa-solid fa-layer-group text-base"></i>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-base sm:text-lg font-bold">
                  Gestión de Familias de Materiales
                </h2>
                <span className="bg-servimeta-500/20 text-servimeta-200 border border-servimeta-400/30 text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full tabular-nums">
                  {familias.length} Familias
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                <strong className="text-servimeta-300">Servimeta C.A.</strong> • Crea, edita o reorganiza las familias técnicas del catálogo
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center transition cursor-pointer"
            aria-label="Cerrar modal"
          >
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        {/* Cuerpo Principal */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-grow bg-[#f8f9fb]">
          {statusMsg && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
                statusMsg.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <i
                  className={`fa-solid ${
                    statusMsg.type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'
                  } text-sm`}
                ></i>
                <span>{statusMsg.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setStatusMsg(null)}
                className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Columna Izquierda: Formulario */}
            {canManage && (
              <div className="lg:col-span-5 bg-white rounded-2xl border border-zinc-200/80 p-5 shadow-card h-fit">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-zinc-100">
                  <h3 className="font-display text-sm font-bold text-zinc-900 flex items-center gap-2">
                    <i
                      className={`fa-solid ${
                        editingId
                          ? 'fa-pen-to-square text-servimeta-700'
                          : 'fa-folder-plus text-emerald-600'
                      }`}
                    ></i>
                    <span>
                      {editingId
                        ? `Editar Familia #${editingId}`
                        : 'Crear Nueva Familia'}
                    </span>
                  </h3>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="text-xs text-servimeta-700 hover:underline font-semibold cursor-pointer"
                    >
                      + Nueva
                    </button>
                  )}
                </div>

                <form onSubmit={handleSubmit} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-8">
                      <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                        Nombre de la Familia <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                        placeholder="Ej. Luminarias y Alumbrado"
                        className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                        Código Prefijo
                      </label>
                      <input
                        type="text"
                        value={codigo}
                        onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                        placeholder="FAM-LUM"
                        className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs font-mono uppercase focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
                      />
                    </div>
                  </div>

                  {editingId && (
                    <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                      <i className="fa-solid fa-wand-magic-sparkles mr-1.5"></i>
                      Si renombras esta familia, sus materiales se actualizarán automáticamente.
                    </p>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                      Descripción Técnica Predeterminada
                    </label>
                    <textarea
                      rows={2}
                      value={descripcion}
                      onChange={(e) => setDescripcion(e.target.value)}
                      placeholder="Descripción base para autocompletar materiales..."
                      className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                      Proveedor de Referencia Sugerido
                    </label>
                    <input
                      type="text"
                      value={proveedorSugerido}
                      onChange={(e) => setProveedorSugerido(e.target.value)}
                      placeholder="Ej. Suministros Eléctricos / Fabricante"
                      className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-zinc-700 mb-1.5">
                      Color de Etiqueta
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                      {BADGE_COLORS.map((col) => (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => setColorBadge(col.id)}
                          className={`px-2 py-1.5 rounded-lg text-[10px] font-bold border text-center truncate transition cursor-pointer ${
                            col.classes
                          } ${
                            colorBadge === col.id
                              ? 'ring-2 ring-zinc-900 shadow-sm scale-[1.02]'
                              : 'opacity-75 hover:opacity-100'
                          }`}
                        >
                          {col.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 flex items-center justify-end gap-2 border-t border-zinc-100">
                    {editingId && (
                      <button
                        type="button"
                        onClick={resetForm}
                        className="px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold rounded-xl cursor-pointer transition"
                      >
                        Cancelar
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={saving}
                      className={`px-4 py-2 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition ${
                        editingId
                          ? 'bg-servimeta-800 hover:bg-servimeta-700'
                          : 'bg-emerald-600 hover:bg-emerald-500'
                      }`}
                    >
                      <i
                        className={`fa-solid ${
                          editingId ? 'fa-floppy-disk' : 'fa-plus'
                        }`}
                      ></i>
                      <span>
                        {saving
                          ? 'Guardando...'
                          : editingId
                          ? 'Actualizar Familia'
                          : 'Crear Familia'}
                      </span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Columna Derecha: Listado */}
            <div
              className={`${
                canManage ? 'lg:col-span-7' : 'lg:col-span-12'
              } bg-white rounded-2xl border border-zinc-200/80 p-5 shadow-card flex flex-col`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-3 border-b border-zinc-100">
                <h3 className="font-display text-sm font-bold text-zinc-900 flex items-center gap-2">
                  <i className="fa-solid fa-boxes-stacked text-servimeta-700"></i>
                  <span>Familias Registradas ({filteredFamilias.length})</span>
                </h3>

                <div className="relative w-full sm:w-64">
                  <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-xs"></i>
                  <input
                    type="text"
                    value={searchFam}
                    onChange={(e) => setSearchFam(e.target.value)}
                    placeholder="Buscar familia o código..."
                    className="w-full pl-8 pr-3 py-1.5 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 transition"
                  />
                </div>
              </div>

              <div className="space-y-2.5 max-h-[56vh] overflow-y-auto pr-1">
                {filteredFamilias.map((fam) => {
                  const matCount = Number(fam.total_materiales) || 0;
                  const otherFamilias = familias.filter((o) => o.id !== fam.id);

                  return (
                    <div
                      key={fam.id}
                      className={`p-3.5 rounded-xl border transition flex flex-col gap-2 ${
                        editingId === fam.id
                          ? 'bg-servimeta-50/70 border-servimeta-400 ring-1 ring-servimeta-400/50'
                          : 'bg-zinc-50/60 border-zinc-200/80 hover:border-zinc-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-mono font-bold bg-zinc-900 text-servimeta-300 px-2 py-0.5 rounded-md">
                              {fam.codigo || 'FAM'}
                            </span>
                            <span
                              className={`text-xs font-bold px-2.5 py-0.5 rounded-md border ${getFamiliaBadgeClasses(
                                fam.color_badge
                              )}`}
                            >
                              {fam.nombre}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                if (onSelectFamiliaFilter) {
                                  onSelectFamiliaFilter(fam.nombre);
                                  onClose();
                                }
                              }}
                              className="text-[11px] font-semibold bg-white hover:bg-servimeta-50 text-zinc-700 hover:text-servimeta-800 border border-zinc-200 px-2.5 py-0.5 rounded-full transition cursor-pointer tabular-nums"
                              title="Filtrar catálogo por esta familia"
                            >
                              <i className="fa-solid fa-filter text-[9px] mr-1 text-servimeta-700"></i>
                              {matCount} {matCount === 1 ? 'ítem' : 'ítems'}
                            </button>
                          </div>

                          {fam.descripcion && (
                            <p className="text-xs text-zinc-600 line-clamp-2">
                              {fam.descripcion}
                            </p>
                          )}

                          {fam.proveedor_sugerido && (
                            <p className="text-[11px] text-amber-800 font-medium">
                              <i className="fa-solid fa-store text-amber-600 mr-1"></i>
                              Proveedor ref.: {fam.proveedor_sugerido}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => handleSelectEdit(fam)}
                              className="px-2.5 py-1.5 bg-white hover:bg-servimeta-50 text-zinc-700 hover:text-servimeta-800 border border-zinc-200 hover:border-servimeta-300 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1"
                              title="Editar esta familia"
                            >
                              <i className="fa-solid fa-pen-to-square"></i>
                              <span className="hidden sm:inline">Editar</span>
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(fam)}
                              className="w-8 h-8 bg-white hover:bg-rose-50 text-zinc-400 hover:text-rose-600 border border-zinc-200 hover:border-rose-300 rounded-xl text-xs flex items-center justify-center transition cursor-pointer"
                              title="Eliminar familia"
                            >
                              <i className="fa-solid fa-trash-can"></i>
                            </button>
                          )}
                        </div>
                      </div>

                      {canDelete && matCount > 0 && (
                        <div className="pt-2 border-t border-zinc-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                          <span>
                            Para eliminar ({matCount} ítems), elige familia destino:
                          </span>
                          <select
                            value={reassignTarget[fam.id] || ''}
                            onChange={(e) =>
                              setReassignTarget((prev) => ({
                                ...prev,
                                [fam.id]: e.target.value,
                              }))
                            }
                            className="px-2.5 py-1 bg-white border border-zinc-200 rounded-lg text-[11px] text-zinc-700 focus:outline-none focus:ring-1 focus:ring-servimeta-700"
                          >
                            <option value="">-- Seleccionar destino --</option>
                            {otherFamilias.map((of) => (
                              <option key={of.id} value={of.nombre}>
                                {of.nombre}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Pie del Modal */}
        <div className="bg-white px-6 py-3.5 border-t border-zinc-200 flex items-center justify-between shrink-0">
          <span className="text-xs text-zinc-500">
            Haz clic en el contador de ítems de cualquier familia para filtrar el catálogo.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold rounded-xl cursor-pointer transition"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
