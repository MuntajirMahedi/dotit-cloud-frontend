/**
 * Tracking Link API Service
 * Handles tracking link API calls for client project sharing
 */

import { axiosInstance } from './axios';
import type { ApiResponse, PaginatedResponse, TrackingLink, Project } from '@/types/api.types';

export interface CreateTrackingLinkRequest {
  project: string;
  sections: {
    tasks: boolean;
    invoices: boolean;
    activity: boolean;
  };
  expiresAt?: string;
  passphrase?: string;
}

export interface TrackingLinkFilters {
  project?: string;
  page?: number;
  limit?: number;
}

export interface PublicTrackingData {
  project: Project;
  sections: {
    tasks: boolean;
    invoices: boolean;
    activity: boolean;
  };
  tasks?: {
    _id: string;
    title: string;
    status: string;
    progress: number;
  }[];
  invoices?: {
    _id: string;
    invoiceNumber: string;
    status: string;
    grandTotal: number;
  }[];
  activity?: {
    action: string;
    entityType: string;
    createdAt: string;
  }[];
}

export const trackingApi = {
  /**
   * Get all tracking links
   */
  getTrackingLinks: (filters?: TrackingLinkFilters) =>
    axiosInstance.get<PaginatedResponse<TrackingLink>>('/tracking', {
      params: filters,
    }),

  /**
   * Get tracking link by ID
   */
  getTrackingLink: (id: string) =>
    axiosInstance.get<ApiResponse<TrackingLink>>(`/tracking/${id}`),

  /**
   * Create a new tracking link
   */
  createTrackingLink: (data: CreateTrackingLinkRequest) =>
    axiosInstance.post<ApiResponse<TrackingLink>>('/tracking', data),

  /**
   * Update tracking link
   */
  updateTrackingLink: (id: string, data: Partial<CreateTrackingLinkRequest>) =>
    axiosInstance.put<ApiResponse<TrackingLink>>(`/tracking/${id}`, data),

  /**
   * Revoke/Delete tracking link
   */
  revokeTrackingLink: (id: string) =>
    axiosInstance.delete<ApiResponse<null>>(`/tracking/${id}`),

  /**
   * Access public tracking page
   */
  getPublicTracking: (token: string, passphrase?: string) =>
    axiosInstance.post<ApiResponse<PublicTrackingData>>(`/tracking/public/${token}`, {
      passphrase,
    }),
};

export default trackingApi;
