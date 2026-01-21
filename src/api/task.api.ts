/**
 * Task API Service
 * Handles task-related API calls
 */

import { axiosInstance } from './axios';
import type {
  ApiResponse,
  PaginatedResponse,
  Task,
  TaskStatus,
  TaskPriority,
  ChecklistItem,
} from '@/types/api.types';

export interface CreateTaskRequest {
  title: string;
  description?: string;
  project: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignedTo?: string;
  dueDate?: string;
  checklist?: ChecklistItem[];
}

export interface UpdateTaskRequest extends Partial<CreateTaskRequest> {}

export interface TaskFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  project?: string;
  assignedTo?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface AddSubtaskRequest {
  title: string;
}

export const taskApi = {
  /**
   * Get all tasks with optional filters
   */
  getTasks: (filters?: TaskFilters) =>
    axiosInstance.get<PaginatedResponse<Task>>('/tasks', { params: filters }),

  /**
   * Get task by ID
   */
  getTask: (id: string) => axiosInstance.get<ApiResponse<Task>>(`/tasks/${id}`),

  /**
   * Create a new task
   */
  createTask: (data: CreateTaskRequest) =>
    axiosInstance.post<ApiResponse<Task>>('/tasks', data),

  /**
   * Update task
   */
  updateTask: (id: string, data: UpdateTaskRequest) =>
    axiosInstance.put<ApiResponse<Task>>(`/tasks/${id}`, data),

  /**
   * Delete task
   */
  deleteTask: (id: string) =>
    axiosInstance.delete<ApiResponse<null>>(`/tasks/${id}`),

  /**
   * Update task status (for Kanban drag-drop)
   */
  updateStatus: (id: string, status: TaskStatus) =>
    axiosInstance.put<ApiResponse<Task>>(`/tasks/${id}`, { status }),

  // ============ Subtasks ============

  /**
   * Add subtask to task
   */
  addSubtask: (taskId: string, data: AddSubtaskRequest) =>
    axiosInstance.post<ApiResponse<Task>>(`/tasks/${taskId}/subtasks`, data),

  /**
   * Toggle subtask completion
   */
  toggleSubtask: (taskId: string, subtaskId: string) =>
    axiosInstance.put<ApiResponse<Task>>(`/tasks/${taskId}/subtasks/${subtaskId}`),

  /**
   * Delete subtask
   */
  deleteSubtask: (taskId: string, subtaskId: string) =>
    axiosInstance.delete<ApiResponse<Task>>(`/tasks/${taskId}/subtasks/${subtaskId}`),

  // ============ Timer ============

  /**
   * Start task timer
   */
  startTimer: (taskId: string) =>
    axiosInstance.post<ApiResponse<Task>>(`/tasks/${taskId}/timer/start`),

  /**
   * Pause task timer
   */
  pauseTimer: (taskId: string) =>
    axiosInstance.post<ApiResponse<Task>>(`/tasks/${taskId}/timer/pause`),

  /**
   * Stop task timer
   */
  stopTimer: (taskId: string) =>
    axiosInstance.post<ApiResponse<Task>>(`/tasks/${taskId}/timer/stop`),

  // ============ Review ============

  /**
   * Submit task for review
   */
  submitForReview: (taskId: string) =>
    axiosInstance.post<ApiResponse<Task>>(`/task-reviews/${taskId}/submit`),

  /**
   * Approve task review
   */
  approveReview: (taskId: string) =>
    axiosInstance.post<ApiResponse<Task>>(`/task-reviews/${taskId}/approve`),

  /**
   * Reject task review
   */
  rejectReview: (taskId: string, reason?: string) =>
    axiosInstance.post<ApiResponse<Task>>(`/task-reviews/${taskId}/reject`, {
      reason,
    }),
};

export default taskApi;
