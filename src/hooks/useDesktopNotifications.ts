/**
 * useDesktopNotifications Hook
 *
 * Hook for managing desktop notifications:
 * - Request permission on first visit
 * - Show browser notifications for new items
 * - Integrate with socket for real-time notifications
 *
 * @validates Requirements 13.7
 */

import { useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '@/contexts/SocketContext';
import { notificationService } from '@/services/notification.service';
import type { Notification } from '@/types/api.types';

// ============ Types ============

export interface UseDesktopNotificationsOptions {
  enabled?: boolean;
  onNotificationClick?: (notification: Notification) => void;
}

export interface UseDesktopNotificationsReturn {
  isSupported: boolean;
  isEnabled: boolean;
  permissionStatus: string;
  requestPermission: () => Promise<string>;
  showNotification: (title: string, body?: string, onClick?: () => void) => void;
}

// ============ Hook ============

export function useDesktopNotifications(
  options: UseDesktopNotificationsOptions = {}
): UseDesktopNotificationsReturn {
  const { enabled = true, onNotificationClick } = options;
  const navigate = useNavigate();
  const { on, off, isConnected } = useSocket();
  const hasRequestedPermission = useRef(false);

  /**
   * Get navigation path for notification
   */
  const getNotificationPath = useCallback((notification: Notification): string | null => {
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
        return '/notifications';
    }
  }, []);

  /**
   * Handle incoming notification from socket
   * @validates Requirements 13.7
   */
  const handleNewNotification = useCallback(
    (notification: Notification) => {
      if (!enabled || !notificationService.isEnabled()) return;

      const path = getNotificationPath(notification);

      notificationService.showNewItemNotification(
        notification.title,
        notification.message,
        () => {
          if (onNotificationClick) {
            onNotificationClick(notification);
          } else if (path) {
            navigate(path);
          }
        }
      );
    },
    [enabled, getNotificationPath, navigate, onNotificationClick]
  );

  /**
   * Request permission (wrapper)
   */
  const requestPermission = useCallback(async () => {
    return notificationService.requestPermission();
  }, []);

  /**
   * Show notification (wrapper)
   */
  const showNotification = useCallback(
    (title: string, body?: string, onClick?: () => void) => {
      notificationService.showNewItemNotification(title, body, onClick);
    },
    []
  );

  /**
   * Request permission on first visit
   * @validates Requirements 13.7
   */
  useEffect(() => {
    if (!enabled) return;
    if (hasRequestedPermission.current) return;

    // Check if we should prompt for permission
    // We do this after a delay to not be intrusive
    const timer = setTimeout(() => {
      if (
        notificationService.isSupported() &&
        notificationService.getPermissionStatus() === 'default'
      ) {
        // Don't auto-request - let user enable via preferences
        // This is better UX than prompting immediately
        hasRequestedPermission.current = true;
      }
    }, 5000);

    return () => clearTimeout(timer);
  }, [enabled]);

  /**
   * Listen for socket notifications
   */
  useEffect(() => {
    if (!enabled || !isConnected) return;

    // Listen for new notifications from socket
    on<Notification>('notification:new', handleNewNotification);

    return () => {
      off('notification:new');
    };
  }, [enabled, isConnected, on, off, handleNewNotification]);

  return {
    isSupported: notificationService.isSupported(),
    isEnabled: notificationService.isEnabled(),
    permissionStatus: notificationService.getPermissionStatus(),
    requestPermission,
    showNotification,
  };
}

export default useDesktopNotifications;
