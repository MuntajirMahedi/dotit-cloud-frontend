/**
 * ConfirmDialog Component
 * 
 * Confirmation dialog for destructive actions.
 * 
 * @validates Requirements 26.8
 */

import React from 'react';
import { AlertTriangle, Trash2, Info } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';

export type ConfirmDialogVariant = 'danger' | 'warning' | 'info';

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  message: string | React.ReactNode;
  variant?: ConfirmDialogVariant;
  confirmText?: string;
  cancelText?: string;
  isLoading?: boolean;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  variant = 'danger',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isLoading = false,
}) => {
  const handleConfirm = async () => {
    await onConfirm();
  };

  const iconMap: Record<ConfirmDialogVariant, React.ReactNode> = {
    danger: <Trash2 size={24} />,
    warning: <AlertTriangle size={24} />,
    info: <Info size={24} />,
  };

  const buttonVariantMap: Record<ConfirmDialogVariant, 'danger' | 'primary'> = {
    danger: 'danger',
    warning: 'danger',
    info: 'primary',
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      showCloseButton={false}
      closeOnBackdrop={!isLoading}
      closeOnEscape={!isLoading}
    >
      <div className="confirm-dialog">
        <div className={`confirm-dialog-icon ${variant}`}>
          {iconMap[variant]}
        </div>
        
        <h3 className="confirm-dialog-title">{title}</h3>
        
        <div className="confirm-dialog-message">
          {typeof message === 'string' ? <p>{message}</p> : message}
        </div>

        <div className="confirm-dialog-actions">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelText}
          </Button>
          <Button
            variant={buttonVariantMap[variant]}
            onClick={handleConfirm}
            isLoading={isLoading}
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default ConfirmDialog;
