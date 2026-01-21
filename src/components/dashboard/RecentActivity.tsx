/**
 * RecentActivity Component
 *
 * Displays a feed of recent activity with timestamps.
 * Supports click to navigate to the relevant entity.
 *
 * @validates Requirements 4.6, 4.7
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import {
  Activity,
  FileText,
  CheckSquare,
  FolderKanban,
  Users,
  Receipt,
  UserPlus,
  LucideIcon,
} from 'lucide-react';
import { SkeletonList, EmptyState } from '@/components/common';
import type { ActivityLog, User } from '@/types/api.types';

// ============ Types ============

export interface RecentActivityProps {
  activities: ActivityLog[];
  isLoading?: boolean;
  maxItems?: number;
  showViewAll?: boolean;
  onViewAll?: () => void;
  className?: string;
}

// ============ Activity Configuration ============

const getEntityIcon = (entityType: string): LucideIcon => {
  switch (entityType) {
    case 'project':
      return FolderKanban;
    case 'task':
      return CheckSquare;
    case 'invoice':
      return Receipt;
    case 'user':
      return Users;
    case 'file':
      return FileText;
    case 'lead':
      return UserPlus;
    default:
      return Activity;
  }
};

const getActionColor = (action: string): string => {
  switch (action) {
    case 'create':
    case 'created':
      return 'success';
    case 'update':
    case 'updated':
      return 'info';
    case 'delete':
    case 'deleted':
      return 'danger';
    default:
      return 'secondary';
  }
};

const formatAction = (action: string): string => {
  const actionMap: Record<string, string> = {
    create: 'created',
    created: 'created',
    update: 'updated',
    updated: 'updated',
    delete: 'deleted',
    deleted: 'deleted',
    complete: 'completed',
    completed: 'completed',
    assign: 'assigned',
    assigned: 'assigned',
  };
  return actionMap[action] || action;
};

const formatEntityType = (entityType: string): string => {
  const typeMap: Record<string, string> = {
    project: 'project',
    task: 'task',
    invoice: 'invoice',
    user: 'user',
    file: 'file',
    lead: 'lead',
    workspace: 'workspace',
  };
  return typeMap[entityType] || entityType;
};

const getEntityRoute = (entityType: string, entityId: string): string => {
  const routes: Record<string, string> = {
    project: `/projects/${entityId}`,
    task: `/tasks/${entityId}`,
    invoice: `/invoices/${entityId}`,
    user: `/team/${entityId}`,
    file: `/files/${entityId}`,
    lead: `/leads/${entityId}`,
  };
  return routes[entityType] || '#';
};

// ============ Activity Item Component ============

interface ActivityItemProps {
  activity: ActivityLog;
  onClick?: () => void;
}

const ActivityItem: React.FC<ActivityItemProps> = ({ activity, onClick }) => {
  const EntityIcon = getEntityIcon(activity.entityType);
  const actionColor = getActionColor(activity.action);
  
  const userName = typeof activity.user === 'object' 
    ? (activity.user as User).name 
    : 'Unknown User';

  const timeAgo = formatDistanceToNow(new Date(activity.createdAt), {
    addSuffix: true,
  });

  return (
    <button
      className="activity-item"
      onClick={onClick}
      type="button"
      aria-label={`${userName} ${formatAction(activity.action)} a ${formatEntityType(activity.entityType)}`}
    >
      <div className={`activity-icon activity-icon-${actionColor}`}>
        <EntityIcon size={16} aria-hidden="true" />
      </div>
      <div className="activity-content">
        <p className="activity-text">
          <span className="activity-user">{userName}</span>
          {' '}
          <span className="activity-action">{formatAction(activity.action)}</span>
          {' '}
          a {formatEntityType(activity.entityType)}
        </p>
        <span className="activity-time">{timeAgo}</span>
      </div>
    </button>
  );
};


// ============ Recent Activity Component ============

export const RecentActivity: React.FC<RecentActivityProps> = ({
  activities,
  isLoading = false,
  maxItems = 10,
  showViewAll = true,
  onViewAll,
  className = '',
}) => {
  const navigate = useNavigate();

  const handleActivityClick = (activity: ActivityLog) => {
    const route = getEntityRoute(activity.entityType, activity.entityId);
    if (route !== '#') {
      navigate(route);
    }
  };

  const handleViewAll = () => {
    if (onViewAll) {
      onViewAll();
    } else {
      navigate('/activity');
    }
  };

  if (isLoading) {
    return (
      <div className={`recent-activity ${className}`}>
        <div className="recent-activity-header">
          <h3 className="recent-activity-title">Recent Activity</h3>
        </div>
        <div className="recent-activity-content">
          <SkeletonList items={5} hasAvatar />
        </div>
      </div>
    );
  }

  const displayedActivities = activities.slice(0, maxItems);

  if (displayedActivities.length === 0) {
    return (
      <div className={`recent-activity ${className}`}>
        <div className="recent-activity-header">
          <h3 className="recent-activity-title">Recent Activity</h3>
        </div>
        <div className="recent-activity-content">
          <EmptyState
            icon={Activity}
            title="No recent activity"
            description="Activity will appear here as you and your team work on projects and tasks."
            size="sm"
          />
        </div>
      </div>
    );
  }

  return (
    <div className={`recent-activity ${className}`}>
      <div className="recent-activity-header">
        <h3 className="recent-activity-title">Recent Activity</h3>
        {showViewAll && activities.length > maxItems && (
          <button
            className="recent-activity-view-all"
            onClick={handleViewAll}
            type="button"
          >
            View all
          </button>
        )}
      </div>
      <div className="recent-activity-content">
        <div className="activity-list">
          {displayedActivities.map((activity) => (
            <ActivityItem
              key={activity._id}
              activity={activity}
              onClick={() => handleActivityClick(activity)}
            />
          ))}
        </div>
      </div>
      {showViewAll && activities.length > 0 && (
        <div className="recent-activity-footer">
          <button
            className="recent-activity-view-all-btn"
            onClick={handleViewAll}
            type="button"
          >
            View all activity
          </button>
        </div>
      )}
    </div>
  );
};

export default RecentActivity;
