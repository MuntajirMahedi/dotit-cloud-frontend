/**
 * NotificationsPage
 *
 * Full notification list page with:
 * - Group by date
 * - Mark all read button
 * - Notification preferences access
 *
 * @validates Requirements 13.4, 13.5
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Bell,
  CheckCheck,
  Settings,
  RefreshCw,
  Search,
  Filter,
  X,
} from 'lucide-react';
import {
  Button,
  EmptyState,
  useToast,
  ConfirmDialog,
  Breadcrumb,
} from '@/components/common';
import { SkeletonList } from '@/components/common/Skeleton';
import { NotificationItem } from '@/components/notification/NotificationItem';
import { NotificationPreferencesModal } from '@/components/notification/NotificationPreferencesModal';
import { notificationApi } from '@/api/notification.api';
import type { Notification } from '@/types/api.types';
import { format, isToday, isYesterday, isThisWeek, parseISO } from 'date-fns';
import { usePermission } from '@/hooks/usePermission';
import { Navigate } from 'react-router-dom';

// ============ Types ============

interface PaginationState {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface GroupedNotifications {
  [key: string]: Notification[];
}

// ============ Helpers ============

/**
 * Get date group label for a notification
 */
const getDateGroupLabel = (dateString: string): string => {
  const date = parseISO(dateString);

  if (isToday(date)) {
    return 'Today';
  }
  if (isYesterday(date)) {
    return 'Yesterday';
  }
  if (isThisWeek(date)) {
    return format(date, 'EEEE'); // Day name
  }
  return format(date, 'MMMM d, yyyy');
};

/**
 * Group notifications by date
 */
const groupNotificationsByDate = (notifications: Notification[]): GroupedNotifications => {
  return notifications.reduce((groups, notification) => {
    const label = getDateGroupLabel(notification.createdAt);
    if (!groups[label]) {
      groups[label] = [];
    }
    groups[label].push(notification);
    return groups;
  }, {} as GroupedNotifications);
};

// ============ Component ============

export const NotificationsPage: React.FC = () => {
  const toast = useToast();
  const canViewNotifications = usePermission('notification.view');

  // Data state
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Pagination state
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  // Modal state
  const [showPreferences, setShowPreferences] = useState(false);
  const [deleteNotification, setDeleteNotification] = useState<Notification | null>(null);

  // Search and filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [filterType, setFilterType] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Fetch notifications from API
   */
  const fetchNotifications = useCallback(async (showRefreshIndicator = false) => {
    if (!canViewNotifications) return;
    
    try {
      if (showRefreshIndicator) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      const response = await notificationApi.getNotifications({
        page: pagination.page,
        limit: pagination.limit,
      });

      if (response.data.success) {
        setNotifications(response.data.data || []);
        if (response.data.pagination) {
          setPagination((prev) => ({
            ...prev,
            total: response.data.pagination.total,
            totalPages: response.data.pagination.totalPages,
          }));
        }
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [pagination.page, pagination.limit, canViewNotifications]);

  if (!canViewNotifications) {
    return <Navigate to="/dashboard" replace />;
  }

  /**
   * Fetch data on mount and page changes
   */
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  /**
   * Debounced search (300ms)
   */
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    debounceTimerRef.current = setTimeout(() => {
      setSearchQuery(searchInput);
    }, 300);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchInput]);

  /**
   * Filter notifications by search and filters
   */
  const filteredNotifications = useMemo(() => {
    let result = notifications;

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (n) =>
          n.title.toLowerCase().includes(query) ||
          (n.message && n.message.toLowerCase().includes(query))
      );
    }

    // Filter by notification type
    if (filterType) {
      result = result.filter((n) => {
        const type = n.type || '';
        switch (filterType) {
          case 'task':
            return type.startsWith('task_');
          case 'project':
            return type.startsWith('project_');
          case 'file':
            return type === 'file_uploaded';
          case 'system':
            return ['info', 'warning', 'alert', 'success'].includes(type);
          default:
            return true;
        }
      });
    }

    // Filter by read status
    if (filterStatus) {
      result = result.filter((n) =>
        filterStatus === 'unread' ? !n.isRead : n.isRead
      );
    }

    return result;
  }, [notifications, searchQuery, filterType, filterStatus]);

  /**
   * Group filtered notifications by date
   */
  const groupedNotifications = useMemo(() => {
    return groupNotificationsByDate(filteredNotifications);
  }, [filteredNotifications]);

  /**
   * Get ordered group keys (most recent first)
   */
  const orderedGroupKeys = useMemo(() => {
    return Object.keys(groupedNotifications);
  }, [groupedNotifications]);

  /**
   * Check if there are any unread notifications
   */
  const hasUnread = useMemo(() => {
    return notifications.some((n) => !n.isRead);
  }, [notifications]);

  /**
   * Check if any filters are active
   */
  const hasActiveFilters = useMemo(() => {
    return searchQuery !== '' || filterType !== '' || filterStatus !== '';
  }, [searchQuery, filterType, filterStatus]);

  /**
   * Clear all filters
   */
  const handleClearFilters = () => {
    setSearchInput('');
    setSearchQuery('');
    setFilterType('');
    setFilterStatus('');
  };

  /**
   * Handle mark notification as read
   */
  const handleMarkAsRead = async (notification: Notification) => {
    if (notification.isRead) return;

    try {
      await notificationApi.markAsRead(notification._id);
      setNotifications((prev) =>
        prev.map((n) =>
          n._id === notification._id ? { ...n, isRead: true } : n
        )
      );
    } catch (error) {
      toast.error('Failed to mark notification as read');
    }
  };

  /**
   * Handle mark all as read
   * @validates Requirements 13.5
   */
  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true }))
      );
      toast.success('All notifications marked as read');
    } catch (error) {
      toast.error('Failed to mark all as read');
    }
  };

  /**
   * Handle delete notification
   */
  const handleDelete = async () => {
    if (!deleteNotification) return;

    try {
      await notificationApi.deleteNotification(deleteNotification._id);
      setNotifications((prev) =>
        prev.filter((n) => n._id !== deleteNotification._id)
      );
      setPagination((prev) => ({ ...prev, total: prev.total - 1 }));
      toast.success('Notification deleted');
      setDeleteNotification(null);
    } catch (error) {
      toast.error('Failed to delete notification');
    }
  };

  /**
   * Handle refresh
   */
  const handleRefresh = () => {
    fetchNotifications(true);
  };

  return (
    <div className="notifications-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Notifications' }
      ]} />

      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">
            Stay updated with your workspace activity.
          </p>
        </div>
        <div className="page-header-actions">
          <Button
            variant="ghost"
            onClick={handleRefresh}
            disabled={isRefreshing}
            leftIcon={<RefreshCw size={18} className={isRefreshing ? 'spinning' : ''} />}
            aria-label="Refresh notifications"
          >
            Refresh
          </Button>
          {hasUnread && (
            <Button
              variant="outline"
              onClick={handleMarkAllRead}
              leftIcon={<CheckCheck size={18} />}
            >
              Mark all read
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => setShowPreferences(true)}
            leftIcon={<Settings size={18} />}
          >
            Preferences
          </Button>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="notifications-toolbar">
        <div className="notifications-toolbar-left">
          {/* Search Bar */}
          <div className="notifications-search">
            <Search size={18} className="notifications-search-icon" />
            <input
              type="text"
              className="notifications-search-input"
              placeholder="Search notifications..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            {searchInput && (
              <button
                type="button"
                className="notifications-search-clear"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Filter Toggle */}
          <Button
            variant={showFilters ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            leftIcon={<Filter size={16} />}
          >
            Filters
          </Button>
        </div>

        <div className="notifications-toolbar-right">
          {/* Status Tabs */}
          <div className="notification-tabs">
            <button
              type="button"
              className={`notification-tab ${filterStatus === '' ? 'active' : ''}`}
              onClick={() => setFilterStatus('')}
            >
              All
            </button>
            <button
              type="button"
              className={`notification-tab ${filterStatus === 'unread' ? 'active' : ''}`}
              onClick={() => setFilterStatus('unread')}
            >
              Unread
              {hasUnread && <span className="badge">{notifications.filter(n => !n.isRead).length}</span>}
            </button>
            <button
              type="button"
              className={`notification-tab ${filterStatus === 'read' ? 'active' : ''}`}
              onClick={() => setFilterStatus('read')}
            >
              Read
            </button>
          </div>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="notifications-filters">
          <div className="notifications-filters-grid">
            <div className="notifications-filter-group">
              <label className="notifications-filter-label">
                Type
              </label>
              <select
                className="notifications-filter-select"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
              >
                <option value="">All Types</option>
                <option value="task">Task</option>
                <option value="project">Project</option>
                <option value="file">File</option>
                <option value="system">System</option>
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearFilters}
              style={{ marginTop: '12px' }}
            >
              Clear all filters
            </Button>
          )}
        </div>
      )}

      {/* Content */}
      <div className="notifications-content">
        {isLoading ? (
          <div className="notifications-skeleton">
            <SkeletonList items={5} />
          </div>
        ) : filteredNotifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={hasActiveFilters ? 'No notifications found' : 'No notifications'}
            description={
              hasActiveFilters
                ? 'Try adjusting your search or filters.'
                : "You're all caught up! 🎉 New notifications will appear here."
            }
            action={
              hasActiveFilters
                ? {
                    label: 'Clear filters',
                    onClick: handleClearFilters,
                  }
                : undefined
            }
          />
        ) : (
          <div className="notifications-list">
            {orderedGroupKeys.map((groupLabel) => (
              <div key={groupLabel} className="notification-group">
                <div className="notification-group-header">
                  <h2 className="notification-group-title">{groupLabel}</h2>
                </div>
                <div className="notification-group-items">
                  {groupedNotifications[groupLabel].map((notification) => (
                    <NotificationItem
                      key={notification._id}
                      notification={notification}
                      onMarkAsRead={() => handleMarkAsRead(notification)}
                      onDelete={() => setDeleteNotification(notification)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {!isLoading && notifications.length > 0 && pagination.totalPages > 1 && (
        <div className="data-table-pagination">
          <div className="pagination-info">
            Showing {(pagination.page - 1) * pagination.limit + 1} to{' '}
            {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
            {pagination.total} notifications
          </div>
          <div className="pagination-controls">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page === 1}
              onClick={() =>
                setPagination((prev) => ({ ...prev, page: prev.page - 1 }))
              }
            >
              Previous
            </Button>
            <span className="pagination-pages">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page === pagination.totalPages}
              onClick={() =>
                setPagination((prev) => ({ ...prev, page: prev.page + 1 }))
              }
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Preferences Modal */}
      <NotificationPreferencesModal
        isOpen={showPreferences}
        onClose={() => setShowPreferences(false)}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteNotification}
        onClose={() => setDeleteNotification(null)}
        onConfirm={handleDelete}
        title="Delete Notification"
        message="Are you sure you want to delete this notification? This action cannot be undone."
        variant="danger"
      />
    </div>
  );
};

export default NotificationsPage;
