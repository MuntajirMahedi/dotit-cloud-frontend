/**
 * TaskDetailPanel Component
 *
 * Full task information display with:
 * - Full task information display
 * - Subtasks checklist
 * - Timer controls
 * - File attachments
 * - Review actions (for managers)
 *
 * @validates Requirements 6.7-6.12
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Edit2, Trash2, Calendar, User, FolderOpen, FileText } from 'lucide-react';
import {
  Modal,
  StatusBadge,
  PriorityBadge,
  ConfirmDialog,
  useToast,
  PermissionButton,
} from '@/components/common';
import { SubTaskList } from './SubTaskList';
import { TaskTimer } from './TaskTimer';
import { TaskReviewPanel } from './TaskReviewPanel';
import { TaskForm } from './TaskForm';
import { taskApi } from '@/api/task.api';
import type { Task, Project, User as UserType } from '@/types/api.types';
import { format } from 'date-fns';

// ============ Types ============

export interface TaskDetailPanelProps {
  taskId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (task: Task) => void;
  onDelete: (taskId: string) => void;
}

// ============ Helper Functions ============

const getProjectName = (project?: string | Project | null): string => {
  if (!project) return 'Unknown Project';
  if (typeof project === 'string') return 'Unknown Project';
  if (typeof project === 'object' && 'name' in project) return project.name;
  return 'Unknown Project';
};

const getAssigneeName = (assignee?: string | UserType | null): string => {
  if (!assignee) return 'Unassigned';
  if (typeof assignee === 'string') return 'Unknown';
  if (typeof assignee === 'object' && 'name' in assignee) return assignee.name;
  return 'Unknown';
};

const getCreatorName = (creator?: string | UserType | null): string => {
  if (!creator) return 'Unknown';
  if (typeof creator === 'string') return 'Unknown';
  if (typeof creator === 'object' && 'name' in creator) return creator.name;
  return 'Unknown';
};

// ============ Component ============

export const TaskDetailPanel: React.FC<TaskDetailPanelProps> = ({
  taskId,
  isOpen,
  onClose,
  onUpdate,
  onDelete,
}) => {
  const toast = useToast();
  
  const [task, setTask] = useState<Task | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  /**
   * Fetch task details
   */
  const fetchTask = useCallback(async () => {
    if (!taskId) return;

    try {
      setIsLoading(true);
      const response = await taskApi.getTask(taskId);
      
      if (response.data.success) {
        setTask(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching task:', error);
    } finally {
      setIsLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    if (isOpen && taskId) {
      fetchTask();
    } else {
      setTask(null);
    }
  }, [isOpen, taskId, fetchTask]);

  /**
   * Handle task update from child components
   */
  const handleTaskUpdate = (updatedTask: Task) => {
    setTask(updatedTask);
    onUpdate(updatedTask);
  };

  /**
   * Handle task edit success
   */
  const handleEditSuccess = (updatedTask: Task) => {
    setTask(updatedTask);
    setShowEditModal(false);
    onUpdate(updatedTask);
    toast.success('Task updated successfully');
  };

  /**
   * Handle task delete
   */
  const handleDelete = async () => {
    if (!task) return;

    try {
      setIsDeleting(true);
      await taskApi.deleteTask(task._id);
      
      setShowDeleteConfirm(false);
      onDelete(task._id);
      onClose();
      toast.success('Task deleted successfully');
    } catch (error) {
      toast.error('Failed to delete task');
      console.error('Error deleting task:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title=""
        size="lg"
        className="task-detail-modal"
      >
        {isLoading ? (
          <div className="task-detail-loading">
            <div className="skeleton-line" style={{ width: '60%', height: 24 }} />
            <div className="skeleton-line" style={{ width: '40%', height: 16, marginTop: 8 }} />
            <div className="skeleton-line" style={{ width: '100%', height: 100, marginTop: 24 }} />
          </div>
        ) : task ? (
          <div className="task-detail-panel">
            {/* Header */}
            <div className="task-detail-header">
              <div className="task-title-section">
                <h2 className="task-title">{task.title}</h2>
                <div className="task-badges">
                  <StatusBadge status={task.status} type="task" />
                  <PriorityBadge priority={task.priority} />
                </div>
              </div>
              <div className="header-actions">
                <PermissionButton
                  permission="task.update"
                  onClick={() => setShowEditModal(true)}
                  variant="ghost"
                  size="sm"
                  aria-label="Edit task"
                  fallback="hide"
                >
                  <Edit2 size={16} />
                </PermissionButton>
                <PermissionButton
                  permission="task.delete"
                  onClick={() => setShowDeleteConfirm(true)}
                  variant="ghost"
                  size="sm"
                  aria-label="Delete task"
                  fallback="hide"
                >
                  <Trash2 size={16} />
                </PermissionButton>
              </div>
            </div>

            {/* Content */}
            <div className="task-detail-content">
              {/* Description */}
              {task.description && (
                <div className="task-detail-section">
                  <h3 className="section-title">Description</h3>
                  <p className="task-description">{task.description}</p>
                </div>
              )}

              {/* Meta Information */}
              <div className="task-detail-section">
                <h3 className="section-title">Details</h3>
                <div className="task-meta-grid">
                  <div className="task-meta-item">
                    <div className="meta-label">Project</div>
                    <div className="meta-value">
                      <FolderOpen size={14} />
                      {getProjectName(task.project)}
                    </div>
                  </div>
                  <div className="task-meta-item">
                    <div className="meta-label">Assignee</div>
                    <div className="meta-value">
                      <User size={14} />
                      {getAssigneeName(task.assignedTo)}
                    </div>
                  </div>
                  <div className="task-meta-item">
                    <div className="meta-label">Due Date</div>
                    <div className="meta-value">
                      <Calendar size={14} />
                      {task.dueDate
                        ? format(new Date(task.dueDate), 'MMM d, yyyy')
                        : 'No due date'}
                    </div>
                  </div>
                  <div className="task-meta-item">
                    <div className="meta-label">Created By</div>
                    <div className="meta-value">
                      <User size={14} />
                      {getCreatorName(task.createdBy)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Subtasks */}
              <div className="task-detail-section">
                <h3 className="section-title">Subtasks</h3>
                <SubTaskList
                  taskId={task._id}
                  subtasks={task.checklist || []}
                  onUpdate={handleTaskUpdate}
                />
              </div>

              {/* Timer */}
              <div className="task-detail-section">
                <h3 className="section-title">Time Tracking</h3>
                <TaskTimer
                  taskId={task._id}
                  timers={task.timers || []}
                  onUpdate={handleTaskUpdate}
                />
              </div>

              {/* Files */}
              {task.files && task.files.length > 0 && (
                <div className="task-detail-section">
                  <h3 className="section-title">Attachments</h3>
                  <div className="task-files">
                    <div className="files-grid">
                      {task.files.map((fileId, index) => (
                        <div key={fileId || index} className="file-item">
                          <FileText size={24} className="file-icon" />
                          <span className="file-name">File {index + 1}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Review Panel */}
              <div className="task-detail-section">
                <h3 className="section-title">Review</h3>
                <TaskReviewPanel task={task} onUpdate={handleTaskUpdate} />
              </div>
            </div>
          </div>
        ) : (
          <div className="task-detail-empty">
            <p>Task not found</p>
          </div>
        )}
      </Modal>

      {/* Edit Task Modal */}
      {task && (
        <TaskForm
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          onSuccess={handleEditSuccess}
          task={task}
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete Task"
        message={`Are you sure you want to delete "${task?.title}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
        isLoading={isDeleting}
      />
    </>
  );
};

export default TaskDetailPanel;
