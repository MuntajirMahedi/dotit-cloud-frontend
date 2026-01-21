/**
 * Badge Components
 * 
 * Color-coded badges for status and priority.
 * 
 * @validates Requirements 6.14, 7.2
 */

import React from 'react';
import type { TaskStatus, TaskPriority, ProjectStatus, InvoiceStatus, LeadStatus } from '@/types/api.types';

// ============ Base Badge ============

export type BadgeVariant = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'secondary';

export interface BadgeProps {
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  dot?: boolean;
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  size = 'md',
  dot = false,
  children,
  className = '',
}) => {
  const classes = [
    'badge-custom',
    `badge-${variant}`,
    size === 'sm' ? 'badge-sm' : '',
    dot ? 'badge-dot' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return <span className={classes}>{children}</span>;
};

// ============ Status Badge ============

export interface StatusBadgeProps {
  status: TaskStatus | ProjectStatus | InvoiceStatus | LeadStatus;
  type?: 'task' | 'project' | 'invoice' | 'lead';
  size?: 'sm' | 'md';
  className?: string;
}

const taskStatusConfig: Record<TaskStatus, { label: string; variant: BadgeVariant }> = {
  todo: { label: 'To Do', variant: 'secondary' },
  in_progress: { label: 'In Progress', variant: 'info' },
  review: { label: 'In Review', variant: 'warning' },
  completed: { label: 'Completed', variant: 'success' },
};

const projectStatusConfig: Record<ProjectStatus, { label: string; variant: BadgeVariant }> = {
  open: { label: 'Open', variant: 'info' },
  in_progress: { label: 'In Progress', variant: 'primary' },
  completed: { label: 'Completed', variant: 'success' },
  on_hold: { label: 'On Hold', variant: 'warning' },
  archived: { label: 'Archived', variant: 'secondary' },
};

const invoiceStatusConfig: Record<InvoiceStatus, { label: string; variant: BadgeVariant }> = {
  draft: { label: 'Draft', variant: 'secondary' },
  sent: { label: 'Sent', variant: 'info' },
  paid: { label: 'Paid', variant: 'success' },
  overdue: { label: 'Overdue', variant: 'danger' },
};

const leadStatusConfig: Record<LeadStatus, { label: string; variant: BadgeVariant }> = {
  new: { label: 'New', variant: 'info' },
  contacted: { label: 'Contacted', variant: 'warning' },
  qualified: { label: 'Qualified', variant: 'primary' },
  converted: { label: 'Converted', variant: 'success' },
  lost: { label: 'Lost', variant: 'danger' },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  type = 'task',
  size = 'md',
  className = '',
}) => {
  let config: { label: string; variant: BadgeVariant };

  switch (type) {
    case 'project':
      config = projectStatusConfig[status as ProjectStatus] || { label: status, variant: 'default' };
      break;
    case 'invoice':
      config = invoiceStatusConfig[status as InvoiceStatus] || { label: status, variant: 'default' };
      break;
    case 'lead':
      config = leadStatusConfig[status as LeadStatus] || { label: status, variant: 'default' };
      break;
    case 'task':
    default:
      config = taskStatusConfig[status as TaskStatus] || { label: status, variant: 'default' };
      break;
  }

  return (
    <Badge variant={config.variant} size={size} dot className={className}>
      {config.label}
    </Badge>
  );
};

// ============ Priority Badge ============

export interface PriorityBadgeProps {
  priority: TaskPriority;
  size?: 'sm' | 'md';
  showLabel?: boolean;
  className?: string;
}

const priorityConfig: Record<TaskPriority, { label: string; variant: BadgeVariant }> = {
  low: { label: 'Low', variant: 'success' },
  medium: { label: 'Medium', variant: 'warning' },
  high: { label: 'High', variant: 'danger' },
};

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({
  priority,
  size = 'md',
  showLabel = true,
  className = '',
}) => {
  const config = priorityConfig[priority] || { label: priority, variant: 'default' };

  if (!showLabel) {
    return (
      <span
        className={`priority-dot priority-${priority} ${className}`}
        title={config.label}
        aria-label={`Priority: ${config.label}`}
      />
    );
  }

  return (
    <Badge variant={config.variant} size={size} className={className}>
      {config.label}
    </Badge>
  );
};

export default Badge;
