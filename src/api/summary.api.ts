/**
 * Summary API Service
 * Handles daily and weekly summary API calls
 */

import { axiosInstance } from './axios';
import type {
  ApiResponse,
  PaginatedResponse,
  DailySummary,
  WeeklySummary,
} from '@/types/api.types';

export interface CreateDailySummaryRequest {
  date?: string;
  tasksWorkedOn: string[];
  tasksCompleted: string[];
  timeSpent: number;
  blockers?: string;
  notes?: string;
}

export interface SummaryFilters {
  userId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export const summaryApi = {
  // ============ Daily Summaries ============

  /**
   * Get my daily summaries
   */
  getMyDailySummaries: (filters?: SummaryFilters) =>
    axiosInstance.get<PaginatedResponse<DailySummary>>('/summaries/daily/me', {
      params: filters,
    }),

  /**
   * Get all daily summaries (manager view)
   */
  getAllDailySummaries: (filters?: SummaryFilters) =>
    axiosInstance.get<PaginatedResponse<DailySummary>>('/summaries/daily', {
      params: filters,
    }),

  /**
   * Get daily summary by ID
   */
  getDailySummary: (id: string) =>
    axiosInstance.get<ApiResponse<DailySummary>>(`/summaries/daily/${id}`),

  /**
   * Create daily summary
   */
  createDailySummary: (data: CreateDailySummaryRequest) =>
    axiosInstance.post<ApiResponse<DailySummary>>('/summaries/daily', data),

  /**
   * Update daily summary
   */
  updateDailySummary: (id: string, data: Partial<CreateDailySummaryRequest>) =>
    axiosInstance.put<ApiResponse<DailySummary>>(`/summaries/daily/${id}`, data),

  /**
   * Delete daily summary
   */
  deleteDailySummary: (id: string) =>
    axiosInstance.delete<ApiResponse<null>>(`/summaries/daily/${id}`),

  // ============ Weekly Summaries ============

  /**
   * Get weekly summaries
   */
  getWeeklySummaries: (filters?: SummaryFilters) =>
    axiosInstance.get<PaginatedResponse<WeeklySummary>>('/summaries/weekly', {
      params: filters,
    }),

  /**
   * Get weekly summary by ID
   */
  getWeeklySummary: (id: string) =>
    axiosInstance.get<ApiResponse<WeeklySummary>>(`/summaries/weekly/${id}`),

  /**
   * Generate weekly summary
   */
  generateWeeklySummary: (weekStart?: string) =>
    axiosInstance.post<ApiResponse<WeeklySummary>>('/summaries/weekly/generate', {
      weekStart,
    }),
};

export default summaryApi;
