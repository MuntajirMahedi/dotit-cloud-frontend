/**
 * Notification API Service
 * Handles notification-related API calls
 */

import { axiosInstance } from './axios';
import type { ApiResponse, PaginatedResponse, Notification } from '@/types/api.types';

export interface NotificationFilters {
  isRead?: boolean;
  type?: string;
  page?: number;
  limit?: number;
}

export interface NotificationPreferences {
  email: boolean;
  inApp: boolean;
  desktop: boolean;
  taskAssigned: boolean;
  taskCompleted: boolean;
  projectUpdated: boolean;
  invoiceSent: boolean;
  chatMessage: boolean;
}

export const notificationApi = {
  /**
   * Get all notifications with optional filters
   */
  getNotifications: (filters?: NotificationFilters) =>
    axiosInstance.get<PaginatedResponse<Notification>>('/notifications', {
      params: filters,
    }),

  /**
   * Get unread notification count
   */
  getUnreadCount: () =>
    axiosInstance.get<ApiResponse<{ count: number }>>('/notifications/unread-count'),

  /**
   * Mark notification as read
   */
  markAsRead: (id: string) =>
    axiosInstance.put<ApiResponse<Notification>>(`/notifications/${id}/read`),

  /**
   * Mark all notifications as read
   */
  markAllAsRead: () =>
    axiosInstance.put<ApiResponse<null>>('/notifications/read-all'),

  /**
   * Delete notification
   */
  deleteNotification: (id: string) =>
    axiosInstance.delete<ApiResponse<null>>(`/notifications/${id}`),

  /**
   * Get notification preferences
   */
  getPreferences: () =>
    axiosInstance.get<ApiResponse<NotificationPreferences>>(
      '/notifications/preferences'
    ),

  /**
   * Update notification preferences
   */
  updatePreferences: (preferences: Partial<NotificationPreferences>) =>
    axiosInstance.put<ApiResponse<NotificationPreferences>>(
      '/notifications/preferences',
      preferences
    ),
};

export default notificationApi;
