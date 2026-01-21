/**
 * Invoice API Service
 * Handles invoice-related API calls
 */

import { axiosInstance } from './axios';
import type {
  ApiResponse,
  PaginatedResponse,
  Invoice,
  InvoiceStatus,
  InvoiceItem,
} from '@/types/api.types';

export interface CreateInvoiceRequest {
  project?: string;
  client?: string;
  items: InvoiceItem[];
  tax?: number;
  dueDate?: string;
  branding?: {
    logo?: string;
    primaryColor?: string;
    companyName?: string;
  };
}

export interface UpdateInvoiceRequest extends Partial<CreateInvoiceRequest> {
  status?: InvoiceStatus;
}

export interface InvoiceFilters {
  status?: InvoiceStatus;
  client?: string;
  project?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export const invoiceApi = {
  /**
   * Get all invoices with optional filters
   */
  getInvoices: (filters?: InvoiceFilters) =>
    axiosInstance.get<PaginatedResponse<Invoice>>('/invoices', { params: filters }),

  /**
   * Get invoice by ID
   */
  getInvoice: (id: string) =>
    axiosInstance.get<ApiResponse<Invoice>>(`/invoices/${id}`),

  /**
   * Create a new invoice
   */
  createInvoice: (data: CreateInvoiceRequest) =>
    axiosInstance.post<ApiResponse<Invoice>>('/invoices', data),

  /**
   * Update invoice
   */
  updateInvoice: (id: string, data: UpdateInvoiceRequest) =>
    axiosInstance.put<ApiResponse<Invoice>>(`/invoices/${id}`, data),

  /**
   * Delete invoice
   */
  deleteInvoice: (id: string) =>
    axiosInstance.delete<ApiResponse<null>>(`/invoices/${id}`),

  /**
   * Send invoice to client
   */
  sendInvoice: (id: string) =>
    axiosInstance.post<ApiResponse<Invoice>>(`/invoices/${id}/send`),

  /**
   * Mark invoice as paid
   */
  markAsPaid: (id: string) =>
    axiosInstance.post<ApiResponse<Invoice>>(`/invoices/${id}/paid`),

  /**
   * Download invoice PDF
   */
  downloadPdf: (id: string) =>
    axiosInstance.get<Blob>(`/invoices/${id}/pdf`, {
      responseType: 'blob',
    }),

  /**
   * Generate invoice from task timers
   */
  generateFromTimers: (projectId: string, taskIds: string[]) =>
    axiosInstance.post<ApiResponse<Invoice>>('/invoices/from-timers', {
      projectId,
      taskIds,
    }),
};

export default invoiceApi;
