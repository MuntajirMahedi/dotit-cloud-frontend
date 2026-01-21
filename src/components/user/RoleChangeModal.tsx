/**
 * RoleChangeModal Component
 *
 * Modal for changing a user's role with:
 * - Current role display
 * - Role dropdown selector
 * - Confirmation before change
 *
 * @validates Requirements 9.4
 */

import React, { useState, useEffect } from 'react';
import { Shield } from 'lucide-react';
import { Modal, Button, useToast, ConfirmDialog } from '@/components/common';
import { userApi } from '@/api/user.api';
import { roleApi } from '@/api/role.api';
import type { User, Role } from '@/types/api.types';

// ============ Types ============

export interface RoleChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  currentRole?: Role | null;
  onSuccess?: (updatedUser: User) => void;
}

// ============ Component ============

export const RoleChangeModal: React.FC<RoleChangeModalProps> = ({
  isOpen,
  onClose,
  user,
  currentRole,
  onSuccess,
}) => {
  const toast = useToast();

  // State
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);
  const [showConfirm, setShowConfirm] = useState(false);

  /**
   * Fetch available roles
   */
  useEffect(() => {
    const fetchRoles = async () => {
      try {
        setIsLoadingRoles(true);
        const response = await roleApi.getRoles();
        if (response.data.success) {
          // Filter out owner role - can't change to owner
          const availableRoles = response.data.data.filter((r) => !r.isOwner);
          setRoles(availableRoles);
        }
      } catch (error) {
        console.error('Error fetching roles:', error);
      } finally {
        setIsLoadingRoles(false);
      }
    };

    if (isOpen) {
      fetchRoles();
    }
  }, [isOpen]);

  /**
   * Set initial selected role when modal opens
   */
  useEffect(() => {
    if (isOpen && currentRole) {
      setSelectedRoleId(currentRole._id);
    }
  }, [isOpen, currentRole]);

  /**
   * Reset state when modal closes
   */
  useEffect(() => {
    if (!isOpen) {
      setSelectedRoleId('');
      setShowConfirm(false);
    }
  }, [isOpen]);

  /**
   * Handle role selection change
   */
  const handleRoleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedRoleId(e.target.value);
  };

  /**
   * Handle save button click - show confirmation
   */
  const handleSaveClick = () => {
    if (!selectedRoleId || selectedRoleId === currentRole?._id) {
      toast.warning('Please select a different role');
      return;
    }
    setShowConfirm(true);
  };

  /**
   * Handle confirmed role change
   */
  const handleConfirmChange = async () => {
    if (!user || !selectedRoleId) return;

    try {
      setIsLoading(true);
      const response = await userApi.changeRole(user._id, {
        roleId: selectedRoleId,
      });

      if (response.data.success) {
        toast.success(`Role updated for ${user.name}`);
        onSuccess?.(response.data.data);
        onClose();
      }
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to change role';
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
      setShowConfirm(false);
    }
  };

  /**
   * Get selected role name
   */
  const getSelectedRoleName = (): string => {
    const role = roles.find((r) => r._id === selectedRoleId);
    return role?.name || 'Unknown';
  };

  if (!user) return null;

  return (
    <>
      <Modal
        isOpen={isOpen && !showConfirm}
        onClose={onClose}
        title="Change User Role"
        size="sm"
        className="glass-modal"
      >
        <div className="role-change-form">
          {/* User Info */}
          <div className="role-change-user">
            <p className="text-muted mb-3">
              Change the role for <strong>{user.name}</strong>
            </p>
          </div>

          {/* Current Role */}
          {currentRole && (
            <div className="role-change-current">
              <div className="label">Current Role</div>
              <div className="role-badge">
                <Shield size={14} />
                {currentRole.name}
              </div>
            </div>
          )}

          {/* Role Selector */}
          <div className="form-group">
            <label htmlFor="newRole" className="form-label">
              <Shield size={16} />
              New Role
            </label>
            <select
              id="newRole"
              value={selectedRoleId}
              onChange={handleRoleChange}
              className="form-control"
              disabled={isLoading || isLoadingRoles}
            >
              {isLoadingRoles ? (
                <option value="">Loading roles...</option>
              ) : roles.length === 0 ? (
                <option value="">No roles available</option>
              ) : (
                <>
                  <option value="">Select a role</option>
                  {roles.map((role) => (
                    <option key={role._id} value={role._id}>
                      {role.name}
                    </option>
                  ))}
                </>
              )}
            </select>
            <small className="form-text text-muted">
              This will change the user's permissions in the workspace.
            </small>
          </div>

          {/* Footer */}
          <div className="role-change-footer">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSaveClick}
              disabled={
                isLoadingRoles ||
                !selectedRoleId ||
                selectedRoleId === currentRole?._id
              }
            >
              Change Role
            </Button>
          </div>
        </div>
      </Modal>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmChange}
        title="Confirm Role Change"
        message={
          <>
            Are you sure you want to change <strong>{user.name}</strong>'s role
            from <strong>{currentRole?.name}</strong> to{' '}
            <strong>{getSelectedRoleName()}</strong>?
            <br />
            <br />
            This will immediately change their permissions in the workspace.
          </>
        }
        variant="warning"
        confirmText="Change Role"
        isLoading={isLoading}
      />
    </>
  );
};

export default RoleChangeModal;
