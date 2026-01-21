/**
 * System API Service
 * Handles system administration API calls
 */

import { axiosInstance } from './axios';
import type { ApiResponse, SystemHealth } from '@/types/api.types';

export interface SystemError {
  _id: string;
  message: string;
  stack?: string;
  endpoint?: string;
  userId?: string;
  createdAt: string;
}

export interface CleanupResult {
  deletedFiles: number;
  freedSpace: number;
}

export const systemApi = {
  /**
   * Get system health status
   */
  getHealth: () => axiosInstance.get<ApiResponse<SystemHealth>>('/system/health'),

  /**
   * Get system errors
   */
  getErrors: (page?: number, limit?: number) =>
    axiosInstance.get<ApiResponse<SystemError[]>>('/system/errors', {
      params: { page, limit },
    }),

  /**
   * Clear system errors
   */
  clearErrors: () => axiosInstance.delete<ApiResponse<null>>('/system/errors'),

  /**
   * Run file cleanup
   */
  cleanupFiles: () =>
    axiosInstance.post<ApiResponse<CleanupResult>>('/system/cleanup-files'),

  /**
   * Toggle maintenance mode
   */
  toggleMaintenance: (enabled: boolean) =>
    axiosInstance.post<ApiResponse<{ maintenanceMode: boolean }>>(
      '/system/maintenance',
      { enabled }
    ),

  /**
   * Get maintenance mode status
   */
  getMaintenanceStatus: () =>
    axiosInstance.get<ApiResponse<{ maintenanceMode: boolean }>>(
      '/system/maintenance'
    ),
};

export default systemApi;
