import React from 'react';

const TYPE_STYLES = {
  success: {
    container: 'bg-zinc-950/95 border-emerald-500/40 text-white',
    iconWrap: 'bg-emerald-500/20 text-emerald-400',
    icon: 'fa-circle-check',
  },
  error: {
    container: 'bg-zinc-950/95 border-rose-500/40 text-white',
    iconWrap: 'bg-rose-500/20 text-rose-400',
    icon: 'fa-circle-exclamation',
  },
  info: {
    container: 'bg-zinc-950/95 border-servimeta-500/40 text-white',
    iconWrap: 'bg-servimeta-500/20 text-servimeta-300',
    icon: 'fa-circle-info',
  },
};

export default function ToastContainer({ toasts = [], onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-5 left-5 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none no-print"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const style = TYPE_STYLES[t.type] || TYPE_STYLES.info;
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-3 px-3.5 py-2.5 rounded-xl border shadow-float backdrop-blur-md animate-slide-up ${style.container}`}
          >
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${style.iconWrap}`}
            >
              <i className={`fa-solid ${style.icon} text-xs`}></i>
            </div>
            <div className="flex-1 min-w-0">
              {t.title && (
                <p className="text-xs font-bold text-white leading-tight truncate">
                  {t.title}
                </p>
              )}
              <p className="text-[11px] text-zinc-300 leading-snug line-clamp-2">
                {t.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="text-zinc-500 hover:text-white p-1 transition cursor-pointer shrink-0"
              aria-label="Cerrar notificación"
            >
              <i className="fa-solid fa-xmark text-xs"></i>
            </button>
          </div>
        );
      })}
    </div>
  );
}
