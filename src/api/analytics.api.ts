/**
 * Analytics API Service
 * Handles analytics-related API calls
 */

import { axiosInstance } from './axios';
import type { ApiResponse } from '@/types/api.types';

export interface TaskAnalytics {
  daily: {
    date: string;
    created: number;
    completed: number;
  }[];
  weekly: {
    week: string;
    created: number;
    completed: number;
  }[];
  byStatus: {
    status: string;
    count: number;
  }[];
  byPriority: {
    priority: string;
    count: number;
  }[];
}

export interface TeamAnalytics {
  members: {
    userId: string;
    userName: string;
    tasksCompleted: number;
    hoursLogged: number;
    projectsContributed: number;
  }[];
  topPerformers: {
    userId: string;
    userName: string;
    score: number;
  }[];
}

export interface ProjectAnalytics {
  byStatus: {
    status: string;
    count: number;
  }[];
  completionTrend: {
    month: string;
    completed: number;
  }[];
  averageCompletionTime: number;
}

export interface AnalyticsFilters {
  startDate?: string;
  endDate?: string;
  projectId?: string;
  userId?: string;
  granularity?: 'daily' | 'weekly' | 'monthly';
}

export const analyticsApi = {
  /**
   * Get task analytics
   */
  getTaskAnalytics: (filters?: AnalyticsFilters) =>
    axiosInstance.get<ApiResponse<TaskAnalytics>>('/analytics/tasks', {
      params: filters,
    }),

  /**
   * Get team analytics
   */
  getTeamAnalytics: (filters?: AnalyticsFilters) =>
    axiosInstance.get<ApiResponse<TeamAnalytics>>('/analytics/team', {
      params: filters,
    }),

  /**
   * Get project analytics
   */
  getProjectAnalytics: (filters?: AnalyticsFilters) =>
    axiosInstance.get<ApiResponse<ProjectAnalytics>>('/analytics/projects', {
      params: filters,
    }),

  /**
   * Get time tracking analytics
   */
  getTimeAnalytics: (filters?: AnalyticsFilters) =>
    axiosInstance.get<
      ApiResponse<{
        totalHours: number;
        byProject: { projectId: string; projectName: string; hours: number }[];
        byUser: { userId: string; userName: string; hours: number }[];
        trend: { date: string; hours: number }[];
      }>
    >('/analytics/time', { params: filters }),
};

export default analyticsApi;
