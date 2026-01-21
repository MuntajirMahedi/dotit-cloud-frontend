/**
 * withErrorBoundary HOC
 *
 * Higher-order component for wrapping components with error boundaries.
 * Provides a convenient way to add error handling to any component.
 *
 * @validates Requirements 24.8
 */

import React, { ComponentType, ErrorInfo } from 'react';
import { ModuleErrorBoundary } from './ModuleErrorBoundary';

// ============ Types ============

export interface WithErrorBoundaryOptions {
  /** Name of the module for error messages */
  moduleName?: string;
  /** Custom fallback component */
  fallback?: React.ReactNode;
  /** Error callback */
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  /** Retry callback */
  onRetry?: () => void;
}

// ============ HOC Implementation ============

/**
 * Higher-order component that wraps a component with ModuleErrorBoundary
 *
 * @example
 * const SafeComponent = withErrorBoundary(MyComponent, { moduleName: 'My Module' });
 */
export function withErrorBoundary<P extends object>(
  WrappedComponent: ComponentType<P>,
  options: WithErrorBoundaryOptions = {}
): ComponentType<P> {
  const { moduleName, fallback, onError, onRetry } = options;

  const displayName = WrappedComponent.displayName || WrappedComponent.name || 'Component';

  function WithErrorBoundary(props: P): React.JSX.Element {
    return (
      <ModuleErrorBoundary
        moduleName={moduleName || displayName}
        fallback={fallback}
        onError={onError}
        onRetry={onRetry}
      >
        <WrappedComponent {...props} />
      </ModuleErrorBoundary>
    );
  }

  WithErrorBoundary.displayName = `withErrorBoundary(${displayName})`;

  return WithErrorBoundary;
}

// ============ Route Error Boundary ============

interface RouteErrorBoundaryProps {
  children: React.ReactNode;
  routeName?: string;
}

/**
 * Error boundary specifically for route-level error handling
 */
export function RouteErrorBoundary({
  children,
  routeName,
}: RouteErrorBoundaryProps): React.JSX.Element {
  return (
    <ModuleErrorBoundary
      moduleName={routeName || 'Page'}
      onError={(error, errorInfo) => {
        // Log route errors for debugging
        console.error(`Route error in ${routeName || 'unknown route'}:`, error);
        console.error('Error info:', errorInfo);
      }}
    >
      {children}
    </ModuleErrorBoundary>
  );
}

export default withErrorBoundary;
