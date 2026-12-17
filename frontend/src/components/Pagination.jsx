import React from 'react';

export default function Pagination({
  currentPage,
  totalPages,
  startIndex,
  endIndex,
  totalItems,
  onPageChange,
  position = 'top',
}) {
  if (totalItems === 0) return null;

  const pageItems = [];
  let prevPage = 0;
  for (let i = 1; i <= totalPages; i++) {
    if (
      i === 1 ||
      i === totalPages ||
      (i >= currentPage - 2 && i <= currentPage + 2)
    ) {
      if (prevPage && i - prevPage > 1) {
        pageItems.push(`ellipsis-${prevPage}-${i}`);
      }
      pageItems.push(i);
      prevPage = i;
    }
  }

  const renderButtons = () => {
    if (totalPages <= 1) return null;

    return (
      <nav
        aria-label="Paginación del catálogo"
        className="flex items-center gap-1 bg-white p-1 rounded-xl border border-zinc-200/80 shadow-2xs"
      >
        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => currentPage > 1 && onPageChange(currentPage - 1)}
          className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs transition ${
            currentPage === 1
              ? 'text-zinc-300 cursor-not-allowed'
              : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer'
          }`}
          aria-label="Página anterior"
        >
          <i className="fa-solid fa-chevron-left text-[11px]"></i>
        </button>

        {pageItems.map((entry) =>
          typeof entry === 'string' ? (
            <span
              key={entry}
              className="px-1.5 text-xs text-zinc-400 select-none"
            >
              ···
            </span>
          ) : (
            <button
              type="button"
              key={entry}
              onClick={() => onPageChange(entry)}
              className={`min-w-[32px] h-8 px-2.5 rounded-lg text-xs font-semibold font-mono tabular-nums cursor-pointer transition ${
                entry === currentPage
                  ? 'bg-servimeta-800 text-white shadow-sm'
                  : 'text-zinc-600 hover:bg-servimeta-50 hover:text-servimeta-800'
              }`}
            >
              {entry}
            </button>
          )
        )}

        <button
          type="button"
          disabled={currentPage === totalPages}
          onClick={() =>
            currentPage < totalPages && onPageChange(currentPage + 1)
          }
          className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs transition ${
            currentPage === totalPages
              ? 'text-zinc-300 cursor-not-allowed'
              : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer'
          }`}
          aria-label="Siguiente página"
        >
          <i className="fa-solid fa-chevron-right text-[11px]"></i>
        </button>
      </nav>
    );
  };

  if (position === 'bottom') {
    return (
      <div className="flex flex-col sm:flex-row justify-center items-center gap-3 mt-8 text-xs text-zinc-500 no-print">
        {renderButtons()}
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row justify-between items-center mb-4 text-xs text-zinc-500 gap-2.5 no-print">
      <div className="font-medium flex items-center gap-1.5 tabular-nums">
        <span>Mostrando</span>
        <span className="font-mono font-bold text-zinc-900 bg-white px-2 py-0.5 rounded-md border border-zinc-200/80">
          {startIndex + 1}–{endIndex}
        </span>
        <span>de</span>
        <strong className="font-mono font-bold text-servimeta-800">{totalItems}</strong>
        <span>materiales</span>
      </div>
      {renderButtons()}
    </div>
  );
}
