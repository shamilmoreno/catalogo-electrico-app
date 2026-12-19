import React, { useState, useEffect } from 'react';
import { apiFetch, resolveMediaUrl, escapeHtml } from '../utils/api';
import { CategorySVG } from './ProductCard';

function ReqItemThumb({ src, alt, category }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  return (
    <div className="w-11 h-11 rounded-xl bg-zinc-50 border border-zinc-200/70 flex items-center justify-center shrink-0 overflow-hidden">
      {src && !imgError ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-contain p-1"
        />
      ) : (
        <div className="w-10 h-10">
          <CategorySVG category={category} />
        </div>
      )}
    </div>
  );
}

const UNIDADES = ['PZA', 'MTS', 'KG', 'JGO', 'KIT', 'ROLLO', 'UND'];
const NIVELES_TENSION = [
  '13.8 kV / BT (Mixto)',
  'Baja Tensión (120/240V - 208V)',
  'Media Tensión 13.8 kV',
  'Media Tensión 24.0 kV',
  'Media Tensión 34.5 kV',
  'Alta Tensión / Subestación',
];

const ESTADOS_REQUISICION = [
  { value: 'BORRADOR', label: 'Borrador', badge: 'bg-zinc-100 text-zinc-700 border-zinc-300' },
  { value: 'ENVIADA', label: 'Enviada', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  { value: 'APROBADA', label: 'Aprobada', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'COMPRADA', label: 'Comprada', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
];

const EXPORT_LANG_OPTIONS = [
  { value: 'ES', label: 'Solo ES' },
  { value: 'ES_EN', label: 'ES + EN' },
  { value: 'ES_EN_CN', label: 'ES + EN + CN' },
];

function getEstadoMeta(estado) {
  return (
    ESTADOS_REQUISICION.find((e) => e.value === String(estado || 'BORRADOR').toUpperCase()) ||
    ESTADOS_REQUISICION[0]
  );
}

export function inferDefaultUnit(item) {
  const u = (item?.unidad_medida || '').trim().toLowerCase();
  if (u === 'm' || u === 'mts' || u === 'metro' || u === 'metros') return 'MTS';
  if (u === 'roll' || u === 'rollo') return 'ROLLO';
  if (u === 'set' || u === 'jgo' || u === 'juego') return 'JGO';
  if (u === 'kit') return 'KIT';
  if (u === 'kg') return 'KG';
  if (u === 'pcs' || u === 'pc' || u === 'pza') return 'PZA';
  const t = (item?.title || '').toUpperCase();
  if (/CABLE|ALAMBRE|CONDUCTOR|GUAYA|FLEJE/.test(t)) return 'MTS';
  if (/CINTA/.test(t)) return 'ROLLO';
  return 'PZA';
}

export default function RequisitionModal({
  isOpen,
  onClose,
  reqItems,
  materialsImageMap = {},
  customImages = {},
  onUpdateItem,
  onRemoveItem,
  onClearAll,
  onLoadRequisition,
  apiBaseUrl = 'http://localhost:3000/api',
}) {
  const getItemImage = (it) =>
    resolveMediaUrl(
      materialsImageMap[it.material_id || it.id] ||
        it.imagen_url ||
        customImages[it.title]
    );
  const [activeTab, setActiveTab] = useState('builder');

  // Metadatos del proyecto
  const [editingReqId, setEditingReqId] = useState(null);
  const [editingReqCodigo, setEditingReqCodigo] = useState('');
  const [proyecto, setProyecto] = useState('');
  const [solicitante, setSolicitante] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [nivelTension, setNivelTension] = useState(NIVELES_TENSION[0]);
  const [estadoReq, setEstadoReq] = useState('BORRADOR');
  const [observaciones, setObservaciones] = useState('');
  const [exportLang, setExportLang] = useState('ES_EN_CN');

  // Estado de guardado e historial en PostgreSQL
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);
  const [savedRequisiciones, setSavedRequisiciones] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const fetchSavedRequisiciones = async () => {
    try {
      setLoadingHistory(true);
      const res = await apiFetch('/requisiciones');
      if (res.ok) {
        const data = await res.json();
        setSavedRequisiciones(data);
      }
    } catch (e) {
      console.error('Error cargando historial de requisiciones:', e);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setStatusMsg(null);
      fetchSavedRequisiciones();
      const handleEsc = (e) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleEsc);
      return () => window.removeEventListener('keydown', handleEsc);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const totalRenglones = reqItems.length;
  const totalUnidades = reqItems.reduce(
    (acc, it) => acc + (Number(it.cantidad) || 0),
    0
  );
  const totalEstimadoUsd = reqItems.reduce(
    (acc, it) =>
      acc + (Number(it.cantidad) || 0) * (Number(it.precio_referencia) || 0),
    0
  );

  const handleSaveToPostgres = async (asNew = false) => {
    if (!proyecto.trim()) {
      setStatusMsg({
        type: 'error',
        text: 'Por favor ingresa el Nombre del Proyecto u Obra antes de guardar.',
      });
      return;
    }
    if (reqItems.length === 0) {
      setStatusMsg({
        type: 'error',
        text: 'Agrega al menos un material del catálogo a la lista de cómputos.',
      });
      return;
    }

    setSaving(true);
    setStatusMsg(null);
    try {
      const isUpdate = Boolean(editingReqId && !asNew);
      const endpoint = isUpdate ? `/requisiciones/${editingReqId}` : '/requisiciones';
      const method = isUpdate ? 'PUT' : 'POST';

      const res = await apiFetch(endpoint, {
        method,
        body: JSON.stringify({
          proyecto,
          solicitante,
          ubicacion,
          nivel_tension: nivelTension,
          estado: estadoReq,
          observaciones,
          items: reqItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.details || data.error || 'Error al guardar en PostgreSQL');
      }

      setEditingReqId(data.requisicion.id);
      setEditingReqCodigo(data.requisicion.codigo);
      setEstadoReq(data.requisicion.estado || estadoReq);
      setStatusMsg({
        type: 'success',
        text: isUpdate
          ? `¡Requisición ${data.requisicion.codigo} actualizada en PostgreSQL!`
          : `¡Guardado en PostgreSQL con código ${data.requisicion.codigo}!`,
      });
      fetchSavedRequisiciones();
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.message,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExportCSV = () => {
    if (reqItems.length === 0) return;

    const includeEn = exportLang === 'ES_EN' || exportLang === 'ES_EN_CN';
    const includeCn = exportLang === 'ES_EN_CN';
    const csvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const fecha = new Date().toLocaleDateString('es-ES');
    const colHeaders = [
      'ITEM',
      'CÓDIGO INTERNO',
      'CÓDIGO SAP',
      'DESCRIPCIÓN [ES]',
      ...(includeEn ? ['DESCRIPTION [EN]'] : []),
      ...(includeCn ? ['中文名称 [CN]'] : []),
      'FAMILIA',
      'UNIDAD',
      ...(includeCn ? ['单位 [CN]'] : []),
      'CANTIDAD',
      'PRECIO UNIT. REF. (USD)',
      'SUBTOTAL EST. (USD)',
      'ESTRUCTURA / NOTA DE CAMPO',
    ];

    const headerLines = [
      ['SERVIMETA C.A. - RIF: J-30786992-5'],
      ['PLANILLA DE CÓMPUTOS MÉTRICOS Y REQUISICIÓN DE MATERIALES ELÉCTRICOS'],
      ['Proyecto / Obra:', csvCell(proyecto || 'Sin especificar'), 'Fecha:', fecha, 'Estado:', estadoReq],
      ['Solicitante / Ing.:', csvCell(solicitante || 'Sin especificar'), 'Nivel de Tensión:', csvCell(nivelTension)],
      ['Ubicación / Circuito:', csvCell(ubicacion || 'Sin especificar'), 'Total Renglones:', totalRenglones],
      ['Observaciones:', csvCell(observaciones || 'Ninguna'), 'Presupuesto Estimado (USD):', totalEstimadoUsd.toFixed(2)],
      [],
      colHeaders,
    ];

    const itemLines = reqItems.map((it, idx) => {
      const unitPrice = Number(it.precio_referencia) || 0;
      const subtotal = (Number(it.cantidad) || 0) * unitPrice;
      return [
        idx + 1,
        csvCell(it.codigo_interno || `#${it.material_id || it.id}`),
        csvCell(it.codigo_sap || ''),
        csvCell(it.title || ''),
        ...(includeEn ? [csvCell(it.titulo_en || '')] : []),
        ...(includeCn ? [csvCell(it.titulo_cn || '')] : []),
        csvCell(it.category || ''),
        it.unidad || 'PZA',
        ...(includeCn ? [csvCell(it.unidad_medida_cn || '')] : []),
        it.cantidad,
        unitPrice > 0 ? unitPrice.toFixed(2) : '0.00',
        subtotal > 0 ? subtotal.toFixed(2) : '0.00',
        csvCell(it.nota_tecnica || ''),
      ];
    });

    const footerEmptyCols = new Array(
      4 + (includeEn ? 1 : 0) + (includeCn ? 2 : 0)
    ).fill('');
    const footerLines = [
      [],
      [...footerEmptyCols, 'TOTALES:', totalUnidades, '', totalEstimadoUsd.toFixed(2), ''],
    ];

    const allRows = [...headerLines, ...itemLines, ...footerLines]
      .map((row) => row.join(';'))
      .join('\r\n');

    const blob = new Blob(['\uFEFF' + allRows], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const cleanName = (proyecto || 'computos_metricos')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_');
    link.href = url;
    link.setAttribute('download', `requisicion_servimeta_${cleanName}_${exportLang.toLowerCase()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintRequisition = () => {
    if (reqItems.length === 0) return;
    const includeEn = exportLang === 'ES_EN' || exportLang === 'ES_EN_CN';
    const includeCn = exportLang === 'ES_EN_CN';
    const fecha = new Date().toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const rowsHtml = reqItems
      .map((it, idx) => {
        const unitPrice = Number(it.precio_referencia) || 0;
        const subtotal = (Number(it.cantidad) || 0) * unitPrice;
        const imgSrc = getItemImage(it);
        const imgCell = imgSrc
          ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(it.title)}" style="width:40px;height:40px;object-fit:contain;display:block;margin:0 auto;border-radius:4px;" />`
          : `<span style="color:#a1a1aa;font-size:10px;">—</span>`;
        const descExtra = [
          includeEn && it.titulo_en
            ? `<div style="font-size:10px;color:#3730a3;margin-top:2px;">EN: ${escapeHtml(it.titulo_en)}</div>`
            : '',
          includeCn && it.titulo_cn
            ? `<div style="font-size:10px;color:#52525b;margin-top:1px;">CN: ${escapeHtml(it.titulo_cn)}</div>`
            : '',
        ].join('');
        const sapHtml = it.codigo_sap
          ? `<div style="font-size:9px;color:#71717a;margin-top:2px;">SAP: ${escapeHtml(it.codigo_sap)}</div>`
          : '';
        return `
        <tr>
          <td style="text-align:center;font-weight:600;">${String(idx + 1).padStart(2, '0')}</td>
          <td style="text-align:center;font-family:monospace;font-size:10px;"><strong>${escapeHtml(it.codigo_interno || `#${it.material_id || it.id}`)}</strong>${sapHtml}</td>
          <td style="text-align:center;padding:4px;">${imgCell}</td>
          <td><div style="font-weight:600;">${escapeHtml(it.title)}</div>${descExtra}</td>
          <td style="font-size:10px;">${escapeHtml(it.category)}</td>
          <td style="text-align:center;font-weight:600;">${escapeHtml(it.unidad || 'PZA')}${includeCn && it.unidad_medida_cn ? `<div style="font-size:9px;color:#71717a;">${escapeHtml(it.unidad_medida_cn)}</div>` : ''}</td>
          <td style="text-align:right;font-weight:700;font-size:13px;">${escapeHtml(it.cantidad)}</td>
          <td style="text-align:right;font-family:monospace;">${unitPrice > 0 ? `$${unitPrice.toFixed(2)}` : '-'}</td>
          <td style="text-align:right;font-family:monospace;font-weight:700;">${subtotal > 0 ? `$${subtotal.toFixed(2)}` : '-'}</td>
          <td>${escapeHtml(it.nota_tecnica || '-')}</td>
        </tr>`;
      })
      .join('');

    const printWindow = window.open('', '_blank', 'width=980,height=750');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>Requisición de Materiales - ${escapeHtml(proyecto || 'Cómputos Métricos')} | Servimeta C.A.</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #18181b; margin: 28px; font-size: 12px; }
          .header { border-bottom: 4px solid #601717; padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
          .brand-wrap { display: flex; align-items: center; gap: 16px; }
          .title { font-size: 17px; font-weight: 800; text-transform: uppercase; margin: 0; color: #09090b; }
          .subtitle { font-size: 11.5px; color: #601717; font-weight: 700; margin: 3px 0 0 0; }
          .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; background: #fafafa; border: 1px solid #d4d4d8; border-left: 4px solid #601717; border-radius: 6px; padding: 12px; margin-bottom: 16px; }
          .meta-item { font-size: 12px; }
          .meta-label { font-weight: 700; color: #27272a; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 28px; }
          th { background: #601717; color: #ffffff; font-size: 10.5px; text-transform: uppercase; padding: 8px 6px; border: 1px solid #4a1111; }
          td { padding: 7px 6px; border: 1px solid #d4d4d8; font-size: 11px; }
          tr:nth-child(even) { background: #fafafa; }
          .total-row td { background: #f4f4f5; font-weight: 800; border-top: 2px solid #601717; }
          .signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin-top: 55px; page-break-inside: avoid; }
          .sig-box { border-top: 1px solid #18181b; text-align: center; padding-top: 6px; font-size: 11px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand-wrap">
            <div>
              <h1 class="title">Planilla de Cómputos Métricos y Requisición de Materiales</h1>
              <p class="subtitle">Servimeta C.A. (RIF: J-30786992-5) • Catálogo Técnico de Infraestructura y Redes Eléctricas</p>
            </div>
          </div>
          <div style="text-align:right;font-size:11px;">
            <div><strong>Fecha:</strong> ${fecha}</div>
            <div><strong>Total Renglones:</strong> ${totalRenglones}</div>
            <div><strong>Total Unidades:</strong> ${totalUnidades}</div>
            ${totalEstimadoUsd > 0 ? `<div style="color:#601717;"><strong>Total Ref. USD:</strong> $${totalEstimadoUsd.toFixed(2)}</div>` : ''}
          </div>
        </div>

        <div class="meta-grid">
          <div class="meta-item"><span class="meta-label">Proyecto / Obra:</span> ${escapeHtml(proyecto || '___________________________')}</div>
          <div class="meta-item"><span class="meta-label">Nivel de Tensión:</span> ${escapeHtml(nivelTension)}</div>
          <div class="meta-item"><span class="meta-label">Ingeniero Solicitante:</span> ${escapeHtml(solicitante || '___________________________')}</div>
          <div class="meta-item"><span class="meta-label">Ubicación / Circuito:</span> ${escapeHtml(ubicacion || '___________________________')}</div>
          <div class="meta-item" style="grid-column: span 2;"><span class="meta-label">Observaciones Técnicas:</span> ${escapeHtml(observaciones || 'Sin observaciones adicionales.')}</div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width:36px;">Ítem</th>
              <th style="width:58px;">Código</th>
              <th style="width:54px;">Foto</th>
              <th>Descripción / Nomenclatura Técnica del Material</th>
              <th style="width:140px;">Familia</th>
              <th style="width:48px;">Und.</th>
              <th style="width:55px;">Cant.</th>
              <th style="width:72px;">P. Unit ($)</th>
              <th style="width:78px;">Subtotal ($)</th>
              <th style="width:125px;">Estructura / Apoyo</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            <tr class="total-row">
              <td colspan="6" style="text-align:right;">TOTALES ESTIMADOS DE LA REQUISICIÓN:</td>
              <td style="text-align:right;">${totalUnidades}</td>
              <td></td>
              <td style="text-align:right;font-family:monospace;color:#601717;">$${totalEstimadoUsd.toFixed(2)}</td>
              <td></td>
            </tr>
          </tbody>
        </table>

        <div class="signatures">
          <div class="sig-box">
            <strong>Elaborado por:</strong><br/>
            ${escapeHtml(solicitante || 'Ingeniero de Proyecto / Residente')}
          </div>
          <div class="sig-box">
            <strong>Revisado y Aprobado por:</strong><br/>
            Coordinación de Ingeniería / Servimeta C.A.
          </div>
          <div class="sig-box">
            <strong>Recibido por:</strong><br/>
            Almacén General / Procura
          </div>
        </div>

        <script>
          window.onload = function() { window.print(); };
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleLoadFromHistory = (reqRecord) => {
    setEditingReqId(reqRecord.id);
    setEditingReqCodigo(reqRecord.codigo || '');
    setProyecto(reqRecord.proyecto || '');
    setSolicitante(reqRecord.solicitante || '');
    setUbicacion(reqRecord.ubicacion || '');
    setNivelTension(reqRecord.nivel_tension || NIVELES_TENSION[0]);
    setEstadoReq(reqRecord.estado || 'BORRADOR');
    setObservaciones(reqRecord.observaciones || '');
    onLoadRequisition(reqRecord.items || []);
    setActiveTab('builder');
    setStatusMsg({
      type: 'success',
      text: `Requisición ${reqRecord.codigo} cargada en la planilla activa. Puedes actualizarla o guardarla como nueva.`,
    });
  };

  const handleChangeHistoryEstado = async (id, nextEstado) => {
    try {
      const res = await apiFetch(`/requisiciones/${id}/estado`, {
        method: 'PATCH',
        body: JSON.stringify({ estado: nextEstado }),
      });
      if (res.ok) {
        setSavedRequisiciones((prev) =>
          prev.map((r) => (r.id === id ? { ...r, estado: nextEstado } : r))
        );
        if (editingReqId === id) {
          setEstadoReq(nextEstado);
        }
      }
    } catch (e) {
      console.error('Error cambiando estado de requisición:', e);
    }
  };

  const handleDeleteFromHistory = async (id, codigo) => {
    if (!window.confirm(`¿Eliminar la requisición ${codigo} de PostgreSQL?`)) return;
    try {
      const res = await apiFetch(`/requisiciones/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setSavedRequisiciones((prev) => prev.filter((r) => r.id !== id));
        if (editingReqId === id) {
          setEditingReqId(null);
          setEditingReqCodigo('');
        }
      }
    } catch (e) {
      console.error('Error eliminando requisición:', e);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-zinc-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-5 no-print overflow-y-auto animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-6xl w-full shadow-float border border-zinc-200/80 flex flex-col max-h-[92vh] overflow-hidden animate-scale-in">
        {/* Cabecera */}
        <div className="bg-zinc-950 text-white px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b-2 border-servimeta-800 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-servimeta-600 to-servimeta-900 flex items-center justify-center text-white shadow border border-servimeta-400/30 shrink-0">
              <i className="fa-solid fa-clipboard-list text-base"></i>
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold flex items-center gap-2 flex-wrap">
                <span>Cómputos Métricos y Requisición</span>
                <span className="bg-white/10 text-zinc-200 text-[11px] font-mono px-2.5 py-0.5 rounded-full border border-white/10 tabular-nums">
                  {totalRenglones} renglones • {totalUnidades} unds.
                </span>
                {editingReqCodigo && (
                  <span className="bg-amber-500/20 text-amber-300 text-xs font-mono px-2.5 py-0.5 rounded-full border border-amber-400/30">
                    Editando: {editingReqCodigo}
                  </span>
                )}
              </h2>
              <p className="text-xs text-zinc-400">
                <strong className="text-servimeta-300">Servimeta C.A.</strong> • Armado de listas de materiales por obra y cálculo de costos
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2">
            <div className="bg-zinc-900 p-1 rounded-xl flex text-xs font-semibold border border-zinc-800">
              <button
                type="button"
                onClick={() => setActiveTab('builder')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 tabular-nums ${
                  activeTab === 'builder'
                    ? 'bg-servimeta-800 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <i className="fa-solid fa-table-list"></i>
                <span>Planilla ({totalRenglones})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 tabular-nums ${
                  activeTab === 'history'
                    ? 'bg-servimeta-800 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <i className="fa-solid fa-database"></i>
                <span>Historial ({savedRequisiciones.length})</span>
              </button>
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

        {/* Mensajes de estado */}
        {statusMsg && (
          <div
            className={`px-6 py-2.5 text-xs font-semibold flex items-center justify-between shrink-0 ${
              statusMsg.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-b border-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              <i
                className={`fa-solid ${
                  statusMsg.type === 'success'
                    ? 'fa-circle-check text-emerald-600'
                    : 'fa-triangle-exclamation text-rose-600'
                }`}
              ></i>
              <span>{statusMsg.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMsg(null)}
              className="text-zinc-400 hover:text-zinc-600 cursor-pointer"
            >
              <i className="fa-solid fa-xmark"></i>
            </button>
          </div>
        )}

        {/* Contenido Principal */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-grow space-y-5 bg-[#f8f9fb]">
          {activeTab === 'builder' ? (
            <>
              {/* Formulario de Cabecera de Obra Eléctrica */}
              <div className="bg-white p-4 rounded-2xl border border-zinc-200/80 shadow-card grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1">
                    Proyecto / Obra Eléctrica <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={proyecto}
                    onChange={(e) => setProyecto(e.target.value)}
                    placeholder="Ej. Adecuación Circuito 13.8 kV Zona Industrial"
                    className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1">
                    Ingeniero / Solicitante
                  </label>
                  <input
                    type="text"
                    value={solicitante}
                    onChange={(e) => setSolicitante(e.target.value)}
                    placeholder="Ej. Ing. Electricista Residente"
                    className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1">
                    Nivel de Tensión
                  </label>
                  <select
                    value={nivelTension}
                    onChange={(e) => setNivelTension(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none cursor-pointer transition"
                  >
                    {NIVELES_TENSION.map((nt) => (
                      <option key={nt} value={nt}>
                        {nt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1">
                    Ubicación / Subestación / Tramo
                  </label>
                  <input
                    type="text"
                    value={ubicacion}
                    onChange={(e) => setUbicacion(e.target.value)}
                    placeholder="Ej. Subestación Este - Tramo Postes P-01 al P-18"
                    className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
                  />
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1">
                    Observaciones Técnicas / Unidad Constructiva
                  </label>
                  <input
                    type="text"
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Ej. Materiales para estructuras tangentes y retenidas"
                    className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1">
                    Estado
                  </label>
                  <select
                    value={estadoReq}
                    onChange={(e) => setEstadoReq(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none cursor-pointer transition"
                  >
                    {ESTADOS_REQUISICION.map((est) => (
                      <option key={est.value} value={est.value}>
                        {est.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Tabla de Renglones de Cómputos Métricos */}
              {reqItems.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-zinc-300">
                  <div className="w-12 h-12 rounded-2xl bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto mb-3">
                    <i className="fa-solid fa-cart-flatbed text-xl"></i>
                  </div>
                  <h4 className="font-display text-sm font-bold text-zinc-800">
                    La planilla de cómputos está vacía
                  </h4>
                  <p className="text-xs text-zinc-500 max-w-md mx-auto mt-1">
                    Cierra esta ventana y haz clic en{' '}
                    <span className="font-semibold text-servimeta-700">
                      "+ Cómputo"
                    </span>{' '}
                    en cualquier material del catálogo para armar tu lista.
                  </p>
                </div>
              ) : (
                <div className="bg-white border border-zinc-200/80 rounded-2xl overflow-hidden shadow-card">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-zinc-900 text-white text-[11px] uppercase tracking-wider border-b-2 border-servimeta-800">
                          <th className="py-3 px-3 text-center w-10">#</th>
                          <th className="py-3 px-3 w-28">Código</th>
                          <th className="py-3 px-3">Material / Nomenclatura</th>
                          <th className="py-3 px-3 w-24 text-center">Unidad</th>
                          <th className="py-3 px-3 w-32 text-center">Cantidad</th>
                          <th className="py-3 px-3 w-28 text-right">P. Unit ($)</th>
                          <th className="py-3 px-3 w-28 text-right">Subtotal ($)</th>
                          <th className="py-3 px-3 w-48">Estructura / Apoyo</th>
                          <th className="py-3 px-3 w-10 text-center"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 text-xs">
                        {reqItems.map((it, idx) => {
                          const unitPrice = Number(it.precio_referencia) || 0;
                          const subtotal = (Number(it.cantidad) || 0) * unitPrice;
                          const activeImage = getItemImage(it);
                          return (
                            <tr key={it.material_id || it.id} className="hover:bg-zinc-50/80 transition-colors">
                              <td className="py-2.5 px-3 text-center font-mono font-bold text-zinc-400 tabular-nums">
                                {String(idx + 1).padStart(2, '0')}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-zinc-700 font-semibold tabular-nums text-[11px]">
                                <div>{it.codigo_interno || `#${it.material_id || it.id}`}</div>
                                {it.codigo_sap && (
                                  <div className="text-[9.5px] font-normal text-zinc-400">
                                    SAP: {it.codigo_sap}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="flex items-center gap-3">
                                  <ReqItemThumb
                                    src={activeImage}
                                    alt={it.title}
                                    category={it.category}
                                  />
                                  <div className="min-w-0">
                                    <div className="font-bold text-zinc-900">{it.title}</div>
                                    {it.titulo_en && (
                                      <div className="text-[10px] text-indigo-700/90 line-clamp-1">
                                        EN: {it.titulo_en}
                                      </div>
                                    )}
                                    {it.titulo_cn && (
                                      <div className="text-[10px] text-zinc-500 line-clamp-1">
                                        CN: {it.titulo_cn}
                                      </div>
                                    )}
                                    <div className="text-[10px] text-zinc-400">{it.category}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <select
                                  value={it.unidad || 'PZA'}
                                  onChange={(e) =>
                                    onUpdateItem(it.material_id || it.id, {
                                      unidad: e.target.value,
                                    })
                                  }
                                  className="px-2 py-1 border border-zinc-200 rounded-lg bg-zinc-50 text-xs font-semibold text-zinc-800 focus:ring-1 focus:ring-servimeta-700"
                                >
                                  {UNIDADES.map((u) => (
                                    <option key={u} value={u}>
                                      {u}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateItem(it.material_id || it.id, {
                                        cantidad: Math.max(1, (Number(it.cantidad) || 1) - 1),
                                      })
                                    }
                                    className="w-6 h-6 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold flex items-center justify-center cursor-pointer transition"
                                  >
                                    −
                                  </button>
                                  <input
                                    type="number"
                                    min="0.1"
                                    step="any"
                                    value={it.cantidad}
                                    onChange={(e) =>
                                      onUpdateItem(it.material_id || it.id, {
                                        cantidad: e.target.value,
                                      })
                                    }
                                    className="w-14 text-center px-1 py-1 border border-zinc-200 rounded-lg font-mono font-bold text-zinc-900 tabular-nums"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateItem(it.material_id || it.id, {
                                        cantidad: (Number(it.cantidad) || 0) + 1,
                                      })
                                    }
                                    className="w-6 h-6 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold flex items-center justify-center cursor-pointer transition"
                                  >
                                    +
                                  </button>
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={it.precio_referencia ?? ''}
                                  onChange={(e) =>
                                    onUpdateItem(it.material_id || it.id, {
                                      precio_referencia:
                                        e.target.value === '' ? null : e.target.value,
                                    })
                                  }
                                  placeholder="0.00"
                                  className="w-20 text-right px-2 py-1 border border-zinc-200 rounded-lg font-mono text-xs text-zinc-800 focus:ring-1 focus:ring-servimeta-700 focus:outline-none tabular-nums"
                                />
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700 tabular-nums">
                                {subtotal > 0 ? `$${subtotal.toFixed(2)}` : '—'}
                              </td>
                              <td className="py-2.5 px-3">
                                <input
                                  type="text"
                                  value={it.nota_tecnica || ''}
                                  onChange={(e) =>
                                    onUpdateItem(it.material_id || it.id, {
                                      nota_tecnica: e.target.value,
                                    })
                                  }
                                  placeholder="Ej. Poste P-05"
                                  className="w-full px-2.5 py-1 border border-zinc-200 rounded-lg text-xs focus:ring-1 focus:ring-servimeta-700 focus:outline-none"
                                />
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => onRemoveItem(it.material_id || it.id)}
                                  className="w-7 h-7 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer transition"
                                  title="Quitar renglón"
                                >
                                  <i className="fa-solid fa-trash-can"></i>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Pestaña 2: Historial guardado en PostgreSQL */
            <div className="space-y-3">
              {loadingHistory ? (
                <div className="text-center py-12 text-zinc-500 text-xs">
                  <i className="fa-solid fa-circle-notch fa-spin text-xl text-servimeta-700 mb-2"></i>
                  <p>Consultando requisiciones en PostgreSQL...</p>
                </div>
              ) : savedRequisiciones.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-2xl border border-zinc-200/80">
                  <i className="fa-solid fa-folder-open text-3xl text-zinc-300 mb-2"></i>
                  <p className="text-sm font-semibold text-zinc-700">
                    No hay requisiciones guardadas todavía
                  </p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Arma una planilla en la pestaña activa y pulsa "Guardar en PostgreSQL".
                  </p>
                </div>
              ) : (
                savedRequisiciones.map((req) => {
                  const estMeta = getEstadoMeta(req.estado);
                  const reqTotalUsd = (req.items || []).reduce(
                    (acc, it) =>
                      acc + (Number(it.cantidad) || 0) * (Number(it.precio_referencia) || 0),
                    0
                  );
                  return (
                    <div
                      key={req.id}
                      className="bg-white border border-zinc-200/80 rounded-2xl p-4 shadow-card hover:border-servimeta-300 transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="bg-servimeta-50 text-servimeta-800 text-xs font-mono font-bold px-2.5 py-0.5 rounded-md border border-servimeta-200">
                            {req.codigo}
                          </span>
                          <span
                            className={`text-[10.5px] font-bold px-2 py-0.5 rounded-md border uppercase ${estMeta.badge}`}
                          >
                            {estMeta.label}
                          </span>
                          <h4 className="font-display text-sm font-bold text-zinc-900">
                            {req.proyecto}
                          </h4>
                          <span className="text-[11px] bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded-md font-medium">
                            {req.nivel_tension}
                          </span>
                          {reqTotalUsd > 0 && (
                            <span className="text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-md font-mono font-bold tabular-nums">
                              ${reqTotalUsd.toFixed(2)} USD
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500">
                          <strong>Solicitante:</strong> {req.solicitante || 'N/A'} •{' '}
                          {req.autor_nombre ? (
                            <>
                              <strong>Creado por:</strong> {req.autor_nombre} •{' '}
                            </>
                          ) : null}
                          <strong>Ubicación:</strong> {req.ubicacion || 'N/A'} •{' '}
                          <strong>Ítems:</strong> {req.items?.length || 0} renglones •{' '}
                          <strong>Fecha:</strong>{' '}
                          {new Date(req.created_at).toLocaleDateString('es-ES')}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          value={req.estado || 'BORRADOR'}
                          onChange={(e) => handleChangeHistoryEstado(req.id, e.target.value)}
                          aria-label={`Cambiar estado de ${req.codigo}`}
                          className="px-2.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-[11px] font-semibold text-zinc-700 cursor-pointer focus:outline-none focus:ring-1 focus:ring-servimeta-700"
                        >
                          {ESTADOS_REQUISICION.map((est) => (
                            <option key={est.value} value={est.value}>
                              {est.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleLoadFromHistory(req)}
                          className="px-3.5 py-2 bg-servimeta-800 hover:bg-servimeta-700 text-white text-xs font-semibold rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer transition"
                        >
                          <i className="fa-solid fa-file-import"></i>
                          <span>Cargar en Planilla</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFromHistory(req.id, req.codigo)}
                          className="w-8 h-8 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs rounded-xl flex items-center justify-center cursor-pointer transition"
                          title="Eliminar de PostgreSQL"
                        >
                          <i className="fa-solid fa-trash-can"></i>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Pie de Acciones */}
        {activeTab === 'builder' && (
          <div className="bg-white px-6 py-4 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex flex-wrap items-center gap-3">
              {reqItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingReqId(null);
                    setEditingReqCodigo('');
                    onClearAll();
                  }}
                  className="text-xs text-rose-600 hover:underline font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <i className="fa-solid fa-broom"></i>
                  <span>Vaciar Planilla</span>
                </button>
              )}
              {totalEstimadoUsd > 0 && (
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl font-mono tabular-nums">
                  Total Estimado: ${totalEstimadoUsd.toFixed(2)} USD
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-zinc-100 border border-zinc-200 rounded-xl px-2.5 py-1">
                <i className="fa-solid fa-language text-indigo-600 text-xs"></i>
                <select
                  value={exportLang}
                  onChange={(e) => setExportLang(e.target.value)}
                  aria-label="Idioma para exportar CSV o PDF"
                  className="bg-transparent text-xs font-semibold text-zinc-700 focus:outline-none cursor-pointer py-1"
                  title="Idiomas a incluir al exportar CSV o PDF"
                >
                  {EXPORT_LANG_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                disabled={reqItems.length === 0}
                onClick={handleExportCSV}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer transition"
              >
                <i className="fa-solid fa-file-excel"></i>
                <span>Excel (.CSV)</span>
              </button>

              <button
                type="button"
                disabled={reqItems.length === 0}
                onClick={handlePrintRequisition}
                className="px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-white text-xs font-semibold rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer transition"
              >
                <i className="fa-solid fa-print text-servimeta-400"></i>
                <span>Imprimir PDF</span>
              </button>

              {editingReqId && (
                <button
                  type="button"
                  disabled={saving || reqItems.length === 0}
                  onClick={() => handleSaveToPostgres(true)}
                  className="px-3.5 py-2 bg-zinc-700 hover:bg-zinc-600 disabled:opacity-40 text-white text-xs font-semibold rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer transition"
                  title="Crear un nuevo código de requisición en PostgreSQL"
                >
                  <i className="fa-solid fa-copy"></i>
                  <span>Guardar como Nueva</span>
                </button>
              )}

              <button
                type="button"
                disabled={saving || reqItems.length === 0}
                onClick={() => handleSaveToPostgres(false)}
                className="px-4 py-2 bg-servimeta-800 hover:bg-servimeta-700 disabled:opacity-40 text-white text-xs font-semibold rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer transition"
              >
                <i className="fa-solid fa-floppy-disk"></i>
                <span>
                  {saving
                    ? 'Guardando...'
                    : editingReqId
                    ? `Actualizar ${editingReqCodigo}`
                    : 'Guardar en BD'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
