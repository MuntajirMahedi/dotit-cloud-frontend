/**
 * Skeleton Loading Components
 * 
 * Skeleton loaders for cards, tables, and text.
 * 
 * @validates Requirements 24.2
 */

import React from 'react';

// ============ Base Skeleton ============

export interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  borderRadius?: string;
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = '1rem',
  borderRadius,
  className = '',
}) => {
  const style: React.CSSProperties = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
    borderRadius,
  };

  return <div className={`skeleton ${className}`} style={style} />;
};

// ============ Skeleton Text ============

export interface SkeletonTextProps {
  lines?: number;
  lastLineWidth?: string;
  className?: string;
}

export const SkeletonText: React.FC<SkeletonTextProps> = ({
  lines = 3,
  lastLineWidth = '60%',
  className = '',
}) => {
  return (
    <div className={`skeleton-text ${className}`}>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton
          key={index}
          width={index === lines - 1 ? lastLineWidth : '100%'}
          height="0.875rem"
          className="skeleton-line"
        />
      ))}
    </div>
  );
};

// ============ Skeleton Avatar ============

export interface SkeletonAvatarProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const SkeletonAvatar: React.FC<SkeletonAvatarProps> = ({
  size = 'md',
  className = '',
}) => {
  const sizeMap = {
    sm: 32,
    md: 40,
    lg: 56,
    xl: 80,
  };

  return (
    <Skeleton
      width={sizeMap[size]}
      height={sizeMap[size]}
      borderRadius="50%"
      className={className}
    />
  );
};

// ============ Skeleton Card ============

export interface SkeletonCardProps {
  hasImage?: boolean;
  hasAvatar?: boolean;
  lines?: number;
  className?: string;
}

export const SkeletonCard: React.FC<SkeletonCardProps> = ({
  hasImage = false,
  hasAvatar = false,
  lines = 2,
  className = '',
}) => {
  return (
    <div className={`skeleton-card ${className}`}>
      {hasImage && (
        <Skeleton height={160} className="skeleton-card-image" />
      )}
      
      <div className="skeleton-card-content">
        {hasAvatar && (
          <div className="skeleton-card-header">
            <SkeletonAvatar size="sm" />
            <div className="skeleton-card-meta">
              <Skeleton width="60%" height="0.75rem" />
              <Skeleton width="40%" height="0.625rem" />
            </div>
          </div>
        )}
        
        <Skeleton width="80%" height="1rem" className="skeleton-card-title" />
        <SkeletonText lines={lines} />
      </div>
    </div>
  );
};

// ============ Skeleton Table ============

export interface SkeletonTableProps {
  rows?: number;
  columns?: number;
  hasHeader?: boolean;
  className?: string;
}

export const SkeletonTable: React.FC<SkeletonTableProps> = ({
  rows = 5,
  columns = 4,
  hasHeader = true,
  className = '',
}) => {
  return (
    <div className={`skeleton-table ${className}`}>
      {hasHeader && (
        <div className="skeleton-table-header">
          {Array.from({ length: columns }).map((_, index) => (
            <Skeleton key={index} width="80%" height="0.75rem" />
          ))}
        </div>
      )}
      
      <div className="skeleton-table-body">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div key={rowIndex} className="skeleton-table-row">
            {Array.from({ length: columns }).map((_, colIndex) => (
              <Skeleton
                key={colIndex}
                width={colIndex === 0 ? '60%' : '80%'}
                height="0.875rem"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

// ============ Skeleton List ============

export interface SkeletonListProps {
  items?: number;
  hasAvatar?: boolean;
  className?: string;
}

export const SkeletonList: React.FC<SkeletonListProps> = ({
  items = 5,
  hasAvatar = true,
  className = '',
}) => {
  return (
    <div className={`skeleton-list ${className}`}>
      {Array.from({ length: items }).map((_, index) => (
        <div key={index} className="skeleton-list-item">
          {hasAvatar && <SkeletonAvatar size="sm" />}
          <div className="skeleton-list-content">
            <Skeleton width="70%" height="0.875rem" />
            <Skeleton width="50%" height="0.75rem" />
          </div>
        </div>
      ))}
    </div>
  );
};

// ============ Loading Spinner ============

export interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  className = '',
}) => {
  const sizeMap = {
    sm: 16,
    md: 24,
    lg: 40,
  };

  return (
    <div className={`loading-spinner ${className}`}>
      <div
        className="spinner"
        style={{
          width: sizeMap[size],
          height: sizeMap[size],
        }}
      />
    </div>
  );
};

// ============ Loading Overlay ============

export interface LoadingOverlayProps {
  isLoading: boolean;
  children: React.ReactNode;
  className?: string;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  isLoading,
  children,
  className = '',
}) => {
  return (
    <div className={`loading-overlay-container ${className}`}>
      {children}
      {isLoading && (
        <div className="loading-overlay">
          <LoadingSpinner size="lg" />
        </div>
      )}
    </div>
  );
};

export default Skeleton;
