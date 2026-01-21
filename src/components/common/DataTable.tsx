/**
 * DataTable Component
 * 
 * Sortable columns, pagination, row click handler, responsive card view on mobile.
 * Includes horizontal scroll fallback for complex tables.
 * Full ARIA support for accessibility.
 * 
 * @validates Requirements 5.5, 23.3, 25.3
 */

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { SkeletonTable } from './Skeleton';
import EmptyState from './EmptyState';
import Button from './Button';

// ============ Types ============

export type SortDirection = 'asc' | 'desc';

export interface TableColumn<T> {
  key: string;
  header: string;
  sortable?: boolean;
  width?: string;
  render?: (item: T, index: number) => React.ReactNode;
  mobileHidden?: boolean;
  mobileLabel?: string;
  /** Priority for mobile display (lower = more important) */
  mobilePriority?: number;
}

export interface PaginationConfig {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export interface SortingConfig {
  sortBy: string;
  sortDirection: SortDirection;
  onSort: (key: string, direction: SortDirection) => void;
}

export interface DataTableProps<T> {
  data: T[];
  columns: TableColumn<T>[];
  isLoading?: boolean;
  pagination?: PaginationConfig;
  sorting?: SortingConfig;
  onRowClick?: (item: T) => void;
  emptyState?: React.ReactNode;
  keyExtractor: (item: T) => string;
  className?: string;
  stickyHeader?: boolean;
  /** Force card view regardless of screen size */
  forceCardView?: boolean;
  /** Enable horizontal scroll on mobile instead of card view */
  horizontalScrollOnMobile?: boolean;
  /** Accessible label for the table */
  ariaLabel?: string;
  /** Accessible description for the table */
  ariaDescription?: string;
}

const MOBILE_BREAKPOINT = 768;

// ============ Component ============

function DataTable<T>({
  data,
  columns,
  isLoading = false,
  pagination,
  sorting,
  onRowClick,
  emptyState,
  keyExtractor,
  className = '',
  stickyHeader = false,
  forceCardView = false,
  horizontalScrollOnMobile = false,
  ariaLabel = 'Data table',
  ariaDescription,
}: DataTableProps<T>) {
  const [isMobileView, setIsMobileView] = useState(false);

  // Check for mobile view
  useEffect(() => {
    const checkMobileView = () => {
      setIsMobileView(window.innerWidth < MOBILE_BREAKPOINT);
    };

    checkMobileView();
    window.addEventListener('resize', checkMobileView);
    return () => window.removeEventListener('resize', checkMobileView);
  }, []);

  // Handle sort click
  const handleSort = useCallback((key: string) => {
    if (!sorting) return;

    const newDirection: SortDirection =
      sorting.sortBy === key && sorting.sortDirection === 'asc' ? 'desc' : 'asc';
    sorting.onSort(key, newDirection);
  }, [sorting]);

  // Render sort indicator
  const renderSortIndicator = (key: string) => {
    if (!sorting || sorting.sortBy !== key) {
      return <span className="sort-indicator-placeholder" />;
    }

    return sorting.sortDirection === 'asc' ? (
      <ChevronUp size={14} className="sort-indicator" />
    ) : (
      <ChevronDown size={14} className="sort-indicator" />
    );
  };

  // Visible columns for mobile (sorted by priority)
  const visibleColumns = useMemo(() => {
    if (isMobileView || forceCardView) {
      return columns
        .filter((col) => !col.mobileHidden)
        .sort((a, b) => (a.mobilePriority ?? 99) - (b.mobilePriority ?? 99));
    }
    return columns;
  }, [columns, isMobileView, forceCardView]);

  // Determine if we should show card view
  const shouldShowCardView = (isMobileView || forceCardView) && !horizontalScrollOnMobile;

  // Loading state
  if (isLoading) {
    return <SkeletonTable rows={5} columns={columns.length} />;
  }

  // Empty state
  if (data.length === 0) {
    return (
      emptyState || (
        <EmptyState
          title="No data found"
          description="There are no items to display."
        />
      )
    );
  }

  // Mobile card view
  if (shouldShowCardView) {
    return (
      <div 
        className={`data-table-mobile ${className}`}
        role="list"
        aria-label={ariaLabel}
      >
        {ariaDescription && <p className="sr-only">{ariaDescription}</p>}
        {data.map((item, index) => (
          <div
            key={keyExtractor(item)}
            className={`data-table-card ${onRowClick ? 'clickable' : ''}`}
            onClick={() => onRowClick?.(item)}
            role={onRowClick ? 'button' : 'listitem'}
            tabIndex={onRowClick ? 0 : undefined}
            aria-label={onRowClick ? `Row ${index + 1}, click to view details` : undefined}
            onKeyDown={(e) => {
              if (onRowClick && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onRowClick(item);
              }
            }}
          >
            {visibleColumns.map((column) => (
              <div key={column.key} className="data-table-card-row">
                <span className="data-table-card-label">
                  {column.mobileLabel || column.header}
                </span>
                <span className="data-table-card-value">
                  {column.render
                    ? column.render(item, index)
                    : String((item as Record<string, unknown>)[column.key] ?? '')}
                </span>
              </div>
            ))}
          </div>
        ))}

        {pagination && <Pagination {...pagination} isMobile />}
      </div>
    );
  }

  // Desktop table view (with horizontal scroll fallback on mobile)
  return (
    <div className={`data-table-wrapper ${className} ${isMobileView ? 'mobile-scroll' : ''}`}>
      {ariaDescription && <p className="sr-only" id="table-description">{ariaDescription}</p>}
      <div className="table-container">
        <table 
          className={`table-custom ${stickyHeader ? 'sticky-header' : ''}`}
          aria-label={ariaLabel}
          aria-describedby={ariaDescription ? 'table-description' : undefined}
        >
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  style={{ width: column.width }}
                  className={column.sortable ? 'sortable' : ''}
                  onClick={() => column.sortable && handleSort(column.key)}
                  role={column.sortable ? 'columnheader button' : 'columnheader'}
                  tabIndex={column.sortable ? 0 : undefined}
                  onKeyDown={(e) => {
                    if (column.sortable && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      handleSort(column.key);
                    }
                  }}
                  aria-sort={
                    sorting?.sortBy === column.key
                      ? sorting.sortDirection === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                  aria-label={column.sortable ? `${column.header}, sortable column` : column.header}
                >
                  <span className="th-content">
                    {column.header}
                    {column.sortable && renderSortIndicator(column.key)}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((item, rowIndex) => (
              <tr
                key={keyExtractor(item)}
                className={onRowClick ? 'clickable' : ''}
                onClick={() => onRowClick?.(item)}
                role={onRowClick ? 'row button' : 'row'}
                tabIndex={onRowClick ? 0 : undefined}
                aria-label={onRowClick ? `Row ${rowIndex + 1}, click to view details` : undefined}
                onKeyDown={(e) => {
                  if (onRowClick && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onRowClick(item);
                  }
                }}
              >
                {columns.map((column) => (
                  <td key={column.key} role="cell">
                    {column.render
                      ? column.render(item, rowIndex)
                      : String((item as Record<string, unknown>)[column.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && <Pagination {...pagination} />}
    </div>
  );
}

// ============ Pagination Component ============

interface PaginationProps extends PaginationConfig {
  isMobile?: boolean;
}

const Pagination: React.FC<PaginationProps> = ({
  page,
  limit,
  total,
  totalPages,
  onPageChange,
  isMobile = false,
}) => {
  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  const canGoPrev = page > 1;
  const canGoNext = page < totalPages;

  return (
    <nav 
      className={`data-table-pagination ${isMobile ? 'mobile' : ''}`}
      aria-label="Table pagination"
      role="navigation"
    >
      <span className="pagination-info" aria-live="polite">
        {isMobile ? `${startItem}-${endItem}/${total}` : `Showing ${startItem}-${endItem} of ${total}`}
      </span>

      <div className="pagination-controls" role="group" aria-label="Pagination controls">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={!canGoPrev}
          aria-label={`Go to previous page, page ${page - 1}`}
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </Button>

        <span className="pagination-pages" aria-current="page">
          {isMobile ? `${page}/${totalPages}` : `Page ${page} of ${totalPages}`}
        </span>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={!canGoNext}
          aria-label={`Go to next page, page ${page + 1}`}
        >
          <ChevronRight size={16} aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
};

export default DataTable;
