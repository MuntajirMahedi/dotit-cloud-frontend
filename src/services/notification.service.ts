/**
 * Notification Service
 *
 * Handles desktop/browser notifications:
 * - Request permission on first visit
 * - Show browser notifications for new items
 *
 * @validates Requirements 13.7
 */

// ============ Types ============

export interface DesktopNotificationOptions {
  title: string;
  body?: string;
  icon?: string;
  tag?: string;
  requireInteraction?: boolean;
  onClick?: () => void;
}

export type NotificationPermissionStatus = 'granted' | 'denied' | 'default' | 'unsupported';

// ============ Constants ============

const DEFAULT_ICON = '/vite.svg'; // Default app icon
const PERMISSION_STORAGE_KEY = 'notification_permission_requested';

// ============ Service ============

class NotificationService {
  private permissionRequested: boolean = false;

  constructor() {
    // Check if permission was already requested
    this.permissionRequested = localStorage.getItem(PERMISSION_STORAGE_KEY) === 'true';
  }

  /**
   * Check if browser supports notifications
   */
  isSupported(): boolean {
    return 'Notification' in window;
  }

  /**
   * Get current permission status
   */
  getPermissionStatus(): NotificationPermissionStatus {
    if (!this.isSupported()) {
      return 'unsupported';
    }
    return Notification.permission as NotificationPermissionStatus;
  }

  /**
   * Check if notifications are enabled
   */
  isEnabled(): boolean {
    return this.getPermissionStatus() === 'granted';
  }

  /**
   * Request notification permission
   * @validates Requirements 13.7
   */
  async requestPermission(): Promise<NotificationPermissionStatus> {
    if (!this.isSupported()) {
      console.warn('Desktop notifications are not supported in this browser');
      return 'unsupported';
    }

    // Already granted
    if (Notification.permission === 'granted') {
      return 'granted';
    }

    // Already denied - can't request again
    if (Notification.permission === 'denied') {
      return 'denied';
    }

    try {
      const permission = await Notification.requestPermission();
      // Mark as requested
      localStorage.setItem(PERMISSION_STORAGE_KEY, 'true');
      this.permissionRequested = true;
      return permission as NotificationPermissionStatus;
    } catch (error) {
      console.error('Failed to request notification permission:', error);
      return 'denied';
    }
  }

  /**
   * Request permission on first visit (non-intrusive)
   * Only requests if not already requested and user has been active
   * @validates Requirements 13.7
   */
  async requestPermissionOnFirstVisit(): Promise<void> {
    if (!this.isSupported()) return;
    if (this.permissionRequested) return;
    if (Notification.permission !== 'default') return;

    // Don't request immediately - wait for user interaction
    // This is handled by the preferences modal instead
  }

  /**
   * Show a desktop notification
   * @validates Requirements 13.7
   */
  show(options: DesktopNotificationOptions): Notification | null {
    if (!this.isEnabled()) {
      console.warn('Desktop notifications are not enabled');
      return null;
    }

    try {
      const notification = new Notification(options.title, {
        body: options.body,
        icon: options.icon || DEFAULT_ICON,
        tag: options.tag,
        requireInteraction: options.requireInteraction || false,
      });

      // Handle click
      if (options.onClick) {
        notification.onclick = () => {
          window.focus();
          options.onClick?.();
          notification.close();
        };
      }

      // Auto-close after 5 seconds if not requiring interaction
      if (!options.requireInteraction) {
        setTimeout(() => {
          notification.close();
        }, 5000);
      }

      return notification;
    } catch (error) {
      console.error('Failed to show notification:', error);
      return null;
    }
  }

  /**
   * Show notification for a new item
   * @validates Requirements 13.7
   */
  showNewItemNotification(
    title: string,
    message?: string,
    onClick?: () => void
  ): Notification | null {
    return this.show({
      title,
      body: message,
      onClick,
    });
  }

  /**
   * Show notification for a task assignment
   */
  showTaskAssignedNotification(
    taskTitle: string,
    projectName?: string,
    onClick?: () => void
  ): Notification | null {
    return this.show({
      title: 'New Task Assigned',
      body: projectName ? `${taskTitle} in ${projectName}` : taskTitle,
      tag: 'task-assigned',
      onClick,
    });
  }

  /**
   * Show notification for a new message
   */
  showMessageNotification(
    senderName: string,
    messagePreview: string,
    onClick?: () => void
  ): Notification | null {
    return this.show({
      title: `Message from ${senderName}`,
      body: messagePreview,
      tag: 'new-message',
      onClick,
    });
  }

  /**
   * Show notification for project update
   */
  showProjectUpdateNotification(
    projectName: string,
    updateType: string,
    onClick?: () => void
  ): Notification | null {
    return this.show({
      title: 'Project Updated',
      body: `${projectName}: ${updateType}`,
      tag: 'project-update',
      onClick,
    });
  }

  /**
   * Show notification for invoice
   */
  showInvoiceNotification(
    invoiceNumber: string,
    status: 'sent' | 'paid' | 'overdue',
    onClick?: () => void
  ): Notification | null {
    const titles = {
      sent: 'Invoice Sent',
      paid: 'Invoice Paid',
      overdue: 'Invoice Overdue',
    };

    return this.show({
      title: titles[status],
      body: `Invoice #${invoiceNumber}`,
      tag: `invoice-${status}`,
      requireInteraction: status === 'overdue',
      onClick,
    });
  }
}

// Export singleton instance
export const notificationService = new NotificationService();

export default notificationService;
