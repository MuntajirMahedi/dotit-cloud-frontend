/**
 * Project API Service
 * Handles project-related API calls
 */

import { axiosInstance } from './axios';
import type {
  ApiResponse,
  PaginatedResponse,
  Project,
  ProjectStatus,
} from '@/types/api.types';

export interface CreateProjectRequest {
  name: string;
  description?: string;
  status?: ProjectStatus;
  startDate?: string;
  endDate?: string;
  manager: string;
  members?: string[];
  client?: string;
}

export interface UpdateProjectRequest extends Partial<CreateProjectRequest> {}

export interface ProjectFilters {
  status?: ProjectStatus;
  manager?: string;
  client?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface AddNoteRequest {
  text: string;
}

export const projectApi = {
  /**
   * Get all projects with optional filters
   */
  getProjects: (filters?: ProjectFilters) =>
    axiosInstance.get<PaginatedResponse<Project>>('/projects', { params: filters }),

  /**
   * Get project by ID
   */
  getProject: (id: string) =>
    axiosInstance.get<ApiResponse<Project>>(`/projects/${id}`),

  /**
   * Create a new project
   */
  createProject: (data: CreateProjectRequest) =>
    axiosInstance.post<ApiResponse<Project>>('/projects', data),

  /**
   * Update project
   */
  updateProject: (id: string, data: UpdateProjectRequest) =>
    axiosInstance.put<ApiResponse<Project>>(`/projects/${id}`, data),

  /**
   * Delete/Archive project
   */
  archiveProject: (id: string) =>
    axiosInstance.delete<ApiResponse<null>>(`/projects/${id}/archive`),

  /**
   * Add note to project
   */
  addNote: (projectId: string, data: AddNoteRequest) =>
    axiosInstance.post<ApiResponse<Project>>(`/projects/${projectId}/notes`, data),

  /**
   * Get project tasks
   */
  getProjectTasks: (projectId: string) =>
    axiosInstance.get<ApiResponse<Project>>(`/projects/${projectId}/tasks`),

  /**
   * Add member to project
   */
  addMember: (projectId: string, userId: string) =>
    axiosInstance.post<ApiResponse<Project>>(`/projects/${projectId}/members`, {
      userId,
    }),

  /**
   * Remove member from project
   */
  removeMember: (projectId: string, userId: string) =>
    axiosInstance.delete<ApiResponse<Project>>(
      `/projects/${projectId}/members/${userId}`
    ),
};

export default projectApi;
