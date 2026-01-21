/**
 * UserDetailPage
 *
 * User detail page with:
 * - User information
 * - Assigned tasks list
 * - Managed projects list
 *
 * @validates Requirements 9.8
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Phone,
  Calendar,
  Shield,
  Crown,
  CheckSquare,
  FolderKanban,
  Trash2,
} from 'lucide-react';
import {
  Button,
  useToast,
  PermissionButton,
  ConfirmDialog,
  StatusBadge,
  Breadcrumb,
} from '@/components/common';
import { SkeletonCard } from '@/components/common/Skeleton';
import { RoleChangeModal } from '@/components/user';
import { getAvatarImageUrl, getInitials } from '@/utils/avatar';
import { userApi } from '@/api/user.api';
import { taskApi } from '@/api/task.api';
import { projectApi } from '@/api/project.api';
import { roleApi } from '@/api/role.api';
import type { User, Task, Project, Role } from '@/types/api.types';
import { format } from 'date-fns';
import '@/styles/user-detail.scss';

// ============ Component ============

export const UserDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  // State
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal state
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showRemoveDialog, setShowRemoveDialog] = useState(false);
  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  /**
   * Fetch user data
   */
  const fetchUser = useCallback(async () => {
    if (!id) return;

    try {
      setIsLoading(true);
      const [userRes, rolesRes] = await Promise.all([
        userApi.getUser(id),
        roleApi.getRoles(),
      ]);

      if (userRes.data.success) {
        const userData = userRes.data.data;
        setUser(userData);

        // Find user's role
        const membership = userData.workspaces?.[0];
        if (membership && rolesRes.data.success) {
          const roleId =
            typeof membership.role === 'string'
              ? membership.role
              : membership.role?._id;
          const userRole = rolesRes.data.data.find((r) => r._id === roleId);
          setRole(userRole || null);
        }

        // Fetch user's tasks and projects
        const [tasksRes, projectsRes] = await Promise.all([
          taskApi.getTasks({ assignedTo: id, limit: 10 }),
          projectApi.getProjects({ manager: id, limit: 10 }),
        ]);

        if (tasksRes.data.success) {
          setTasks(tasksRes.data.data);
        }
        if (projectsRes.data.success) {
          setProjects(projectsRes.data.data);
        }
      }
    } catch (error) {
      console.error('Error fetching user:', error);
      navigate('/team');
    } finally {
      setIsLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  /**
   * Handle role changed
   */
  const handleRoleChanged = (updatedUser: User) => {
    setUser(updatedUser);
    setShowRoleModal(false);
    fetchUser(); // Refresh to get updated role
  };

  /**
   * Handle status toggle
   */
  const handleStatusToggle = async () => {
    if (!user) return;

    try {
      setIsToggling(true);
      const response = await userApi.toggleStatus(user._id);

      if (response.data.success) {
        const newStatus = !user.isActive;
        toast.success(
          `${user.name} has been ${newStatus ? 'activated' : 'deactivated'}`
        );
        setUser({ ...user, isActive: newStatus });
      }
    } catch (error) {
      toast.error('Failed to update user status');
      console.error('Error toggling status:', error);
    } finally {
      setIsToggling(false);
      setShowStatusDialog(false);
    }
  };

  /**
   * Handle user removal
   */
  const handleRemoveUser = async () => {
    if (!user) return;

    try {
      setIsRemoving(true);
      await userApi.removeUser(user._id);
      toast.success(`${user.name} has been removed from the workspace`);
      navigate('/team');
    } catch (error) {
      toast.error('Failed to remove user');
      console.error('Error removing user:', error);
    } finally {
      setIsRemoving(false);
      setShowRemoveDialog(false);
    }
  };

  /**
   * Navigate to task
   */
  const handleTaskClick = (task: Task) => {
    navigate(`/tasks/${task._id}`);
  };

  /**
   * Navigate to project
   */
  const handleProjectClick = (project: Project) => {
    navigate(`/projects/${project._id}`);
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="user-detail-page">
        <div className="page-header">
          <SkeletonCard />
        </div>
      </div>
    );
  }

  // Not found
  if (!user) {
    return (
      <div className="user-detail-page">
        <div className="not-found">
          <h2>User not found</h2>
          <Button onClick={() => navigate('/team')}>Back to Team</Button>
        </div>
      </div>
    );
  }

  const isOwner = role?.isOwner ?? false;

  return (
    <div className="user-detail-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Team', path: 'team' },
        { label: user.name }
      ]} />

      {/* Page Header */}
      <div className="page-header">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/team')}
          leftIcon={<ArrowLeft size={16} />}
        >
          Back to Team
        </Button>
      </div>

      {/* User Header */}
      <div className="user-detail-header">
        <div className="user-detail-avatar">
          {user.avatar ? (
            <img
              src={getAvatarImageUrl(user.avatar)}
              alt={user.name}
              className="user-detail-avatar-img"
            />
          ) : (
            <div className="user-detail-avatar-placeholder">
              {getInitials(user.name)}
            </div>
          )}
        </div>

        <div className="user-detail-info">
          <h1 className="user-detail-name">
            {user.name}
            {isOwner && (
              <span className="role-badge owner">
                <Crown size={14} />
                Owner
              </span>
            )}
            {role && !isOwner && (
              <span className="role-badge">
                <Shield size={14} />
                {role.name}
              </span>
            )}
            <span
              className={`status-badge-user ${user.isActive ? 'active' : 'inactive'}`}
            >
              {user.isActive ? 'Active' : 'Inactive'}
            </span>
          </h1>

          <p className="user-detail-email">{user.email}</p>

          <div className="user-detail-meta">
            {user.phone && (
              <div className="user-detail-meta-item">
                <Phone size={16} />
                <span>{user.phone}</span>
              </div>
            )}
            {user.createdAt && (
              <div className="user-detail-meta-item">
                <Calendar size={16} />
                <span>Joined {format(new Date(user.createdAt), 'MMMM d, yyyy')}</span>
              </div>
            )}
          </div>
        </div>

        {!isOwner && (
          <div className="user-detail-actions">
            <PermissionButton
              permission="user.role.change"
              variant="outline"
              size="sm"
              onClick={() => setShowRoleModal(true)}
              leftIcon={<Shield size={16} />}
            >
              Change Role
            </PermissionButton>
            <PermissionButton
              permission="user.status.toggle"
              variant="outline"
              size="sm"
              onClick={() => setShowStatusDialog(true)}
            >
              {user.isActive ? 'Deactivate' : 'Activate'}
            </PermissionButton>
            <PermissionButton
              permission="user.remove"
              variant="danger"
              size="sm"
              onClick={() => setShowRemoveDialog(true)}
              leftIcon={<Trash2 size={16} />}
            >
              Remove
            </PermissionButton>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="user-detail-content">
        {/* Assigned Tasks */}
        <div className="user-detail-section">
          <h2 className="user-detail-section-title">
            <CheckSquare size={20} />
            Assigned Tasks
          </h2>
          {tasks.length === 0 ? (
            <p className="text-muted">No tasks assigned to this user.</p>
          ) : (
            <div className="user-detail-list">
              {tasks.map((task) => (
                <div
                  key={task._id}
                  className="user-detail-item"
                  onClick={() => handleTaskClick(task)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      handleTaskClick(task);
                    }
                  }}
                >
                  <CheckSquare size={18} className="text-muted" />
                  <div className="user-detail-item-info">
                    <div className="user-detail-item-title">{task.title}</div>
                    <div className="user-detail-item-meta">
                      {task.dueDate && (
                        <span>
                          Due {format(new Date(task.dueDate), 'MMM d, yyyy')}
                        </span>
                      )}
                    </div>
                  </div>
                  <StatusBadge status={task.status} type="task" size="sm" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Managed Projects */}
        <div className="user-detail-section">
          <h2 className="user-detail-section-title">
            <FolderKanban size={20} />
            Managed Projects
          </h2>
          {projects.length === 0 ? (
            <p className="text-muted">No projects managed by this user.</p>
          ) : (
            <div className="user-detail-list">
              {projects.map((project) => (
                <div
                  key={project._id}
                  className="user-detail-item"
                  onClick={() => handleProjectClick(project)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      handleProjectClick(project);
                    }
                  }}
                >
                  <FolderKanban size={18} className="text-muted" />
                  <div className="user-detail-item-info">
                    <div className="user-detail-item-title">{project.name}</div>
                    <div className="user-detail-item-meta">
                      {project.members.length} members • {project.progress}%
                      complete
                    </div>
                  </div>
                  <StatusBadge status={project.status} type="project" size="sm" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Role Change Modal */}
      <RoleChangeModal
        isOpen={showRoleModal}
        onClose={() => setShowRoleModal(false)}
        user={user}
        currentRole={role}
        onSuccess={handleRoleChanged}
      />

      {/* Status Toggle Confirmation */}
      <ConfirmDialog
        isOpen={showStatusDialog}
        onClose={() => setShowStatusDialog(false)}
        onConfirm={handleStatusToggle}
        title={user.isActive ? 'Deactivate User' : 'Activate User'}
        message={
          user.isActive ? (
            <>
              Are you sure you want to deactivate <strong>{user.name}</strong>?
              They will no longer be able to access the workspace.
            </>
          ) : (
            <>
              Are you sure you want to activate <strong>{user.name}</strong>?
              They will regain access to the workspace.
            </>
          )
        }
        variant={user.isActive ? 'warning' : 'info'}
        confirmText={user.isActive ? 'Deactivate' : 'Activate'}
        isLoading={isToggling}
      />

      {/* Remove User Confirmation */}
      <ConfirmDialog
        isOpen={showRemoveDialog}
        onClose={() => setShowRemoveDialog(false)}
        onConfirm={handleRemoveUser}
        title="Remove Team Member"
        message={
          <>
            Are you sure you want to remove <strong>{user.name}</strong> from
            the workspace? This action cannot be undone.
          </>
        }
        variant="danger"
        confirmText="Remove"
        isLoading={isRemoving}
      />
    </div>
  );
};

export default UserDetailPage;
