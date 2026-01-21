/**
 * Loading Fallback Components
 *
 * Provides skeleton loading states for lazy-loaded components.
 * Uses skeleton loaders instead of spinners per requirements.
 *
 * @validates Requirements 24.2
 */

import React from 'react';
import { Skeleton } from './Skeleton';

/**
 * Full page loading fallback for lazy-loaded route pages
 */
export function PageLoadingFallback(): React.JSX.Element {
  return (
    <div className="page-loading-fallback" role="status" aria-label="Loading page">
      {/* Header skeleton */}
      <div className="loading-header mb-4">
        <Skeleton width="200px" height="32px" className="mb-2" />
        <Skeleton width="300px" height="16px" />
      </div>

      {/* Content skeleton */}
      <div className="loading-content">
        <div className="row g-4">
          {/* Stats cards skeleton */}
          <div className="col-12 col-md-6 col-lg-3">
            <Skeleton height="120px" className="rounded" />
          </div>
          <div className="col-12 col-md-6 col-lg-3">
            <Skeleton height="120px" className="rounded" />
          </div>
          <div className="col-12 col-md-6 col-lg-3">
            <Skeleton height="120px" className="rounded" />
          </div>
          <div className="col-12 col-md-6 col-lg-3">
            <Skeleton height="120px" className="rounded" />
          </div>
        </div>

        {/* Main content skeleton */}
        <div className="mt-4">
          <Skeleton height="400px" className="rounded" />
        </div>
      </div>
    </div>
  );
}

/**
 * Component loading fallback for lazy-loaded heavy components
 */
export function ComponentLoadingFallback(): React.JSX.Element {
  return (
    <div className="component-loading-fallback" role="status" aria-label="Loading component">
      <Skeleton height="300px" className="rounded" />
    </div>
  );
}

/**
 * Chart loading fallback for lazy-loaded chart components
 */
export function ChartLoadingFallback(): React.JSX.Element {
  return (
    <div className="chart-loading-fallback" role="status" aria-label="Loading chart">
      <div className="chart-skeleton">
        <Skeleton height="250px" className="rounded" />
        <div className="d-flex justify-content-between mt-2">
          <Skeleton width="40px" height="12px" />
          <Skeleton width="40px" height="12px" />
          <Skeleton width="40px" height="12px" />
          <Skeleton width="40px" height="12px" />
          <Skeleton width="40px" height="12px" />
        </div>
      </div>
    </div>
  );
}

/**
 * Table loading fallback for lazy-loaded data tables
 */
export function TableLoadingFallback({ rows = 5 }: { rows?: number }): React.JSX.Element {
  return (
    <div className="table-loading-fallback" role="status" aria-label="Loading table">
      {/* Table header */}
      <div className="d-flex gap-3 mb-3 pb-2 border-bottom">
        <Skeleton width="150px" height="20px" />
        <Skeleton width="100px" height="20px" />
        <Skeleton width="120px" height="20px" />
        <Skeleton width="80px" height="20px" />
      </div>

      {/* Table rows */}
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="d-flex gap-3 mb-2 py-2">
          <Skeleton width="150px" height="16px" />
          <Skeleton width="100px" height="16px" />
          <Skeleton width="120px" height="16px" />
          <Skeleton width="80px" height="16px" />
        </div>
      ))}
    </div>
  );
}

/**
 * Modal loading fallback for lazy-loaded modal content
 */
export function ModalLoadingFallback(): React.JSX.Element {
  return (
    <div className="modal-loading-fallback p-4" role="status" aria-label="Loading modal">
      <Skeleton width="60%" height="24px" className="mb-4" />
      <Skeleton height="16px" className="mb-2" />
      <Skeleton height="16px" className="mb-2" />
      <Skeleton width="80%" height="16px" className="mb-4" />
      <div className="d-flex gap-2 justify-content-end">
        <Skeleton width="80px" height="36px" className="rounded" />
        <Skeleton width="100px" height="36px" className="rounded" />
      </div>
    </div>
  );
}

export default PageLoadingFallback;
