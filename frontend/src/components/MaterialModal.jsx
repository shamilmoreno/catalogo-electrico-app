import React, { useState, useEffect, useRef } from 'react';
import { apiFetch, resolveMediaUrl, isPdfUrl } from '../utils/api';

export const CATEGORIES = [
  'AISLADORES / Insulators',
  'BARRAS Y PLETINAS / Busbars and Flat Bars',
  'CINTAS / Tapes',
  'CONECTORES / Connectors & Lugs',
  'CONTACTORES / Contactors',
  'CORTACORRIENTES / Dropout Fuse Cutouts',
  'EQUIPOS / Equipment & Tools',
  'FERRETERIA / Hardware & Fasteners',
  'FUSIBLES / Fuses',
  'HERRAJES / Poleline Hardware & Fittings',
  'HERRAMIENTAS / Tools & Come-Along Clamps',
  'INTERRUPTORES / Circuit Breakers & Switches',
  'LUMINARIAS / Luminaires & Streetlights',
  'PARARAYOS / Surge Arresters',
  'POSTES / Poles',
  'PREMOLDEADOS / Pre-molded Cable Accessories',
  'SECCIONADORES / Disconnect Switches',
];

const CATEGORY_DEFAULT_DESC = {
  'AISLADORES / Insulators': 'Aisladores de porcelana, poliméricos y espigas para líneas aéreas y subestaciones de MT/AT.',
  'BARRAS Y PLETINAS / Busbars and Flat Bars': 'Barras, pletinas de cobre, varillas de puesta a tierra y barras para anclas.',
  'CINTAS / Tapes': 'Cintas aislantes eléctricas, autofundentes, semiconductoras y de señalización.',
  'CONECTORES / Connectors & Lugs': 'Conectores, terminales, grapas y empalmes para conductores de cobre y aluminio.',
  'CONTACTORES / Contactors': 'Contactores electromagnéticos para control, maniobra y potencia industrial.',
  'CORTACORRIENTES / Dropout Fuse Cutouts': 'Cortacorrientes / fusibles de expulsión para protección de redes de distribución.',
  'EQUIPOS / Equipment & Tools': 'Equipos especializados de medición, maniobra y apoyo para redes eléctricas.',
  'FERRETERIA / Hardware & Fasteners': 'Tornillería, fijación y ferretería general de uso eléctrico.',
  'FUSIBLES / Fuses': 'Fusibles limitadores, tipo K/T y elementos de protección contra sobrecorriente.',
  'HERRAJES / Poleline Hardware & Fittings': 'Abrazaderas, crucetas, pernos, retenidas y herrajes galvanizados para líneas aéreas.',
  'HERRAMIENTAS / Tools & Come-Along Clamps': 'Herramientas de tendido, tensado, mordazas (come-along) y trabajo en línea.',
  'INTERRUPTORES / Circuit Breakers & Switches': 'Interruptores termomagnéticos, breakers, switches y equipos de maniobra.',
  'LUMINARIAS / Luminaires & Streetlights': 'Luminarias de alumbrado público, reflectores y accesorios de iluminación.',
  'PARARAYOS / Surge Arresters': 'Pararrayos / descargadores de sobretensión para redes de distribución y subestaciones.',
  'POSTES / Poles': 'Postes tubulares, metálicos y estructuras de soporte para redes aéreas.',
  'PREMOLDEADOS / Pre-molded Cable Accessories': 'Terminales, empalmes, codos y accesorios premoldeados para cables de media tensión.',
  'SECCIONADORES / Disconnect Switches': 'Seccionadores monopolares/tripolares de maniobra bajo carga o en vacío.',
};

const CATEGORY_DEFAULT_SUPPLIER = {};

function generateSpecsFromTitle(title) {
  const upper = (title || '').toUpperCase();
  const specs = [];

  if (/\bAG\b|GALVANIZAD/.test(upper)) {
    specs.push('AG: Acero Galvanizado en caliente (protección anticorrosiva para intemperie).');
  }
  if (/\bAL\b|ALUMINIO|ALUM\b/.test(upper)) {
    specs.push('AL: Aleación de Aluminio (material conductor ligero para redes aéreas).');
  }
  if (/\bCU\b|COBRE/.test(upper)) {
    specs.push('CU: Cobre electrolítico de alta conductividad.');
  }
  if (/BRONCE|BRNCE/.test(upper)) {
    specs.push('Aleación de Bronce / Bronce-Silicio de alta resistencia mecánica y a la corrosión.');
  }
  if (/\bACSR\b|\bARVIDAL\b/.test(upper)) {
    specs.push('ACSR / Arvidal: Conductor de Aluminio con alma de Acero.');
  }
  if (/\b2T\b/.test(upper)) specs.push('2T: Diseño con 2 pernos o tornillos de ajuste.');
  if (/\b3T\b|3TDI/.test(upper)) specs.push('3T: Diseño con 3 pernos o tornillos de ajuste.');
  if (/\b4T\b/.test(upper)) specs.push('4T: Diseño con 4 pernos o tornillos de ajuste.');
  if (/\bAWG\b|\bMCM\b|\bKCMIL\b/.test(upper)) {
    specs.push('AWG / MCM: Calibre normalizado de sección transversal del conductor.');
  }
  if (/\bKV\b|13\.8|24KV|34\.5/.test(upper)) {
    specs.push('kV: Nivel de tensión nominal de aislamiento en Media/Alta Tensión.');
  }

  return specs.length > 0
    ? specs.join(' | ')
    : 'Detalles técnicos específicos de dimensiones, diámetros, calibres y tolerancias indicados en la descripción para su correcta aplicación.';
}

export default function MaterialModal({
  isOpen,
  mode = 'create',
  item,
  familias = [],
  onOpenFamiliasModal,
  onClose,
  onSubmit,
}) {
  const familyList =
    familias && familias.length > 0
      ? familias
      : CATEGORIES.map((nombre) => ({
          nombre,
          descripcion: CATEGORY_DEFAULT_DESC[nombre] || '',
          proveedor_sugerido: CATEGORY_DEFAULT_SUPPLIER[nombre] || '',
        }));

  const getFamilyDefaultDesc = (famName) => {
    const found = familyList.find((f) => f.nombre === famName);
    return (
      found?.descripcion ||
      CATEGORY_DEFAULT_DESC[famName] ||
      'Material o componente eléctrico especializado para instalaciones de infraestructura y redes.'
    );
  };

  const getFamilyDefaultSupplier = (famName) => {
    const found = familyList.find((f) => f.nombre === famName);
    return (
      found?.proveedor_sugerido ||
      CATEGORY_DEFAULT_SUPPLIER[famName] ||
      'Distribuidor Autorizado de Materiales Eléctricos'
    );
  };

  const [codigoInterno, setCodigoInterno] = useState('');
  const [codigoSap, setCodigoSap] = useState('');
  const [unidadMedida, setUnidadMedida] = useState('');
  const [unidadMedidaCn, setUnidadMedidaCn] = useState('');
  const [titulo, setTitulo] = useState('');
  const [tituloEn, setTituloEn] = useState('');
  const [descripcionEn, setDescripcionEn] = useState('');
  const [tituloCn, setTituloCn] = useState('');
  const [descripcionCn, setDescripcionCn] = useState('');
  const [categoria, setCategoria] = useState(CATEGORIES[0]);
  const [descripcion, setDescripcion] = useState('');
  const [especificaciones, setEspecificaciones] = useState('');
  const [normaTecnica, setNormaTecnica] = useState('');
  const [nivelTension, setNivelTension] = useState('');
  const [materialBase, setMaterialBase] = useState('');
  const [imagenUrl, setImagenUrl] = useState('');
  const [dibujoTecnicoUrl, setDibujoTecnicoUrl] = useState('');
  const [proveedorNombre, setProveedorNombre] = useState('');
  const [proveedorContacto, setProveedorContacto] = useState('');
  const [proveedorUrl, setProveedorUrl] = useState('');
  const [precioReferencia, setPrecioReferencia] = useState('');
  const [enStock, setEnStock] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingDrawing, setUploadingDrawing] = useState(false);
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef(null);
  const drawingInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setFormError('');
      const defaultFam = familyList[0]?.nombre || CATEGORIES[0];
      if (mode === 'edit' && item) {
        setCodigoInterno(item.codigo_interno || '');
        setCodigoSap(item.codigo_sap || '');
        setUnidadMedida(item.unidad_medida || '');
        setUnidadMedidaCn(item.unidad_medida_cn || '');
        setTitulo(item.title || '');
        setTituloEn(item.titulo_en || '');
        setDescripcionEn(item.descripcion_en || '');
        setTituloCn(item.titulo_cn || '');
        setDescripcionCn(item.descripcion_cn || '');
        setCategoria(item.category || defaultFam);
        setDescripcion(item.description || '');
        setEspecificaciones(item.specs || '');
        setNormaTecnica(item.norma_tecnica || '');
        setNivelTension(item.nivel_tension || '');
        setMaterialBase(item.material_base || '');
        setImagenUrl(item.imagen_url || '');
        setDibujoTecnicoUrl(item.dibujo_tecnico_url || '');
        setProveedorNombre(
          item.proveedor_nombre || getFamilyDefaultSupplier(item.category) || ''
        );
        setProveedorContacto(item.proveedor_contacto || '');
        setProveedorUrl(item.proveedor_url || '');
        setPrecioReferencia(
          item.precio_referencia != null ? String(item.precio_referencia) : ''
        );
        setEnStock(item.en_stock ?? true);
      } else {
        setCodigoInterno('');
        setCodigoSap('');
        setUnidadMedida('pcs');
        setUnidadMedidaCn('件/个');
        setTitulo('');
        setTituloEn('');
        setDescripcionEn('');
        setTituloCn('');
        setDescripcionCn('');
        setCategoria(defaultFam);
        setDescripcion(getFamilyDefaultDesc(defaultFam));
        setEspecificaciones('');
        setNormaTecnica('');
        setNivelTension('');
        setMaterialBase('');
        setImagenUrl('');
        setDibujoTecnicoUrl('');
        setProveedorNombre(getFamilyDefaultSupplier(defaultFam));
        setProveedorContacto('Dpto. de Ventas Industriales / Procura Eléctrica');
        setProveedorUrl('');
        setPrecioReferencia('');
        setEnStock(true);
      }
      const handleEsc = (e) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleEsc);
      return () => window.removeEventListener('keydown', handleEsc);
    }
  }, [isOpen, mode, item]);

  if (!isOpen) return null;

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setFormError('');
    try {
      const formData = new FormData();
      formData.append('imagen', file);

      const res = await apiFetch('/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo subir la imagen desde tu PC.');
      }
      setImagenUrl(data.url);
    } catch (err) {
      setFormError(err.message || 'Error al subir la imagen desde tu PC.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDrawingUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingDrawing(true);
    setFormError('');
    try {
      const formData = new FormData();
      formData.append('dibujo', file);

      const res = await apiFetch('/upload-drawing', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || 'No se pudo subir el dibujo técnico desde tu PC.'
        );
      }
      setDibujoTecnicoUrl(data.url);
    } catch (err) {
      setFormError(
        err.message || 'Error al subir el dibujo técnico desde tu PC.'
      );
    } finally {
      setUploadingDrawing(false);
      e.target.value = '';
    }
  };

  const handleAutoFill = () => {
    const desc = getFamilyDefaultDesc(categoria);
    const specs = generateSpecsFromTitle(titulo);
    setDescripcion(desc);
    setEspecificaciones(specs);
    if (!proveedorNombre.trim()) {
      setProveedorNombre(getFamilyDefaultSupplier(categoria));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!titulo.trim()) {
      setFormError('El título / código técnico del material es obligatorio.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      await onSubmit({
        id: item?.id,
        codigo_interno: codigoInterno.trim() || null,
        codigo_sap: codigoSap.trim() || null,
        unidad_medida: unidadMedida.trim() || null,
        unidad_medida_cn: unidadMedidaCn.trim() || null,
        titulo: titulo.trim().toUpperCase(),
        titulo_en: tituloEn.trim() || null,
        descripcion_en: descripcionEn.trim() || null,
        titulo_cn: tituloCn.trim() || null,
        descripcion_cn: descripcionCn.trim() || null,
        categoria,
        descripcion:
          descripcion.trim() || getFamilyDefaultDesc(categoria),
        especificaciones:
          especificaciones.trim() || generateSpecsFromTitle(titulo),
        norma_tecnica: normaTecnica.trim() || null,
        nivel_tension: nivelTension.trim() || null,
        material_base: materialBase.trim() || null,
        imagen_url: imagenUrl.trim() || null,
        dibujo_tecnico_url: dibujoTecnicoUrl.trim() || null,
        proveedor_nombre:
          proveedorNombre.trim() || getFamilyDefaultSupplier(categoria) || null,
        proveedor_contacto: proveedorContacto.trim() || null,
        proveedor_url: proveedorUrl.trim() || null,
        precio_referencia:
          precioReferencia !== '' ? Number(precioReferencia) : null,
        en_stock: enStock,
      });
    } catch (err) {
      setFormError(err.message || 'Error al guardar el material en PostgreSQL.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-zinc-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-5 no-print overflow-y-auto animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-float border border-zinc-200/80 my-6 max-h-[92vh] flex flex-col overflow-hidden animate-scale-in">
        {/* Cabecera */}
        <div className="bg-zinc-950 text-white px-6 py-4 flex justify-between items-center border-b-2 border-servimeta-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-servimeta-600 to-servimeta-900 flex items-center justify-center border border-servimeta-400/30">
              <i
                className={`fa-solid ${
                  mode === 'edit' ? 'fa-pen-to-square' : 'fa-plus'
                } text-sm`}
              ></i>
            </div>
            <div>
              <h3 className="font-display text-sm sm:text-base font-bold text-white">
                {mode === 'edit'
                  ? `Editar Material Eléctrico (ID #${item?.id})`
                  : 'Registrar Nuevo Material'}
              </h3>
              <p className="text-[11px] text-zinc-400">
                <span className="text-servimeta-300 font-semibold">Servimeta C.A.</span> • Ficha técnica e inventario
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white hover:bg-white/10 w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition"
            aria-label="Cerrar modal"
          >
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-grow">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium flex items-center gap-2">
              <i className="fa-solid fa-circle-exclamation text-rose-600"></i>
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-8">
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Título / Nomenclatura Técnica <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder='Ej. ABRAZADERA UNIVERSAL AG 4" A 5" 4T'
                className="w-full px-3.5 py-2.5 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs uppercase focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
              />
            </div>

            <div className="sm:col-span-4 flex flex-col justify-end">
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Disponibilidad
              </label>
              <button
                type="button"
                onClick={() => setEnStock(!enStock)}
                className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-2 cursor-pointer ${
                  enStock
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    enStock ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
                <span>{enStock ? 'En Stock' : 'Agotado'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-7">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-zinc-700">
                  Familia del Material <span className="text-rose-500">*</span>
                </label>
                {onOpenFamiliasModal && (
                  <button
                    type="button"
                    onClick={onOpenFamiliasModal}
                    className="text-[11px] font-semibold text-servimeta-700 hover:text-servimeta-900 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <i className="fa-solid fa-layer-group text-[10px]"></i>
                    <span>+ Gestionar Familias</span>
                  </button>
                )}
              </div>
              <select
                value={categoria}
                onChange={(e) => {
                  const newCat = e.target.value;
                  setCategoria(newCat);
                  if (mode === 'create') {
                    setDescripcion(getFamilyDefaultDesc(newCat));
                    setProveedorNombre(getFamilyDefaultSupplier(newCat));
                  }
                }}
                className="w-full px-3.5 py-2.5 border border-zinc-200 rounded-xl text-xs bg-zinc-50 focus:bg-white focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none cursor-pointer transition"
              >
                {familyList.map((fam) => (
                  <option key={fam.nombre} value={fam.nombre}>
                    {fam.codigo ? `[${fam.codigo}] ` : ''}
                    {fam.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-5">
              <button
                type="button"
                onClick={handleAutoFill}
                className="w-full py-2.5 px-3 bg-servimeta-50 hover:bg-servimeta-100 text-servimeta-800 border border-servimeta-200 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
                title="Genera automáticamente la descripción y analiza siglas como AG, AL, CU, ACSR, 3T, 4T"
              >
                <i className="fa-solid fa-wand-magic-sparkles"></i>
                <span>Autocompletar Ficha</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
              Descripción Funcional
            </label>
            <textarea
              rows={2}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Descripción técnica de la función del material..."
              className="w-full px-3.5 py-2.5 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
            />
          </div>

          {/* Códigos e Identificadores */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                Código Interno
              </label>
              <input
                type="text"
                value={codigoInterno}
                onChange={(e) => setCodigoInterno(e.target.value)}
                placeholder="001-AIS-001"
                className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                Código SAP
              </label>
              <input
                type="text"
                value={codigoSap}
                onChange={(e) => setCodigoSap(e.target.value)}
                placeholder="600015 / 10063143"
                className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                Unidad (EN)
              </label>
              <input
                type="text"
                value={unidadMedida}
                onChange={(e) => setUnidadMedida(e.target.value)}
                placeholder="pcs / set / roll / m"
                className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                Unidad (CN 中文)
              </label>
              <input
                type="text"
                value={unidadMedidaCn}
                onChange={(e) => setUnidadMedidaCn(e.target.value)}
                placeholder="件/个"
                className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
              Significado de Nomenclaturas / Especificaciones Técnicas
            </label>
            <textarea
              rows={2}
              value={especificaciones}
              onChange={(e) => setEspecificaciones(e.target.value)}
              placeholder="Ej. Código: 001-AIS-001 | SAP: 600015 | Unidad: pcs / 件/个"
              className="w-full px-3.5 py-2.5 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
            />
          </div>

          {/* Traducciones Técnicas EN / CN */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-indigo-50/40 p-3.5 rounded-2xl border border-indigo-200/70">
            <div className="space-y-2">
              <div className="text-[11px] font-bold text-indigo-900 uppercase tracking-wider flex items-center gap-1.5">
                <i className="fa-solid fa-language text-indigo-600"></i>
                <span>[EN] English Description</span>
              </div>
              <input
                type="text"
                value={tituloEn}
                onChange={(e) => setTituloEn(e.target.value)}
                placeholder="Brief technical description (EN)"
                className="w-full px-3 py-2 bg-white border border-indigo-200/80 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 focus:outline-none"
              />
              <textarea
                rows={2}
                value={descripcionEn}
                onChange={(e) => setDescripcionEn(e.target.value)}
                placeholder="Detailed technical specification (EN)"
                className="w-full px-3 py-2 bg-white border border-indigo-200/80 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                <i className="fa-solid fa-globe text-amber-600"></i>
                <span>[CN] 中文技术规格</span>
              </div>
              <input
                type="text"
                value={tituloCn}
                onChange={(e) => setTituloCn(e.target.value)}
                placeholder="技术简要说明 (CN)"
                className="w-full px-3 py-2 bg-white border border-amber-200/80 rounded-xl text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 focus:outline-none"
              />
              <textarea
                rows={2}
                value={descripcionCn}
                onChange={(e) => setDescripcionCn(e.target.value)}
                placeholder="详细技术规格 (CN)"
                className="w-full px-3 py-2 bg-white border border-amber-200/80 rounded-xl text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Parámetros de Ingeniería Opcionales */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-zinc-50 p-3.5 rounded-2xl border border-zinc-200/80">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                Material Constructivo
              </label>
              <input
                type="text"
                value={materialBase}
                onChange={(e) => setMaterialBase(e.target.value)}
                placeholder="Acero Galvanizado"
                className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                Nivel de Tensión
              </label>
              <input
                type="text"
                value={nivelTension}
                onChange={(e) => setNivelTension(e.target.value)}
                placeholder="13.8 kV / 24 kV"
                className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                Normas de Referencia
              </label>
              <input
                type="text"
                value={normaTecnica}
                onChange={(e) => setNormaTecnica(e.target.value)}
                placeholder="CORPOELEC / ANSI"
                className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none"
              />
            </div>
          </div>

          {/* Sección de Proveedor */}
          <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-200/80 space-y-3">
            <h4 className="text-[11px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
              <i className="fa-solid fa-store text-amber-600"></i>
              <span>Proveedor de Referencia y Procura</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-8">
                <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                  Proveedor / Fabricante / Tienda
                </label>
                <input
                  type="text"
                  value={proveedorNombre}
                  onChange={(e) => setProveedorNombre(e.target.value)}
                  placeholder="Ej. Suministros Eléctricos C.A."
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                  Precio Ref. (USD $)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={precioReferencia}
                  onChange={(e) => setPrecioReferencia(e.target.value)}
                  placeholder="14.50"
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-6">
                <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                  Contacto / Ubicación
                </label>
                <input
                  type="text"
                  value={proveedorContacto}
                  onChange={(e) => setProveedorContacto(e.target.value)}
                  placeholder="+58 414-0000000 / ventas@..."
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-6">
                <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                  Enlace Web de Compra
                </label>
                <input
                  type="url"
                  value={proveedorUrl}
                  onChange={(e) => setProveedorUrl(e.target.value)}
                  placeholder="https://tienda-electrica.com/producto"
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Subir Imagen y Dibujo Técnico */}
          <div className="grid grid-cols-1 gap-4 pt-1">
            <div className="bg-zinc-50/70 p-3.5 rounded-2xl border border-zinc-200/80 space-y-2.5">
              <label className="text-xs font-bold text-zinc-700 flex items-center gap-1.5">
                <i className="fa-solid fa-camera text-servimeta-700"></i>
                <span>Fotografía del Material</span>
              </label>
              <div className="flex flex-wrap sm:flex-nowrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer shadow-sm transition"
                >
                  <i className={`fa-solid ${uploading ? 'fa-circle-notch fa-spin' : 'fa-upload'}`}></i>
                  <span>{uploading ? 'Subiendo...' : 'Subir Foto'}</span>
                </button>

                <input
                  type="url"
                  value={imagenUrl}
                  onChange={(e) => setImagenUrl(e.target.value)}
                  placeholder="O pega un enlace https://ejemplo.com/foto.jpg"
                  className="flex-grow px-3.5 py-2.5 bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
                />

                {imagenUrl && (
                  <button
                    type="button"
                    onClick={() => setImagenUrl('')}
                    className="px-3 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl text-xs font-medium cursor-pointer shrink-0 transition"
                  >
                    Limpiar
                  </button>
                )}
              </div>

              {imagenUrl.trim() && (
                <div className="border border-zinc-200/80 rounded-xl p-2 bg-white text-center">
                  <img
                    src={resolveMediaUrl(imagenUrl)}
                    alt="Vista previa foto"
                    className="h-24 object-contain mx-auto rounded-lg"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                    onLoad={(e) => {
                      e.target.style.display = 'block';
                    }}
                  />
                </div>
              )}
            </div>

            <div className="bg-indigo-50/40 p-3.5 rounded-2xl border border-indigo-200/80 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                  <i className="fa-solid fa-compass-drafting text-indigo-600"></i>
                  <span>Dibujo Técnico / Plano Acotado (Opcional)</span>
                </label>
                <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-100/80 px-2 py-0.5 rounded-md">
                  PNG / JPG / SVG / PDF
                </span>
              </div>
              <div className="flex flex-wrap sm:flex-nowrap gap-2">
                <input
                  ref={drawingInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/bmp,application/pdf,.pdf"
                  onChange={handleDrawingUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingDrawing}
                  onClick={() => drawingInputRef.current?.click()}
                  className="px-3.5 py-2.5 bg-indigo-700 hover:bg-indigo-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer shadow-sm transition"
                >
                  <i
                    className={`fa-solid ${
                      uploadingDrawing ? 'fa-circle-notch fa-spin' : 'fa-ruler-combined'
                    }`}
                  ></i>
                  <span>{uploadingDrawing ? 'Subiendo...' : 'Subir Plano'}</span>
                </button>

                <input
                  type="url"
                  value={dibujoTecnicoUrl}
                  onChange={(e) => setDibujoTecnicoUrl(e.target.value)}
                  placeholder="O pega un enlace https://ejemplo.com/plano-acotado.png o .pdf"
                  className="flex-grow px-3.5 py-2.5 bg-white border border-indigo-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 focus:outline-none transition"
                />

                {dibujoTecnicoUrl && (
                  <button
                    type="button"
                    onClick={() => setDibujoTecnicoUrl('')}
                    className="px-3 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl text-xs font-medium cursor-pointer shrink-0 transition"
                  >
                    Limpiar
                  </button>
                )}
              </div>

              {dibujoTecnicoUrl.trim() && (
                <div className="border border-indigo-200/80 rounded-xl p-2 bg-white text-center">
                  {isPdfUrl(dibujoTecnicoUrl) ? (
                    <div className="py-2 flex items-center justify-center gap-2 text-xs text-indigo-800 font-semibold">
                      <i className="fa-solid fa-file-pdf text-rose-600 text-base"></i>
                      <span>Plano PDF adjunto</span>
                      <a
                        href={resolveMediaUrl(dibujoTecnicoUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-700 hover:underline font-bold ml-1"
                      >
                        Abrir ↗
                      </a>
                    </div>
                  ) : (
                    <img
                      src={resolveMediaUrl(dibujoTecnicoUrl)}
                      alt="Vista previa dibujo técnico"
                      className="h-24 object-contain mx-auto rounded-lg"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                      onLoad={(e) => {
                        e.target.style.display = 'block';
                      }}
                    />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Botones de acción */}
          <div className="flex justify-end items-center gap-2.5 pt-4 border-t border-zinc-100">
            <button
              type="button"
              disabled={saving || uploading || uploadingDrawing}
              onClick={onClose}
              className="px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold rounded-xl cursor-pointer transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || uploading || uploadingDrawing}
              className={`px-5 py-2.5 text-white text-xs font-semibold rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition ${
                mode === 'edit'
                  ? 'bg-servimeta-800 hover:bg-servimeta-700'
                  : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              <i className={`fa-solid ${mode === 'edit' ? 'fa-floppy-disk' : 'fa-plus'}`}></i>
              <span>
                {saving
                  ? 'Guardando...'
                  : mode === 'edit'
                  ? 'Guardar Cambios'
                  : 'Crear Material'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
