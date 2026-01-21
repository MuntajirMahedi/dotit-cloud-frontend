/**
 * ActivityLogItem Component
 *
 * Individual activity log item with:
 * - User avatar
 * - Action description
 * - Entity reference
 * - Timestamp
 * - Click to navigate to entity
 *
 * @validates Requirements 22.2
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Plus,
  Edit,
  Trash2,
  Eye,
  Briefcase,
  Clock,
} from 'lucide-react';
import { Button } from '@/components/common';
import type { ActivityLog } from '@/types/api.types';
import { formatDistanceToNow, format } from 'date-fns';
import { getAvatarImageUrl } from '@/utils/avatar';

// ============ Types ============

export interface ActivityLogItemProps {
  log: ActivityLog;
  onDelete?: () => void;
  showDeleteButton?: boolean;
}

// ============ Helpers ============

/**
 * Get navigation path based on entity type and ID
 */
const getEntityPath = (entityType: string, entityId: string): string | null => {
  switch (entityType.toLowerCase()) {
    case 'project':
      return `/projects/${entityId}`;
    case 'task':
      return `/tasks/${entityId}`;
    case 'invoice':
      return `/invoices/${entityId}`;
    case 'lead':
      return `/leads?leadId=${entityId}`;
    case 'user':
      return `/team/${entityId}`;
    case 'file':
      return `/files`;
    case 'chat':
      return `/chat/${entityId}`;
    case 'role':
      return `/roles`;
    default:
      return null;
  }
};

/**
 * Format action text for display
 */
const formatActionText = (action: string): string => {
  // Convert snake_case or camelCase to readable text
  return action
    .replace(/_/g, ' ')
    .replace(/([A-Z])/g, ' $1')
    .toLowerCase()
    .replace(/^\w/, (c) => c.toUpperCase());
};

/**
 * Format entity type for display
 */
const formatEntityType = (entityType: string): string => {
  return entityType.charAt(0).toUpperCase() + entityType.slice(1).toLowerCase();
};

/**
 * Format timestamp
 */
const formatTime = (dateString: string): string => {
  try {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true });
  } catch {
    return '';
  }
};

/**
 * Format full timestamp for tooltip
 */
const formatFullTime = (dateString: string): string => {
  try {
    return format(new Date(dateString), 'PPpp');
  } catch {
    return '';
  }
};

// ============ Component ============

// ============ Component ============

export const ActivityLogItem: React.FC<ActivityLogItemProps> = ({
  log,
  onDelete,
  showDeleteButton = false,
}) => {
  const navigate = useNavigate();
  
  // Use actor if available, fallback to user normalizers
  const actorName = log.actor?.name || (typeof log.user === 'object' ? log.user.name : 'Unknown User');
  const actorAvatar = log.actor?.avatar || (typeof log.user === 'object' ? log.user.avatar : undefined);
  
  // Resolve Action Icon & Color
  const actionLower = log.action.toLowerCase();
  let ActionIcon = Activity;
  let iconColorClass = 'icon-default';
  let actionText = formatActionText(log.action);

  if (actionLower.includes('create') || actionLower.includes('add')) {
    ActionIcon = Plus;
    iconColorClass = 'icon-blue'; // Blue
    actionText = 'created';
  } else if (actionLower.includes('update') || actionLower.includes('edit')) {
    ActionIcon = Edit;
    iconColorClass = 'icon-orange'; // Orange
    actionText = 'updated';
  } else if (actionLower.includes('delete') || actionLower.includes('remove')) {
    ActionIcon = Trash2;
    iconColorClass = 'icon-red'; // Red
    actionText = 'deleted';
  } else if (actionLower.includes('archive')) {
    ActionIcon = Briefcase; // Using Package/Archive equivalent
    iconColorClass = 'icon-gray'; // Gray
    actionText = 'archived';
  }

  // Handle specific overrides if needed
  
  const entityPath = getEntityPath(log.entityType, log.entityId);
  const entityName = log.entityName || (log.metadata as any)?.name || (log.metadata as any)?.title || 'Unknown Entity';
  
  /**
   * Handle click to navigate to entity
   */
  const handleNavigate = () => {
    if (entityPath) {
      navigate(entityPath);
    }
  };

  /**
   * Handle delete click
   */
  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDelete) {
      onDelete();
    }
  };

  return (
    <div
      className="activity-log-item"
      role="article"
    >
      {/* Avatar with Action Badge */}
      <div className="activity-log-avatar-container">
          {actorAvatar ? (
          <img src={getAvatarImageUrl(actorAvatar)} alt={actorName} className="activity-actor-avatar" />
        ) : (
          <div className="activity-actor-placeholder">
            {actorName.charAt(0).toUpperCase()}
          </div>
        )}
        <div className={`activity-action-badge ${iconColorClass}`}>
          <ActionIcon size={10} strokeWidth={3} />
        </div>
      </div>

      {/* Content */}
      <div className="activity-log-content">
        <div className="activity-log-header">
          {/* Sentence Description */}
          <div className="activity-log-description-group">
            <div className="activity-log-sentence">
              <span className="actor-name">{actorName}</span>
              <span className="action-text">{actionText}</span>
              <span className="entity-type">{formatEntityType(log.entityType)}</span>
              <span className={`entity-name ${entityPath ? 'clickable' : ''}`} onClick={entityPath ? handleNavigate : undefined}>
                {entityName}
              </span>
            </div>
            
            {/* Timestamp */}
            <div className="activity-log-meta">
              <Clock size={12} />
              <span title={formatFullTime(log.createdAt)}>
                {formatTime(log.createdAt)}
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="activity-log-actions-hover">
            {entityPath && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleNavigate}
              className="action-btn-view"
            >
              <Eye size={14} className="mr-1" />
            </Button>
          )}
          
          {showDeleteButton && onDelete && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDeleteClick}
              className="action-btn-delete"
            >
              <Trash2 size={14} /> 
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ActivityLogItem;
