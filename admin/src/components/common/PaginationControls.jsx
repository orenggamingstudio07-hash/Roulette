import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

export function PaginationControls({
  page,
  size,
  totalElements,
  totalPages,
  onPageChange,
  onSizeChange,
  pageSizeOptions = [10, 20, 50],
  loading = false,
}) {
  const safeTotalPages = Math.max(1, totalPages || 1);
  const startItem = totalElements === 0 ? 0 : page * size + 1;
  const endItem = Math.min(totalElements, (page + 1) * size);

  const visiblePages = [];
  const startPage = Math.max(0, Math.min(page - 2, safeTotalPages - 5));
  const endPage = Math.min(safeTotalPages - 1, startPage + 4);
  for (let i = startPage; i <= endPage; i += 1) {
    visiblePages.push(i);
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600">
      <div className="flex flex-wrap items-center gap-3">
        <span>
          Showing <span className="font-mono-num font-semibold text-slate-900">{startItem}</span>–
          <span className="font-mono-num font-semibold text-slate-900">{endItem}</span> of{' '}
          <span className="font-mono-num font-semibold text-slate-900">{totalElements}</span>
        </span>

        {onSizeChange ? (
          <label className="flex items-center gap-1.5">
            <span className="text-slate-500">Rows:</span>
            <select
              value={size}
              disabled={loading}
              onChange={(e) => onSizeChange(Number(e.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono-num text-xs text-slate-800 outline-none focus:border-amber-500"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={loading || page <= 0}
          onClick={() => onPageChange(0)}
          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40"
          title="First page"
        >
          <ChevronsLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={loading || page <= 0}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40"
          title="Previous page"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        {visiblePages.map((p) => (
          <button
            key={p}
            type="button"
            disabled={loading}
            onClick={() => onPageChange(p)}
            className={`min-w-[28px] rounded-lg px-2 py-1 font-mono-num text-xs font-semibold transition ${
              p === page
                ? 'bg-slate-900 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {p + 1}
          </button>
        ))}

        <button
          type="button"
          disabled={loading || page >= safeTotalPages - 1}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40"
          title="Next page"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={loading || page >= safeTotalPages - 1}
          onClick={() => onPageChange(safeTotalPages - 1)}
          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40"
          title="Last page"
        >
          <ChevronsRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
