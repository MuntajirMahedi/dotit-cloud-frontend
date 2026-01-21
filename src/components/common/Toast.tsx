/**
 * Toast Notification System
 * 
 * Success, error, warning, info variants with auto-dismiss and action support.
 * Includes ARIA live regions for screen reader announcements.
 * 
 * @validates Requirements 26.1, 26.2, 25.3
 */

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useEffect,
  useMemo,
} from 'react';
import { createPortal } from 'react-dom';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';

// ============ Types ============

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface Toast {
  id: string;
  variant: ToastVariant;
  message: string;
  title?: string;
  duration?: number;
  action?: ToastAction;
}

export interface ToastOptions {
  title?: string;
  duration?: number;
  action?: ToastAction;
}

interface ToastContextValue {
  toasts: Toast[];
  addToast: (variant: ToastVariant, message: string, options?: ToastOptions) => string;
  removeToast: (id: string) => void;
  success: (message: string, options?: ToastOptions) => string;
  error: (message: string, options?: ToastOptions) => string;
  warning: (message: string, options?: ToastOptions) => string;
  info: (message: string, options?: ToastOptions) => string;
}

// ============ Actions ============

type ToastAction_Type =
  | { type: 'ADD_TOAST'; payload: Toast }
  | { type: 'REMOVE_TOAST'; payload: string };

// ============ Reducer ============

function toastReducer(state: Toast[], action: ToastAction_Type): Toast[] {
  switch (action.type) {
    case 'ADD_TOAST':
      return [...state, action.payload];
    case 'REMOVE_TOAST':
      return state.filter((toast) => toast.id !== action.payload);
    default:
      return state;
  }
}

// ============ Context ============

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

// ============ Toast Item Component ============

interface ToastItemProps {
  toast: Toast;
  onRemove: (id: string) => void;
}

const ToastItem: React.FC<ToastItemProps> = ({ toast, onRemove }) => {
  const { id, variant, message, title, duration = 5000, action } = toast;

  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        onRemove(id);
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [id, duration, onRemove]);

  const iconMap: Record<ToastVariant, React.ReactNode> = {
    success: <CheckCircle size={20} aria-hidden="true" />,
    error: <AlertCircle size={20} aria-hidden="true" />,
    warning: <AlertTriangle size={20} aria-hidden="true" />,
    info: <Info size={20} aria-hidden="true" />,
  };

  // Determine ARIA live politeness based on variant
  // Error and warning should be more assertive
  const ariaLive = variant === 'error' || variant === 'warning' ? 'assertive' : 'polite';

  return (
    <div 
      className={`toast-custom toast-${variant}`} 
      role="alert" 
      aria-live={ariaLive}
      aria-atomic="true"
    >
      <div className={`toast-icon ${variant}`}>{iconMap[variant]}</div>
      
      <div className="toast-content">
        {title && <div className="toast-title">{title}</div>}
        <div className="toast-message">{message}</div>
        
        {action && (
          <button
            type="button"
            className="toast-action"
            onClick={() => {
              action.onClick();
              onRemove(id);
            }}
          >
            {action.label}
          </button>
        )}
      </div>

      <button
        type="button"
        className="toast-close"
        onClick={() => onRemove(id)}
        aria-label="Dismiss notification"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
};

// ============ Toast Container Component ============

interface ToastContainerProps {
  toasts: Toast[];
  onRemove: (id: string) => void;
}

const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onRemove }) => {
  if (toasts.length === 0) return null;

  return createPortal(
    <div 
      className="toast-container" 
      aria-label="Notifications"
      role="region"
      aria-live="polite"
      aria-relevant="additions removals"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onRemove={onRemove} />
      ))}
    </div>,
    document.body
  );
};

// ============ Provider ============

interface ToastProviderProps {
  children: React.ReactNode;
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, dispatch] = useReducer(toastReducer, []);

  const generateId = () => `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  const addToast = useCallback(
    (variant: ToastVariant, message: string, options?: ToastOptions): string => {
      const id = generateId();
      const toast: Toast = {
        id,
        variant,
        message,
        title: options?.title,
        duration: options?.duration ?? 5000,
        action: options?.action,
      };

      dispatch({ type: 'ADD_TOAST', payload: toast });
      return id;
    },
    []
  );

  const removeToast = useCallback((id: string) => {
    dispatch({ type: 'REMOVE_TOAST', payload: id });
  }, []);

  const success = useCallback(
    (message: string, options?: ToastOptions) => addToast('success', message, options),
    [addToast]
  );

  const error = useCallback(
    (message: string, options?: ToastOptions) => addToast('error', message, options),
    [addToast]
  );

  const warning = useCallback(
    (message: string, options?: ToastOptions) => addToast('warning', message, options),
    [addToast]
  );

  const info = useCallback(
    (message: string, options?: ToastOptions) => addToast('info', message, options),
    [addToast]
  );

  const contextValue = useMemo<ToastContextValue>(() => ({
    toasts,
    addToast,
    removeToast,
    success,
    error,
    warning,
    info,
  }), [toasts, addToast, removeToast, success, error, warning, info]);

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
}

// ============ Hook ============

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);

  if (context === undefined) {
    throw new Error('useToast must be used within a ToastProvider');
  }

  return context;
}

export default ToastContext;
