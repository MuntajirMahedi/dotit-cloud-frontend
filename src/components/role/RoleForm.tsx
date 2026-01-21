/**
 * RoleForm Component
 *
 * Modal form for creating and editing roles with:
 * - Role name input
 * - Permission checkboxes by category
 *
 * @validates Requirements 10.3, 10.4
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Modal, Button, useToast } from '@/components/common';
import { PermissionSelector } from '@/components/role/PermissionSelector';
import { roleApi } from '@/api/role.api';
import type { Role, Permission } from '@/types/api.types';

// ============ Types ============

export interface RoleFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (role: Role) => void;
  role?: Role | null;
  permissions: Permission[];
}

interface FormData {
  name: string;
  selectedPermissions: string[];
}

interface FormErrors {
  name?: string;
  permissions?: string;
}

// ============ Component ============

export const RoleForm: React.FC<RoleFormProps> = ({
  isOpen,
  onClose,
  onSuccess,
  role,
  permissions,
}) => {
  const toast = useToast();
  const isEditing = !!role;

  // Form state
  const [formData, setFormData] = useState<FormData>({
    name: '',
    selectedPermissions: [],
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  /**
   * Initialize form data when editing
   */
  useEffect(() => {
    if (role) {
      const permissionKeys = role.permissions.map((p) =>
        typeof p === 'string' ? p : p.key
      );
      setFormData({
        name: role.name,
        selectedPermissions: permissionKeys,
      });
    } else {
      setFormData({
        name: '',
        selectedPermissions: [],
      });
    }
    setErrors({});
  }, [role, isOpen]);

  /**
   * Validate form
   */
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Role name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Role name must be at least 2 characters';
    } else if (formData.name.trim().length > 50) {
      newErrors.name = 'Role name must be less than 50 characters';
    }

    if (formData.selectedPermissions.length === 0) {
      newErrors.permissions = 'At least one permission must be selected';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Handle form submission
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setIsSubmitting(true);

      if (isEditing && role) {
        // Update role name if changed
        if (formData.name !== role.name) {
          await roleApi.updateRole(role._id, { name: formData.name.trim() });
        }

        // Update permissions
        const response = await roleApi.updatePermissions(role._id, {
          permissions: formData.selectedPermissions,
        });

        if (response.data.success) {
          onSuccess(response.data.data);
        }
      } else {
        // Create new role
        const response = await roleApi.createRole({
          name: formData.name.trim(),
          permissions: formData.selectedPermissions,
        });

        if (response.data.success) {
          onSuccess(response.data.data);
        }
      }
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to save role';
      toast.error(errorMessage);
      console.error('Error saving role:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Handle permission change
   */
  const handlePermissionChange = (selectedPermissions: string[]) => {
    setFormData((prev) => ({ ...prev, selectedPermissions }));
    if (errors.permissions) {
      setErrors((prev) => ({ ...prev, permissions: undefined }));
    }
  };

  /**
   * Handle name change
   */
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, name: e.target.value }));
    if (errors.name) {
      setErrors((prev) => ({ ...prev, name: undefined }));
    }
  };

  /**
   * Modal footer
   */
  const footer = useMemo(
    () => (
      <div className="role-form-footer">
        <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          type="submit"
          form="role-form"
          isLoading={isSubmitting}
          disabled={isSubmitting}
        >
          {isEditing ? 'Update Role' : 'Create Role'}
        </Button>
      </div>
    ),
    [isEditing, isSubmitting, onClose]
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Role' : 'Create Role'}
      size="lg"
      footer={footer}
    >
      <form id="role-form" onSubmit={handleSubmit} className="role-form">
        {/* Role Name Section */}
        <div className="role-form-section">
          <h3 className="role-form-section-title">Role Details</h3>
          <div className="form-group">
            <label htmlFor="role-name" className="form-label-custom">
              Role Name <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              id="role-name"
              value={formData.name}
              onChange={handleNameChange}
              className={`form-input ${errors.name ? 'form-input-error' : ''}`}
              placeholder="Enter role name"
              disabled={isSubmitting}
              autoFocus
            />
            {errors.name && (
              <span className="form-error-message">{errors.name}</span>
            )}
          </div>
        </div>

        {/* Permissions Section */}
        <div className="role-form-section">
          <h3 className="role-form-section-title">Permissions</h3>
          {errors.permissions && (
            <div className="form-error-message" style={{ marginBottom: '1rem' }}>
              {errors.permissions}
            </div>
          )}
          <PermissionSelector
            permissions={permissions}
            selectedPermissions={formData.selectedPermissions}
            onChange={handlePermissionChange}
          />
        </div>
      </form>
    </Modal>
  );
};

export default RoleForm;
