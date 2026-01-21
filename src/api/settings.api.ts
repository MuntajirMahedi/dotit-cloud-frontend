/**
 * Settings API Service
 * Handles workspace settings API calls
 */

import { axiosInstance } from './axios';
import type { ApiResponse, Settings } from '@/types/api.types';

export interface UpdateSettingsRequest {
  branding?: {
    logo?: string;
    primaryColor?: string;
    companyName?: string;
  };
  notifications?: {
    email: boolean;
    inApp: boolean;
  };
}

export const settingsApi = {
  /**
   * Get workspace settings
   */
  getSettings: () => axiosInstance.get<ApiResponse<Settings>>('/settings'),

  /**
   * Update workspace settings
   */
  updateSettings: (data: UpdateSettingsRequest) =>
    axiosInstance.put<ApiResponse<Settings>>('/settings', data),

  /**
   * Reset settings to defaults
   */
  resetSettings: () => axiosInstance.delete<ApiResponse<Settings>>('/settings'),

  /**
   * Upload branding logo
   */
  uploadLogo: (file: File) => {
    const formData = new FormData();
    formData.append('logo', file);
    return axiosInstance.post<ApiResponse<{ url: string }>>('/settings/logo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
};

export default settingsApi;
