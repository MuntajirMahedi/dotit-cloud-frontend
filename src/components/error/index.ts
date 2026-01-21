/**
 * Error Components Index
 *
 * Exports error boundary components for different levels of error handling.
 *
 * @validates Requirements 24.8
 */

export { GlobalErrorBoundary, AppErrorFallback } from './GlobalErrorBoundary';
export { ModuleErrorBoundary, ModuleErrorFallback } from './ModuleErrorBoundary';
export { withErrorBoundary, RouteErrorBoundary } from './withErrorBoundary';
export type { WithErrorBoundaryOptions } from './withErrorBoundary';
