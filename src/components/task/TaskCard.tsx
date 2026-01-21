/**
 * TaskCard Component
 *
 * Displays task information in a card format for Kanban board:
 * - Title, project name, description preview
 * - Progress bar, assignee avatar
 * - Due date with overdue indicator
 * - Priority badge, file/comment counts
 *
 * @validates Requirements 6.5, 6.13, 6.14
 */

import React from 'react';
import { Calendar, Paperclip } from 'lucide-react';
import { PriorityBadge } from '@/components/common';
import type { Task, Project, User } from '@/types/api.types';
import { format, isPast, isWithinInterval, addDays } from 'date-fns';

// ============ Types ============

export interface TaskCardProps {
  task: Task;
  onClick?: () => void;
  isDragging?: boolean;
  dragHandleProps?: React.HTMLAttributes<HTMLDivElement>;
}

// ============ Helper Functions ============

const getProjectName = (project?: string | Project | null): string => {
  if (!project) return '';
  if (typeof project === 'string') return '';
  if (typeof project === 'object' && 'name' in project) return project.name;
  return '';
};

const getAssigneeName = (assignee?: string | User | null): string => {
  if (!assignee) return '';
  if (typeof assignee === 'string') return '';
  if (typeof assignee === 'object' && 'name' in assignee) return assignee.name;
  return '';
};

const getAssigneeAvatar = (assignee?: string | User | null): string | undefined => {
  if (!assignee) return undefined;
  if (typeof assignee === 'string') return undefined;
  if (typeof assignee === 'object' && 'avatar' in assignee) return assignee.avatar;
  return undefined;
};

const getInitials = (name: string): string => {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);
};

const getDueDateStatus = (dueDate?: string, status?: string): 'overdue' | 'due-soon' | 'normal' => {
  if (!dueDate || status === 'completed') return 'normal';
  
  const due = new Date(dueDate);
  const now = new Date();
  
  if (isPast(due) && due.toDateString() !== now.toDateString()) {
    return 'overdue';
  }
  
  // Due within 3 days
  if (isWithinInterval(due, { start: now, end: addDays(now, 3) })) {
    return 'due-soon';
  }
  
  return 'normal';
};

// ============ Component ============

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onClick,
  isDragging = false,
  dragHandleProps,
}) => {
  const projectName = getProjectName(task.project);
  const assigneeName = getAssigneeName(task.assignedTo);
  const assigneeAvatar = getAssigneeAvatar(task.assignedTo);
  const dueDateStatus = getDueDateStatus(task.dueDate, task.status);
  const isOverdue = dueDateStatus === 'overdue';

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClick?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick?.();
    }
  };

  return (
    <div
      className={`task-card ${isDragging ? 'dragging' : ''} ${isOverdue ? 'overdue' : ''}`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`Task: ${task.title}`}
      {...dragHandleProps}
    >
      {/* Header */}
      <div className="task-card-header">
        <h4 className="task-card-title">{task.title}</h4>
        <PriorityBadge priority={task.priority} size="sm" />
      </div>

      {/* Project Name */}
      {projectName && (
        <div className="task-card-project">{projectName}</div>
      )}

      {/* Description Preview */}
      {task.description && (
        <p className="task-card-description">{task.description}</p>
      )}

      {/* Progress Bar (Checklist Progress) */}
      {task.checklist && task.checklist.length > 0 && (
        <div className="task-card-progress">
          <div className="progress-header">
            <span className="progress-label">Subtasks</span>
            <span className="progress-value">
              {task.checklist.filter((c) => c.completed).length}/{task.checklist.length}
            </span>
          </div>
          <div className="progress-bar-container">
            <div
              className="progress-bar-fill"
              style={{ width: `${task.checklistProgress || 0}%` }}
            />
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="task-card-footer">
        <div className="task-card-meta">
          {/* Due Date */}
          {task.dueDate && (
            <div className={`task-card-due ${dueDateStatus}`}>
              <Calendar size={12} />
              <span>{format(new Date(task.dueDate), 'MMM d')}</span>
            </div>
          )}

          {/* File & Comment Counts */}
          <div className="task-card-counts">
            {task.files && task.files.length > 0 && (
              <span className="count-item">
                <Paperclip size={12} />
                {task.files.length}
              </span>
            )}
          </div>
        </div>

        {/* Assignee Avatar */}
        {assigneeName && (
          <div className="task-card-assignee" title={assigneeName}>
            {assigneeAvatar ? (
              <img
                src={assigneeAvatar}
                alt={assigneeName}
                className="assignee-img"
              />
            ) : (
              <div className="assignee-avatar">
                {getInitials(assigneeName)}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskCard;
