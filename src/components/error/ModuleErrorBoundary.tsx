/**
 * Module Error Boundary
 *
 * Catches errors at the module/feature level to prevent full app crashes.
 * Provides a more contextual error message and recovery options.
 *
 * @validates Requirements 24.8
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RefreshCw, ArrowLeft } from 'lucide-react';

// ============ Types ============

interface ModuleErrorBoundaryProps {
  children: ReactNode;
  moduleName?: string;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  onRetry?: () => void;
}

interface ModuleErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

// ============ Component ============

export class ModuleErrorBoundary extends Component<
  ModuleErrorBoundaryProps,
  ModuleErrorBoundaryState
> {
  constructor(props: ModuleErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ModuleErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Log error in development
    if (process.env.NODE_ENV === 'development') {
      console.error(`Module Error (${this.props.moduleName || 'Unknown'}):`, error);
      console.error('Error Info:', errorInfo);
    }

    // Call optional error handler
    this.props.onError?.(error, errorInfo);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, error: null });
    this.props.onRetry?.();
  };

  handleGoBack = (): void => {
    window.history.back();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <ModuleErrorFallback
          moduleName={this.props.moduleName}
          onRetry={this.handleRetry}
          onGoBack={this.handleGoBack}
        />
      );
    }

    return this.props.children;
  }
}

// ============ Fallback UI ============

interface ModuleErrorFallbackProps {
  moduleName?: string;
  onRetry: () => void;
  onGoBack: () => void;
}

export function ModuleErrorFallback({
  moduleName,
  onRetry,
  onGoBack,
}: ModuleErrorFallbackProps): React.JSX.Element {
  return (
    <div className="module-error-fallback" role="alert">
      <div className="module-error-content">
        <div className="module-error-icon">
          <AlertCircle size={48} strokeWidth={1.5} />
        </div>

        <h2 className="module-error-title">
          {moduleName ? `${moduleName} failed to load` : 'This section failed to load'}
        </h2>

        <p className="module-error-message">
          There was a problem loading this section. You can try again or go back to the previous
          page.
        </p>

        <div className="module-error-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onRetry}
            aria-label="Try again"
          >
            <RefreshCw size={16} />
            <span>Try Again</span>
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onGoBack}
            aria-label="Go back"
          >
            <ArrowLeft size={16} />
            <span>Go Back</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModuleErrorBoundary;
