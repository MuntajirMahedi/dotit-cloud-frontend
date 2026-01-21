/**
 * NotificationItem Component
 *
 * Individual notification item with:
 * - Icon based on notification type
 * - Title and message
 * - Timestamp
 * - Read/unread styling
 * - Click to navigate
 *
 * @validates Requirements 13.2, 13.3
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle,
  AlertCircle,
  Info,
  MessageSquare,
  FileText,
  Users,
  Briefcase,
  ClipboardList,
  DollarSign,
  UserPlus,
  Trash2,
  ExternalLink,
  Eye,
  Check,
  MoreVertical,
} from 'lucide-react';
import type { Notification } from '@/types/api.types';
import { formatDistanceToNow } from 'date-fns';

// ============ Types ============

export interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead?: () => void;
  onDelete?: () => void;
  compact?: boolean;
}

// ============ Helpers ============

/**
 * Get icon based on notification type
 */
const getNotificationIcon = (type?: string) => {
  switch (type) {
    case 'task_assigned':
    case 'task_completed':
    case 'task_updated':
      return ClipboardList;
    case 'project_created':
    case 'project_updated':
      return Briefcase;
    case 'invoice_sent':
    case 'invoice_paid':
    case 'invoice_overdue':
      return DollarSign;
    case 'message_received':
    case 'chat_created':
      return MessageSquare;
    case 'file_uploaded':
      return FileText;
    case 'user_invited':
    case 'user_joined':
      return UserPlus;
    case 'team_update':
      return Users;
    case 'success':
      return CheckCircle;
    case 'warning':
    case 'alert':
      return AlertCircle;
    case 'info':
      return Info;
    default:
      return Bell;
  }
};

/**
 * Get icon color class based on notification type
 */
const getIconColorClass = (type?: string): string => {
  switch (type) {
    case 'task_completed':
    case 'invoice_paid':
    case 'success':
      return 'icon-success';
    case 'task_assigned':
    case 'project_created':
    case 'user_invited':
    case 'info':
      return 'icon-info';
    case 'invoice_overdue':
    case 'warning':
    case 'alert':
      return 'icon-warning';
    case 'message_received':
    case 'chat_created':
      return 'icon-primary';
    default:
      return 'icon-default';
  }
};

/**
 * Get navigation path based on notification metadata
 * @validates Requirements 13.3
 */
const getEntityPath = (notification: Notification): string | null => {
  const metadata = notification.metadata;
  if (!metadata) return null;

  const entityType = metadata.entityType as string;
  const entityId = metadata.entityId as string;

  if (!entityType || !entityId) return null;

  switch (entityType) {
    case 'task':
      return `/tasks/${entityId}`;
    case 'project':
      return `/projects/${entityId}`;
    case 'invoice':
      return `/invoices/${entityId}`;
    case 'lead':
      return `/leads/${entityId}`;
    case 'chat':
      return `/chat/${entityId}`;
    case 'user':
      return `/team/${entityId}`;
    case 'file':
      return `/files`;
    default:
      return null;
  }
};

/**
 * Format notification time
 */
const formatTime = (dateString: string): string => {
  try {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true });
  } catch {
    return '';
  }
};

// ============ Component ============

export const NotificationItem: React.FC<NotificationItemProps> = ({
  notification,
  onMarkAsRead,
  onDelete,
  compact = false,
}) => {
  const navigate = useNavigate();
  const Icon = getNotificationIcon(notification.type);
  const iconColorClass = getIconColorClass(notification.type);
  const entityPath = getEntityPath(notification);

  // Mobile menu state
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  /**
   * Handle notification click
   * @validates Requirements 13.2, 13.3
   */
  const handleClick = () => {
    // Mark as read if unread
    if (!notification.isRead && onMarkAsRead) {
      onMarkAsRead();
    }

    // Navigate to entity if path exists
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

  if (compact) {
    return (
      <button
        className={`notification-item-compact ${!notification.isRead ? 'unread' : ''}`}
        onClick={handleClick}
        type="button"
      >
        <div className={`notification-item-icon ${iconColorClass}`}>
          <Icon size={16} />
        </div>
        <div className="notification-item-content">
          <div className="notification-item-title">{notification.title}</div>
          <div className="notification-item-time">
            {formatTime(notification.createdAt)}
          </div>
        </div>
        {!notification.isRead && (
          <span className="unread-indicator" aria-label="Unread" />
        )}
      </button>
    );
  }

  return (
    <div
      className={`notification-item-full ${!notification.isRead ? 'unread' : ''}`}
      role="article"
      aria-label={`Notification: ${notification.title}`}
    >
      <button
        className="notification-item-main"
        onClick={handleClick}
        type="button"
      >
        <div className={`notification-item-icon ${iconColorClass}`}>
          <Icon size={20} />
        </div>
        <div className="notification-item-content">
          <div className="notification-item-header">
            <span className="notification-item-title">{notification.title}</span>
            {!notification.isRead && (
              <span className="unread-badge">New</span>
            )}
          </div>
          {notification.message && (
            <p className="notification-item-message">{notification.message}</p>
          )}
          <div className="notification-item-footer">
            <span className="notification-item-time">
              {formatTime(notification.createdAt)}
            </span>
            {entityPath && (
              <span className="notification-item-link">
                <ExternalLink size={12} />
                View details
              </span>
            )}
          </div>
        </div>
      </button>

      {/* Hover Actions - Desktop */}
      <div className="notification-item-hover-actions">
        {entityPath && (
          <button
            type="button"
            className="notification-action-btn view"
            onClick={(e) => {
              e.stopPropagation();
              handleClick();
            }}
            aria-label="View details"
            title="View"
          >
            <Eye size={16} />
          </button>
        )}
        {!notification.isRead && onMarkAsRead && (
          <button
            type="button"
            className="notification-action-btn mark-read"
            onClick={(e) => {
              e.stopPropagation();
              onMarkAsRead();
            }}
            aria-label="Mark as read"
            title="Mark as read"
          >
            <Check size={16} />
          </button>
        )}
        {onDelete && (
          <button
            type="button"
            className="notification-action-btn delete"
            onClick={handleDeleteClick}
            aria-label="Delete"
            title="Delete"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>

      {/* Mobile 3-Dot Menu */}
      <div className="notification-item-mobile-menu">
        <button
          type="button"
          className="notification-mobile-menu-btn"
          onClick={(e) => {
            e.stopPropagation();
            setShowMobileMenu(!showMobileMenu);
          }}
          aria-label="More actions"
        >
          <MoreVertical size={18} />
        </button>
        {showMobileMenu && (
          <div className="notification-mobile-dropdown">
            {entityPath && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMobileMenu(false);
                  handleClick();
                }}
              >
                <Eye size={16} /> View
              </button>
            )}
            {!notification.isRead && onMarkAsRead && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMobileMenu(false);
                  onMarkAsRead();
                }}
              >
                <Check size={16} /> Mark as read
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                className="danger"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMobileMenu(false);
                  if (onDelete) onDelete();
                }}
              >
                <Trash2 size={16} /> Delete
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationItem;
