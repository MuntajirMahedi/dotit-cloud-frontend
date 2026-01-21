/**
 * Chat API Service
 * Handles chat-related API calls
 */

import { axiosInstance } from './axios';
import type { ApiResponse, PaginatedResponse, Chat, ChatType } from '@/types/api.types';

export interface CreateChatRequest {
  type: ChatType;
  name?: string;
  participants: string[];
  taskId?: string;
  clientId?: string;
}

export interface UpdateChatRequest {
  name?: string;
  isArchived?: boolean;
}

export interface ChatFilters {
  type?: ChatType;
  isArchived?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export const chatApi = {
  /**
   * Get all chats for current user
   */
  getChats: (filters?: ChatFilters) =>
    axiosInstance.get<PaginatedResponse<Chat>>('/chats', { params: filters }),

  /**
   * Get chat by ID
   */
  getChat: (id: string) => axiosInstance.get<ApiResponse<Chat>>(`/chats/${id}`),

  /**
   * Create a new chat
   */
  createChat: (data: CreateChatRequest) =>
    axiosInstance.post<ApiResponse<Chat>>('/chats', data),

  /**
   * Update chat
   */
  updateChat: (id: string, data: UpdateChatRequest) =>
    axiosInstance.put<ApiResponse<Chat>>(`/chats/${id}`, data),

  /**
   * Archive chat
   */
  archiveChat: (id: string) =>
    axiosInstance.put<ApiResponse<Chat>>(`/chats/${id}`, { isArchived: true }),

  /**
   * Add participant to chat
   */
  addParticipant: (chatId: string, userId: string) =>
    axiosInstance.post<ApiResponse<Chat>>(`/chats/${chatId}/participants`, {
      userId,
    }),

  /**
   * Remove participant from chat
   */
  removeParticipant: (chatId: string, userId: string) =>
    axiosInstance.delete<ApiResponse<Chat>>(
      `/chats/${chatId}/participants/${userId}`
    ),

  /**
   * Mark chat as read
   */
  markAsRead: (chatId: string) =>
    axiosInstance.put<ApiResponse<Chat>>(`/chats/${chatId}/read`),
};

export default chatApi;
