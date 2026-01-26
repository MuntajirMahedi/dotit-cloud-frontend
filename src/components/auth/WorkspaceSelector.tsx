/**
 * WorkspaceSelector - Component for selecting a workspace after login
 *
 * Displays user's workspaces as cards and handles:
 * - Single workspace auto-selection
 * - Multiple workspace selection
 * - Navigation to workspace creation
 * - Navigation to workspace management
 *
 * @validates Requirements 1.5, 1.6
 */

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings } from 'lucide-react';
import { AuthLayout } from '@/layouts';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useAuth } from '@/contexts/AuthContext';
import { usePermission } from '@/contexts/PermissionContext';
import type { Workspace, WorkspaceMembership } from '@/types/api.types';

interface WorkspaceSelectorProps {
  onCreateNew?: () => void;
}

export function WorkspaceSelector({ onCreateNew }: WorkspaceSelectorProps) {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const {
    workspaces,
    activeWorkspace,
    setActiveWorkspace,
    loadWorkspaces,
    isLoading,
  } = useWorkspace();
  const { hasPermission } = usePermission();

  // Load workspaces from user data
  useEffect(() => {
    if (user?.workspaces && user.workspaces.length > 0) {
      loadWorkspaces(user.workspaces);
    }
  }, [user, loadWorkspaces]);

  // Auto-select single workspace and redirect
  // @validates Requirements 1.6
  useEffect(() => {
    if (activeWorkspace) {
      navigate('/dashboard', { replace: true });
    }
  }, [activeWorkspace, navigate]);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // Handle workspace selection
  const handleSelectWorkspace = (workspaceId: string) => {
    setActiveWorkspace(workspaceId);
  };

  // Get workspace object from membership
  const getWorkspace = (membership: WorkspaceMembership): Workspace | null => {
    if (typeof membership.workspace === 'string') {
      return null;
    }
    return membership.workspace;
  };

  // Get role name from membership
  const getRoleName = (membership: WorkspaceMembership): string => {
    if (typeof membership.role === 'string') {
      return membership.role;
    }
    return membership.role?.name || 'Member';
  };

  // Get initials for workspace avatar
  const getInitials = (name: string): string => {
    return name
      .split(' ')
      .map((word) => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Show loading state
  if (isLoading) {
    return (
      <AuthLayout title="Loading..." subtitle="Please wait" variant="modern">
        <div className="auth-loading">
          <div className="spinner" />
        </div>
      </AuthLayout>
    );
  }

  // Show create workspace prompt if no workspaces
  // @validates Requirements 2.1
  if (workspaces.length === 0) {
    return (
      <AuthLayout
        title="Welcome!"
        subtitle="Create your first workspace to get started"
        variant="modern"
      >
        <div className="workspace-empty">
          <div className="empty-state">
            <div className="empty-state-icon">
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
            </div>
            <p className="empty-state-description">
              Workspaces help you organize your projects and team members.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary w-100"
            onClick={onCreateNew}
          >
            Create Workspace
          </button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Select Workspace"
      subtitle="Choose a workspace to continue"
      variant="modern"
    >
      <div className="workspace-selector">
        <div className="workspace-list">
          {workspaces.map((membership) => {
            const workspace = getWorkspace(membership);
            if (!workspace) return null;

            return (
              <button
                key={workspace._id}
                type="button"
                className="workspace-card"
                onClick={() => handleSelectWorkspace(workspace._id)}
              >
                <div className="workspace-avatar">
                  {getInitials(workspace.name)}
                </div>
                <div className="workspace-info">
                  <span className="workspace-name">{workspace.name}</span>
                  <span className="workspace-role">{getRoleName(membership)}</span>
                </div>
                <div className="workspace-arrow">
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
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </div>
              </button>
            );
          })}
        </div>

        {onCreateNew && (
          <div className="workspace-actions">
            <div className="workspace-manage">
              <button
                type="button"
                className="btn-manage-workspace"
                onClick={() => {
                  // Select first workspace and navigate to settings
                  const firstWorkspace = getWorkspace(workspaces[0]);
                  if (firstWorkspace) {
                    setActiveWorkspace(firstWorkspace._id);
                    navigate('/settings');
                  }
                }}
              >
                <Settings size={16} />
                Manage Workspaces
              </button>
            </div>
            {(hasPermission('workspace.create') || workspaces.length === 0) && (
              <div className="workspace-create">
                <button
                  type="button"
                  className="btn btn-outline-primary w-100"
                  onClick={onCreateNew}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="me-2"
                  >
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  Create New Workspace
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </AuthLayout>
  );
}

export default WorkspaceSelector;
