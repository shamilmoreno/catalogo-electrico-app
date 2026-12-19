import React, { useState, useEffect, useRef } from 'react';
import { apiFetch, resolveMediaUrl, isPdfUrl } from '../utils/api';

export default function ImageModal({
  isOpen,
  item,
  initialUrl,
  initialDrawingUrl,
  initialTab = 'photo',
  onClose,
  onSave,
  onClear,
  onSaveDrawing,
  onClearDrawing,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [imageUrl, setImageUrl] = useState('');
  const [drawingUrl, setDrawingUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const drawingInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab || 'photo');
      setImageUrl(initialUrl || '');
      setDrawingUrl(initialDrawingUrl || '');
      setUploadError('');
      setIsDragging(false);
      const handleEsc = (e) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleEsc);
      return () => window.removeEventListener('keydown', handleEsc);
    }
  }, [isOpen, initialUrl, initialDrawingUrl, initialTab]);

  if (!isOpen || !item) return null;

  const isDrawingTab = activeTab === 'drawing';
  const currentUrl = isDrawingTab ? drawingUrl : imageUrl;
  const currentResolved = resolveMediaUrl(currentUrl);
  const currentIsPdf = isDrawingTab && isPdfUrl(currentUrl);

  const handleFileUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    setUploadError('');

    try {
      const formData = new FormData();
      if (isDrawingTab) {
        formData.append('dibujo', file);
      } else {
        formData.append('imagen', file);
      }

      const res = await apiFetch(isDrawingTab ? '/upload-drawing' : '/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error ||
            (isDrawingTab
              ? 'No se pudo subir el dibujo técnico desde tu PC.'
              : 'No se pudo subir la imagen desde tu PC.')
        );
      }

      if (isDrawingTab) {
        setDrawingUrl(data.url);
      } else {
        setImageUrl(data.url);
      }
    } catch (err) {
      setUploadError(
        err.message ||
          (isDrawingTab
            ? 'Error al subir el dibujo técnico.'
            : 'Error al subir el archivo de imagen.')
      );
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (isDrawingTab) {
        if (onSaveDrawing) {
          await onSaveDrawing(item, drawingUrl.trim());
        }
      } else {
        await onSave(item, imageUrl.trim());
      }
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setSaving(true);
    try {
      if (isDrawingTab) {
        setDrawingUrl('');
        if (onClearDrawing) {
          await onClearDrawing(item);
        }
      } else {
        setImageUrl('');
        await onClear(item);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-zinc-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 no-print animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-float border border-zinc-200/80 overflow-hidden animate-scale-in">
        {/* Cabecera */}
        <div className="bg-zinc-950 text-white px-5 py-4 flex justify-between items-center border-b-2 border-servimeta-800">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
                isDrawingTab
                  ? 'bg-gradient-to-br from-indigo-500 to-indigo-800 border-indigo-400/30'
                  : 'bg-gradient-to-br from-servimeta-600 to-servimeta-900 border-servimeta-400/30'
              }`}
            >
              <i
                className={`fa-solid ${
                  isDrawingTab ? 'fa-compass-drafting' : 'fa-camera'
                } text-sm`}
              ></i>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-white">
                {isDrawingTab
                  ? 'Dibujo Técnico / Plano del Material'
                  : 'Fotografía del Producto'}
              </h3>
              <p className="text-[11px] text-zinc-400 font-mono">ID #{item.id}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white hover:bg-white/10 w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition"
            aria-label="Cerrar modal"
          >
            <i className="fa-solid fa-xmark text-base"></i>
          </button>
        </div>

        {/* Pestañas: Fotografía | Dibujo Técnico */}
        <div className="bg-zinc-100/80 px-5 pt-3 pb-2 border-b border-zinc-200/80 flex gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('photo');
              setUploadError('');
            }}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
              !isDrawingTab
                ? 'bg-white text-servimeta-800 shadow-xs border border-zinc-200/90'
                : 'text-zinc-500 hover:text-zinc-800 hover:bg-white/60'
            }`}
          >
            <i className="fa-solid fa-camera"></i>
            <span>Fotografía</span>
            {imageUrl.trim() && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('drawing');
              setUploadError('');
            }}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
              isDrawingTab
                ? 'bg-white text-indigo-700 shadow-xs border border-indigo-200/90'
                : 'text-zinc-500 hover:text-zinc-800 hover:bg-white/60'
            }`}
          >
            <i className="fa-solid fa-compass-drafting"></i>
            <span>Dibujo Técnico</span>
            {drawingUrl.trim() && (
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
            )}
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <p className="text-xs font-semibold text-zinc-700 bg-zinc-50 px-3 py-2.5 rounded-xl border border-zinc-200/80 line-clamp-2">
            {item.title}
          </p>

          {/* Opción 1: Subir archivo desde la PC (Drag & Drop o clic) */}
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1.5">
              {isDrawingTab
                ? '1. Subir plano o dibujo acotado desde tu PC'
                : '1. Subir foto directamente desde tu PC'}
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() =>
                isDrawingTab
                  ? drawingInputRef.current?.click()
                  : fileInputRef.current?.click()
              }
              className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition ${
                isDragging
                  ? isDrawingTab
                    ? 'border-indigo-600 bg-indigo-50'
                    : 'border-servimeta-600 bg-servimeta-50'
                  : isDrawingTab
                  ? 'border-zinc-300 hover:border-indigo-500 bg-indigo-50/20 hover:bg-indigo-50/50'
                  : 'border-zinc-300 hover:border-servimeta-500 bg-zinc-50/70 hover:bg-servimeta-50/40'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/bmp"
                onChange={handleFileChange}
                className="hidden"
              />
              <input
                ref={drawingInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/bmp,application/pdf,.pdf"
                onChange={handleFileChange}
                className="hidden"
              />
              {uploading ? (
                <div
                  className={`py-2 text-xs font-semibold flex flex-col items-center gap-2 ${
                    isDrawingTab ? 'text-indigo-700' : 'text-servimeta-700'
                  }`}
                >
                  <i className="fa-solid fa-circle-notch fa-spin text-xl"></i>
                  <span>
                    {isDrawingTab
                      ? 'Subiendo dibujo técnico al servidor...'
                      : 'Subiendo imagen al servidor...'}
                  </span>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center mx-auto ${
                      isDrawingTab
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'bg-servimeta-100 text-servimeta-800'
                    }`}
                  >
                    <i
                      className={`fa-solid ${
                        isDrawingTab ? 'fa-ruler-combined' : 'fa-cloud-arrow-up'
                      } text-lg`}
                    ></i>
                  </div>
                  <p className="text-xs font-semibold text-zinc-800">
                    {isDrawingTab
                      ? 'Haz clic aquí o arrastra el plano técnico'
                      : 'Haz clic aquí o arrastra la imagen'}
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    {isDrawingTab
                      ? 'PNG, JPG, WEBP, SVG o PDF acotado (Máx. 15 MB)'
                      : 'JPG, PNG, WEBP, GIF o SVG (Máx. 10 MB)'}
                  </p>
                </div>
              )}
            </div>

            {uploadError && (
              <p className="mt-1.5 text-xs text-rose-600 font-medium flex items-center gap-1.5">
                <i className="fa-solid fa-circle-exclamation"></i>
                <span>{uploadError}</span>
              </p>
            )}
          </div>

          {/* Opción 2: Pegar URL externa */}
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
              2. O pega un enlace web directo
            </label>
            <input
              type="url"
              value={currentUrl}
              onChange={(e) =>
                isDrawingTab
                  ? setDrawingUrl(e.target.value)
                  : setImageUrl(e.target.value)
              }
              placeholder={
                isDrawingTab
                  ? 'https://ejemplo.com/plano-acotado.png o .pdf'
                  : 'https://ejemplo.com/imagen.jpg'
              }
              className={`w-full px-3.5 py-2.5 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:outline-none transition ${
                isDrawingTab
                  ? 'focus:ring-indigo-500/20 focus:border-indigo-600'
                  : 'focus:ring-servimeta-600/20 focus:border-servimeta-700'
              }`}
            />
          </div>

          {/* Vista Previa */}
          {currentUrl.trim() && (
            <div
              className={`border rounded-xl p-3 text-center ${
                isDrawingTab
                  ? 'border-indigo-200/80 bg-indigo-50/30'
                  : 'border-zinc-200/80 bg-zinc-50'
              }`}
            >
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
                Vista Previa {isDrawingTab ? '• Dibujo Técnico' : '• Fotografía'}
              </p>
              {currentIsPdf ? (
                <div className="py-3 flex flex-col items-center gap-2">
                  <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                    <i className="fa-solid fa-file-pdf text-2xl"></i>
                  </div>
                  <p className="text-xs font-semibold text-zinc-700">
                    Plano adjunto en formato PDF
                  </p>
                  <a
                    href={currentResolved}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-semibold text-indigo-700 hover:underline inline-flex items-center gap-1"
                  >
                    <i className="fa-solid fa-up-right-from-square text-[10px]"></i>
                    <span>Abrir PDF en pestaña nueva</span>
                  </a>
                </div>
              ) : (
                <img
                  src={currentResolved}
                  alt="Preview"
                  className="h-36 object-contain mx-auto rounded-lg bg-white p-1.5 border border-zinc-100"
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

          {/* Botones de Acción */}
          <div className="flex justify-between items-center pt-3 border-t border-zinc-100">
            <button
              type="button"
              disabled={saving || uploading || !currentUrl.trim()}
              onClick={handleClear}
              className="text-xs text-rose-600 hover:underline font-semibold cursor-pointer disabled:opacity-40"
            >
              {isDrawingTab ? 'Quitar dibujo técnico' : 'Usar esquema vectorial'}
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={saving || uploading}
                onClick={onClose}
                className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold rounded-xl cursor-pointer transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={saving || uploading}
                onClick={handleSave}
                className={`px-4 py-2 text-white text-xs font-semibold rounded-xl shadow-sm cursor-pointer disabled:opacity-50 flex items-center gap-1.5 transition ${
                  isDrawingTab
                    ? 'bg-indigo-700 hover:bg-indigo-600'
                    : 'bg-servimeta-800 hover:bg-servimeta-700'
                }`}
              >
                <i className="fa-solid fa-floppy-disk"></i>
                <span>
                  {saving
                    ? 'Guardando...'
                    : isDrawingTab
                    ? 'Guardar Dibujo'
                    : 'Guardar Foto'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
