import React, { useState, useEffect, useRef } from 'react';
import { apiFetch, resolveMediaUrl } from '../utils/api';

export default function ImageModal({
  isOpen,
  item,
  initialUrl,
  onClose,
  onSave,
  onClear,
}) {
  const [imageUrl, setImageUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setImageUrl(initialUrl || '');
      setUploadError('');
      setIsDragging(false);
      const handleEsc = (e) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleEsc);
      return () => window.removeEventListener('keydown', handleEsc);
    }
  }, [isOpen, initialUrl]);

  if (!isOpen || !item) return null;

  const handleFileUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    setUploadError('');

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

      setImageUrl(data.url);
    } catch (err) {
      setUploadError(err.message || 'Error al subir el archivo de imagen.');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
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
      await onSave(item, imageUrl.trim());
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setSaving(true);
    try {
      setImageUrl('');
      await onClear(item);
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
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-servimeta-600 to-servimeta-900 flex items-center justify-center border border-servimeta-400/30">
              <i className="fa-solid fa-camera text-sm"></i>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-white">
                Asignar Imagen del Producto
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

        <div className="p-5 sm:p-6 space-y-4">
          <p className="text-xs font-semibold text-zinc-700 bg-zinc-50 px-3 py-2.5 rounded-xl border border-zinc-200/80 line-clamp-2">
            {item.title}
          </p>

          {/* Opción 1: Subir archivo desde la PC (Drag & Drop o clic) */}
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1.5">
              1. Subir foto directamente desde tu PC
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition ${
                isDragging
                  ? 'border-servimeta-600 bg-servimeta-50'
                  : 'border-zinc-300 hover:border-servimeta-500 bg-zinc-50/70 hover:bg-servimeta-50/40'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                onChange={handleFileChange}
                className="hidden"
              />
              {uploading ? (
                <div className="py-2 text-servimeta-700 text-xs font-semibold flex flex-col items-center gap-2">
                  <i className="fa-solid fa-circle-notch fa-spin text-xl"></i>
                  <span>Subiendo imagen al servidor...</span>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="w-11 h-11 rounded-xl bg-servimeta-100 text-servimeta-800 flex items-center justify-center mx-auto">
                    <i className="fa-solid fa-cloud-arrow-up text-lg"></i>
                  </div>
                  <p className="text-xs font-semibold text-zinc-800">
                    Haz clic aquí o arrastra la imagen
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    JPG, PNG, WEBP, GIF o SVG (Máx. 10 MB)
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
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://ejemplo.com/imagen.jpg"
              className="w-full px-3.5 py-2.5 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
            />
          </div>

          {/* Vista Previa */}
          {imageUrl.trim() && (
            <div className="border border-zinc-200/80 rounded-xl p-3 bg-zinc-50 text-center">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
                Vista Previa
              </p>
              <img
                src={resolveMediaUrl(imageUrl)}
                alt="Preview"
                className="h-36 object-contain mx-auto rounded-lg bg-white p-1.5 border border-zinc-100"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
                onLoad={(e) => {
                  e.target.style.display = 'block';
                }}
              />
            </div>
          )}

          {/* Botones de Acción */}
          <div className="flex justify-between items-center pt-3 border-t border-zinc-100">
            <button
              type="button"
              disabled={saving || uploading}
              onClick={handleClear}
              className="text-xs text-rose-600 hover:underline font-semibold cursor-pointer disabled:opacity-50"
            >
              Usar esquema vectorial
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
                className="px-4 py-2 bg-servimeta-800 hover:bg-servimeta-700 text-white text-xs font-semibold rounded-xl shadow-sm cursor-pointer disabled:opacity-50 flex items-center gap-1.5 transition"
              >
                <i className="fa-solid fa-floppy-disk"></i>
                <span>{saving ? 'Guardando...' : 'Guardar Foto'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
