/**
 * VirtualizedList Component
 *
 * Implements list virtualization for smooth scrolling with large datasets (100+ items).
 * Only renders visible items plus a buffer for smooth scrolling.
 *
 * @validates Requirements 24.5
 */

import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';

// ============ Types ============

export interface VirtualizedListProps<T> {
  /** Array of items to render */
  items: T[];
  /** Height of each item in pixels */
  itemHeight: number;
  /** Height of the container in pixels (or 'auto' for viewport-based) */
  containerHeight: number | 'auto';
  /** Number of items to render above/below visible area */
  overscan?: number;
  /** Render function for each item */
  renderItem: (item: T, index: number, style: React.CSSProperties) => React.ReactNode;
  /** Key extractor for items */
  keyExtractor: (item: T, index: number) => string;
  /** Optional className for container */
  className?: string;
  /** Optional loading state */
  isLoading?: boolean;
  /** Optional empty state */
  emptyState?: React.ReactNode;
  /** Callback when scroll reaches near bottom (for infinite scroll) */
  onEndReached?: () => void;
  /** Threshold for onEndReached (pixels from bottom) */
  endReachedThreshold?: number;
  /** Accessible label for the list */
  ariaLabel?: string;
}

export interface VirtualizedGridProps<T> {
  /** Array of items to render */
  items: T[];
  /** Height of each row in pixels */
  rowHeight: number;
  /** Number of columns */
  columns: number;
  /** Height of the container in pixels */
  containerHeight: number;
  /** Number of rows to render above/below visible area */
  overscan?: number;
  /** Render function for each item */
  renderItem: (item: T, index: number, style: React.CSSProperties) => React.ReactNode;
  /** Key extractor for items */
  keyExtractor: (item: T, index: number) => string;
  /** Optional className for container */
  className?: string;
  /** Gap between items in pixels */
  gap?: number;
}

// ============ VirtualizedList Component ============

export function VirtualizedList<T>({
  items,
  itemHeight,
  containerHeight,
  overscan = 3,
  renderItem,
  keyExtractor,
  className = '',
  isLoading = false,
  emptyState,
  onEndReached,
  endReachedThreshold = 200,
  ariaLabel = 'Virtualized list',
}: VirtualizedListProps<T>): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(
    typeof containerHeight === 'number' ? containerHeight : 600
  );

  // Calculate total height
  const totalHeight = items.length * itemHeight;

  // Calculate visible range
  const { startIndex, visibleItems } = useMemo(() => {
    const start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const visibleCount = Math.ceil(viewportHeight / itemHeight);
    const end = Math.min(items.length - 1, start + visibleCount + overscan * 2);

    return {
      startIndex: start,
      endIndex: end,
      visibleItems: items.slice(start, end + 1),
    };
  }, [items, scrollTop, itemHeight, viewportHeight, overscan]);

  // Handle scroll
  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const target = e.currentTarget;
      setScrollTop(target.scrollTop);

      // Check if near bottom for infinite scroll
      if (onEndReached) {
        const distanceFromBottom =
          target.scrollHeight - target.scrollTop - target.clientHeight;
        if (distanceFromBottom < endReachedThreshold) {
          onEndReached();
        }
      }
    },
    [onEndReached, endReachedThreshold]
  );

  // Handle viewport resize for 'auto' height
  useEffect(() => {
    if (containerHeight !== 'auto') {
      setViewportHeight(containerHeight);
      return;
    }

    const updateHeight = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const availableHeight = window.innerHeight - rect.top - 20;
        setViewportHeight(Math.max(300, availableHeight));
      }
    };

    updateHeight();
    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, [containerHeight]);

  // Loading state
  if (isLoading) {
    return (
      <div className={`virtualized-list-loading ${className}`}>
        <div className="virtualized-list-skeleton">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="skeleton-item"
              style={{ height: itemHeight }}
            />
          ))}
        </div>
      </div>
    );
  }

  // Empty state
  if (items.length === 0) {
    return (
      <div className={`virtualized-list-empty ${className}`}>
        {emptyState || <p>No items to display</p>}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`virtualized-list ${className}`}
      style={{
        height: viewportHeight,
        overflow: 'auto',
        position: 'relative',
      }}
      onScroll={handleScroll}
      role="list"
      aria-label={ariaLabel}
      aria-rowcount={items.length}
    >
      {/* Spacer for total scroll height */}
      <div
        style={{
          height: totalHeight,
          position: 'relative',
        }}
      >
        {/* Render visible items */}
        {visibleItems.map((item, localIndex) => {
          const actualIndex = startIndex + localIndex;
          const style: React.CSSProperties = {
            position: 'absolute',
            top: actualIndex * itemHeight,
            left: 0,
            right: 0,
            height: itemHeight,
          };

          return (
            <div
              key={keyExtractor(item, actualIndex)}
              role="listitem"
              aria-rowindex={actualIndex + 1}
            >
              {renderItem(item, actualIndex, style)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============ VirtualizedGrid Component ============

export function VirtualizedGrid<T>({
  items,
  rowHeight,
  columns,
  containerHeight,
  overscan = 2,
  renderItem,
  keyExtractor,
  className = '',
  gap = 16,
}: VirtualizedGridProps<T>): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  // Calculate rows
  const rowCount = Math.ceil(items.length / columns);
  const totalHeight = rowCount * (rowHeight + gap) - gap;

  // Calculate visible range
  const { visibleItems } = useMemo(() => {
    const effectiveRowHeight = rowHeight + gap;
    const start = Math.max(0, Math.floor(scrollTop / effectiveRowHeight) - overscan);
    const visibleRowCount = Math.ceil(containerHeight / effectiveRowHeight);
    const end = Math.min(rowCount - 1, start + visibleRowCount + overscan * 2);

    const startItemIndex = start * columns;
    const endItemIndex = Math.min(items.length, (end + 1) * columns);

    return {
      startRow: start,
      endRow: end,
      visibleItems: items.slice(startItemIndex, endItemIndex).map((item, i) => ({
        item,
        index: startItemIndex + i,
      })),
    };
  }, [items, scrollTop, rowHeight, containerHeight, columns, overscan, rowCount, gap]);

  // Handle scroll
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  if (items.length === 0) {
    return (
      <div className={`virtualized-grid-empty ${className}`}>
        <p>No items to display</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`virtualized-grid ${className}`}
      style={{
        height: containerHeight,
        overflow: 'auto',
        position: 'relative',
      }}
      onScroll={handleScroll}
      role="grid"
      aria-rowcount={rowCount}
      aria-colcount={columns}
    >
      <div
        style={{
          height: totalHeight,
          position: 'relative',
        }}
      >
        {visibleItems.map(({ item, index }) => {
          const row = Math.floor(index / columns);
          const col = index % columns;
          const effectiveRowHeight = rowHeight + gap;

          const style: React.CSSProperties = {
            position: 'absolute',
            top: row * effectiveRowHeight,
            left: `calc(${(col / columns) * 100}% + ${col > 0 ? gap / 2 : 0}px)`,
            width: `calc(${100 / columns}% - ${gap * (columns - 1) / columns}px)`,
            height: rowHeight,
          };

          return (
            <div
              key={keyExtractor(item, index)}
              role="gridcell"
              aria-rowindex={row + 1}
              aria-colindex={col + 1}
            >
              {renderItem(item, index, style)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============ Hook for Virtualization ============

export interface UseVirtualizationOptions {
  itemCount: number;
  itemHeight: number;
  containerHeight: number;
  overscan?: number;
}

export interface UseVirtualizationReturn {
  startIndex: number;
  endIndex: number;
  totalHeight: number;
  scrollTop: number;
  setScrollTop: (scrollTop: number) => void;
  getItemStyle: (index: number) => React.CSSProperties;
}

export function useVirtualization({
  itemCount,
  itemHeight,
  containerHeight,
  overscan = 3,
}: UseVirtualizationOptions): UseVirtualizationReturn {
  const [scrollTop, setScrollTop] = useState(0);

  const totalHeight = itemCount * itemHeight;

  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const visibleCount = Math.ceil(containerHeight / itemHeight);
  const endIndex = Math.min(itemCount - 1, startIndex + visibleCount + overscan * 2);

  const getItemStyle = useCallback(
    (index: number): React.CSSProperties => ({
      position: 'absolute',
      top: index * itemHeight,
      left: 0,
      right: 0,
      height: itemHeight,
    }),
    [itemHeight]
  );

  return {
    startIndex,
    endIndex,
    totalHeight,
    scrollTop,
    setScrollTop,
    getItemStyle,
  };
}

export default VirtualizedList;
