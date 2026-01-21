/**
 * User API Service
 * Handles user-related API calls
 */

import { axiosInstance } from './axios';
import type { ApiResponse, PaginatedResponse, User } from '@/types/api.types';

export interface UpdateUserRequest {
  name?: string;
  email?: string;
  phone?: string;
  avatar?: string;
}

export interface UpdatePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface ChangeRoleRequest {
  roleId: string;
}

export interface UserFilters {
  isActive?: boolean;
  role?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export const userApi = {
  /**
   * Get all users in workspace
   */
  getUsers: (filters?: UserFilters) =>
    axiosInstance.get<PaginatedResponse<User>>('/users', { params: filters }),

  /**
   * Get user by ID
   */
  getUser: (id: string) => axiosInstance.get<ApiResponse<User>>(`/users/${id}`),

  /**
   * Get current user profile
   */
  getMe: () => axiosInstance.get<ApiResponse<User>>('/users/me'),

  /**
   * Update current user profile
   */
  updateMe: (data: UpdateUserRequest) =>
    axiosInstance.put<ApiResponse<User>>('/users/me', data),

  /**
   * Update password
   */
  updatePassword: (data: UpdatePasswordRequest) =>
    axiosInstance.put<ApiResponse<null>>('/users/me/password', data),

  /**
   * Update user by ID (admin only)
   */
  updateUser: (id: string, data: UpdateUserRequest) =>
    axiosInstance.put<ApiResponse<User>>(`/users/${id}`, data),

  /**
   * Change user role
   */
  changeRole: (userId: string, data: ChangeRoleRequest) =>
    axiosInstance.put<ApiResponse<User>>(`/users/${userId}/role`, data),

  /**
   * Toggle user active status
   */
  toggleStatus: (userId: string) =>
    axiosInstance.put<ApiResponse<User>>(`/users/${userId}/status`),

  /**
   * Remove user from workspace
   */
  removeUser: (userId: string) =>
    axiosInstance.delete<ApiResponse<null>>(`/users/${userId}`),

  /**
   * Upload avatar
   */
  uploadAvatar: (file: File) => {
    const formData = new FormData();
    formData.append('avatar', file);
    return axiosInstance.post<ApiResponse<{ url: string }>>('/users/me/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
};

export default userApi;
