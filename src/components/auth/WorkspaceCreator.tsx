/**
 * WorkspaceCreator - Modal for creating a new workspace
 *
 * Uses React Portal to render modal at document.body level,
 * ensuring it's always centered on the viewport.
 *
 * @validates Requirements 2.1, 2.2
 */

import { useState, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import '../../pages/auth/auth-pages.css';

interface WorkspaceCreatorProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function WorkspaceCreator({
  isOpen,
  onClose,
  onSuccess,
}: WorkspaceCreatorProps) {
  const { createWorkspace, isLoading, error, clearError } = useWorkspace();

  const [name, setName] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  // Ensure component is mounted before using portal
  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  // Reset form when modal opens/closes
  const handleClose = useCallback(() => {
    setName('');
    setLocalError(null);
    clearError();
    onClose();
  }, [onClose, clearError]);

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    // Validate name
    const trimmedName = name.trim();
    if (!trimmedName) {
      setLocalError('Please enter a workspace name');
      return;
    }

    if (trimmedName.length < 2) {
      setLocalError('Workspace name must be at least 2 characters');
      return;
    }

    if (trimmedName.length > 50) {
      setLocalError('Workspace name must be less than 50 characters');
      return;
    }

    try {
      await createWorkspace(trimmedName);
      handleClose();
      onSuccess?.();
    } catch {
      setLocalError('Failed to create workspace. Please try again.');
    }
  };

  // Handle backdrop click
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  // Handle escape key
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      handleClose();
    }
  };

  const displayError = localError || error;

  if (!isOpen || !mounted) return null;

  // Modal content JSX
  const modalContent = (
    <div
      className="modal-backdrop-custom"
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-modal="true"
      aria-labelledby="workspace-creator-title"
    >
      <div className="modal-custom workspace-creator-modal">
        <div className="modal-header-custom">
          <h2 id="workspace-creator-title" className="modal-title">
            Create Workspace
          </h2>
          <button
            type="button"
            className="btn-icon"
            onClick={handleClose}
            aria-label="Close"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body-custom">
            <p className="text-muted mb-4">
              Workspaces help you organize your projects and team members.
              You'll be the owner of this workspace.
            </p>

            <div className="form-group">
              <label htmlFor="workspace-name" className="form-label">
                Workspace Name
              </label>
              <input
                id="workspace-name"
                type="text"
                className={`form-control ${displayError ? 'is-invalid' : ''}`}
                placeholder="e.g., My Company, Project Alpha"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isLoading}
                autoFocus
                maxLength={50}
              />
              {displayError && (
                <div className="invalid-feedback">{displayError}</div>
              )}
              <div className="form-helper-text">
                {name.length}/50 characters
              </div>
            </div>
          </div>

          <div className="modal-footer-custom">
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={handleClose}
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isLoading || !name.trim()}
            >
              {isLoading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Creating...
                </>
              ) : (
                'Create Workspace'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  // Use Portal to render modal at document.body level for true centering
  return createPortal(modalContent, document.body);
}

export default WorkspaceCreator;

