/**
 * InviteUserModal Component
 *
 * Modal for inviting new users to the workspace with:
 * - Email input with validation
 * - Role selector
 *
 * @validates Requirements 9.3
 */

import React, { useState, useEffect } from 'react';
import { Mail, Shield } from 'lucide-react';
import { Modal, Button, useToast } from '@/components/common';
import { workspaceApi } from '@/api/workspace.api';
import { roleApi } from '@/api/role.api';
import type { Role } from '@/types/api.types';

// ============ Types ============

export interface InviteUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

interface FormData {
  email: string;
  roleId: string;
}

interface FormErrors {
  email?: string;
  roleId?: string;
}

// ============ Component ============

export const InviteUserModal: React.FC<InviteUserModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const toast = useToast();

  // State
  const [formData, setFormData] = useState<FormData>({
    email: '',
    roleId: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);

  /**
   * Fetch available roles
   */
  useEffect(() => {
    const fetchRoles = async () => {
      try {
        setIsLoadingRoles(true);
        const response = await roleApi.getRoles();
        if (response.data.success) {
          // Filter out owner role - can't invite as owner
          const availableRoles = response.data.data.filter((r) => !r.isOwner);
          setRoles(availableRoles);
          // Set default role if available
          if (availableRoles.length > 0 && !formData.roleId) {
            setFormData((prev) => ({ ...prev, roleId: availableRoles[0]._id }));
          }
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
   * Reset form when modal closes
   */
  useEffect(() => {
    if (!isOpen) {
      setFormData({ email: '', roleId: '' });
      setErrors({});
    }
  }, [isOpen]);

  /**
   * Validate email format
   */
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  /**
   * Validate form
   */
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.roleId) {
      newErrors.roleId = 'Please select a role';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Handle input change
   */
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error when user types
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  /**
   * Handle form submit
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setIsLoading(true);
      await workspaceApi.inviteUser({
        email: formData.email.trim(),
        roleId: formData.roleId,
      });

      toast.success(`Invitation sent to ${formData.email}`);
      onSuccess?.();
      onClose();
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to send invitation';
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Invite Team Member"
      size="sm"
      className="glass-modal"
    >
      <form onSubmit={handleSubmit} className="invite-form">
        {/* Email Input */}
        <div className="form-group">
          <label htmlFor="email" className="form-label">
            <Mail size={16} />
            Email Address
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="colleague@company.com"
            className={`form-control ${errors.email ? 'is-invalid' : ''}`}
            disabled={isLoading}
            autoFocus
          />
          {errors.email && (
            <div className="invalid-feedback">{errors.email}</div>
          )}
          <small className="form-text text-muted">
            An invitation email will be sent to this address.
          </small>
        </div>

        {/* Role Selector */}
        <div className="form-group">
          <label htmlFor="roleId" className="form-label">
            <Shield size={16} />
            Role
          </label>
          <select
            id="roleId"
            name="roleId"
            value={formData.roleId}
            onChange={handleChange}
            className={`form-control ${errors.roleId ? 'is-invalid' : ''}`}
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
          {errors.roleId && (
            <div className="invalid-feedback">{errors.roleId}</div>
          )}
          <small className="form-text text-muted">
            The role determines what permissions the user will have.
          </small>
        </div>

        {/* Footer */}
        <div className="invite-form-footer">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={isLoading}
            disabled={isLoadingRoles || roles.length === 0}
          >
            Send Invitation
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default InviteUserModal;
