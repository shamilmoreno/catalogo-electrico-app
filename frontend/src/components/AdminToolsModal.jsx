import React, { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../utils/api';

const ENTIDAD_OPTIONS = [
  { value: 'ALL', label: 'Todas las entidades' },
  { value: 'MATERIAL', label: 'Materiales' },
  { value: 'REQUISICION', label: 'Requisiciones' },
  { value: 'USUARIO', label: 'Usuarios' },
  { value: 'AUTH', label: 'Autenticación' },
];

export default function AdminToolsModal({
  isOpen,
  initialTab = 'bulk',
  currentUser,
  onClose,
  onBulkCompleted,
}) {
  const canEdit = Boolean(currentUser?.puede_editar);
  const canAudit = Boolean(currentUser?.puede_usuarios || currentUser?.rol === 'ADMIN');

  const [activeTab, setActiveTab] = useState(initialTab);

  // Carga masiva de fotos / planos
  const [mediaType, setMediaType] = useState('imagen');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);
  const [bulkError, setBulkError] = useState('');
  const filesInputRef = useRef(null);

  // Auditoría
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [auditEntidad, setAuditEntidad] = useState('ALL');
  const [auditQuery, setAuditQuery] = useState('');
  const [auditError, setAuditError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const targetTab =
      initialTab === 'audit' && canAudit
        ? 'audit'
        : canEdit
        ? 'bulk'
        : canAudit
        ? 'audit'
        : 'bulk';
    setActiveTab(targetTab);
    setBulkResult(null);
    setBulkError('');
    setAuditError('');
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, initialTab, canEdit, canAudit]);

  const fetchAuditLogs = async (entidad = auditEntidad, q = auditQuery) => {
    if (!canAudit) return;
    setLoadingLogs(true);
    setAuditError('');
    try {
      const params = new URLSearchParams();
      params.set('limit', '200');
      if (entidad && entidad !== 'ALL') params.set('entidad', entidad);
      if (q && q.trim()) params.set('q', q.trim());

      const res = await apiFetch(`/audit?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo cargar la auditoría.');
      }
      setLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      setAuditError(err.message || 'Error consultando audit_logs.');
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    if (isOpen && activeTab === 'audit' && canAudit) {
      fetchAuditLogs();
    }
  }, [isOpen, activeTab, auditEntidad]);

  if (!isOpen) return null;

  const handleFilesSelected = (e) => {
    const list = Array.from(e.target.files || []);
    setSelectedFiles(list);
    setBulkResult(null);
    setBulkError('');
    e.target.value = '';
  };

  const runBulkUpload = async (dryRun) => {
    if (selectedFiles.length === 0) {
      setBulkError('Selecciona primero uno o varios archivos.');
      return;
    }
    setProcessing(true);
    setBulkError('');
    try {
      const formData = new FormData();
      formData.append('tipo', mediaType);
      formData.append('dryRun', dryRun ? 'true' : 'false');
      for (const f of selectedFiles) {
        formData.append('archivos', f);
      }

      const res = await apiFetch('/materiales/bulk-media', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo procesar la carga masiva.');
      }

      setBulkResult(data);
      if (!dryRun && data.updatedCount > 0 && onBulkCompleted) {
        onBulkCompleted(data);
      }
    } catch (err) {
      setBulkError(err.message || 'Error procesando archivos.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-zinc-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-5 no-print overflow-y-auto animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-5xl w-full shadow-float border border-zinc-200/80 flex flex-col max-h-[92vh] overflow-hidden animate-scale-in">
        {/* Cabecera */}
        <div className="bg-zinc-950 text-white px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b-2 border-servimeta-800 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-servimeta-800 flex items-center justify-center text-white shadow border border-white/15 shrink-0">
              <i className="fa-solid fa-toolbox text-base"></i>
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold">
                Herramientas Avanzadas
              </h2>
              <p className="text-xs text-zinc-400">
                Carga masiva de imágenes/planos por código y registro de auditoría
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2">
            <div className="bg-zinc-900 p-1 rounded-xl flex text-xs font-semibold border border-zinc-800">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setActiveTab('bulk')}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'bulk'
                      ? 'bg-servimeta-800 text-white shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <i className="fa-solid fa-images"></i>
                  <span>Carga Masiva</span>
                </button>
              )}
              {canAudit && (
                <button
                  type="button"
                  onClick={() => setActiveTab('audit')}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'audit'
                      ? 'bg-servimeta-800 text-white shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <i className="fa-solid fa-shield-halved"></i>
                  <span>Auditoría</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="text-zinc-400 hover:text-white w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center ml-1 cursor-pointer transition"
              aria-label="Cerrar modal"
            >
              <i className="fa-solid fa-xmark text-lg"></i>
            </button>
          </div>
        </div>

        {/* Contenido */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-grow bg-[#f8f9fb] space-y-4">
          {activeTab === 'bulk' ? (
            <>
              <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-zinc-900">
                      Emparejamiento automático por nombre de archivo
                    </h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Nombra tus archivos por <strong>Código Interno</strong> (ej. <code className="font-mono text-zinc-700 bg-zinc-100 px-1 rounded">001-AIS-001.png</code>), <strong>SAP</strong> (ej. <code className="font-mono text-zinc-700 bg-zinc-100 px-1 rounded">600015.jpg</code>) o <strong>ID</strong> (máx. 200 archivos por lote).
                    </p>
                  </div>

                  <div className="flex items-center bg-zinc-100 p-1 rounded-xl border border-zinc-200 shrink-0 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setMediaType('imagen');
                        setBulkResult(null);
                      }}
                      className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${
                        mediaType === 'imagen'
                          ? 'bg-white text-servimeta-800 shadow-2xs'
                          : 'text-zinc-500 hover:text-zinc-800'
                      }`}
                    >
                      Fotografías
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMediaType('dibujo');
                        setBulkResult(null);
                      }}
                      className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${
                        mediaType === 'dibujo'
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'text-zinc-500 hover:text-zinc-800'
                      }`}
                    >
                      Dibujos Técnicos
                    </button>
                  </div>
                </div>

                <input
                  ref={filesInputRef}
                  type="file"
                  multiple
                  accept={
                    mediaType === 'dibujo'
                      ? 'image/jpeg,image/png,image/webp,image/gif,image/bmp,image/svg+xml,application/pdf,.pdf'
                      : 'image/jpeg,image/png,image/webp,image/gif,image/bmp,image/svg+xml'
                  }
                  onChange={handleFilesSelected}
                  className="hidden"
                />

                <div
                  onClick={() => filesInputRef.current?.click()}
                  className="border-2 border-dashed border-zinc-300 hover:border-indigo-500 bg-zinc-50/80 hover:bg-indigo-50/30 rounded-2xl p-6 text-center cursor-pointer transition"
                >
                  <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center mx-auto mb-2.5">
                    <i className="fa-solid fa-folder-open text-xl"></i>
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-zinc-800">
                    {selectedFiles.length > 0
                      ? `${selectedFiles.length} archivo(s) listos para validar`
                      : 'Haz clic para seleccionar múltiples archivos'}
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    {mediaType === 'dibujo'
                      ? 'PNG, JPG, WEBP, GIF, SVG o PDF acotado (hasta 15 MB c/u)'
                      : 'JPG, PNG, WEBP, GIF o SVG (hasta 15 MB c/u)'}
                  </p>
                </div>

                {bulkError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold flex items-center gap-2">
                    <i className="fa-solid fa-circle-exclamation"></i>
                    <span>{bulkError}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2">
                  {selectedFiles.length > 0 && (
                    <button
                      type="button"
                      disabled={processing}
                      onClick={() => {
                        setSelectedFiles([]);
                        setBulkResult(null);
                      }}
                      className="px-3.5 py-2 text-xs font-semibold text-zinc-500 hover:text-zinc-800 cursor-pointer"
                    >
                      Limpiar selección
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={processing || selectedFiles.length === 0}
                    onClick={() => runBulkUpload(true)}
                    className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <i className={`fa-solid ${processing ? 'fa-circle-notch fa-spin' : 'fa-magnifying-glass'}`}></i>
                    <span>Simular / Vista Previa</span>
                  </button>
                  <button
                    type="button"
                    disabled={processing || selectedFiles.length === 0}
                    onClick={() => runBulkUpload(false)}
                    className="px-4 py-2 bg-servimeta-800 hover:bg-servimeta-700 disabled:opacity-40 text-white text-xs font-semibold rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <i className={`fa-solid ${processing ? 'fa-circle-notch fa-spin' : 'fa-cloud-arrow-up'}`}></i>
                    <span>Aplicar y Guardar en BD</span>
                  </button>
                </div>
              </div>

              {bulkResult && (
                <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-display text-sm font-bold text-zinc-900">
                      {bulkResult.dryRun
                        ? 'Resultado de la simulación (aún no se ha guardado nada)'
                        : `¡Carga aplicada! ${bulkResult.updatedCount} archivo(s) vinculados en PostgreSQL`}
                    </h4>
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        {bulkResult.matched?.length || 0} coinciden
                      </span>
                      <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 rounded-full">
                        {bulkResult.unmatched?.length || 0} sin coincidencia
                      </span>
                    </div>
                  </div>

                  {bulkResult.matched?.length > 0 && (
                    <div className="max-h-52 overflow-y-auto border border-zinc-200/80 rounded-xl divide-y divide-zinc-100 text-xs">
                      {bulkResult.matched.map((m, i) => (
                        <div key={i} className="px-3 py-2 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <span className="font-mono font-bold text-emerald-700">
                              {m.filename}
                            </span>
                            <span className="mx-1.5 text-zinc-400">→</span>
                            <span className="font-mono font-semibold text-zinc-800">
                              {m.codigo_interno || `#${m.material_id}`}
                            </span>{' '}
                            <span className="text-zinc-500">{m.titulo}</span>
                          </div>
                          <span className="text-[10px] font-semibold bg-zinc-100 text-zinc-600 px-2 py-0.5 rounded shrink-0">
                            {m.matchedBy}{m.replacesExisting ? ' • reemplaza' : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {bulkResult.unmatched?.length > 0 && (
                    <div className="max-h-40 overflow-y-auto border border-amber-200 rounded-xl bg-amber-50/40 divide-y divide-amber-100 text-xs">
                      {bulkResult.unmatched.map((u, i) => (
                        <div key={i} className="px-3 py-2 flex items-center justify-between gap-3">
                          <span className="font-mono font-bold text-amber-900">{u.filename}</span>
                          <span className="text-[11px] text-amber-700">{u.reason}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            /* Pestaña 2: Registro de Auditoría */
            <div className="space-y-3">
              <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5">
                <select
                  value={auditEntidad}
                  onChange={(e) => setAuditEntidad(e.target.value)}
                  className="px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs font-semibold text-zinc-700 cursor-pointer"
                >
                  {ENTIDAD_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <div className="relative flex-grow">
                  <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-xs" />
                  <input
                    type="text"
                    value={auditQuery}
                    onChange={(e) => setAuditQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') fetchAuditLogs(auditEntidad, auditQuery);
                    }}
                    placeholder="Buscar por usuario, acción, código o detalle..."
                    className="w-full pl-8 pr-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-servimeta-600/20"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => fetchAuditLogs(auditEntidad, auditQuery)}
                  className="px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold rounded-xl cursor-pointer transition shrink-0"
                >
                  <i className="fa-solid fa-rotate mr-1.5"></i>
                  Actualizar
                </button>
              </div>

              {auditError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
                  {auditError}
                </div>
              )}

              <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card overflow-hidden">
                {loadingLogs ? (
                  <div className="text-center py-12 text-xs text-zinc-500">
                    <i className="fa-solid fa-circle-notch fa-spin text-xl text-servimeta-700 mb-2"></i>
                    <p>Consultando audit_logs...</p>
                  </div>
                ) : logs.length === 0 ? (
                  <div className="text-center py-12 text-xs text-zinc-500">
                    No hay eventos registrados con los filtros actuales.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-zinc-50 border-b border-zinc-200 text-[10.5px] uppercase tracking-wider text-zinc-500 font-bold">
                          <th className="py-2.5 px-3">Fecha / Hora</th>
                          <th className="py-2.5 px-3">Usuario</th>
                          <th className="py-2.5 px-3">Acción</th>
                          <th className="py-2.5 px-3">Entidad</th>
                          <th className="py-2.5 px-3">Detalle</th>
                          <th className="py-2.5 px-3">IP</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {logs.map((log) => (
                          <tr key={log.id} className="hover:bg-zinc-50/70">
                            <td className="py-2 px-3 font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                              {new Date(log.created_at).toLocaleString('es-ES')}
                            </td>
                            <td className="py-2 px-3 font-semibold text-zinc-800 whitespace-nowrap">
                              {log.username || '—'}
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              <span className="font-mono text-[10px] font-bold bg-zinc-100 text-zinc-800 border border-zinc-200 px-2 py-0.5 rounded-md">
                                {log.accion}
                              </span>
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap text-[11px] font-semibold text-servimeta-800">
                              {log.entidad}
                              {log.entidad_id ? ` #${log.entidad_id}` : ''}
                            </td>
                            <td className="py-2 px-3 text-zinc-600 max-w-md truncate" title={log.detalle}>
                              {log.detalle || '—'}
                            </td>
                            <td className="py-2 px-3 font-mono text-[10px] text-zinc-400 whitespace-nowrap">
                              {log.ip_address || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
