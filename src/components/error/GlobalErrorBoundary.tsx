/**
 * Global Error Boundary
 *
 * Catches JavaScript errors anywhere in the child component tree,
 * logs those errors, and displays a fallback UI.
 *
 * @validates Requirements 24.8
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

// ============ Types ============

interface GlobalErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface GlobalErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

// ============ Component ============

export class GlobalErrorBoundary extends Component<
  GlobalErrorBoundaryProps,
  GlobalErrorBoundaryState
> {
  constructor(props: GlobalErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<GlobalErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });

    // Log error to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('Global Error Boundary caught an error:', error);
      console.error('Error Info:', errorInfo);
    }

    // Call optional error handler
    this.props.onError?.(error, errorInfo);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  handleGoHome = (): void => {
    window.location.href = '/';
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return <AppErrorFallback onRetry={this.handleRetry} onGoHome={this.handleGoHome} />;
    }

    return this.props.children;
  }
}

// ============ Fallback UI ============

interface AppErrorFallbackProps {
  onRetry: () => void;
  onGoHome: () => void;
}

export function AppErrorFallback({ onRetry, onGoHome }: AppErrorFallbackProps): React.JSX.Element {
  return (
    <div className="error-boundary-fallback" role="alert">
      <div className="error-boundary-content">
        <div className="error-boundary-icon">
          <AlertTriangle size={64} strokeWidth={1.5} />
        </div>

        <h1 className="error-boundary-title">Something went wrong</h1>

        <p className="error-boundary-message">
          We're sorry, but something unexpected happened. Please try refreshing the page or go back
          to the home page.
        </p>

        <div className="error-boundary-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={onRetry}
            aria-label="Try again"
          >
            <RefreshCw size={18} />
            <span>Try Again</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={onGoHome}
            aria-label="Go to home page"
          >
            <Home size={18} />
            <span>Go Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default GlobalErrorBoundary;
