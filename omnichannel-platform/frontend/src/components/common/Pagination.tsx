import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';

interface PaginationProps {
  page: number;
  totalPages: number;
  totalElements: number;
  size: number;
  onPageChange: (page: number) => void;
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
  compact?: boolean;
}

export default function Pagination({
  page, totalPages, totalElements, size, onPageChange, pageSizeOptions, onPageSizeChange, compact = false,
}: PaginationProps) {
  if (totalPages <= 1 && !pageSizeOptions?.length) return null;

  const from = totalElements === 0 ? 0 : page * size + 1;
  const to = Math.min((page + 1) * size, totalElements);

  const getPages = () => {
    const pages: (number | '...')[] = [];
    if (totalPages <= 7) {
      for (let i = 0; i < totalPages; i++) pages.push(i);
    } else {
      pages.push(0);
      if (page > 3) pages.push('...');
      for (let i = Math.max(1, page - 1); i <= Math.min(totalPages - 2, page + 1); i++) {
        pages.push(i);
      }
      if (page < totalPages - 4) pages.push('...');
      pages.push(totalPages - 1);
    }
    return pages;
  };

  const getCompactPages = () => {
    if (totalPages <= 3) {
      return Array.from({ length: totalPages }, (_, i) => i);
    }
    if (page <= 1) return [0, 1, 2];
    if (page >= totalPages - 2) return [totalPages - 3, totalPages - 2, totalPages - 1];
    return [page - 1, page, page + 1];
  };

  const pagesToRender = compact ? getCompactPages() : getPages();

  return (
    <div className={cn(
      'flex items-center justify-between border-t border-gray-100',
      compact ? 'px-2 py-2 gap-2' : 'px-4 py-3'
    )}>
      <div className={cn('flex items-center', compact ? 'gap-2' : 'gap-3')}>
        {!compact && (
          <p className="text-sm text-gray-500">
            Showing {from}–{to} of {totalElements} results
          </p>
        )}
        {pageSizeOptions?.length && onPageSizeChange && (
          <label className={cn('flex items-center text-sm text-gray-500', compact ? 'gap-1' : 'gap-2')}>
            <span>{compact ? 'Rows' : 'Per page'}</span>
            <select
              value={size}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className={cn(
                'rounded-lg border border-gray-200 bg-white text-sm text-gray-700 outline-none focus:border-blue-400',
                compact ? 'px-1.5 py-1 w-16' : 'px-2 py-1'
              )}
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className={cn('flex items-center', compact ? 'gap-0.5' : 'gap-1')}>
        {totalPages > 1 && (
          <>
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page === 0}
              className={cn(
                'rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors',
                compact ? 'p-1' : 'p-1.5'
              )}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {pagesToRender.map((p, i) =>
              p === '...' ? (
                <span key={`ellipsis-${i}`} className="px-2 text-gray-400">…</span>
              ) : (
                <button
                  key={p}
                  onClick={() => onPageChange(p as number)}
                  className={cn(
                    'rounded-lg text-sm font-medium transition-colors',
                    compact ? 'w-7 h-7' : 'w-8 h-8',
                    page === p
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  )}
                >
                  {(p as number) + 1}
                </button>
              )
            )}
            <button
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages - 1}
              className={cn(
                'rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors',
                compact ? 'p-1' : 'p-1.5'
              )}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
