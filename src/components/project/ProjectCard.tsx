/**
 * ProjectCard Component
 *
 * Card display for projects with:
 * - Name, status badge, progress ring
 * - Manager avatar, member count
 * - Deadline indicator
 *
 * @validates Requirements 5.2
 */

import React from 'react';
import { Calendar, Users, User } from 'lucide-react';
import { StatusBadge } from '@/components/common';
import type { Project, User as UserType } from '@/types/api.types';
import { format, isPast, differenceInDays } from 'date-fns';

// ============ Types ============

export interface ProjectCardProps {
  project: Project;
  onClick?: () => void;
  className?: string;
}

// ============ Progress Ring Component ============

interface ProgressRingProps {
  progress: number;
  size?: number;
  strokeWidth?: number;
}

const ProgressRing: React.FC<ProgressRingProps> = ({
  progress,
  size = 48,
  strokeWidth = 4,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;

  // Determine color based on progress
  const getProgressColor = () => {
    if (progress >= 75) return 'var(--color-success)';
    if (progress >= 50) return 'var(--color-primary)';
    if (progress >= 25) return 'var(--color-warning)';
    return 'var(--color-danger)';
  };

  return (
    <div className="progress-ring-container">
      <svg
        width={size}
        height={size}
        className="progress-ring"
        aria-label={`Progress: ${progress}%`}
      >
        {/* Background circle */}
        <circle
          className="progress-ring-bg"
          stroke="var(--color-border)"
          strokeWidth={strokeWidth}
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        {/* Progress circle */}
        <circle
          className="progress-ring-progress"
          stroke={getProgressColor()}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
          style={{
            strokeDasharray: circumference,
            strokeDashoffset: offset,
            transform: 'rotate(-90deg)',
            transformOrigin: '50% 50%',
          }}
        />
      </svg>
      <span className="progress-ring-text">{progress}%</span>
    </div>
  );
};

// ============ Avatar Component ============

interface AvatarProps {
  user: string | UserType;
  size?: 'sm' | 'md';
}

const Avatar: React.FC<AvatarProps> = ({ user, size = 'md' }) => {
  const userData = typeof user === 'string' ? null : user;
  const name = userData?.name || 'Unknown';
  const avatar = userData?.avatar;
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);

  const sizeClass = size === 'sm' ? 'avatar-sm' : 'avatar-md';

  if (avatar) {
    return (
      <img
        src={avatar}
        alt={name}
        className={`avatar ${sizeClass}`}
        title={name}
      />
    );
  }

  return (
    <div className={`avatar avatar-initials ${sizeClass}`} title={name}>
      {initials}
    </div>
  );
};

// ============ Deadline Indicator Component ============

interface DeadlineIndicatorProps {
  endDate?: string;
  status: string;
}

const DeadlineIndicator: React.FC<DeadlineIndicatorProps> = ({ endDate, status }) => {
  if (!endDate) {
    return (
      <span className="deadline-indicator deadline-none">
        <Calendar size={14} />
        <span>No deadline</span>
      </span>
    );
  }

  const deadline = new Date(endDate);
  const isCompleted = status === 'completed';
  const isOverdue = isPast(deadline) && !isCompleted;
  const daysRemaining = differenceInDays(deadline, new Date());

  let className = 'deadline-indicator';
  let label = format(deadline, 'MMM d, yyyy');

  if (isCompleted) {
    className += ' deadline-completed';
  } else if (isOverdue) {
    className += ' deadline-overdue';
    label = `Overdue by ${Math.abs(daysRemaining)} days`;
  } else if (daysRemaining <= 7) {
    className += ' deadline-soon';
    label = daysRemaining === 0 ? 'Due today' : `${daysRemaining} days left`;
  }

  return (
    <span className={className}>
      <Calendar size={14} />
      <span>{label}</span>
    </span>
  );
};

// ============ Main Component ============

export const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  onClick,
  className = '',
}) => {
  const manager = typeof project.manager === 'string' ? null : project.manager;
  const memberCount = project.members.length;

  return (
    <div
      className={`project-card ${onClick ? 'clickable' : ''} ${className}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
    >
      {/* Card Header */}
      <div className="project-card-header">
        <div className="project-card-title-section">
          <h3 className="project-card-title">{project.name}</h3>
          <StatusBadge status={project.status} type="project" size="sm" />
        </div>
        <ProgressRing progress={project.progress} />
      </div>

      {/* Description */}
      {project.description && (
        <p className="project-card-description">
          {project.description.length > 100
            ? `${project.description.substring(0, 100)}...`
            : project.description}
        </p>
      )}

      {/* Card Footer */}
      <div className="project-card-footer">
        {/* Manager */}
        <div className="project-card-manager">
          {manager ? (
            <>
              <Avatar user={manager} size="sm" />
              <span className="manager-name">{manager.name}</span>
            </>
          ) : (
            <>
              <User size={16} className="text-muted" />
              <span className="text-muted">No manager</span>
            </>
          )}
        </div>

        {/* Team Members */}
        <div className="project-card-team">
          <Users size={14} />
          <span>{memberCount} member{memberCount !== 1 ? 's' : ''}</span>
        </div>
      </div>

      {/* Deadline */}
      <div className="project-card-deadline">
        <DeadlineIndicator endDate={project.endDate} status={project.status} />
      </div>
    </div>
  );
};

export default ProjectCard;
