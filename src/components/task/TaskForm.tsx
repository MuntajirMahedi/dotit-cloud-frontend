/**
 * TaskForm Component
 *
 * Modal form for creating/editing tasks with:
 * - All task fields with validation
 * - Project selector, assignee selector
 * - Priority and status dropdowns
 * - Due date picker
 *
 * @validates Requirements 6.6
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Calendar, User, FolderOpen, Flag, ListTodo } from 'lucide-react';
import { Modal, Button, useToast } from '@/components/common';
import { taskApi, type CreateTaskRequest, type UpdateTaskRequest } from '@/api/task.api';
import { projectApi } from '@/api/project.api';
import { userApi } from '@/api/user.api';
import type { Task, TaskStatus, TaskPriority, Project, User as UserType } from '@/types/api.types';

// ============ Validation Schema ============

const taskSchema = z.object({
  title: z.string().min(1, 'Task title is required').max(200, 'Title too long'),
  description: z.string().max(2000, 'Description too long').optional(),
  project: z.string().min(1, 'Project is required'),
  status: z.enum(['todo', 'in_progress', 'review', 'completed']),
  priority: z.enum(['low', 'medium', 'high']),
  assignedTo: z.string().optional(),
  dueDate: z.string().optional(),
});

type TaskFormData = z.infer<typeof taskSchema>;

// ============ Types ============

export interface TaskFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (task: Task) => void;
  task?: Task; // For edit mode
  defaultStatus?: TaskStatus; // For creating task in specific column
  defaultProject?: string; // For creating task in specific project
}

// ============ Options ============

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'review', label: 'In Review / On Hold' },
  { value: 'completed', label: 'Completed' },
];

const PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

// ============ Component ============

export const TaskForm: React.FC<TaskFormProps> = ({
  isOpen,
  onClose,
  onSuccess,
  task,
  defaultStatus = 'todo',
  defaultProject,
}) => {
  const toast = useToast();
  const isEditMode = !!task;

  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<UserType[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TaskFormData>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: task?.title || '',
      description: task?.description || '',
      project: typeof task?.project === 'string' ? task.project : task?.project?._id || defaultProject || '',
      status: task?.status || defaultStatus,
      priority: task?.priority || 'medium',
      assignedTo: typeof task?.assignedTo === 'string' ? task.assignedTo : task?.assignedTo?._id || '',
      dueDate: task?.dueDate?.split('T')[0] || '',
    },
  });

  /**
   * Fetch projects and users for selectors
   */
  const fetchData = useCallback(async () => {
    try {
      setIsLoadingData(true);
      const [projectsRes, usersRes] = await Promise.all([
        projectApi.getProjects({ limit: 100 }),
        userApi.getUsers({ isActive: true, limit: 100 }),
      ]);

      if (projectsRes.data.success) {
        setProjects(projectsRes.data.data);
      }
      if (usersRes.data.success) {
        setUsers(usersRes.data.data);
      }
    } catch (error) {
      console.error('Error fetching form data:', error);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen, fetchData]);

  /**
   * Reset form when task changes
   */
  useEffect(() => {
    if (task) {
      reset({
        title: task.title,
        description: task.description || '',
        project: typeof task.project === 'string' ? task.project : task.project._id,
        status: task.status,
        priority: task.priority,
        assignedTo: typeof task.assignedTo === 'string' ? task.assignedTo : task.assignedTo?._id || '',
        dueDate: task.dueDate?.split('T')[0] || '',
      });
    } else {
      reset({
        title: '',
        description: '',
        project: defaultProject || '',
        status: defaultStatus,
        priority: 'medium',
        assignedTo: '',
        dueDate: '',
      });
    }
  }, [task, defaultStatus, defaultProject, reset]);

  /**
   * Handle form submission
   */
  const onSubmit = async (data: TaskFormData) => {
    try {
      setIsSubmitting(true);

      const payload: CreateTaskRequest | UpdateTaskRequest = {
        title: data.title,
        description: data.description || undefined,
        project: data.project,
        status: data.status,
        priority: data.priority,
        assignedTo: data.assignedTo || undefined,
        dueDate: data.dueDate || undefined,
      };

      let response;
      if (isEditMode && task) {
        response = await taskApi.updateTask(task._id, payload);
      } else {
        response = await taskApi.createTask(payload as CreateTaskRequest);
      }

      if (response.data.success) {
        let finalTask = response.data.data;

        // Workaround: If created task status doesn't match requested status (Backend default issue),
        // explicitly update it.
        if (!isEditMode && payload.status && finalTask.status !== payload.status) {
             try {
                 const updateRes = await taskApi.updateStatus(finalTask._id, payload.status);
                 if (updateRes.data.success) {
                     finalTask = updateRes.data.data;
                 }
             } catch (err) {
                 console.error('Failed to apply initial status:', err);
                 // Continue with original task, toast will show success but user might see wrong status momentarily
             }
        }

        toast.success(isEditMode ? 'Task updated successfully' : 'Task created successfully');
        onSuccess(finalTask);
        reset();
      }
    } catch (error) {
      toast.error(isEditMode ? 'Failed to update task' : 'Failed to create task');
      console.error('Error saving task:', error);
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
      title={isEditMode ? 'Edit Task' : 'Create New Task'}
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
            {isEditMode ? 'Save Changes' : 'Create Task'}
          </Button>
        </div>
      }
    >
      <form className="task-form" onSubmit={handleSubmit(onSubmit)}>
        {/* Task Title */}
        <div className="form-group">
          <label htmlFor="title" className="form-label required">
            Task Title
          </label>
          <input
            id="title"
            type="text"
            className={`form-input ${errors.title ? 'error' : ''}`}
            placeholder="Enter task title"
            {...register('title')}
          />
          {errors.title && (
            <span className="form-error">{errors.title.message}</span>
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
            placeholder="Enter task description"
            rows={3}
            {...register('description')}
          />
          {errors.description && (
            <span className="form-error">{errors.description.message}</span>
          )}
        </div>

        {/* Project */}
        <div className="form-group">
          <label htmlFor="project" className="form-label required">
            <FolderOpen size={14} />
            Project
          </label>
          <select
            id="project"
            className={`form-select ${errors.project ? 'error' : ''}`}
            disabled={isLoadingData}
            {...register('project')}
          >
            <option value="">Select a project</option>
            {projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.name}
              </option>
            ))}
          </select>
          {errors.project && (
            <span className="form-error">{errors.project.message}</span>
          )}
        </div>

        {/* Status & Priority Row */}
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="status" className="form-label required">
              <ListTodo size={14} />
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

          <div className="form-group">
            <label htmlFor="priority" className="form-label required">
              <Flag size={14} />
              Priority
            </label>
            <select
              id="priority"
              className={`form-select ${errors.priority ? 'error' : ''}`}
              {...register('priority')}
            >
              {PRIORITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.priority && (
              <span className="form-error">{errors.priority.message}</span>
            )}
          </div>
        </div>

        {/* Assignee & Due Date Row */}
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="assignedTo" className="form-label">
              <User size={14} />
              Assignee
            </label>
            <select
              id="assignedTo"
              className={`form-select ${errors.assignedTo ? 'error' : ''}`}
              disabled={isLoadingData}
              {...register('assignedTo')}
            >
              <option value="">Unassigned</option>
              {users.map((user) => (
                <option key={user._id} value={user._id}>
                  {user.name}
                </option>
              ))}
            </select>
            {errors.assignedTo && (
              <span className="form-error">{errors.assignedTo.message}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="dueDate" className="form-label">
              <Calendar size={14} />
              Due Date
            </label>
            <input
              id="dueDate"
              type="date"
              className={`form-input ${errors.dueDate ? 'error' : ''}`}
              {...register('dueDate')}
            />
            {errors.dueDate && (
              <span className="form-error">{errors.dueDate.message}</span>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default TaskForm;
