/**
 * ProjectMembers Component
 *
 * Team members section for projects with:
 * - Member list with role indicators
 * - Add/remove members (with permission)
 *
 * @validates Requirements 5.9
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, X, Crown, User, Users, Search } from 'lucide-react';
import { Button, Modal, useToast, ConfirmDialog } from '@/components/common';
import { useHasPermission } from '@/hooks';
import { getAvatarImageUrl, getInitials } from '@/utils/avatar';
import { projectApi } from '@/api/project.api';
import { userApi } from '@/api/user.api';
import type { Project, User as UserType } from '@/types/api.types';

// ============ Types ============

export interface ProjectMembersProps {
  project: Project;
  onMemberChange: (project: Project) => void;
}

// ============ Member Card Component ============

interface MemberCardProps {
  member: UserType;
  isManager: boolean;
  canRemove: boolean;
  onRemove: () => void;
}

const MemberCard: React.FC<MemberCardProps> = ({
  member,
  isManager,
  canRemove,
  onRemove,
}) => {
  return (
    <div className={`member-card ${isManager ? 'is-manager' : ''}`}>
      <div className="member-avatar">
        {member.avatar ? (
          <img src={getAvatarImageUrl(member.avatar)} alt={member.name} className="avatar-img" />
        ) : (
          <div className="avatar-initials">{getInitials(member.name)}</div>
        )}
        {isManager && (
          <span className="manager-badge" title="Project Manager">
            <Crown size={12} />
          </span>
        )}
      </div>
      <div className="member-info">
        <span className="member-name">{member.name}</span>
        <span className="member-email">{member.email}</span>
        {isManager && <span className="member-role">Project Manager</span>}
      </div>
      {canRemove && !isManager && (
        <button
          type="button"
          className="member-remove-btn"
          onClick={onRemove}
          aria-label={`Remove ${member.name}`}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
};

// ============ Add Member Modal Component ============

interface AddMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (userId: string) => void;
  existingMemberIds: string[];
  managerId: string;
}

const AddMemberModal: React.FC<AddMemberModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  existingMemberIds,
  managerId,
}) => {
  const [users, setUsers] = useState<UserType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  /**
   * Fetch available users
   */
  const fetchUsers = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await userApi.getUsers({ isActive: true, limit: 100 });
      if (response.data.success) {
        setUsers(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchUsers();
      setSearchQuery('');
    }
  }, [isOpen, fetchUsers]);

  // Filter out existing members and manager
  const availableUsers = users.filter(
    (user) =>
      !existingMemberIds.includes(user._id) &&
      user._id !== managerId &&
      user.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Team Member"
      size="md"
    >
      <div className="add-member-modal">
        {/* Search */}
        <div className="search-wrapper">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>

        {/* User List */}
        <div className="user-list">
          {isLoading ? (
            <div className="loading-state">Loading users...</div>
          ) : availableUsers.length === 0 ? (
            <div className="empty-state">
              <User size={32} className="empty-icon" />
              <p>No available users found</p>
            </div>
          ) : (
            availableUsers.map((user) => (
              <button
                key={user._id}
                type="button"
                className="user-item"
                onClick={() => {
                  onAdd(user._id);
                  onClose();
                }}
              >
                <div className="user-avatar">
                  {user.avatar ? (
                    <img src={getAvatarImageUrl(user.avatar)} alt={user.name} className="avatar-img" />
                  ) : (
                    <div className="avatar-initials">{getInitials(user.name)}</div>
                  )}
                </div>
                <div className="user-info">
                  <span className="user-name">{user.name}</span>
                  <span className="user-email">{user.email}</span>
                </div>
                <Plus size={18} className="add-icon" />
              </button>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
};

// ============ Main Component ============

export const ProjectMembers: React.FC<ProjectMembersProps> = ({
  project,
  onMemberChange,
}) => {
  const toast = useToast();
  const canManageMembers = useHasPermission('project.update');

  const [showAddModal, setShowAddModal] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<UserType | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  // Get manager ID
  const managerId = typeof project.manager === 'string' 
    ? project.manager 
    : project.manager._id;

  // Get manager as user object
  const manager = typeof project.manager === 'string' ? null : project.manager;

  // Get members as user objects (filter out string IDs)
  const members = project.members.filter(
    (m): m is UserType => typeof m !== 'string'
  );

  // Get all member IDs for filtering
  const memberIds = project.members.map((m) =>
    typeof m === 'string' ? m : m._id
  );

  /**
   * Handle add member
   */
  const handleAddMember = async (userId: string) => {
    try {
      const response = await projectApi.addMember(project._id, userId);
      if (response.data.success) {
        onMemberChange(response.data.data);
        toast.success('Member added successfully');
      }
    } catch (error) {
      toast.error('Failed to add member');
      console.error('Error adding member:', error);
    }
  };

  /**
   * Handle remove member
   */
  const handleRemoveMember = async () => {
    if (!memberToRemove) return;

    try {
      setIsRemoving(true);
      const response = await projectApi.removeMember(project._id, memberToRemove._id);
      if (response.data.success) {
        onMemberChange(response.data.data);
        toast.success('Member removed successfully');
      }
    } catch (error) {
      toast.error('Failed to remove member');
      console.error('Error removing member:', error);
    } finally {
      setIsRemoving(false);
      setMemberToRemove(null);
    }
  };

  return (
    <div className="project-members">
      {/* Header */}
      <div className="members-header">
        <div className="members-count">
          <Users size={18} />
          <span>{members.length + (manager ? 1 : 0)} Team Members</span>
        </div>
        {canManageMembers && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAddModal(true)}
            leftIcon={<Plus size={16} />}
          >
            Add Member
          </Button>
        )}
      </div>

      {/* Members Grid */}
      <div className="members-grid">
        {/* Manager Card */}
        {manager && (
          <MemberCard
            member={manager}
            isManager={true}
            canRemove={false}
            onRemove={() => {}}
          />
        )}

        {/* Team Members */}
        {members.map((member) => (
          <MemberCard
            key={member._id}
            member={member}
            isManager={false}
            canRemove={canManageMembers}
            onRemove={() => setMemberToRemove(member)}
          />
        ))}

        {/* Empty State */}
        {members.length === 0 && !manager && (
          <div className="empty-members">
            <Users size={48} className="empty-icon" />
            <h3>No team members</h3>
            <p>Add team members to collaborate on this project.</p>
          </div>
        )}
      </div>

      {/* Add Member Modal */}
      <AddMemberModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAdd={handleAddMember}
        existingMemberIds={memberIds}
        managerId={managerId}
      />

      {/* Remove Confirmation */}
      <ConfirmDialog
        isOpen={!!memberToRemove}
        onClose={() => setMemberToRemove(null)}
        onConfirm={handleRemoveMember}
        title="Remove Team Member"
        message={`Are you sure you want to remove ${memberToRemove?.name} from this project?`}
        confirmText="Remove"
        variant="danger"
        isLoading={isRemoving}
      />
    </div>
  );
};

export default ProjectMembers;
