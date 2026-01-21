/**
 * Axios Instance Configuration
 * 
 * Implements:
 * - Request interceptor for auth header injection
 * - Request interceptor for workspace header injection
 * - Response interceptor for automatic token refresh on 401
 * 
 * @validates Requirements 1.8, 2.5
 */

import axios, {
  AxiosError,
  AxiosInstance,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import { tokenService } from '@/services/token.service';
import { storageService } from '@/services/storage.service';
import type { RefreshTokenResponse } from '@/types/api.types';

// Extend AxiosRequestConfig to include retry flag
interface ExtendedAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

// API base URL from environment
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

// Auth endpoints that don't require workspace header
const AUTH_ENDPOINTS = [
  '/auth/send-otp',
  '/auth/verify-otp',
  '/auth/refresh-token',
  '/auth/logout',
  '/auth/workspace',
  '/workspace/accept',
];

/**
 * Check if the endpoint is an auth endpoint
 */
const isAuthEndpoint = (url: string | undefined): boolean => {
  if (!url) return false;
  return AUTH_ENDPOINTS.some((endpoint) => url.includes(endpoint));
};

/**
 * Create and configure the Axios instance
 */
const createAxiosInstance = (): AxiosInstance => {
  const instance = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // ============ Request Interceptor ============
  instance.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      // Add Authorization header if access token exists
      const accessToken = tokenService.getAccessToken();
      if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }

      // Add workspace header for non-auth endpoints
      const workspaceId = storageService.getActiveWorkspaceId();
      if (workspaceId && !isAuthEndpoint(config.url)) {
        config.headers['x-workspace-id'] = workspaceId;
      }

      return config;
    },
    (error: AxiosError) => {
      return Promise.reject(error);
    }
  );

  // ============ Response Interceptor ============
  instance.interceptors.response.use(
    (response: AxiosResponse) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as ExtendedAxiosRequestConfig;

      // Handle 401 Unauthorized - attempt token refresh
      if (
        error.response?.status === 401 &&
        originalRequest &&
        !originalRequest._retry &&
        !isAuthEndpoint(originalRequest.url)
      ) {
        originalRequest._retry = true;

        try {
          const refreshToken = tokenService.getRefreshToken();
          
          if (!refreshToken) {
            // No refresh token available, redirect to login
            tokenService.clearTokens();
            storageService.clearAll();
            window.location.href = '/login?session=expired';
            return Promise.reject(error);
          }

          // Attempt to refresh the token
          const response = await axios.post<RefreshTokenResponse>(
            `${API_BASE_URL}/auth/refresh-token`,
            { refreshToken }
          );

          if (response.data.success && response.data.data.accessToken) {
            const newAccessToken = response.data.data.accessToken;
            tokenService.setAccessToken(newAccessToken);

            // Retry the original request with new token
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
            return instance(originalRequest);
          }
        } catch (refreshError) {
          // Refresh failed, clear tokens and redirect to login
          tokenService.clearTokens();
          storageService.clearAll();
          window.location.href = '/login?session=expired';
          return Promise.reject(refreshError);
        }
      }

      return Promise.reject(error);
    }
  );

  return instance;
};

// Export the configured axios instance
export const axiosInstance = createAxiosInstance();

// Export helper for checking auth endpoints (useful for testing)
export { isAuthEndpoint };

export default axiosInstance;
