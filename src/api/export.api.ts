/**
 * Export API Service
 * Handles data export API calls with progress tracking
 *
 * @validates Requirements 15.1-15.5
 */

import { axiosInstance } from './axios';

export interface ExportFilters {
  startDate?: string;
  endDate?: string;
  projectId?: string;
  userId?: string;
}

export interface ExportOptions {
  filters?: ExportFilters;
  onProgress?: (progress: number) => void;
}

/**
 * Helper to trigger file download from blob
 * @validates Requirements 15.4, 15.5
 */
const downloadBlob = (blob: Blob, filename: string) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

/**
 * Create export request with progress tracking
 * @validates Requirements 15.4
 */
const createExportRequest = async (
  endpoint: string,
  filename: string,
  options?: ExportOptions
) => {
  const response = await axiosInstance.get<Blob>(endpoint, {
    params: options?.filters,
    responseType: 'blob',
    onDownloadProgress: (progressEvent) => {
      if (options?.onProgress && progressEvent.total) {
        const progress = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        options.onProgress(progress);
      }
    },
  });
  downloadBlob(response.data, filename);
  return response;
};

export const exportApi = {
  /**
   * Export projects to PDF
   * @validates Requirements 15.1
   */
  exportProjectsPdf: async (filters?: ExportFilters, onProgress?: (progress: number) => void) => {
    return createExportRequest(
      '/exports/projects/pdf',
      `projects-${Date.now()}.pdf`,
      { filters, onProgress }
    );
  },

  /**
   * Export projects to Excel
   * @validates Requirements 15.1
   */
  exportProjectsExcel: async (filters?: ExportFilters, onProgress?: (progress: number) => void) => {
    return createExportRequest(
      '/exports/projects/excel',
      `projects-${Date.now()}.xlsx`,
      { filters, onProgress }
    );
  },

  /**
   * Export tasks to PDF
   * @validates Requirements 15.2
   */
  exportTasksPdf: async (filters?: ExportFilters, onProgress?: (progress: number) => void) => {
    return createExportRequest(
      '/exports/tasks/pdf',
      `tasks-${Date.now()}.pdf`,
      { filters, onProgress }
    );
  },

  /**
   * Export tasks to Excel
   * @validates Requirements 15.2
   */
  exportTasksExcel: async (filters?: ExportFilters, onProgress?: (progress: number) => void) => {
    return createExportRequest(
      '/exports/tasks/excel',
      `tasks-${Date.now()}.xlsx`,
      { filters, onProgress }
    );
  },

  /**
   * Export daily summaries to PDF
   * @validates Requirements 15.3
   */
  exportDailySummariesPdf: async (filters?: ExportFilters, onProgress?: (progress: number) => void) => {
    return createExportRequest(
      '/exports/summaries/daily/pdf',
      `daily-summaries-${Date.now()}.pdf`,
      { filters, onProgress }
    );
  },

  /**
   * Export weekly summaries to PDF
   * @validates Requirements 15.3
   */
  exportWeeklySummariesPdf: async (filters?: ExportFilters, onProgress?: (progress: number) => void) => {
    return createExportRequest(
      '/exports/summaries/weekly/pdf',
      `weekly-summaries-${Date.now()}.pdf`,
      { filters, onProgress }
    );
  },

  /**
   * Export invoices to PDF
   */
  exportInvoicesPdf: async (filters?: ExportFilters, onProgress?: (progress: number) => void) => {
    return createExportRequest(
      '/exports/invoices/pdf',
      `invoices-${Date.now()}.pdf`,
      { filters, onProgress }
    );
  },
};

export default exportApi;
