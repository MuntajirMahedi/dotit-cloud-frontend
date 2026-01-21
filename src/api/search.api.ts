/**
 * Search API Service
 * Handles global search API calls
 */

import { axiosInstance } from './axios';
import type { SearchResponse } from '@/types/api.types';

export interface SearchFilters {
  query: string;
  types?: ('project' | 'task' | 'user' | 'invoice' | 'lead' | 'file')[];
  limit?: number;
}

export const searchApi = {
  /**
   * Global search across all entities
   */
  search: (filters: SearchFilters) =>
    axiosInstance.get<SearchResponse>('/search', { params: filters }),

  /**
   * Search projects only
   */
  searchProjects: (query: string, limit?: number) =>
    axiosInstance.get<SearchResponse>('/search', {
      params: { query, types: ['project'], limit },
    }),

  /**
   * Search tasks only
   */
  searchTasks: (query: string, limit?: number) =>
    axiosInstance.get<SearchResponse>('/search', {
      params: { query, types: ['task'], limit },
    }),

  /**
   * Search users only
   */
  searchUsers: (query: string, limit?: number) =>
    axiosInstance.get<SearchResponse>('/search', {
      params: { query, types: ['user'], limit },
    }),
};

export default searchApi;
