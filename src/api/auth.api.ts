/**
 * Auth API Service
 * Handles authentication-related API calls
 */

import { axiosInstance } from './axios';
import type { ApiResponse, AuthResponse, User, Workspace } from '@/types/api.types';

export interface SendOtpRequest {
  phoneOrEmail: string;
}

export interface VerifyOtpRequest {
  phoneOrEmail: string;
  otp: string;
}

export interface CreateWorkspaceRequest {
  name: string;
}

export const authApi = {
  /**
   * Send OTP to user's email or phone
   */
  sendOtp: (data: SendOtpRequest) =>
    axiosInstance.post<ApiResponse<{ message: string }>>('/auth/send-otp', data),

  /**
   * Verify OTP and get tokens
   */
  verifyOtp: (data: VerifyOtpRequest) =>
    axiosInstance.post<AuthResponse>('/auth/verify-otp', data),

  /**
   * Refresh access token using refresh token
   */
  refreshToken: (refreshToken: string) =>
    axiosInstance.post<ApiResponse<{ accessToken: string }>>('/auth/refresh-token', {
      refreshToken,
    }),

  /**
   * Logout user
   */
  logout: () => axiosInstance.post<ApiResponse<null>>('/auth/logout'),

  /**
   * Create a new workspace
   */
  createWorkspace: (data: CreateWorkspaceRequest) =>
    axiosInstance.post<ApiResponse<Workspace>>('/auth/workspace', data),

  /**
   * Get current user profile
   */
  getMe: () => axiosInstance.get<ApiResponse<User>>('/auth/me'),
};

export default authApi;
