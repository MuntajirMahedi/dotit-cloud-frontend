/**
 * Button Component
 * 
 * Reusable button with multiple variants, loading state, and disabled tooltip support.
 * Includes full keyboard navigation support (Enter/Space activation).
 * 
 * @validates Requirements 26.1, 25.1
 */

import React, { forwardRef, KeyboardEvent } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  disabledTooltip?: string;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      isLoading = false,
      loadingText,
      leftIcon,
      rightIcon,
      fullWidth = false,
      disabled,
      disabledTooltip,
      className = '',
      children,
      onClick,
      onKeyDown,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading;

    const variantClasses: Record<ButtonVariant, string> = {
      primary: 'btn-primary-custom',
      secondary: 'btn-secondary-custom',
      danger: 'btn-danger-custom',
      ghost: 'btn-ghost',
      outline: 'btn-outline-custom',
    };

    const sizeClasses: Record<ButtonSize, string> = {
      sm: 'btn-sm',
      md: '',
      lg: 'btn-lg',
    };

    const buttonClasses = [
      variantClasses[variant],
      sizeClasses[size],
      fullWidth ? 'w-100' : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    /**
     * Handle keyboard events for accessibility
     * @validates Requirements 25.1
     */
    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
      // Call custom onKeyDown if provided
      onKeyDown?.(event);

      // Ensure Enter and Space trigger the button
      if (!isDisabled && (event.key === 'Enter' || event.key === ' ')) {
        // Prevent default space scrolling
        if (event.key === ' ') {
          event.preventDefault();
        }
        // The button's native behavior will handle the click
      }
    };

    const buttonContent = (
      <>
        {isLoading ? (
          <Loader2 className="btn-spinner" size={16} aria-hidden="true" />
        ) : (
          leftIcon && <span aria-hidden="true">{leftIcon}</span>
        )}
        <span>{isLoading && loadingText ? loadingText : children}</span>
        {!isLoading && rightIcon && <span aria-hidden="true">{rightIcon}</span>}
      </>
    );

    // Wrap in tooltip container if disabled with tooltip
    if (isDisabled && disabledTooltip) {
      return (
        <span className="btn-tooltip-wrapper" title={disabledTooltip}>
          <button
            ref={ref}
            className={buttonClasses}
            disabled={isDisabled}
            aria-disabled={isDisabled}
            onKeyDown={handleKeyDown}
            {...props}
          >
            {buttonContent}
          </button>
        </span>
      );
    }

    return (
      <button
        ref={ref}
        className={buttonClasses}
        disabled={isDisabled}
        aria-disabled={isDisabled}
        aria-busy={isLoading}
        onClick={onClick}
        onKeyDown={handleKeyDown}
        {...props}
      >
        {buttonContent}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
