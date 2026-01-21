/**
 * Role API Service
 * Handles role and permission-related API calls
 */

import { axiosInstance } from './axios';
import type { ApiResponse, Role, Permission } from '@/types/api.types';

export interface CreateRoleRequest {
  name: string;
  permissions: string[];
}

export interface UpdateRoleRequest {
  name?: string;
}

export interface UpdatePermissionsRequest {
  permissions: string[];
}

export const roleApi = {
  /**
   * Get all roles in workspace
   */
  getRoles: () => axiosInstance.get<ApiResponse<Role[]>>('/roles'),

  /**
   * Get role by ID
   */
  getRole: (id: string) => axiosInstance.get<ApiResponse<Role>>(`/roles/${id}`),

  /**
   * Create a new role
   */
  createRole: (data: CreateRoleRequest) =>
    axiosInstance.post<ApiResponse<Role>>('/roles', data),

  /**
   * Update role name
   */
  updateRole: (id: string, data: UpdateRoleRequest) =>
    axiosInstance.put<ApiResponse<Role>>(`/roles/${id}`, data),

  /**
   * Update role permissions
   */
  updatePermissions: (roleId: string, data: UpdatePermissionsRequest) =>
    axiosInstance.put<ApiResponse<Role>>(`/roles/${roleId}/permissions`, data),

  /**
   * Delete role
   */
  deleteRole: (id: string) =>
    axiosInstance.delete<ApiResponse<null>>(`/roles/${id}`),

  /**
   * Get all available permissions
   */
  getPermissions: () =>
    axiosInstance.get<ApiResponse<Permission[]>>('/permissions'),
};

export default roleApi;
