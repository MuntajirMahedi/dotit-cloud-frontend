/**
 * Client API Service
 * Handles client portal API calls
 */

import { axiosInstance } from './axios';
import type {
  ApiResponse,
  Project,
  Task,
  ClientFeedback,
} from '@/types/api.types';

export interface ClientDashboard {
  projects: Project[];
  recentTasks: Task[];
  pendingInvoices: number;
}

export interface CreateFeedbackRequest {
  rating: number;
  comment?: string;
}

export interface AddCommentRequest {
  content: string;
}

export const clientApi = {
  /**
   * Get client dashboard
   */
  getDashboard: () =>
    axiosInstance.get<ApiResponse<ClientDashboard>>('/client/dashboard'),

  /**
   * Get client's projects
   */
  getProjects: () =>
    axiosInstance.get<ApiResponse<Project[]>>('/client/projects'),

  /**
   * Get project details (client view)
   */
  getProject: (id: string) =>
    axiosInstance.get<ApiResponse<Project>>(`/client/projects/${id}`),

  /**
   * Get project tasks (client view)
   */
  getProjectTasks: (projectId: string) =>
    axiosInstance.get<ApiResponse<Task[]>>(`/client/projects/${projectId}/tasks`),

  /**
   * Add comment to task
   */
  addTaskComment: (taskId: string, data: AddCommentRequest) =>
    axiosInstance.post<ApiResponse<Task>>(`/client/tasks/${taskId}/comment`, data),

  /**
   * Submit project feedback
   */
  submitFeedback: (projectId: string, data: CreateFeedbackRequest) =>
    axiosInstance.post<ApiResponse<ClientFeedback>>(
      `/client-feedback/${projectId}`,
      data
    ),

  /**
   * Get feedback for project
   */
  getFeedback: (projectId: string) =>
    axiosInstance.get<ApiResponse<ClientFeedback[]>>(
      `/client-feedback/${projectId}`
    ),
};

export default clientApi;
