/**
 * Lead API Service
 * Handles lead-related API calls
 */

import { axiosInstance } from './axios';
import type {
  ApiResponse,
  PaginatedResponse,
  Lead,
  LeadStatus,
  User,
} from '@/types/api.types';

export interface CreateLeadRequest {
  name: string;
  email?: string;
  phone?: string;
  source?: string;
  status?: LeadStatus;
  assignedTo?: string;
  notes?: string;
}

export interface UpdateLeadRequest extends Partial<CreateLeadRequest> {}

export interface LeadFilters {
  status?: LeadStatus;
  assignedTo?: string;
  source?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ConvertLeadResponse {
  lead: Lead;
  client: User;
}

export const leadApi = {
  /**
   * Get all leads with optional filters
   */
  getLeads: (filters?: LeadFilters) =>
    axiosInstance.get<PaginatedResponse<Lead>>('/leads', { params: filters }),

  /**
   * Get lead by ID
   */
  getLead: (id: string) => axiosInstance.get<ApiResponse<Lead>>(`/leads/${id}`),

  /**
   * Create a new lead
   */
  createLead: (data: CreateLeadRequest) =>
    axiosInstance.post<ApiResponse<Lead>>('/leads', data),

  /**
   * Update lead
   */
  updateLead: (id: string, data: UpdateLeadRequest) =>
    axiosInstance.put<ApiResponse<Lead>>(`/leads/${id}`, data),

  /**
   * Delete lead
   */
  deleteLead: (id: string) =>
    axiosInstance.delete<ApiResponse<null>>(`/leads/${id}`),

  /**
   * Update lead status (for Kanban drag-drop)
   */
  updateStatus: (id: string, status: LeadStatus) =>
    axiosInstance.put<ApiResponse<Lead>>(`/leads/${id}`, { status }),

  /**
   * Convert lead to client
   */
  convertToClient: (id: string) =>
    axiosInstance.post<ApiResponse<ConvertLeadResponse>>(`/leads/${id}/convert`),
};

export default leadApi;
