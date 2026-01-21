/**
 * RolesPage
 *
 * Main roles listing page with:
 * - List of workspace roles
 * - Owner role with "Full Access" label
 * - Create, edit, and delete role functionality
 *
 * @validates Requirements 10.1, 10.2
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Shield, Users, Trash2, Edit2, Crown } from 'lucide-react';
import {
  EmptyState,
  useToast,
  PermissionButton,
  ConfirmDialog,
  Skeleton,
  Breadcrumb,
} from '@/components/common';
import RoleForm from '@/components/role/RoleForm';
import { roleApi } from '@/api/role.api';
import type { Role, Permission } from '@/types/api.types';
import { format } from 'date-fns';

// ============ Component ============

export const RolesPage: React.FC = () => {
  const toast = useToast();

  // Data state
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [deletingRole, setDeletingRole] = useState<Role | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  /**
   * Fetch roles from API
   */
  const fetchRoles = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await roleApi.getRoles();

      if (response.data.success) {
        // Sort roles: Owner first, then alphabetically
        const sortedRoles = [...(response.data.data || [])].sort((a, b) => {
          if (a.isOwner) return -1;
          if (b.isOwner) return 1;
          return a.name.localeCompare(b.name);
        });
        setRoles(sortedRoles);
      }
    } catch (error) {
      console.error('Error fetching roles:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Fetch permissions for role form
   */
  const fetchPermissions = useCallback(async () => {
    try {
      const response = await roleApi.getPermissions();
      if (response.data.success) {
        setPermissions(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching permissions:', error);
    }
  }, []);

  /**
   * Fetch data on mount
   */
  useEffect(() => {
    fetchRoles();
    fetchPermissions();
  }, [fetchRoles, fetchPermissions]);

  /**
   * Handle role created
   */
  const handleRoleCreated = (role: Role) => {
    setShowCreateModal(false);
    toast.success('Role created successfully');
    setRoles((prev) => [...prev, role].sort((a, b) => {
      if (a.isOwner) return -1;
      if (b.isOwner) return 1;
      return a.name.localeCompare(b.name);
    }));
  };

  /**
   * Handle role updated
   */
  const handleRoleUpdated = (updatedRole: Role) => {
    setEditingRole(null);
    toast.success('Role updated successfully');
    setRoles((prev) =>
      prev.map((role) => (role._id === updatedRole._id ? updatedRole : role))
    );
  };

  /**
   * Handle role delete
   */
  const handleDeleteRole = async () => {
    if (!deletingRole) return;

    try {
      setIsDeleting(true);
      await roleApi.deleteRole(deletingRole._id);
      toast.success('Role deleted successfully');
      setRoles((prev) => prev.filter((role) => role._id !== deletingRole._id));
      setDeletingRole(null);
    } catch (error) {
      toast.error('Failed to delete role');
      console.error('Error deleting role:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  /**
   * Get permission count for a role
   */
  const getPermissionCount = (role: Role): number => {
    if (role.isOwner) return permissions.length || 70;
    return Array.isArray(role.permissions) ? role.permissions.length : 0;
  };

  /**
   * Render loading skeleton
   */
  const renderSkeleton = () => (
    <div className="roles-grid">
      {[1, 2, 3].map((i) => (
        <div key={i} className="role-card">
          <div className="role-card-header">
            <Skeleton width={48} height={48} borderRadius="12px" />
            <div className="role-card-info">
              <Skeleton width={120} height={20} />
              <Skeleton width={80} height={16} />
            </div>
          </div>
          <div className="role-card-body">
            <Skeleton width="100%" height={16} />
            <Skeleton width="60%" height={16} />
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="roles-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Settings', path: '/settings' },
        { label: 'Roles' }
      ]} />

      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Roles & Permissions</h1>
          <p className="page-subtitle">
            Manage workspace roles and their permissions.
          </p>
        </div>
        <PermissionButton
          permission="role.manage"
          onClick={() => setShowCreateModal(true)}
          leftIcon={<Plus size={18} />}
        >
          Create Role
        </PermissionButton>
      </div>

      {/* Content */}
      <div className="roles-content">
        {isLoading ? (
          renderSkeleton()
        ) : roles.length === 0 ? (
          <EmptyState
            icon={Shield}
            title="No roles found"
            description="Create your first role to manage team permissions."
            action={{
              label: 'Create Role',
              onClick: () => setShowCreateModal(true),
            }}
          />
        ) : (
          <div className="roles-grid">
            {roles.map((role) => (
              <div
                key={role._id}
                className={`role-card ${role.isOwner ? 'role-card-owner' : ''}`}
              >
                <div className="role-card-header">
                  <div className={`role-icon ${role.isOwner ? 'owner' : ''}`}>
                    {role.isOwner ? <Crown size={24} /> : <Shield size={24} />}
                  </div>
                  <div className="role-card-info">
                    <h3 className="role-name">
                      {role.name}
                      {role.isOwner && (
                        <span className="owner-badge">Full Access</span>
                      )}
                    </h3>
                    <span className="role-meta">
                      {getPermissionCount(role)} permissions
                    </span>
                  </div>
                </div>

                <div className="role-card-body">
                  <div className="role-stats">
                    {role.createdAt && (
                      <div className="role-stat">
                        <Users size={16} />
                        <span>
                          Created {format(new Date(role.createdAt), 'MMM d, yyyy')}
                        </span>
                      </div>
                    )}
                  </div>

                  {role.isOwner ? (
                    <p className="role-description">
                      This role has full access to all workspace features and
                      cannot be modified or deleted.
                    </p>
                  ) : (
                    <p className="role-description">
                      Custom role with specific permissions assigned.
                    </p>
                  )}
                </div>

                {!role.isOwner && (
                  <div className="role-card-actions">
                    <PermissionButton
                      permission="role.manage"
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingRole(role)}
                      leftIcon={<Edit2 size={16} />}
                    >
                      Edit
                    </PermissionButton>
                    <PermissionButton
                      permission="role.manage"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeletingRole(role)}
                      leftIcon={<Trash2 size={16} />}
                      className="danger"
                    >
                      Delete
                    </PermissionButton>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Role Modal */}
      {showCreateModal && (
        <RoleForm
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={handleRoleCreated}
          permissions={permissions}
        />
      )}

      {/* Edit Role Modal */}
      {editingRole && (
        <RoleForm
          isOpen={!!editingRole}
          onClose={() => setEditingRole(null)}
          onSuccess={handleRoleUpdated}
          role={editingRole}
          permissions={permissions}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deletingRole}
        onClose={() => setDeletingRole(null)}
        onConfirm={handleDeleteRole}
        title="Delete Role"
        message={
          <>
            Are you sure you want to delete the role{' '}
            <strong>{deletingRole?.name}</strong>? Users with this role will
            lose their permissions.
          </>
        }
        variant="danger"
        confirmText="Delete Role"
        isLoading={isDeleting}
      />
    </div>
  );
};

export default RolesPage;
