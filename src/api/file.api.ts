/**
 * File API Service
 * Handles file upload and management API calls
 */

import { axiosInstance } from './axios';
import type { ApiResponse, PaginatedResponse, File } from '@/types/api.types';

// Base URL for static files (without /api)
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const STATIC_BASE_URL = API_BASE_URL.replace('/api', '');

export interface FileFilters {
  mimeType?: string;
  module?: string;
  entityId?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface LinkFileRequest {
  module: string;
  entityId: string;
}

export interface UploadProgressCallback {
  (progress: number): void;
}

/**
 * Get full URL for a file (for images, downloads, etc.)
 * Converts relative path like /uploads/files/xxx to full URL
 */
export const getFileUrl = (fileUrl: string): string => {
  if (!fileUrl) return '';
  // If already a full URL, return as-is
  if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
    return fileUrl;
  }
  // Prepend static base URL
  return `${STATIC_BASE_URL}${fileUrl}`;
};

export const fileApi = {
  /**
   * Get all files with optional filters
   */
  getFiles: (filters?: FileFilters) =>
    axiosInstance.get<PaginatedResponse<File>>('/files', { params: filters }),

  /**
   * Get file by ID
   */
  getFile: (id: string) => axiosInstance.get<ApiResponse<File>>(`/files/${id}`),

  /**
   * Upload a single file
   */
  uploadFile: (
    file: globalThis.File,
    linkedTo?: LinkFileRequest,
    onProgress?: UploadProgressCallback
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    if (linkedTo) {
      formData.append('module', linkedTo.module);
      formData.append('entityId', linkedTo.entityId);
    }

    return axiosInstance.post<ApiResponse<File>>('/files/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(progress);
        }
      },
    });
  },

  /**
   * Upload multiple files
   */
  uploadFiles: (
    files: globalThis.File[],
    linkedTo?: LinkFileRequest,
    onProgress?: UploadProgressCallback
  ) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });
    if (linkedTo) {
      formData.append('module', linkedTo.module);
      formData.append('entityId', linkedTo.entityId);
    }

    return axiosInstance.post<ApiResponse<File[]>>('/files/upload-multiple', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(progress);
        }
      },
    });
  },

  /**
   * Delete file
   */
  deleteFile: (id: string) =>
    axiosInstance.delete<ApiResponse<null>>(`/files/${id}`),

  /**
   * Download file
   */
  downloadFile: (id: string) =>
    axiosInstance.get<Blob>(`/files/${id}/download`, {
      responseType: 'blob',
    }),

  /**
   * Get file preview URL
   */
  getPreviewUrl: (id: string) => `${axiosInstance.defaults.baseURL}/files/${id}/preview`,
};

export default fileApi;
