/**
 * Message API Service
 * Handles message-related API calls
 */

import { axiosInstance } from './axios';
import type { ApiResponse, PaginatedResponse, Message, MessageType } from '@/types/api.types';

export interface CreateMessageRequest {
  chatId: string;
  content: string;
  type?: MessageType;
  files?: string[];
}

export interface UpdateMessageRequest {
  content: string;
}

export interface MessageFilters {
  chatId: string;
  type?: MessageType;
  page?: number;
  limit?: number;
  before?: string; // cursor for pagination
}

export const messageApi = {
  /**
   * Get messages for a chat
   */
  getMessages: (filters: MessageFilters) =>
    axiosInstance.get<PaginatedResponse<Message>>('/messages', { params: filters }),

  /**
   * Get message by ID
   */
  getMessage: (id: string) =>
    axiosInstance.get<ApiResponse<Message>>(`/messages/${id}`),

  /**
   * Create a new message
   */
  createMessage: (data: CreateMessageRequest) =>
    axiosInstance.post<ApiResponse<Message>>('/messages', data),

  /**
   * Update message
   */
  updateMessage: (id: string, data: UpdateMessageRequest) =>
    axiosInstance.put<ApiResponse<Message>>(`/messages/${id}`, data),

  /**
   * Delete message
   */
  deleteMessage: (id: string) =>
    axiosInstance.delete<ApiResponse<null>>(`/messages/${id}`),

  /**
   * Mark message as read
   */
  markAsRead: (messageId: string) =>
    axiosInstance.put<ApiResponse<Message>>(`/messages/${messageId}/read`),

  /**
   * Mark all messages in chat as read
   */
  markAllAsRead: (chatId: string) =>
    axiosInstance.put<ApiResponse<null>>(`/messages/chat/${chatId}/read-all`),
};

export default messageApi;
