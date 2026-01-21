/**
 * Workspace API Service
 * Handles workspace-related API calls
 */

import { axiosInstance } from './axios';
import type { ApiResponse, Workspace, User, Role } from '@/types/api.types';

export interface InviteUserRequest {
  email: string;
  roleId?: string;
}

export interface WorkspaceMemberResponse {
  user: User;
  role: Role;
  joinedAt: string;
}

export const workspaceApi = {
  /**
   * Get all workspaces for current user
   */
  getMyWorkspaces: () =>
    axiosInstance.get<ApiResponse<Workspace[]>>('/workspace/my'),

  /**
   * Get workspace by ID
   */
  getWorkspace: (id: string) =>
    axiosInstance.get<ApiResponse<Workspace>>(`/workspace/${id}`),

  /**
   * Update workspace
   */
  updateWorkspace: (id: string, data: Partial<Workspace>) =>
    axiosInstance.put<ApiResponse<Workspace>>(`/workspace/${id}`, data),

  /**
   * Get workspace members
   */
  getMembers: (workspaceId: string) =>
    axiosInstance.get<ApiResponse<WorkspaceMemberResponse[]>>(
      `/workspace/${workspaceId}/members`
    ),

  /**
   * Invite user to workspace
   */
  inviteUser: (data: InviteUserRequest) =>
    axiosInstance.post<ApiResponse<{ inviteToken: string }>>('/workspace/invite', data),

  /**
   * Accept workspace invitation
   */
  acceptInvite: (token: string) =>
    axiosInstance.post<ApiResponse<Workspace>>(`/workspace/accept/${token}`),

  /**
   * Remove user from workspace
   */
  removeUser: (userId: string) =>
    axiosInstance.delete<ApiResponse<null>>(`/workspace/users/${userId}`),
};

export default workspaceApi;
