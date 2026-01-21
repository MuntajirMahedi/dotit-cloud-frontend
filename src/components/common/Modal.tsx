/**
 * Modal Component
 * 
 * Accessible modal with focus trap and full-screen on mobile.
 * 
 * @validates Requirements 23.6, 25.1
 */

import React, { useEffect, useRef, useCallback, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft } from 'lucide-react';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  size?: ModalSize;
  showCloseButton?: boolean;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  /** Force full-screen mode regardless of screen size */
  forceFullScreen?: boolean;
  /** Show back button instead of X on mobile */
  showBackButton?: boolean;
}

const FOCUSABLE_ELEMENTS = [
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'a[href]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const MOBILE_BREAKPOINT = 768;

const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  size = 'md',
  showCloseButton = true,
  closeOnBackdrop = true,
  closeOnEscape = true,
  children,
  footer,
  className = '',
  forceFullScreen = false,
  showBackButton = false,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  const sizeClasses: Record<ModalSize, string> = {
    sm: 'modal-sm',
    md: 'modal-md',
    lg: 'modal-lg',
    xl: 'modal-xl',
    full: 'modal-full',
  };

  // Check for mobile view
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Focus trap implementation
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!isOpen) return;

      // Close on Escape
      if (event.key === 'Escape' && closeOnEscape) {
        event.preventDefault();
        onClose();
        return;
      }

      // Focus trap on Tab
      if (event.key === 'Tab' && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll(FOCUSABLE_ELEMENTS);
        const firstElement = focusableElements[0] as HTMLElement;
        const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

        if (event.shiftKey) {
          // Shift + Tab: go to last element if on first
          if (document.activeElement === firstElement) {
            event.preventDefault();
            lastElement?.focus();
          }
        } else {
          // Tab: go to first element if on last
          if (document.activeElement === lastElement) {
            event.preventDefault();
            firstElement?.focus();
          }
        }
      }
    },
    [isOpen, closeOnEscape, onClose]
  );

  // Handle backdrop click
  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    // Don't close on backdrop click when in full-screen mobile mode
    if (isMobile || forceFullScreen) return;
    
    if (closeOnBackdrop && event.target === event.currentTarget) {
      onClose();
    }
  };

  // Setup focus management and keyboard listeners
  useEffect(() => {
    if (isOpen) {
      // Store current active element
      previousActiveElement.current = document.activeElement as HTMLElement;

      // Focus first focusable element in modal
      const focusableElements = modalRef.current?.querySelectorAll(FOCUSABLE_ELEMENTS);
      const firstElement = focusableElements?.[0] as HTMLElement;
      firstElement?.focus();

      // Prevent body scroll
      document.body.style.overflow = 'hidden';

      // Add keyboard listener
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      if (isOpen) {
        // Restore body scroll
        document.body.style.overflow = '';

        // Remove keyboard listener
        document.removeEventListener('keydown', handleKeyDown);

        // Restore focus to previous element
        previousActiveElement.current?.focus();
      }
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  // Determine if modal should be full-screen
  const isFullScreen = isMobile || forceFullScreen;
  const showMobileBackButton = isFullScreen && showBackButton;

  const modalContent = (
    <div
      className={`modal-backdrop-custom ${isFullScreen ? 'mobile-fullscreen' : ''}`}
      onClick={handleBackdropClick}
      role="presentation"
    >
      <div
        ref={modalRef}
        className={`modal-custom ${sizeClasses[size]} ${isFullScreen ? 'mobile-fullscreen' : ''} ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
      >
        {(title || showCloseButton) && (
          <div className={`modal-header-custom ${isFullScreen ? 'mobile-header' : ''}`}>
            {/* Mobile back button */}
            {showMobileBackButton && (
              <button
                type="button"
                className="btn-icon modal-back-btn"
                onClick={onClose}
                aria-label="Go back"
              >
                <ChevronLeft size={24} />
              </button>
            )}
            
            {title && (
              <h2 id="modal-title" className="modal-title">
                {title}
              </h2>
            )}
            
            {showCloseButton && !showMobileBackButton && (
              <button
                type="button"
                className="btn-icon modal-close-btn"
                onClick={onClose}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            )}
          </div>
        )}

        <div className={`modal-body-custom ${isFullScreen ? 'mobile-body' : ''}`}>
          {children}
        </div>

        {footer && (
          <div className={`modal-footer-custom ${isFullScreen ? 'mobile-footer' : ''}`}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};

export default Modal;
