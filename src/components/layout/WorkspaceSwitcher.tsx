/**
 * WorkspaceSwitcher - Dropdown for switching between workspaces
 *
 * Provides:
 * - Dropdown with all user workspaces
 * - Handle workspace switching
 * - Visual indicator for active workspace
 * - Create new workspace functionality
 * - Manage workspace navigation
 *
 * @validates Requirements 2.3, 2.4
 */

import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, ChevronDown, Check, Plus, Settings } from 'lucide-react';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { usePermission } from '@/contexts/PermissionContext';
import { WorkspaceCreator } from '@/components/auth/WorkspaceCreator';
import type { Workspace, WorkspaceMembership } from '@/types/api.types';

export function WorkspaceSwitcher() {
  const navigate = useNavigate();
  const {
    activeWorkspace,
    workspaces,
    switchWorkspace,
    isLoading,
  } = useWorkspace();
  const { loadPermissions, clearPermissions, hasPermission } = usePermission();
  const [isOpen, setIsOpen] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [showCreator, setShowCreator] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  /**
   * Get workspace object from membership
   */
  const getWorkspace = (membership: WorkspaceMembership): Workspace | null => {
    if (typeof membership.workspace === 'string') {
      return null;
    }
    return membership.workspace;
  };

  /**
   * Handle workspace selection
   * @validates Requirements 2.3, 2.4
   */
  const handleWorkspaceSelect = async (workspaceId: string) => {
    if (activeWorkspace?._id === workspaceId) {
      setIsOpen(false);
      return;
    }

    setIsSwitching(true);
    try {
      // Clear current permissions before switching
      clearPermissions();

      // Switch workspace
      await switchWorkspace(workspaceId);

      // Find the membership for the new workspace to load permissions
      const membership = workspaces.find((m) => {
        const ws = getWorkspace(m);
        return ws?._id === workspaceId;
      });

      if (membership) {
        await loadPermissions(membership);
      }

      setIsOpen(false);
    } catch (error) {
      console.error('Failed to switch workspace:', error);
    } finally {
      setIsSwitching(false);
    }
  };

  /**
   * Toggle dropdown
   */
  const toggleDropdown = () => {
    setIsOpen(!isOpen);
  };

  /**
   * Close dropdown when clicking outside
   */
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /**
   * Get initials from workspace name
   */
  const getInitials = (name: string): string => {
    return name
      .split(' ')
      .map((word) => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Don't render if no workspaces
  if (workspaces.length === 0) {
    return null;
  }

  return (
    <div className="workspace-switcher" ref={dropdownRef}>
      <button
        className="workspace-switcher-button"
        onClick={toggleDropdown}
        aria-label="Switch workspace"
        aria-expanded={isOpen}
        aria-haspopup="true"
        disabled={isLoading || isSwitching}
      >
        <div className="workspace-avatar">
          {activeWorkspace ? (
            <span>{getInitials(activeWorkspace.name)}</span>
          ) : (
            <Building2 size={16} />
          )}
        </div>
        <span className="workspace-name">
          {activeWorkspace?.name || 'Select Workspace'}
        </span>
        <ChevronDown
          size={16}
          className={`workspace-chevron ${isOpen ? 'open' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="workspace-dropdown" role="menu">
          <div className="workspace-dropdown-header">
            <span>Workspaces</span>
          </div>

          <div className="workspace-list">
            {workspaces.map((membership) => {
              const workspace = getWorkspace(membership);
              if (!workspace) return null;

              const isActive = activeWorkspace?._id === workspace._id;

              return (
                <button
                  key={workspace._id}
                  className={`workspace-item ${isActive ? 'active' : ''}`}
                  onClick={() => handleWorkspaceSelect(workspace._id)}
                  role="menuitem"
                  disabled={isSwitching}
                >
                  <div className="workspace-item-avatar">
                    <span>{getInitials(workspace.name)}</span>
                  </div>
                  <div className="workspace-item-info">
                    <span className="workspace-item-name">{workspace.name}</span>
                  </div>
                  {isActive && (
                    <Check size={16} className="workspace-item-check" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Create new workspace option */}
          <div className="workspace-dropdown-footer">
            <button
              className="manage-workspace-btn"
              onClick={() => {
                setIsOpen(false);
                navigate('/settings');
              }}
              role="menuitem"
            >
              <Settings size={16} />
              <span>Manage Workspace</span>
            </button>
            {hasPermission('workspace.create') && (
              <button
                className="create-workspace-btn"
                onClick={() => {
                  setIsOpen(false);
                  setShowCreator(true);
                }}
                role="menuitem"
              >
                <Plus size={16} />
                <span>Create Workspace</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Workspace Creator Modal */}
      <WorkspaceCreator
        isOpen={showCreator}
        onClose={() => setShowCreator(false)}
        onSuccess={() => {
          // Workspace created and set as active - page will reload with new workspace
          window.location.reload();
        }}
      />
    </div>
  );
}

export default WorkspaceSwitcher;
