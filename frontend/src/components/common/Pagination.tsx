import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  pageSizeOptions?: number[];
}

/**
 * Build a compact page list with ellipses, e.g. [1, '…', 4, 5, 6, '…', 20].
 * Always shows first/last and a window around the current page.
 */
function buildPages(page: number, totalPages: number): (number | 'gap')[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const pages: (number | 'gap')[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);
  if (start > 2) pages.push('gap');
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < totalPages - 1) pages.push('gap');
  pages.push(totalPages);
  return pages;
}

export const Pagination: React.FC<PaginationProps> = ({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  onLimitChange,
  pageSizeOptions = [10, 25, 50, 100],
}) => {
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const pages = buildPages(page, totalPages);

  const go = (p: number) => {
    const next = Math.min(Math.max(1, p), totalPages);
    if (next !== page) onPageChange(next);
  };

  const navBtn =
    'inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition-colors disabled:opacity-40 disabled:cursor-not-allowed enabled:hover:border-primary/40 enabled:hover:text-primary enabled:cursor-pointer';

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row">
      {/* Range + page size */}
      <div className="flex items-center gap-4 text-xs text-slate-500">
        <span>
          Showing <span className="font-bold text-slate-700">{from}</span>–
          <span className="font-bold text-slate-700">{to}</span> of{' '}
          <span className="font-bold text-slate-700">{total}</span>
        </span>
        {onLimitChange && (
          <label className="flex items-center gap-1.5">
            <span className="hidden sm:inline">Per page</span>
            <select
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-600 focus:border-primary focus:outline-none cursor-pointer"
            >
              {pageSizeOptions.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* Page controls */}
      <div className="flex items-center gap-1.5">
        <button className={navBtn} onClick={() => go(1)} disabled={page <= 1} title="First page">
          <ChevronsLeft className="h-4 w-4" />
        </button>
        <button className={navBtn} onClick={() => go(page - 1)} disabled={page <= 1} title="Previous">
          <ChevronLeft className="h-4 w-4" />
        </button>

        {pages.map((p, i) =>
          p === 'gap' ? (
            <span key={`gap-${i}`} className="px-1 text-xs text-slate-400 select-none">…</span>
          ) : (
            <button
              key={p}
              onClick={() => go(p)}
              className={`inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-bold transition-colors cursor-pointer ${
                p === page
                  ? 'bg-primary text-white'
                  : 'border border-slate-200 text-slate-600 hover:border-primary/40 hover:text-primary'
              }`}
            >
              {p}
            </button>
          ),
        )}

        <button className={navBtn} onClick={() => go(page + 1)} disabled={page >= totalPages} title="Next">
          <ChevronRight className="h-4 w-4" />
        </button>
        <button className={navBtn} onClick={() => go(totalPages)} disabled={page >= totalPages} title="Last page">
          <ChevronsRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
