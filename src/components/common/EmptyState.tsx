/**
 * EmptyState Component
 * 
 * Displays empty state with icon, title, description, and CTA button.
 * 
 * @validates Requirements 26.7
 */

import React from 'react';
import { LucideIcon, Inbox } from 'lucide-react';
import Button, { ButtonProps } from './Button';

export interface EmptyStateAction {
  label: string;
  onClick: () => void;
  variant?: ButtonProps['variant'];
  icon?: React.ReactNode;
}

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: EmptyStateAction;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className = '',
  size = 'md',
}) => {
  const sizeClasses = {
    sm: 'empty-state-sm',
    md: '',
    lg: 'empty-state-lg',
  };

  return (
    <div className={`empty-state ${sizeClasses[size]} ${className}`}>
      <div className="empty-state-icon">
        <Icon size={size === 'sm' ? 32 : size === 'lg' ? 48 : 40} />
      </div>
      
      <h3 className="empty-state-title">{title}</h3>
      
      {description && (
        <p className="empty-state-description">{description}</p>
      )}
      
      {action && (
        <Button
          variant={action.variant || 'primary'}
          onClick={action.onClick}
          leftIcon={action.icon}
        >
          {action.label}
        </Button>
      )}
    </div>
  );
};

export default EmptyState;
