/**
 * UserCard Component
 *
 * Displays user information in a card format with:
 * - Avatar, name, email, role badge
 * - Active/inactive status indicator
 * - Action menu (dropdown)
 *
 * @validates Requirements 9.2, 9.7, 9.5
 */

import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Phone, 
  Calendar, 
  Trash2, 
  Crown, 
  Shield, 
  MoreVertical, 
  Eye, 
  RotateCw, 
  UserX, 
  UserCheck 
} from 'lucide-react';
import { usePermission } from '@/contexts/PermissionContext';
import { getAvatarImageUrl, getInitials } from '@/utils/avatar';
import type { User, Role } from '@/types/api.types';
import { format } from 'date-fns';

// ============ Types ============

export interface UserCardProps {
  user: User;
  role?: Role | null;
  onRemove?: (user: User) => void;
  onRoleChange?: (user: User) => void;
  onStatusToggle?: (user: User) => void;
  showActions?: boolean;
  className?: string;
}

// ============ Component ============

export const UserCard: React.FC<UserCardProps> = ({
  user,
  role,
  onRemove,
  onRoleChange,
  onStatusToggle,
  showActions = true,
  className = '',
}) => {
  const navigate = useNavigate();
  const { hasPermission } = usePermission();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showDropdown]);

  const handleCardClick = () => {
    navigate(`/team/${user._id}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleCardClick();
    }
  };

  const toggleDropdown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDropdown((prev) => !prev);
  };

  const isOwner = role?.isOwner ?? false;

  // Get role badge class based on role type (matches list view)
  const getRoleBadgeClass = (role: Role) => {
    if (role.isOwner) return 'role-badge-list owner';
    const roleName = role.name.toLowerCase();
    if (roleName.includes('admin')) return 'role-badge-list admin';
    if (roleName.includes('manager')) return 'role-badge-list manager';
    if (roleName.includes('viewer')) return 'role-badge-list viewer';
    return 'role-badge-list member';
  };

  return (
    <div
      className={`user-card ${!user.isActive ? 'inactive' : ''} ${className}`}
      onClick={handleCardClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`View ${user.name}'s profile`}
    >
      {/* Header */}
      <div className="user-card-header">
        <div className="user-avatar">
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

        <div className="user-card-info">
          <h3 className="user-name">
            {user.name}
            {isOwner ? (
              <span className="role-badge-list owner">
                <Crown size={12} />
                Owner
              </span>
            ) : role ? (
              <span className={getRoleBadgeClass(role)}>
                <Shield size={12} />
                {role.name}
              </span>
            ) : null}
          </h3>
          <p className="user-email">{user.email}</p>
        </div>
      </div>

      {/* Body */}
      <div className="user-card-body">
        <div className="user-meta">
          {user.phone && (
            <div className="user-meta-item">
              <Phone size={14} />
              <span>{user.phone}</span>
            </div>
          )}
          {user.createdAt && (
            <div className="user-meta-item">
              <Calendar size={14} />
              <span>Joined {format(new Date(user.createdAt), 'MMM yyyy')}</span>
            </div>
          )}
        </div>

        <div className={`status-badge-user ${user.isActive ? 'active' : 'inactive'}`}>
          {user.isActive ? 'Active' : 'Inactive'}
        </div>
      </div>

      {/* Actions Dropdown */}
      {showActions && !isOwner && (
        <div 
          className="user-action-menu-container"
          onClick={(e) => e.stopPropagation()}
          ref={dropdownRef}
        >
          <button 
            className="action-trigger" 
            onClick={toggleDropdown}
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
                    onRoleChange(user);
                    setShowDropdown(false);
                  }}
                >
                  <Shield size={16} />
                  Change Role
                </button>
              )}

              {/* Assuming Resend Invite logic would be here if API supported it */}
               {!user.isActive && hasPermission('workspace.invite') && (
                <button 
                  className="dropdown-item"
                  onClick={() => {
                   // Placeholder for resend invite logic if required
                   setShowDropdown(false);
                  }}
                >
                  <RotateCw size={16} />
                  Resend Invite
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
  );
};

export default UserCard;
