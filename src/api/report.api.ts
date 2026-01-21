/**
 * Report API Service
 * Handles report-related API calls
 */

import { axiosInstance } from './axios';
import type { ApiResponse, ActivityLog } from '@/types/api.types';

export interface DashboardStats {
  totalProjects: number;
  activeEmployees: number;
  totalTasks: number;
  pendingApprovals: number;
  overdueTasks: number;
}

export interface TaskStatusReport {
  todo: number;
  in_progress: number;
  review: number;
  completed: number;
}

export interface UserPerformanceSummary {
  teamMembers: number;
  tasksCompleted: number;
  totalTimeMinutes: number;
  avgTasksPerMember: number;
}

export interface UserPerformanceItem {
  id: string;
  name: string;
  tasksCompleted: number;
  timeMinutes: number;
}

export interface UserPerformanceReport {
  summary: UserPerformanceSummary;
  users: UserPerformanceItem[];
}

export interface ProjectProgress {
  projectId: string;
  projectName: string;
  totalTasks: number;
  completedTasks: number;
  progress: number;
}

export interface ReportFilters {
  startDate?: string;
  endDate?: string;
  projectId?: string;
  userId?: string;
}

export const reportApi = {
  /**
   * Get dashboard statistics
   */
  getDashboard: () =>
    axiosInstance.get<ApiResponse<DashboardStats>>('/reports/dashboard'),

  /**
   * Get task status report
   */
  getTaskStatus: (filters?: ReportFilters) =>
    axiosInstance.get<ApiResponse<TaskStatusReport>>('/reports/tasks/status', {
      params: filters,
    }),

  /**
   * Get user performance report
   */
  getUserPerformance: (filters?: ReportFilters) =>
    axiosInstance.get<ApiResponse<UserPerformanceReport>>('/reports/users/performance', {
      params: filters,
    }),

  /**
   * Get project progress report
   */
  getProjectProgress: (filters?: ReportFilters) =>
    axiosInstance.get<ApiResponse<ProjectProgress[]>>('/reports/projects/progress', {
      params: filters,
    }),

  /**
   * Get activity feed
   */
  getActivity: (filters?: ReportFilters & { page?: number; limit?: number }) =>
    axiosInstance.get<ApiResponse<ActivityLog[]>>('/reports/activity', {
      params: filters,
    }),
};

export default reportApi;
