/**
 * TeamPage
 *
 * Main team listing page with:
 * - Grid/list view of team members
 * - User cards with role and status
 * - Invite, role change, status toggle, and remove functionality
 *
 * @validates Requirements 9.1, 9.2
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Users,
  Grid,
  List,
  Search,
  Filter,
} from 'lucide-react';
import {
  EmptyState,
  useToast,
  PermissionButton,
  ConfirmDialog,
  Skeleton,
  Breadcrumb,
} from '@/components/common';
import { UserCard, UserListRow, InviteUserModal, RoleChangeModal } from '@/components/user';
import { userApi } from '@/api/user.api';
import { roleApi } from '@/api/role.api';
import type { User, Role } from '@/types/api.types';
import '@/styles/team.scss';

// ============ Types ============

type ViewMode = 'grid' | 'list';

interface UserWithRole {
  user: User;
  role: Role | null;
}

// ============ Component ============

export const TeamPage: React.FC = () => {
  const toast = useToast();

  // Data state
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // View state - Persisted
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    return (localStorage.getItem('teamViewMode') as ViewMode) || 'list';
  });

  // Persist view mode changes
  useEffect(() => {
    localStorage.setItem('teamViewMode', viewMode);
  }, [viewMode]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]); // Store roles for filter

  // Modal state
  const [showInviteModal, setShowInviteModal] = useState(false);

  // Check for invite route
  useEffect(() => {
    if (window.location.pathname.endsWith('/invite')) {
      setShowInviteModal(true);
    }
  }, []);

  const [roleChangeUser, setRoleChangeUser] = useState<UserWithRole | null>(null);
  const [removingUser, setRemovingUser] = useState<User | null>(null);
  const [togglingUser, setTogglingUser] = useState<User | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  /**
   * Fetch users and roles
   */
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [usersRes, rolesRes] = await Promise.all([
        userApi.getUsers({ limit: 100 }),
        roleApi.getRoles(),
      ]);

      if (!rolesRes.data.success) {
        throw new Error('Failed to load roles');
      }

      setRoles(rolesRes.data.data); // Save roles for filtering

      if (usersRes.data.success) {
        // Map users with their roles
        const usersWithRoles: UserWithRole[] = (usersRes.data.data || []).map((user) => {
          // Find user's role in current workspace
          const membership = user.workspaces?.[0];
          let userRole: Role | null = null;

          if (membership) {
            const roleId = typeof membership.role === 'string'
              ? membership.role
              : membership.role?._id;
            userRole = rolesRes.data.data.find((r) => r._id === roleId) || null;
          }

          return { user, role: userRole };
        });

        // Sort: owners first, then active users, then by name
        usersWithRoles.sort((a, b) => {
          if (a.role?.isOwner && !b.role?.isOwner) return -1;
          if (!a.role?.isOwner && b.role?.isOwner) return 1;
          if (a.user.isActive && !b.user.isActive) return -1;
          if (!a.user.isActive && b.user.isActive) return 1;
          return a.user.name.localeCompare(b.user.name);
        });

        setUsers(usersWithRoles);
      }
    } catch (error) {
      console.error('Error fetching team:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /**
   * Filter users based on search, status, and role
   */
  const filteredUsers = users.filter((item) => {
    // Search filter
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch =
      !searchQuery ||
      item.user.name.toLowerCase().includes(searchLower) ||
      item.user.email.toLowerCase().includes(searchLower) ||
      item.role?.name.toLowerCase().includes(searchLower);

    // Status filter
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && item.user.isActive) ||
      (statusFilter === 'inactive' && !item.user.isActive);

    // Role filter
    const matchesRole = 
      roleFilter === 'all' || 
      item.role?._id === roleFilter;

    return matchesSearch && matchesStatus && matchesRole;
  });

  // ... handlers ...
  const handleUserInvited = () => {
    setShowInviteModal(false);
    fetchData();
  };

  const handleRoleChange = (item: UserWithRole) => {
    setRoleChangeUser(item);
  };

  const handleRoleChanged = (updatedUser: User) => {
    setRoleChangeUser(null);
    setUsers((prev) =>
      prev.map((item) =>
        item.user._id === updatedUser._id
          ? { ...item, user: updatedUser }
          : item
      )
    );
    fetchData(); 
  };

  const handleStatusToggle = (user: User) => {
    setTogglingUser(user);
  };

  const confirmStatusToggle = async () => {
    if (!togglingUser) return;
    try {
      setIsToggling(true);
      const response = await userApi.toggleStatus(togglingUser._id);
      if (response.data.success) {
        const newStatus = !togglingUser.isActive;
        toast.success(
          `${togglingUser.name} has been ${newStatus ? 'activated' : 'deactivated'}`
        );
        setUsers((prev) =>
          prev.map((item) =>
            item.user._id === togglingUser._id
              ? { ...item, user: { ...item.user, isActive: newStatus } }
              : item
          )
        );
      }
    } catch (error) {
      toast.error('Failed to update user status');
    } finally {
      setIsToggling(false);
      setTogglingUser(null);
    }
  };

  const handleRemoveUser = (user: User) => {
    setRemovingUser(user);
  };

  const confirmRemoveUser = async () => {
    if (!removingUser) return;
    try {
      setIsRemoving(true);
      await userApi.removeUser(removingUser._id);
      toast.success(`${removingUser.name} has been removed from the workspace`);
      setUsers((prev) =>
        prev.filter((item) => item.user._id !== removingUser._id)
      );
    } catch (error) {
      toast.error('Failed to remove user');
    } finally {
      setIsRemoving(false);
      setRemovingUser(null);
    }
  };

  const renderSkeleton = () => (
    <div className={viewMode === 'grid' ? 'team-grid' : 'team-list'}>
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="user-card">
          <div className="user-card-header">
            <Skeleton width={56} height={56} borderRadius="50%" />
            <div className="user-card-info">
              <Skeleton width={120} height={20} />
              <Skeleton width={160} height={16} />
            </div>
          </div>
          <div className="user-card-body">
            <Skeleton width="100%" height={16} />
            <Skeleton width="60%" height={16} />
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="team-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Team' }
      ]} />

      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Team</h1>
          <p className="page-subtitle">
            Manage your workspace team members and their roles.
          </p>
        </div>
        <PermissionButton
          permission="workspace.invite"
          onClick={() => setShowInviteModal(true)}
          leftIcon={<Plus size={18} />}
        >
          Invite Member
        </PermissionButton>
      </div>

      {/* Filters Bar */}
      <div className="filters-bar">
        <div className="filters-left">
          {/* Search */}
          <div className="search-input-wrapper">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder="Search by name, email, or role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-control search-input"
            />
          </div>

          {/* Filters Toggle Button */}
          <button 
            className={`btn-filter-toggle ${showFilters ? 'active' : ''}`}
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter size={18} />
            Filters
          </button>
        </div>

        <div className="filters-right">
          {/* View Toggle */}
          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
            >
              <Grid size={18} />
            </button>
            <button
              className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              aria-label="List view"
            >
              <List size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Filter Panel */}
      {showFilters && (
        <div className="glass-panel filter-panel">
          <div className="filter-grid">
            {/* Status */}
            <div className="filter-group-vertical">
              <label>Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="form-control"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            {/* Role */}
            <div className="filter-group-vertical">
              <label>Role</label>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="form-control"
              >
                <option value="all">All Roles</option>
                {roles.map(role => (
                   <option key={role._id} value={role._id}>{role.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="team-content">
        {isLoading ? (
          renderSkeleton()
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            icon={Users}
            title={searchQuery || statusFilter !== 'all' ? 'No matching members' : 'No team members'}
            description={
              searchQuery || statusFilter !== 'all'
                ? 'Try adjusting your search or filters.'
                : 'Invite your first team member to get started.'
            }
            action={
              !searchQuery && statusFilter === 'all'
                ? {
                  label: 'Invite Member',
                  onClick: () => setShowInviteModal(true),
                }
                : undefined
            }
          />
        ) : viewMode === 'grid' ? (
          <div className="team-grid">
            {filteredUsers.map((item) => (
              <UserCard
                key={item.user._id}
                user={item.user}
                role={item.role}
                onRoleChange={() => handleRoleChange(item)}
                onStatusToggle={() => handleStatusToggle(item.user)}
                onRemove={() => handleRemoveUser(item.user)}
                showActions={!item.role?.isOwner}
              />
            ))}
          </div>
        ) : (
          <div className="team-list-table">
            {/* Table Header */}
            <div className="list-header">
              <div className="list-cell cell-avatar"></div>
              <div className="list-cell cell-name">Name</div>
              <div className="list-cell cell-email">Email</div>
              <div className="list-cell cell-role">Role</div>
              <div className="list-cell cell-status">Status</div>
              <div className="list-cell cell-actions"></div>
            </div>

            {/* Table Rows */}
            {filteredUsers.map((item) => (
              <UserListRow
                key={item.user._id}
                user={item.user}
                role={item.role}
                onRoleChange={() => handleRoleChange(item)}
                onStatusToggle={() => handleStatusToggle(item.user)}
                onRemove={() => handleRemoveUser(item.user)}
                showActions={!item.role?.isOwner}
              />
            ))}
          </div>
        )}
      </div>

      {/* Invite Modal */}
      <InviteUserModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        onSuccess={handleUserInvited}
      />

      {/* Role Change Modal */}
      <RoleChangeModal
        isOpen={!!roleChangeUser}
        onClose={() => setRoleChangeUser(null)}
        user={roleChangeUser?.user || null}
        currentRole={roleChangeUser?.role}
        onSuccess={handleRoleChanged}
      />

      {/* Status Toggle Confirmation */}
      <ConfirmDialog
        isOpen={!!togglingUser}
        onClose={() => setTogglingUser(null)}
        onConfirm={confirmStatusToggle}
        title={togglingUser?.isActive ? 'Deactivate User' : 'Activate User'}
        message={
          togglingUser?.isActive ? (
            <>
              Are you sure you want to deactivate{' '}
              <strong>{togglingUser?.name}</strong>? They will no longer be able
              to access the workspace.
            </>
          ) : (
            <>
              Are you sure you want to activate{' '}
              <strong>{togglingUser?.name}</strong>? They will regain access to
              the workspace.
            </>
          )
        }
        variant={togglingUser?.isActive ? 'warning' : 'info'}
        confirmText={togglingUser?.isActive ? 'Deactivate' : 'Activate'}
        isLoading={isToggling}
      />

      {/* Remove User Confirmation */}
      <ConfirmDialog
        isOpen={!!removingUser}
        onClose={() => setRemovingUser(null)}
        onConfirm={confirmRemoveUser}
        title="Remove Team Member"
        message={
          <>
            Are you sure you want to remove <strong>{removingUser?.name}</strong>{' '}
            from the workspace? This action cannot be undone.
          </>
        }
        variant="danger"
        confirmText="Remove"
        isLoading={isRemoving}
      />
    </div>
  );
};

export default TeamPage;
