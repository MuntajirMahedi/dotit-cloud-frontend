/**
 * ProjectForm Component
 *
 * Modal form for creating/editing projects with:
 * - All project fields with validation
 * - Member selector with avatars
 * - Client selector dropdown
 * - Date pickers for start/end
 *
 * @validates Requirements 5.6, 5.7
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Plus, Calendar, User, Users } from 'lucide-react';
import { Modal, Button, useToast } from '@/components/common';
import { getAvatarImageUrl, getInitials } from '@/utils/avatar';
import { projectApi, type CreateProjectRequest, type UpdateProjectRequest } from '@/api/project.api';
import { userApi } from '@/api/user.api';
import type { Project, ProjectStatus, User as UserType } from '@/types/api.types';

// ============ Validation Schema ============

const projectSchema = z.object({
  name: z.string().min(1, 'Project name is required').max(100, 'Name too long'),
  description: z.string().max(500, 'Description too long').optional(),
  status: z.enum(['open', 'in_progress', 'completed', 'on_hold', 'archived']),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  manager: z.string().min(1, 'Manager is required'),
  members: z.array(z.string()),
  client: z.string().optional(),
}).refine(
  (data) => {
    // Validate that start date is before end date
    if (data.startDate && data.endDate) {
      return new Date(data.startDate) <= new Date(data.endDate);
    }
    return true;
  },
  {
    message: 'Start date must be before end date',
    path: ['endDate'],
  }
);

type ProjectFormData = z.infer<typeof projectSchema>;

// ============ Types ============

export interface ProjectFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (project: Project) => void;
  project?: Project; // For edit mode
}

// ============ Status Options ============

const STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'archived', label: 'Archived' },
];

// ============ Member Selector Component ============

interface MemberSelectorProps {
  selectedMembers: string[];
  availableUsers: UserType[];
  onChange: (members: string[]) => void;
  excludeUserId?: string; // Exclude manager from members
}

const MemberSelector: React.FC<MemberSelectorProps> = ({
  selectedMembers,
  availableUsers,
  onChange,
  excludeUserId,
}) => {
  const [showDropdown, setShowDropdown] = useState(false);

  const filteredUsers = availableUsers.filter(
    (user) => user._id !== excludeUserId && !selectedMembers.includes(user._id)
  );

  const selectedUsers = availableUsers.filter((user) =>
    selectedMembers.includes(user._id)
  );

  const handleAddMember = (userId: string) => {
    onChange([...selectedMembers, userId]);
    setShowDropdown(false);
  };

  const handleRemoveMember = (userId: string) => {
    onChange(selectedMembers.filter((id) => id !== userId));
  };

  return (
    <div className="member-selector">
      {/* Selected Members */}
      <div className="selected-members">
        {selectedUsers.map((user) => (
          <div key={user._id} className="member-chip">
            {user.avatar ? (
              <img src={getAvatarImageUrl(user.avatar)} alt={user.name} className="member-avatar" />
            ) : (
              <span className="member-avatar-initials">{getInitials(user.name)}</span>
            )}
            <span className="member-name">{user.name}</span>
            <button
              type="button"
              className="member-remove"
              onClick={() => handleRemoveMember(user._id)}
              aria-label={`Remove ${user.name}`}
            >
              <X size={14} />
            </button>
          </div>
        ))}

        {/* Add Member Button */}
        <div className="add-member-wrapper">
          <button
            type="button"
            className="add-member-btn"
            onClick={() => setShowDropdown(!showDropdown)}
            disabled={filteredUsers.length === 0}
          >
            <Plus size={16} />
            <span>Add Member</span>
          </button>

          {/* Dropdown */}
          {showDropdown && filteredUsers.length > 0 && (
            <div className="member-dropdown">
              {filteredUsers.map((user) => (
                <button
                  key={user._id}
                  type="button"
                  className="member-dropdown-item"
                  onClick={() => handleAddMember(user._id)}
                >
                  {user.avatar ? (
                    <img src={getAvatarImageUrl(user.avatar)} alt={user.name} className="member-avatar" />
                  ) : (
                    <span className="member-avatar-initials">
                      {getInitials(user.name)}
                    </span>
                  )}
                  <span>{user.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============ Main Component ============

export const ProjectForm: React.FC<ProjectFormProps> = ({
  isOpen,
  onClose,
  onSuccess,
  project,
}) => {
  const toast = useToast();
  const isEditMode = !!project;

  const [users, setUsers] = useState<UserType[]>([]);
  const [clients, setClients] = useState<UserType[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    formState: { errors },
  } = useForm<ProjectFormData>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: project?.name || '',
      description: project?.description || '',
      status: project?.status || 'open',
      startDate: project?.startDate?.split('T')[0] || '',
      endDate: project?.endDate?.split('T')[0] || '',
      manager: typeof project?.manager === 'string' ? project.manager : project?.manager?._id || '',
      members: project?.members.map((m) => (typeof m === 'string' ? m : m._id)) || [],
      client: typeof project?.client === 'string' ? project.client : project?.client?._id || '',
    },
  });

  const selectedManager = watch('manager');

  /**
   * Fetch users for manager and member selection
   */
  const fetchUsers = useCallback(async () => {
    try {
      setIsLoadingUsers(true);
      const response = await userApi.getUsers({ isActive: true, limit: 100 });
      if (response.data.success) {
        setUsers(response.data.data);
        // Filter clients (users with client role or specific flag)
        // For now, we'll use all users as potential clients
        setClients(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setIsLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchUsers();
    }
  }, [isOpen, fetchUsers]);

  /**
   * Reset form when project changes
   */
  useEffect(() => {
    if (project) {
      reset({
        name: project.name,
        description: project.description || '',
        status: project.status,
        startDate: project.startDate?.split('T')[0] || '',
        endDate: project.endDate?.split('T')[0] || '',
        manager: typeof project.manager === 'string' ? project.manager : project.manager._id,
        members: project.members.map((m) => (typeof m === 'string' ? m : m._id)),
        client: typeof project.client === 'string' ? project.client : project.client?._id || '',
      });
    }
  }, [project, reset]);

  /**
   * Handle form submission
   */
  const onSubmit = async (data: ProjectFormData) => {
    try {
      setIsSubmitting(true);

      const payload: CreateProjectRequest | UpdateProjectRequest = {
        name: data.name,
        description: data.description || undefined,
        status: data.status,
        startDate: data.startDate || undefined,
        endDate: data.endDate || undefined,
        manager: data.manager,
        members: data.members,
        client: data.client || undefined,
      };

      let response;
      if (isEditMode && project) {
        response = await projectApi.updateProject(project._id, payload);
      } else {
        response = await projectApi.createProject(payload as CreateProjectRequest);
      }

      if (response.data.success) {
        onSuccess(response.data.data);
        reset();
      }
    } catch (error) {
      toast.error(isEditMode ? 'Failed to update project' : 'Failed to create project');
      console.error('Error saving project:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Handle modal close
   */
  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isEditMode ? 'Edit Project' : 'Create New Project'}
      size="lg"
      footer={
        <div className="modal-footer-actions">
          <Button variant="ghost" onClick={handleClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit(onSubmit)}
            isLoading={isSubmitting}
            loadingText={isEditMode ? 'Saving...' : 'Creating...'}
          >
            {isEditMode ? 'Save Changes' : 'Create Project'}
          </Button>
        </div>
      }
    >
      <form className="project-form" onSubmit={handleSubmit(onSubmit)}>
        {/* Project Name */}
        <div className="form-group">
          <label htmlFor="name" className="form-label required">
            Project Name
          </label>
          <input
            id="name"
            type="text"
            className={`form-input ${errors.name ? 'error' : ''}`}
            placeholder="Enter project name"
            {...register('name')}
          />
          {errors.name && (
            <span className="form-error">{errors.name.message}</span>
          )}
        </div>

        {/* Description */}
        <div className="form-group">
          <label htmlFor="description" className="form-label">
            Description
          </label>
          <textarea
            id="description"
            className={`form-textarea ${errors.description ? 'error' : ''}`}
            placeholder="Enter project description"
            rows={3}
            {...register('description')}
          />
          {errors.description && (
            <span className="form-error">{errors.description.message}</span>
          )}
        </div>

        {/* Status */}
        <div className="form-group">
          <label htmlFor="status" className="form-label required">
            Status
          </label>
          <select
            id="status"
            className={`form-select ${errors.status ? 'error' : ''}`}
            {...register('status')}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {errors.status && (
            <span className="form-error">{errors.status.message}</span>
          )}
        </div>

        {/* Date Range */}
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="startDate" className="form-label">
              <Calendar size={14} />
              Start Date
            </label>
            <input
              id="startDate"
              type="date"
              className={`form-input ${errors.startDate ? 'error' : ''}`}
              {...register('startDate')}
            />
            {errors.startDate && (
              <span className="form-error">{errors.startDate.message}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="endDate" className="form-label">
              <Calendar size={14} />
              End Date
            </label>
            <input
              id="endDate"
              type="date"
              className={`form-input ${errors.endDate ? 'error' : ''}`}
              {...register('endDate')}
            />
            {errors.endDate && (
              <span className="form-error">{errors.endDate.message}</span>
            )}
          </div>
        </div>

        {/* Manager */}
        <div className="form-group">
          <label htmlFor="manager" className="form-label required">
            <User size={14} />
            Project Manager
          </label>
          <select
            id="manager"
            className={`form-select ${errors.manager ? 'error' : ''}`}
            disabled={isLoadingUsers}
            {...register('manager')}
          >
            <option value="">Select a manager</option>
            {users.map((user) => (
              <option key={user._id} value={user._id}>
                {user.name}
              </option>
            ))}
          </select>
          {errors.manager && (
            <span className="form-error">{errors.manager.message}</span>
          )}
        </div>

        {/* Team Members */}
        <div className="form-group">
          <label className="form-label">
            <Users size={14} />
            Team Members
          </label>
          <Controller
            name="members"
            control={control}
            render={({ field }) => (
              <MemberSelector
                selectedMembers={field.value}
                availableUsers={users}
                onChange={field.onChange}
                excludeUserId={selectedManager}
              />
            )}
          />
        </div>

        {/* Client */}
        <div className="form-group">
          <label htmlFor="client" className="form-label">
            <User size={14} />
            Client
          </label>
          <select
            id="client"
            className={`form-select ${errors.client ? 'error' : ''}`}
            disabled={isLoadingUsers}
            {...register('client')}
          >
            <option value="">No client assigned</option>
            {clients.map((client) => (
              <option key={client._id} value={client._id}>
                {client.name}
              </option>
            ))}
          </select>
          {errors.client && (
            <span className="form-error">{errors.client.message}</span>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default ProjectForm;
