/**
 * NotificationBell - Notification bell icon with dropdown
 *
 * Provides:
 * - Dropdown with latest 10 notifications
 * - Mark as read on click
 * - Navigate to entity on click
 * - Unread count badge
 * - Full ARIA support for accessibility
 *
 * @validates Requirements 13.1-13.3, 25.3
 */

import { useState, useEffect, useRef, useCallback, KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import { notificationApi } from '@/api/notification.api';
import type { Notification } from '@/types/api.types';
import { formatDistanceToNow } from 'date-fns';
import { usePermission } from '@/hooks/usePermission';

export function NotificationBell() {
  const navigate = useNavigate();
  const canViewNotifications = usePermission('notification.view');
  
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notificationItemsRef = useRef<(HTMLButtonElement | null)[]>([]);

  /**
   * Fetch unread count
   */
  const fetchUnreadCount = useCallback(async () => {
    if (!canViewNotifications) return;
    try {
      const response = await notificationApi.getUnreadCount();
      if (response.data.success && response.data.data) {
        setUnreadCount(response.data.data.count);
      }
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    }
  }, [canViewNotifications]);

  /**
   * Fetch latest notifications
   */
  const fetchNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await notificationApi.getNotifications({ limit: 10 });
      if (response.data.success && response.data.data) {
        setNotifications(response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Mark notification as read and navigate
   * @validates Requirements 13.2, 13.3
   */
  const handleNotificationClick = async (notification: Notification) => {
    // Mark as read if unread
    if (!notification.isRead) {
      try {
        await notificationApi.markAsRead(notification._id);
        setNotifications((prev) =>
          prev.map((n) =>
            n._id === notification._id ? { ...n, isRead: true } : n
          )
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (error) {
        console.error('Failed to mark notification as read:', error);
      }
    }

    // Navigate to entity based on notification type/metadata
    const entityPath = getEntityPath(notification);
    if (entityPath) {
      navigate(entityPath);
    }

    setIsOpen(false);
  };

  /**
   * Get navigation path based on notification metadata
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
      default:
        return null;
    }
  };

  /**
   * Mark all notifications as read
   * @validates Requirements 13.5
   */
  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true }))
      );
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };

  /**
   * Toggle dropdown
   */
  const toggleDropdown = () => {
    if (!isOpen) {
      fetchNotifications();
      setFocusedIndex(0);
    } else {
      setFocusedIndex(-1);
    }
    setIsOpen(!isOpen);
  };

  /**
   * Handle keyboard navigation in dropdown
   * @validates Requirements 25.1
   */
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!isOpen) return;

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setFocusedIndex((prev) => {
          const next = Math.min(prev + 1, notifications.length - 1);
          notificationItemsRef.current[next]?.focus();
          return next;
        });
        break;
      case 'ArrowUp':
        event.preventDefault();
        setFocusedIndex((prev) => {
          const next = Math.max(prev - 1, 0);
          notificationItemsRef.current[next]?.focus();
          return next;
        });
        break;
      case 'Home':
        event.preventDefault();
        setFocusedIndex(0);
        notificationItemsRef.current[0]?.focus();
        break;
      case 'End':
        event.preventDefault();
        setFocusedIndex(notifications.length - 1);
        notificationItemsRef.current[notifications.length - 1]?.focus();
        break;
      case 'Escape':
        event.preventDefault();
        setIsOpen(false);
        setFocusedIndex(-1);
        break;
      case 'Tab':
        setIsOpen(false);
        setFocusedIndex(-1);
        break;
    }
  }, [isOpen, notifications.length]);

  /**
   * Close dropdown when clicking outside
   */
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /**
   * Fetch unread count on mount and periodically
   */
  useEffect(() => {
    fetchUnreadCount();

    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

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

  if (!canViewNotifications) {
    return null;
  }

  return (
    <div className="notification-bell" ref={dropdownRef} onKeyDown={handleKeyDown}>
      <button
        className="notification-bell-button"
        onClick={toggleDropdown}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-controls={isOpen ? 'notification-dropdown' : undefined}
      >
        <Bell size={20} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="notification-badge" aria-hidden="true">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div 
          id="notification-dropdown"
          className="notification-dropdown" 
          role="menu"
          aria-label="Notifications menu"
        >
          {/* Header */}
          <div className="notification-dropdown-header">
            <h3 id="notification-heading">Notifications</h3>
            {unreadCount > 0 && (
              <button
                className="mark-all-read-btn"
                onClick={handleMarkAllRead}
                aria-label="Mark all notifications as read"
              >
                <CheckCheck size={16} aria-hidden="true" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          {/* Notification list */}
          <div 
            className="notification-list" 
            role="list"
            aria-labelledby="notification-heading"
            aria-live="polite"
          >
            {isLoading ? (
              <div className="notification-loading" role="status" aria-label="Loading notifications">
                <div className="spinner-border spinner-border-sm" aria-hidden="true">
                  <span className="visually-hidden">Loading...</span>
                </div>
              </div>
            ) : notifications.length === 0 ? (
              <div className="notification-empty" role="status">
                <Bell size={32} className="text-muted" aria-hidden="true" />
                <p>No notifications yet</p>
              </div>
            ) : (
              notifications.map((notification, index) => (
                <button
                  key={notification._id}
                  ref={(el) => { notificationItemsRef.current[index] = el; }}
                  className={`notification-item ${!notification.isRead ? 'unread' : ''}`}
                  onClick={() => handleNotificationClick(notification)}
                  role="menuitem"
                  tabIndex={focusedIndex === index ? 0 : -1}
                  aria-label={`${notification.title}${!notification.isRead ? ', unread' : ''}, ${formatTime(notification.createdAt)}`}
                >
                  <div className="notification-content">
                    <div className="notification-title">{notification.title}</div>
                    {notification.message && (
                      <div className="notification-message">
                        {notification.message}
                      </div>
                    )}
                    <div className="notification-time" aria-hidden="true">
                      {formatTime(notification.createdAt)}
                    </div>
                  </div>
                  <div className="notification-actions">
                    {!notification.isRead && (
                      <span className="unread-indicator" aria-hidden="true" />
                    )}
                    {getEntityPath(notification) && (
                      <ExternalLink size={14} className="text-muted" aria-hidden="true" />
                    )}
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="notification-dropdown-footer">
              <button
                className="view-all-btn"
                onClick={() => {
                  navigate('/notifications');
                  setIsOpen(false);
                }}
                aria-label="View all notifications"
              >
                View all notifications
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
