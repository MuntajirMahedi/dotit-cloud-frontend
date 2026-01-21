/**
 * UserListRow Component
 *
 * Renders a single user row in the list view with:
 * - Avatar, name, email
 * - Role badge (color-coded and clearly visible)
 * - Status badge
 * - Action menu
 */

import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Crown,
  Shield,
  MoreVertical,
  Eye,
  UserX,
  UserCheck,
  Trash2,
} from 'lucide-react';
import { usePermission } from '@/contexts/PermissionContext';
import { getAvatarImageUrl, getInitials } from '@/utils/avatar';
import type { User, Role } from '@/types/api.types';

// ============ Types ============

export interface UserListRowProps {
  user: User;
  role?: Role | null;
  onRemove?: (user: User) => void;
  onRoleChange?: () => void;
  onStatusToggle?: (user: User) => void;
  showActions?: boolean;
}

// ============ Component ============

export const UserListRow: React.FC<UserListRowProps> = ({
  user,
  role,
  onRemove,
  onRoleChange,
  onStatusToggle,
  showActions = true,
}) => {
  const navigate = useNavigate();
  const { hasPermission } = usePermission();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isOwner = role?.isOwner ?? false;

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showDropdown]);

  const getRoleBadgeClass = (role: Role | null | undefined) => {
    if (!role) return 'role-badge-list';
    if (role.isOwner) return 'role-badge-list owner';
    const roleName = role.name.toLowerCase();
    if (roleName.includes('admin')) return 'role-badge-list admin';
    if (roleName.includes('manager')) return 'role-badge-list manager';
    if (roleName.includes('viewer')) return 'role-badge-list viewer';
    return 'role-badge-list member';
  };

  const handleRowClick = () => {
    navigate(`/team/${user._id}`);
  };

  return (
    <div
      className={`list-row ${!user.isActive ? 'inactive' : ''}`}
      onClick={handleRowClick}
      role="button"
      tabIndex={0}
    >
      {/* Avatar */}
      <div className="list-cell cell-avatar">
        <div className="user-avatar-small">
          {user.avatar ? (
            <img
              src={getAvatarImageUrl(user.avatar)}
              alt={user.name}
              className="user-avatar-img"
            />
          ) : (
            <div className="user-avatar-placeholder">
              {getInitials(user.name)}
            </div>
          )}
          <span
            className={`user-status-indicator ${user.isActive ? 'active' : 'inactive'}`}
            title={user.isActive ? 'Active' : 'Inactive'}
          />
        </div>
      </div>

      {/* Name */}
      <div className="list-cell cell-name">
        <span className="user-name-text">{user.name}</span>
      </div>

      {/* Email */}
      <div className="list-cell cell-email">
        <span className="user-email-text">{user.email}</span>
      </div>

      {/* Role Badge */}
      <div className="list-cell cell-role">
        {isOwner ? (
          <span className={getRoleBadgeClass(role)}>
            <Crown size={14} />
            Owner
          </span>
        ) : role ? (
          <span className={getRoleBadgeClass(role)}>
            <Shield size={14} />
            {role.name}
          </span>
        ) : (
          <span className="role-badge-list">No Role</span>
        )}
      </div>

      {/* Status */}
      <div className="list-cell cell-status">
        <span className={`status-badge ${user.isActive ? 'active' : 'inactive'}`}>
          {user.isActive ? 'Active' : 'Inactive'}
        </span>
      </div>

      {/* Actions */}
      <div className="list-cell cell-actions" onClick={(e) => e.stopPropagation()}>
        {showActions && !isOwner && (
          <div className="user-action-menu-container" ref={dropdownRef}>
            <button
              className="action-trigger"
              onClick={(e) => {
                e.stopPropagation();
                setShowDropdown(!showDropdown);
              }}
              aria-label="More actions"
            >
              <MoreVertical size={18} />
            </button>

            {showDropdown && (
              <div className="action-dropdown">
                <button
                  className="dropdown-item"
                  onClick={() => navigate(`/team/${user._id}`)}
                >
                  <Eye size={16} />
                  View Profile
                </button>

                {onRoleChange && hasPermission('user.role.change') && (
                  <button
                    className="dropdown-item"
                    onClick={() => {
                      onRoleChange();
                      setShowDropdown(false);
                    }}
                  >
                    <Shield size={16} />
                    Change Role
                  </button>
                )}

                {onStatusToggle && hasPermission('user.status.toggle') && (
                  <button
                    className="dropdown-item"
                    onClick={() => {
                      onStatusToggle(user);
                      setShowDropdown(false);
                    }}
                  >
                    {user.isActive ? <UserX size={16} /> : <UserCheck size={16} />}
                    {user.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                )}

                {onRemove && hasPermission('user.remove') && (
                  <button
                    className="dropdown-item danger"
                    onClick={() => {
                      onRemove(user);
                      setShowDropdown(false);
                    }}
                  >
                    <Trash2 size={16} />
                    Remove Member
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserListRow;
