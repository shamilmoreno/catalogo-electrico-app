import React, { useState, useRef, useEffect } from 'react';
import { CategorySVG } from './ProductCard';
import {
  apiFetch,
  resolveMediaUrl,
  isPdfUrl,
  escapeHtml,
  safeExternalUrl,
} from '../utils/api';

function analyzeElectricalParameters(item) {
  const upper = (item?.title || '').toUpperCase();
  const cat = item?.category || '';

  // 1. Material Base
  let materialBase = item?.material_base || 'Acero / Aleación Metálica de Uso Eléctrico';
  if (/\bAG\b|GALVANIZAD/.test(upper)) {
    materialBase = 'Acero Galvanizado en Caliente (ASTM A153)';
  } else if (/BRONCE|BRNCE/.test(upper)) {
    materialBase = 'Aleación de Bronce-Silicio Anticorrosivo';
  } else if (/\bCU\b|COBRE/.test(upper)) {
    materialBase = 'Cobre Electrolítico de Alta Conductividad (99.9%)';
  } else if (/\bACSR\b|ARVIDAL/.test(upper)) {
    materialBase = 'Aluminio con Alma de Acero (ACSR / Aleación 6201)';
  } else if (/\bAL\b|ALUMINIO|ALUM\b/.test(upper)) {
    materialBase = 'Aleación de Aluminio de Uso Eléctrico';
  } else if (/PORCELANA/.test(upper)) {
    materialBase = 'Porcelana Electrotécnica Vitrificada (ANSI C29)';
  } else if (/POLIMERIC|SILICON/.test(upper)) {
    materialBase = 'Caucho de Silicona / Polimérico Hidrofóbico';
  } else if (/PVC|PLASTIC|PEAD/.test(upper)) {
    materialBase = 'Polímero Termoplástico Aislante (PVC / PEAD)';
  } else if (/CONCRETO|HIERRO/.test(upper)) {
    materialBase = 'Hierro / Acero Estructural de Alta Resistencia';
  }

  // 2. Nivel de Tensión y Aplicación
  const catUpper = cat.toUpperCase();
  let nivelTension = item?.nivel_tension || 'Baja y Media Tensión (BT / 13.8 kV - 34.5 kV)';
  if (/13\.8|15\s*KV/.test(upper)) {
    nivelTension = 'Media Tensión 13.8 kV (Clase 15 kV)';
  } else if (/24\s*KV|23[.,]9\s*KV|25\s*KV|27\s*KV/.test(upper)) {
    nivelTension = 'Media Tensión 24.0 kV (Clase 27 kV)';
  } else if (/34\.5|35\s*KV|36\s*KV/.test(upper)) {
    nivelTension = 'Media Tensión 34.5 kV (Clase 38 kV)';
  } else if (/69\s*KV|72\.5\s*KV|115\s*KV|230\s*KV/.test(upper)) {
    nivelTension = 'Alta Tensión / Transmisión y Subestación';
  } else if (/600\s*V|\bBT\b|BAJA TENSION/.test(upper)) {
    nivelTension = 'Baja Tensión (≤ 600 V)';
  } else if (catUpper.includes('FUSIBLE') || catUpper.includes('CORTACORRIENTE') || catUpper.includes('SECCIONADOR') || catUpper.includes('PARARAYO')) {
    nivelTension = 'Media Tensión (13.8 kV / 24 kV / 34.5 kV)';
  } else if (catUpper.includes('LUMINARIA')) {
    nivelTension = 'Baja Tensión / Alumbrado Público (120–277 V)';
  } else if (catUpper.includes('PREMOLDEADO')) {
    nivelTension = 'Media Tensión Subterránea (15 kV / 25 kV / 35 kV)';
  }

  // 3. Normas Técnicas de Referencia
  let normaTecnica = item?.norma_tecnica || 'CORPOELEC / CADAFE / COVENIN / ANSI';
  if (catUpper.includes('HERRAJE') || catUpper.includes('FERRETERIA') || catUpper.includes('POSTE')) {
    normaTecnica = 'CADAFE / CORPOELEC • ANSI C135.1 • ASTM A153';
  } else if (catUpper.includes('AISLADOR')) {
    normaTecnica = 'ANSI C29.1 / C29.7 • IEC 60383 / 61109 • CORPOELEC';
  } else if (catUpper.includes('CONECTOR') || catUpper.includes('BARRA')) {
    normaTecnica = 'ANSI C119.4 • UL 486A/B • NEMA CC1';
  } else if (catUpper.includes('FUSIBLE') || catUpper.includes('CORTACORRIENTE') || catUpper.includes('SECCIONADOR') || catUpper.includes('PARARAYO')) {
    normaTecnica = 'ANSI C37.42 • IEEE C62.11 • CORPOELEC';
  } else if (catUpper.includes('PREMOLDEADO')) {
    normaTecnica = 'IEEE 48 / IEEE 386 • IEC 60502';
  } else if (catUpper.includes('CINTA')) {
    normaTecnica = 'UL 510 • ASTM D1000 / D4388';
  } else if (catUpper.includes('INTERRUPTOR') || catUpper.includes('CONTACTOR')) {
    normaTecnica = 'IEC 60947 • UL 489 • NEMA';
  } else if (catUpper.includes('LUMINARIA')) {
    normaTecnica = 'IES / ANSI C136 • IP65/IP66';
  }

  // 4. Dimensiones / Pernos detectados en el título
  const dimMatches = upper.match(/(\d+(?:-\d+\/\d+|\/\d+|\.\d+)?\s*(?:"|PULG|MM|CM|MTS|KV|A|AWG|MCM|KCMIL|H"|T\b))/g);
  const dimensiones = dimMatches && dimMatches.length > 0
    ? dimMatches.join(' • ')
    : 'Estándar según plano constructivo de la serie';

  // 5. Condición de Instalación
  const instalacion = catUpper.includes('PREMOLDEADO')
    ? 'Subterránea / Empalme o Terminación de Cable MT'
    : catUpper.includes('INTERRUPTOR') || catUpper.includes('CONTACTOR')
    ? 'Tablero / Interior o Gabinete Protegido'
    : 'Intemperie / Redes Aéreas de Distribución';

  return {
    codigoCatalogo:
      item?.codigo_interno || `MAT-${String(item?.id || 1).padStart(4, '0')}`,
    materialBase,
    nivelTension,
    normaTecnica,
    dimensiones,
    instalacion,
  };
}

export default function DatasheetModal({
  isOpen,
  item,
  customImg,
  currentUser,
  onClose,
  onAddToReq,
  onEditMaterial,
  onDatasheetUpdated,
  onDrawingUpdated,
  apiBaseUrl = 'http://localhost:3000/api',
}) {
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [showEmbeddedPdf, setShowEmbeddedPdf] = useState(false);
  const [uploadingDrawing, setUploadingDrawing] = useState(false);
  const [drawingError, setDrawingError] = useState('');
  const [showEmbeddedDrawingPdf, setShowEmbeddedDrawingPdf] = useState(false);
  const [visualMode, setVisualMode] = useState('photo');
  const [zoomedDrawing, setZoomedDrawing] = useState(false);
  const pdfInputRef = useRef(null);
  const drawingInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setShowEmbeddedPdf(false);
    setShowEmbeddedDrawingPdf(false);
    setVisualMode('photo');
    setZoomedDrawing(false);
    setPdfError('');
    setDrawingError('');
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setZoomedDrawing((prev) => {
          if (prev) return false;
          onClose();
          return false;
        });
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, item?.id]);

  if (!isOpen || !item) return null;

  const activeImage = resolveMediaUrl(item.imagen_url || customImg);
  const resolvedDrawingUrl = resolveMediaUrl(item.dibujo_tecnico_url);
  const drawingIsPdf = Boolean(resolvedDrawingUrl && isPdfUrl(item.dibujo_tecnico_url));
  const resolvedPdfUrl = resolveMediaUrl(item.datasheet_url);
  const tech = analyzeElectricalParameters(item);
  const canEdit = Boolean(currentUser?.puede_editar);
  const canComputos = Boolean(currentUser?.puede_computos);
  const canExport = Boolean(currentUser?.puede_exportar);

  const handleUploadDrawing = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingDrawing(true);
    setDrawingError('');
    try {
      const formData = new FormData();
      formData.append('dibujo', file);

      const res = await apiFetch(`/materiales/${item.id}/upload-dibujo`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Error al subir el dibujo técnico.');
      }

      if (onDrawingUpdated) {
        onDrawingUpdated(item.id, data.dibujo_tecnico_url);
      }
      setVisualMode('drawing');
      if (isPdfUrl(data.dibujo_tecnico_url) && canExport) {
        setShowEmbeddedDrawingPdf(true);
      }
    } catch (err) {
      setDrawingError(err.message || 'No se pudo subir el dibujo técnico.');
    } finally {
      setUploadingDrawing(false);
      e.target.value = '';
    }
  };

  const handleRemoveDrawing = async () => {
    if (!window.confirm('¿Quitar el dibujo técnico asociado a este material?')) {
      return;
    }
    try {
      const res = await apiFetch(`/materiales/${item.id}/dibujo`, {
        method: 'PUT',
        body: JSON.stringify({ dibujo_tecnico_url: null }),
      });
      if (res.ok) {
        setShowEmbeddedDrawingPdf(false);
        setZoomedDrawing(false);
        setVisualMode('photo');
        if (onDrawingUpdated) {
          onDrawingUpdated(item.id, null);
        }
      }
    } catch (e) {
      console.error('Error al quitar dibujo técnico:', e);
    }
  };

  const handleUploadDatasheetPdf = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPdf(true);
    setPdfError('');
    try {
      const formData = new FormData();
      formData.append('datasheet', file);

      const res = await apiFetch(`/materiales/${item.id}/upload-datasheet`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Error al subir la hoja de datos PDF.');
      }

      onDatasheetUpdated(item.id, data.datasheet_url);
    } catch (err) {
      setPdfError(err.message || 'No se pudo subir el archivo PDF.');
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleRemoveDatasheetPdf = async () => {
    if (!window.confirm('¿Quitar el archivo PDF del fabricante asociado a este material?')) {
      return;
    }
    try {
      const res = await apiFetch(`/materiales/${item.id}/datasheet`, {
        method: 'PUT',
        body: JSON.stringify({ datasheet_url: null }),
      });
      if (res.ok) {
        setShowEmbeddedPdf(false);
        onDatasheetUpdated(item.id, null);
      }
    } catch (e) {
      console.error('Error al quitar datasheet PDF:', e);
    }
  };

  // Generar e Imprimir Hoja de Datos Técnica Oficial (Datasheet PDF A4)
  const handlePrintDatasheet = () => {
    const fecha = new Date().toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const imageBlock = activeImage
      ? `<img src="${escapeHtml(activeImage)}" alt="${escapeHtml(item.title)}" style="max-height:220px;max-width:100%;object-fit:contain;" />`
      : `<div style="padding:30px;text-align:center;color:#601717;font-weight:bold;font-size:15px;border:2px dashed #d4d4d8;border-radius:8px;width:80%;">ESQUEMA TÉCNICO ESTÁNDAR<br/><span style="font-size:12px;color:#71717a;">${escapeHtml(item.category)}</span></div>`;

    const drawingPrintSection =
      resolvedDrawingUrl && !drawingIsPdf
        ? `
        <div class="section-title">4. Dibujo Técnico / Plano Acotado</div>
        <div class="info-box" style="text-align:center;page-break-inside:avoid;">
          <img src="${escapeHtml(resolvedDrawingUrl)}" alt="Dibujo técnico de ${escapeHtml(item.title)}" style="max-height:360px;max-width:100%;object-fit:contain;margin:0 auto;display:block;" />
        </div>`
        : '';

    const printWindow = window.open('', '_blank', 'width=900,height=800');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>Ficha Técnica ${escapeHtml(tech.codigoCatalogo)} - ${escapeHtml(item.title)}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #18181b; margin: 32px; font-size: 12.5px; line-height: 1.5; }
          .top-bar { border-bottom: 4px solid #601717; padding-bottom: 14px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; }
          .doc-type { font-size: 11px; font-weight: 800; color: #601717; letter-spacing: 1px; text-transform: uppercase; }
          .doc-title { font-size: 20px; font-weight: 800; color: #09090b; margin: 2px 0 0 0; }
          .code-box { background: #18181b; color: #fff; padding: 8px 14px; border-radius: 6px; text-align: right; font-family: monospace; }
          .hero { display: grid; grid-template-columns: 280px 1fr; gap: 20px; margin-bottom: 22px; border: 1px solid #d4d4d8; border-radius: 8px; padding: 16px; background: #fafafa; }
          .img-box { background: #ffffff; border: 1px solid #e4e4e7; border-radius: 6px; height: 230px; display: flex; align-items: center; justify-content: center; padding: 8px; }
          .section-title { font-size: 12px; font-weight: 800; text-transform: uppercase; background: #18181b; color: #fff; padding: 7px 12px; border-radius: 4px; margin: 18px 0 10px 0; letter-spacing: 0.5px; border-left: 4px solid #9e2626; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
          th, td { border: 1px solid #d4d4d8; padding: 8px 10px; text-align: left; font-size: 12px; }
          th { width: 34%; background: #f4f4f5; color: #3f3f46; font-weight: 700; }
          .info-box { border: 1px solid #d4d4d8; border-radius: 6px; padding: 12px; background: #ffffff; margin-bottom: 14px; }
          .footer { margin-top: 40px; border-top: 2px solid #d4d4d8; padding-top: 12px; display: flex; justify-content: space-between; font-size: 11px; color: #71717a; }
        </style>
      </head>
      <body>
        <div class="top-bar">
          <div>
            <div class="doc-type">Servimeta C.A. • Hoja de Datos Técnicos (Datasheet)</div>
            <h1 class="doc-title">${escapeHtml(item.title)}</h1>
          </div>
          <div class="code-box">
            <div style="font-size:10px;color:#a1a1aa;">CÓDIGO CATÁLOGO</div>
            <div style="font-size:16px;font-weight:bold;">${escapeHtml(tech.codigoCatalogo)}</div>
          </div>
        </div>

        <div class="hero">
          <div class="img-box">
            ${imageBlock}
          </div>
          <div>
            <table style="margin-bottom:0;">
              <tr>
                <th>Código Interno (ID BD)</th>
                <td><strong>${escapeHtml(tech.codigoCatalogo)}</strong> (Registro #${escapeHtml(item.id)})</td>
              </tr>
              ${item.codigo_sap ? `
              <tr>
                <th>Código SAP</th>
                <td><strong>${escapeHtml(item.codigo_sap)}</strong></td>
              </tr>` : ''}
              ${item.unidad_medida || item.unidad_medida_cn ? `
              <tr>
                <th>Unidad de Medida</th>
                <td>${escapeHtml([item.unidad_medida, item.unidad_medida_cn].filter(Boolean).join(' / '))}</td>
              </tr>` : ''}
              <tr>
                <th>Familia Oficial</th>
                <td>${escapeHtml(item.category)}</td>
              </tr>
              <tr>
                <th>Estado en Almacén</th>
                <td>${item.en_stock !== false ? 'DISPONIBLE EN STOCK' : 'AGOTADO / BAJO PEDIDO'}</td>
              </tr>
              <tr>
                <th>Material Constructivo</th>
                <td>${escapeHtml(tech.materialBase)}</td>
              </tr>
              <tr>
                <th>Dimensiones / Calibre</th>
                <td><strong>${escapeHtml(tech.dimensiones)}</strong></td>
              </tr>
              <tr>
                <th>Nivel de Tensión / Red</th>
                <td>${escapeHtml(tech.nivelTension)}</td>
              </tr>
              <tr>
                <th>Normas de Referencia</th>
                <td>${escapeHtml(tech.normaTecnica)}</td>
              </tr>
              <tr>
                <th>Condición de Montaje</th>
                <td>${escapeHtml(tech.instalacion)}</td>
              </tr>
              <tr>
                <th>Proveedor de Referencia</th>
                <td><strong>${escapeHtml(item.proveedor_nombre || 'Distribuidor Autorizado de Materiales Eléctricos')}</strong> ${item.proveedor_contacto ? `(${escapeHtml(item.proveedor_contacto)})` : ''}</td>
              </tr>
              ${item.precio_referencia != null && Number(item.precio_referencia) > 0 ? `
              <tr>
                <th>Precio Unitario Ref.</th>
                <td><strong>$${Number(item.precio_referencia).toFixed(2)} USD</strong></td>
              </tr>` : ''}
            </table>
          </div>
        </div>

        <div class="section-title">1. Descripción Funcional y Aplicación (ES / EN / CN)</div>
        <div class="info-box">
          <p style="margin:0 0 8px 0;"><strong>[ES] Español:</strong> ${escapeHtml(item.description)}</p>
          ${item.titulo_en || item.descripcion_en ? `<p style="margin:0 0 8px 0;"><strong>[EN] English:</strong> ${item.titulo_en ? `<em>${escapeHtml(item.titulo_en)}</em> — ` : ''}${escapeHtml(item.descripcion_en || '')}</p>` : ''}
          ${item.titulo_cn || item.descripcion_cn ? `<p style="margin:0;"><strong>[CN] 中文:</strong> ${item.titulo_cn ? `<em>${escapeHtml(item.titulo_cn)}</em> — ` : ''}${escapeHtml(item.descripcion_cn || '')}</p>` : ''}
        </div>

        <div class="section-title">2. Desglose de Nomenclatura y Especificaciones Técnicas</div>
        <div class="info-box">
          ${escapeHtml(item.specs)}
        </div>

        <div class="section-title">3. Criterios de Inspección, Recepción y Almacenamiento</div>
        <div class="info-box">
          <ul style="margin:0;padding-left:18px;">
            <li>Verificar ausencia de rebabas, fisuras o defectos en el recubrimiento galvánico/superficial antes de su montaje en línea.</li>
            <li>Comprobar correspondencia dimensional (${escapeHtml(tech.dimensiones)}) con los planos de la Unidad Constructiva aplicable.</li>
            <li>Cumplimiento con especificaciones técnicas ${escapeHtml(tech.normaTecnica)}.</li>
          </ul>
        </div>

        ${drawingPrintSection}

        <div class="footer">
          <div>Servimeta C.A. (RIF: J-30786992-5) • Catálogo Técnico de Materiales Eléctricos</div>
          <div>Fecha de Emisión: ${fecha}</div>
        </div>

        <script>
          window.onload = function() { window.print(); };
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div
      className="fixed inset-0 bg-zinc-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6 no-print overflow-y-auto animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-4xl w-full shadow-float border border-zinc-200/80 flex flex-col max-h-[92vh] overflow-hidden animate-scale-in">
        {/* Cabecera de la Ficha Técnica */}
        <div className="bg-zinc-950 text-white px-6 py-4 flex items-center justify-between gap-4 border-b-2 border-servimeta-800">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-servimeta-600 to-servimeta-900 border border-servimeta-400/30 flex items-center justify-center text-white shadow shrink-0">
              <i className="fa-solid fa-file-invoice text-lg"></i>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="bg-servimeta-500/20 text-servimeta-200 border border-servimeta-400/30 font-mono text-[11px] font-bold px-2 py-0.5 rounded-md">
                  {tech.codigoCatalogo}
                </span>
                <span className="text-[11px] text-zinc-400 font-semibold uppercase tracking-wider">
                  Ficha Técnica de Ingeniería
                </span>
              </div>
              <h2 className="font-display text-sm sm:text-base font-bold text-white leading-snug mt-0.5 truncate">
                {item.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white hover:bg-white/10 w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer shrink-0"
            aria-label="Cerrar ficha técnica"
          >
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        {/* Cuerpo de la Ficha Técnica */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-grow space-y-5 bg-[#f8f9fb]">
          {/* Bloque Superior: Visor + Tabla de Parámetros Técnicos */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Visor de Imagen / Dibujo Técnico / Esquema Vectorial */}
            <div className="md:col-span-5 bg-white border border-zinc-200/80 rounded-2xl p-4 flex flex-col items-center justify-between min-h-[260px] shadow-card">
              <div className="w-full flex items-center justify-between text-xs gap-2">
                <span className="font-mono font-bold text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-md">
                  ID #{item.id}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border flex items-center gap-1.5 ${
                    item.en_stock !== false
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      item.en_stock !== false ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                  />
                  {item.en_stock !== false ? 'En Stock' : 'Agotado'}
                </span>
              </div>

              {/* Selector Foto / Dibujo Técnico */}
              {resolvedDrawingUrl && (
                <div className="w-full mt-2.5 p-1 bg-zinc-100 rounded-xl flex gap-1 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setVisualMode('photo')}
                    className={`flex-1 py-1.5 px-2 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
                      visualMode === 'photo'
                        ? 'bg-white text-zinc-900 shadow-2xs'
                        : 'text-zinc-500 hover:text-zinc-800'
                    }`}
                  >
                    <i className="fa-solid fa-camera text-[10px]"></i>
                    <span>Foto</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisualMode('drawing')}
                    className={`flex-1 py-1.5 px-2 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
                      visualMode === 'drawing'
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-indigo-700 hover:bg-indigo-50'
                    }`}
                  >
                    <i className="fa-solid fa-compass-drafting text-[10px]"></i>
                    <span>Dibujo Técnico</span>
                  </button>
                </div>
              )}

              <div
                className={`w-full h-48 flex items-center justify-center my-2 rounded-xl border p-3 relative group/viewer overflow-hidden ${
                  visualMode === 'drawing' && resolvedDrawingUrl
                    ? 'bg-indigo-50/40 border-indigo-200/80'
                    : 'bg-zinc-50/70 bg-tech-dots-light border-zinc-100'
                }`}
              >
                {visualMode === 'drawing' && resolvedDrawingUrl ? (
                  drawingIsPdf ? (
                    <div className="text-center space-y-2">
                      <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                        <i className="fa-solid fa-file-pdf text-2xl"></i>
                      </div>
                      <p className="text-xs font-bold text-zinc-800">
                        Plano Técnico (PDF)
                      </p>
                      {canExport ? (
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setShowEmbeddedDrawingPdf((prev) => !prev)
                            }
                            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold rounded-lg cursor-pointer transition"
                          >
                            {showEmbeddedDrawingPdf ? 'Ocultar visor' : 'Ver abajo'}
                          </button>
                          <a
                            href={resolvedDrawingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 bg-white hover:bg-zinc-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold rounded-lg transition"
                          >
                            Abrir ↗
                          </a>
                        </div>
                      ) : (
                        <p className="text-[10px] text-zinc-500">
                          Descarga PDF deshabilitada para tu rol
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      <img
                        src={resolvedDrawingUrl}
                        alt={`Dibujo técnico de ${item.title}`}
                        onClick={() => setZoomedDrawing(true)}
                        className="max-h-full max-w-full object-contain cursor-zoom-in"
                      />
                      <button
                        type="button"
                        onClick={() => setZoomedDrawing(true)}
                        className="absolute bottom-2 right-2 bg-zinc-950/80 hover:bg-indigo-700 text-white text-[10px] font-semibold px-2 py-1 rounded-lg flex items-center gap-1 opacity-90 sm:opacity-0 sm:group-hover/viewer:opacity-100 transition cursor-pointer"
                        title="Ampliar dibujo técnico"
                      >
                        <i className="fa-solid fa-magnifying-glass-plus"></i>
                        <span>Ampliar</span>
                      </button>
                    </>
                  )
                ) : activeImage ? (
                  <img
                    src={activeImage}
                    alt={item.title}
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <CategorySVG category={item.category} />
                )}
              </div>

              <div className="text-[11px] text-zinc-500 text-center font-medium flex items-center justify-center gap-2">
                <span>
                  {visualMode === 'drawing' && resolvedDrawingUrl
                    ? drawingIsPdf
                      ? 'Plano Acotado en PDF'
                      : 'Dibujo Técnico / Plano Acotado'
                    : activeImage
                    ? 'Fotografía Real del Material'
                    : 'Esquema Vectorial Estándar'}
                </span>
              </div>
            </div>

            {/* Tabla de Especificaciones de Ingeniería Eléctrica */}
            <div className="md:col-span-7 flex flex-col">
              <div className="bg-white border border-zinc-200/80 rounded-2xl overflow-hidden shadow-card flex-grow">
                <div className="bg-zinc-900 text-white px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider flex items-center gap-2 border-b border-zinc-800">
                  <i className="fa-solid fa-bolt text-servimeta-400"></i>
                  <span>Parámetros Técnicos de Ingeniería</span>
                </div>
                <table className="w-full text-xs border-collapse divide-y divide-zinc-100">
                  <tbody>
                    <tr>
                      <th className="py-2.5 px-3.5 text-left font-semibold text-zinc-500 bg-zinc-50/70 w-2/5">
                        Código Interno
                      </th>
                      <td className="py-2.5 px-3.5 font-mono font-bold text-zinc-900">
                        {tech.codigoCatalogo} <span className="text-zinc-400 font-normal">(ID #{item.id})</span>
                      </td>
                    </tr>
                    {item.codigo_sap && (
                      <tr>
                        <th className="py-2.5 px-3.5 text-left font-semibold text-zinc-500 bg-zinc-50/70">
                          Código SAP
                        </th>
                        <td className="py-2.5 px-3.5 font-mono font-semibold text-zinc-800">
                          {item.codigo_sap}
                        </td>
                      </tr>
                    )}
                    {(item.unidad_medida || item.unidad_medida_cn) && (
                      <tr>
                        <th className="py-2.5 px-3.5 text-left font-semibold text-zinc-500 bg-zinc-50/70">
                          Unidad de Medida
                        </th>
                        <td className="py-2.5 px-3.5 font-mono font-semibold text-zinc-800">
                          {[item.unidad_medida, item.unidad_medida_cn].filter(Boolean).join(' / ')}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <th className="py-2.5 px-3.5 text-left font-semibold text-zinc-500 bg-zinc-50/70">
                        Familia del Material
                      </th>
                      <td className="py-2.5 px-3.5 font-semibold text-servimeta-800">
                        {item.category}
                      </td>
                    </tr>
                    <tr>
                      <th className="py-2.5 px-3.5 text-left font-semibold text-zinc-500 bg-zinc-50/70">
                        Material Constructivo
                      </th>
                      <td className="py-2.5 px-3.5 text-zinc-800 font-medium">
                        {tech.materialBase}
                      </td>
                    </tr>
                    <tr>
                      <th className="py-2.5 px-3.5 text-left font-semibold text-zinc-500 bg-zinc-50/70">
                        Dimensiones / Geometría
                      </th>
                      <td className="py-2.5 px-3.5 font-bold text-zinc-900">
                        {tech.dimensiones}
                      </td>
                    </tr>
                    <tr>
                      <th className="py-2.5 px-3.5 text-left font-semibold text-zinc-500 bg-zinc-50/70">
                        Nivel de Tensión / Red
                      </th>
                      <td className="py-2.5 px-3.5 text-zinc-800">
                        {tech.nivelTension}
                      </td>
                    </tr>
                    <tr>
                      <th className="py-2.5 px-3.5 text-left font-semibold text-zinc-500 bg-zinc-50/70">
                        Normas de Referencia
                      </th>
                      <td className="py-2.5 px-3.5 text-zinc-700 font-medium">
                        {tech.normaTecnica}
                      </td>
                    </tr>
                    <tr>
                      <th className="py-2.5 px-3.5 text-left font-semibold text-zinc-500 bg-zinc-50/70">
                        Condición de Instalación
                      </th>
                      <td className="py-2.5 px-3.5 text-zinc-700">
                        {tech.instalacion}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Descripción Técnica Multilenguaje (ES / EN / CN) */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-zinc-200/80 shadow-card">
                <h4 className="text-[11px] font-bold text-zinc-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <i className="fa-solid fa-circle-info text-servimeta-700"></i>
                  <span>[ES] Descripción Técnica Detallada</span>
                </h4>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="bg-servimeta-50/50 p-4 rounded-2xl border border-servimeta-200/70 shadow-card">
                <h4 className="text-[11px] font-bold text-servimeta-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <i className="fa-solid fa-tags text-servimeta-700"></i>
                  <span>Especificaciones y Códigos</span>
                </h4>
                <p className="text-xs text-servimeta-950/90 leading-relaxed font-mono">
                  {item.specs}
                </p>
              </div>
            </div>

            {(item.titulo_en || item.descripcion_en || item.titulo_cn || item.descripcion_cn) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(item.titulo_en || item.descripcion_en) && (
                  <div className="bg-white p-4 rounded-2xl border border-indigo-200/80 shadow-card space-y-1.5">
                    <h4 className="text-[11px] font-bold text-indigo-800 uppercase tracking-wider flex items-center gap-1.5">
                      <i className="fa-solid fa-language text-indigo-600"></i>
                      <span>[EN] English Specification</span>
                    </h4>
                    {item.titulo_en && (
                      <p className="text-xs font-bold text-zinc-900">
                        {item.titulo_en}
                      </p>
                    )}
                    {item.descripcion_en && (
                      <p className="text-xs text-zinc-600 leading-relaxed">
                        {item.descripcion_en}
                      </p>
                    )}
                  </div>
                )}

                {(item.titulo_cn || item.descripcion_cn) && (
                  <div className="bg-white p-4 rounded-2xl border border-amber-200/80 shadow-card space-y-1.5">
                    <h4 className="text-[11px] font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                      <i className="fa-solid fa-globe text-amber-600"></i>
                      <span>[CN] 中文技术规格</span>
                    </h4>
                    {item.titulo_cn && (
                      <p className="text-xs font-bold text-zinc-900">
                        {item.titulo_cn}
                      </p>
                    )}
                    {item.descripcion_cn && (
                      <p className="text-xs text-zinc-600 leading-relaxed">
                        {item.descripcion_cn}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sección de Proveedor de Referencia */}
          <div className="bg-white border border-amber-200/90 rounded-2xl p-4 shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-[11px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                  <i className="fa-solid fa-store text-amber-600"></i>
                  <span>Proveedor de Referencia</span>
                </h4>
                {item.precio_referencia != null && Number(item.precio_referencia) > 0 && (
                  <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-mono font-bold px-2.5 py-0.5 rounded-md tabular-nums">
                    Ref: ${Number(item.precio_referencia).toFixed(2)} USD
                  </span>
                )}
              </div>
              <p className="text-sm font-bold text-zinc-900">
                {item.proveedor_nombre || 'Distribuidor Autorizado de Materiales Eléctricos'}
              </p>
              <p className="text-xs text-zinc-500">
                <i className="fa-solid fa-address-book mr-1.5 text-zinc-400"></i>
                {item.proveedor_contacto || 'Dpto. de Ventas Industriales / Procura Eléctrica'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {safeExternalUrl(item.proveedor_url) && (
                <a
                  href={safeExternalUrl(item.proveedor_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold rounded-xl shadow-sm flex items-center gap-1.5 transition"
                >
                  <i className="fa-solid fa-cart-shopping"></i>
                  <span>Ir a Tienda</span>
                </a>
              )}
              <a
                href={`https://www.google.com/search?q=${encodeURIComponent(
                  'comprar proveedor material electrico ' + item.title
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border border-zinc-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition"
              >
                <i className="fa-solid fa-magnifying-glass-dollar text-amber-600"></i>
                <span>Buscar Web</span>
              </a>
            </div>
          </div>

          {/* Sección de Dibujo Técnico / Plano Acotado */}
          <div className="bg-white border border-indigo-200/80 rounded-2xl p-4 shadow-card">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-indigo-950 uppercase tracking-wider flex items-center gap-2">
                  <i className="fa-solid fa-compass-drafting text-indigo-600 text-base"></i>
                  <span>Dibujo Técnico / Plano Acotado</span>
                </h4>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Adjunta el esquema dimensional, vista en corte o plano CAD exportado (PNG, JPG, SVG o PDF).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <input
                  ref={drawingInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/bmp,application/pdf,.pdf"
                  onChange={handleUploadDrawing}
                  className="hidden"
                />
                {canEdit && (
                  <button
                    type="button"
                    disabled={uploadingDrawing}
                    onClick={() => drawingInputRef.current?.click()}
                    className="px-3 py-2 bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <i
                      className={`fa-solid ${
                        uploadingDrawing ? 'fa-circle-notch fa-spin' : 'fa-ruler-combined'
                      }`}
                    ></i>
                    <span>
                      {uploadingDrawing
                        ? 'Subiendo...'
                        : resolvedDrawingUrl
                        ? 'Reemplazar Plano'
                        : 'Subir Plano'}
                    </span>
                  </button>
                )}

                {resolvedDrawingUrl && !drawingIsPdf && (
                  <button
                    type="button"
                    onClick={() => setZoomedDrawing(true)}
                    className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <i className="fa-solid fa-magnifying-glass-plus"></i>
                    <span>Ampliar</span>
                  </button>
                )}

                {resolvedDrawingUrl && drawingIsPdf && canExport && (
                  <button
                    type="button"
                    onClick={() =>
                      setShowEmbeddedDrawingPdf(!showEmbeddedDrawingPdf)
                    }
                    className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <i className="fa-solid fa-eye"></i>
                    <span>{showEmbeddedDrawingPdf ? 'Ocultar Visor' : 'Ver aquí'}</span>
                  </button>
                )}

                {resolvedDrawingUrl && canExport && (
                  <a
                    href={resolvedDrawingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-sm transition"
                  >
                    <i className="fa-solid fa-up-right-from-square"></i>
                    <span>{drawingIsPdf ? 'Abrir PDF' : 'Abrir'}</span>
                  </a>
                )}

                {resolvedDrawingUrl && canEdit && (
                  <button
                    type="button"
                    onClick={handleRemoveDrawing}
                    className="w-8 h-8 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs rounded-xl flex items-center justify-center cursor-pointer transition"
                    title="Quitar dibujo técnico asociado"
                  >
                    <i className="fa-solid fa-trash-can"></i>
                  </button>
                )}
              </div>
            </div>

            {drawingError && (
              <p className="mt-2 text-xs text-rose-600 font-medium">
                <i className="fa-solid fa-triangle-exclamation mr-1"></i>
                {drawingError}
              </p>
            )}

            {showEmbeddedDrawingPdf && resolvedDrawingUrl && drawingIsPdf && (
              <div className="mt-4 border border-indigo-200 rounded-xl overflow-hidden h-96">
                <iframe
                  src={resolvedDrawingUrl}
                  title="Dibujo Técnico PDF"
                  className="w-full h-full"
                />
              </div>
            )}
          </div>

          {/* Sección de Hoja de Datos PDF del Fabricante */}
          <div className="bg-white border border-zinc-200/80 rounded-2xl p-4 shadow-card">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-2">
                  <i className="fa-solid fa-file-pdf text-rose-600 text-base"></i>
                  <span>Catálogo / Hoja de Datos del Fabricante (PDF)</span>
                </h4>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Adjunta el PDF técnico oficial del fabricante para consulta directa desde el catálogo.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleUploadDatasheetPdf}
                  className="hidden"
                />
                {canEdit && (
                  <button
                    type="button"
                    disabled={uploadingPdf}
                    onClick={() => pdfInputRef.current?.click()}
                    className="px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <i
                      className={`fa-solid ${
                        uploadingPdf ? 'fa-circle-notch fa-spin' : 'fa-file-arrow-up'
                      }`}
                    ></i>
                    <span>
                      {uploadingPdf
                        ? 'Subiendo PDF...'
                        : item.datasheet_url
                        ? 'Reemplazar PDF'
                        : 'Subir PDF'}
                    </span>
                  </button>
                )}

                {item.datasheet_url && canExport && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowEmbeddedPdf(!showEmbeddedPdf)}
                      className="px-3 py-2 bg-servimeta-50 hover:bg-servimeta-100 text-servimeta-800 border border-servimeta-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <i className="fa-solid fa-eye"></i>
                      <span>{showEmbeddedPdf ? 'Ocultar Visor' : 'Ver aquí'}</span>
                    </button>
                    <a
                      href={resolvedPdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-sm transition"
                    >
                      <i className="fa-solid fa-up-right-from-square"></i>
                      <span>Abrir PDF</span>
                    </a>
                  </>
                )}

                {item.datasheet_url && canEdit && (
                  <button
                    type="button"
                    onClick={handleRemoveDatasheetPdf}
                    className="w-8 h-8 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs rounded-xl flex items-center justify-center cursor-pointer transition"
                    title="Quitar PDF asociado"
                  >
                    <i className="fa-solid fa-trash-can"></i>
                  </button>
                )}
              </div>
            </div>

            {pdfError && (
              <p className="mt-2 text-xs text-rose-600 font-medium">
                <i className="fa-solid fa-triangle-exclamation mr-1"></i>
                {pdfError}
              </p>
            )}

            {showEmbeddedPdf && resolvedPdfUrl && (
              <div className="mt-4 border border-zinc-200 rounded-xl overflow-hidden h-96">
                <iframe
                  src={resolvedPdfUrl}
                  title="Datasheet PDF"
                  className="w-full h-full"
                />
              </div>
            )}
          </div>
        </div>

        {/* Pie del Modal con Acciones Rápidas según Permisos */}
        <div className="bg-white px-6 py-4 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {canEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditMaterial(item);
                }}
                className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer transition"
              >
                <i className="fa-solid fa-pen-to-square"></i>
                <span>Editar Material</span>
              </button>
            )}

            {canComputos && (
              <button
                type="button"
                onClick={() => onAddToReq(item)}
                className="px-3.5 py-2 bg-servimeta-50 hover:bg-servimeta-100 text-servimeta-800 border border-servimeta-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer transition"
              >
                <i className="fa-solid fa-cart-plus"></i>
                <span>Agregar a Cómputos</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {canExport ? (
              <button
                type="button"
                onClick={handlePrintDatasheet}
                className="px-4 py-2 bg-servimeta-800 hover:bg-servimeta-700 text-white text-xs font-semibold rounded-xl shadow-sm flex items-center gap-2 cursor-pointer transition"
              >
                <i className="fa-solid fa-print"></i>
                <span>Imprimir Ficha Técnica (PDF)</span>
              </button>
            ) : (
              <span className="text-xs font-semibold text-zinc-500 bg-zinc-100 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                <i className="fa-solid fa-lock text-amber-600"></i>
                <span>Descarga PDF deshabilitada para tu rol</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Lightbox de Zoom para Dibujo Técnico */}
      {zoomedDrawing && resolvedDrawingUrl && !drawingIsPdf && (
        <div
          className="fixed inset-0 z-[60] bg-zinc-950/90 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setZoomedDrawing(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-zinc-900 text-white px-5 py-3 flex items-center justify-between gap-4 border-b border-zinc-800">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                  <i className="fa-solid fa-compass-drafting"></i>
                  <span>Dibujo Técnico / Plano Acotado</span>
                </div>
                <p className="text-xs sm:text-sm font-bold truncate">
                  {item.title}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {canExport && (
                  <a
                    href={resolvedDrawingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition"
                  >
                    <i className="fa-solid fa-up-right-from-square text-[11px]"></i>
                    <span className="hidden sm:inline">Abrir original</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setZoomedDrawing(false)}
                  className="w-8 h-8 rounded-lg hover:bg-white/10 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer transition"
                  aria-label="Cerrar vista ampliada"
                >
                  <i className="fa-solid fa-xmark text-lg"></i>
                </button>
              </div>
            </div>
            <div className="p-4 bg-zinc-50 overflow-auto flex items-center justify-center flex-grow">
              <img
                src={resolvedDrawingUrl}
                alt={`Dibujo técnico ampliado de ${item.title}`}
                className="max-w-full max-h-[78vh] object-contain bg-white rounded-xl border border-zinc-200 p-2"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
