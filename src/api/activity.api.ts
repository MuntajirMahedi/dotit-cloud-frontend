/**
 * Activity Log API Service
 * Handles activity log API calls
 */

import { axiosInstance } from './axios';
import type { ApiResponse, PaginatedResponse, ActivityLog } from '@/types/api.types';

export interface ActivityFilters {
  entityType?: string;
  userId?: string;
  action?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export const activityApi = {
  /**
   * Get activity logs with optional filters
   */
  getActivityLogs: (filters?: ActivityFilters) =>
    axiosInstance.get<PaginatedResponse<ActivityLog>>('/activity-logs', {
      params: filters,
    }),

  /**
   * Get activity log by ID
   */
  getActivityLog: (id: string) =>
    axiosInstance.get<ApiResponse<ActivityLog>>(`/activity-logs/${id}`),

  /**
   * Delete activity log
   */
  deleteActivityLog: (id: string) =>
    axiosInstance.delete<ApiResponse<null>>(`/activity-logs/${id}`),

  /**
   * Get activity for specific entity
   */
  getEntityActivity: (entityType: string, entityId: string) =>
    axiosInstance.get<ApiResponse<ActivityLog[]>>(
      `/activity-logs/entity/${entityType}/${entityId}`
    ),
};

export default activityApi;
