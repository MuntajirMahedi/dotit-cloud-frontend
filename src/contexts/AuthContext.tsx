/**
 * AuthContext - Manages authentication state and operations
 *
 * Provides:
 * - User authentication state
 * - Login/logout methods
 * - Token refresh functionality
 * - User profile updates
 *
 * @validates Requirements 1.1-1.9
 */

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useEffect,
  useMemo,
} from 'react';
import { authApi } from '@/api/auth.api';
import { tokenService } from '@/services/token.service';
import { storageService } from '@/services/storage.service';
import type { User } from '@/types/api.types';

// ============ Types ============

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authReady: boolean;
  error: string | null;
}

export interface AuthContextValue extends AuthState {
  login: (phoneOrEmail: string, otp: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<string>;
  updateUser: (data: Partial<User>) => void;
  clearError: () => void;
  sendOtp: (phoneOrEmail: string) => Promise<void>;
}

// ============ Actions ============

type AuthAction =
  | { type: 'AUTH_START' }
  | { type: 'AUTH_SUCCESS'; payload: User }
  | { type: 'AUTH_FAILURE'; payload: string }
  | { type: 'LOGOUT' }
  | { type: 'UPDATE_USER'; payload: Partial<User> }
  | { type: 'CLEAR_ERROR' }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_AUTH_READY'; payload: boolean };

// ============ Initial State ============

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  authReady: false,
  error: null,
};

// ============ Reducer ============

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'AUTH_START':
      return {
        ...state,
        isLoading: true,
        error: null,
      };
    case 'AUTH_SUCCESS':
      return {
        ...state,
        user: action.payload,
        isAuthenticated: true,
        isLoading: false,
        authReady: true,
        error: null,
      };
    case 'AUTH_FAILURE':
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        isLoading: false,
        authReady: true,
        error: action.payload,
      };
    case 'LOGOUT':
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        isLoading: false,
        authReady: true,
        error: null,
      };
    case 'UPDATE_USER':
      return {
        ...state,
        user: state.user ? { ...state.user, ...action.payload } : null,
      };
    case 'CLEAR_ERROR':
      return {
        ...state,
        error: null,
      };
    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload,
      };
    case 'SET_AUTH_READY':
      return {
        ...state,
        authReady: action.payload,
      };
    default:
      return state;
  }
}

// ============ Context ============

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// ============ Provider ============

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  /**
   * Send OTP to user's email or phone
   * @validates Requirements 1.1
   */
  const sendOtp = useCallback(async (phoneOrEmail: string): Promise<void> => {
    dispatch({ type: 'AUTH_START' });
    try {
      const response = await authApi.sendOtp({ phoneOrEmail });
      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to send OTP');
      }
      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (error) {
      // Extract error message from axios error response or use default
      let message = 'Failed to send OTP';
      if (error && typeof error === 'object') {
        const axiosError = error as { response?: { data?: { message?: string } }; message?: string };
        message = axiosError.response?.data?.message || axiosError.message || message;
      }
      dispatch({ type: 'AUTH_FAILURE', payload: message });
      throw new Error(message);
    }
  }, []);

  /**
   * Login with OTP verification
   * @validates Requirements 1.2, 1.3, 1.4
   */
  const login = useCallback(
    async (phoneOrEmail: string, otp: string): Promise<void> => {
      dispatch({ type: 'AUTH_START' });
      try {
        const response = await authApi.verifyOtp({ phoneOrEmail, otp });

        if (response.data.success && response.data.data) {
          const { accessToken, refreshToken, user } = response.data.data;

          // Store tokens - access in memory, refresh in localStorage
          // @validates Requirements 1.4
          tokenService.setAccessToken(accessToken);
          tokenService.setRefreshToken(refreshToken);

          dispatch({ type: 'AUTH_SUCCESS', payload: user });
        } else {
          throw new Error(response.data.message || 'Login failed');
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Login failed';
        dispatch({ type: 'AUTH_FAILURE', payload: message });
        throw error;
      }
    },
    []
  );

  /**
   * Logout user and clear all tokens
   * @validates Requirements 1.7
   */
  const logout = useCallback(async (): Promise<void> => {
    try {
      // Call logout API to invalidate refresh token on server
      await authApi.logout();
    } catch {
      // Continue with local logout even if API call fails
      console.warn('Logout API call failed, continuing with local logout');
    } finally {
      // Clear all tokens and storage
      tokenService.clearTokens();
      storageService.clearAll();
      dispatch({ type: 'LOGOUT' });
    }
  }, []);

  /**
   * Refresh access token using refresh token
   * @validates Requirements 1.8
   */
  const refreshToken = useCallback(async (): Promise<string> => {
    const currentRefreshToken = tokenService.getRefreshToken();

    if (!currentRefreshToken) {
      throw new Error('No refresh token available');
    }

    try {
      const response = await authApi.refreshToken(currentRefreshToken);

      if (response.data.success && response.data.data.accessToken) {
        const newAccessToken = response.data.data.accessToken;
        tokenService.setAccessToken(newAccessToken);
        return newAccessToken;
      }

      throw new Error('Failed to refresh token');
    } catch (error) {
      // Clear tokens on refresh failure
      // @validates Requirements 1.9
      tokenService.clearTokens();
      storageService.clearAll();
      dispatch({ type: 'LOGOUT' });
      throw error;
    }
  }, []);

  /**
   * Update user data in state
   */
  const updateUser = useCallback((data: Partial<User>): void => {
    dispatch({ type: 'UPDATE_USER', payload: data });
  }, []);

  /**
   * Clear authentication error
   */
  const clearError = useCallback((): void => {
    dispatch({ type: 'CLEAR_ERROR' });
  }, []);

  /**
   * Check for existing session on mount
   */
  useEffect(() => {
    const checkExistingSession = async () => {
      const refreshTokenExists = tokenService.getRefreshToken();

      if (!refreshTokenExists) {
        dispatch({ type: 'SET_LOADING', payload: false });
        dispatch({ type: 'SET_AUTH_READY', payload: true });
        return;
      }

      try {
        // Try to refresh the token and get user data
        await refreshToken();

        // Fetch current user data
        const userResponse = await authApi.getMe();
        if (userResponse.data.success && userResponse.data.data) {
          dispatch({ type: 'AUTH_SUCCESS', payload: userResponse.data.data });
        } else {
          dispatch({ type: 'SET_LOADING', payload: false });
          dispatch({ type: 'SET_AUTH_READY', payload: true });
        }
      } catch {
        // Session is invalid, clear everything
        tokenService.clearTokens();
        storageService.clearAll();
        dispatch({ type: 'SET_LOADING', payload: false });
        dispatch({ type: 'SET_AUTH_READY', payload: true });
      }
    };

    checkExistingSession();
  }, [refreshToken]);

  // Memoize context value to prevent unnecessary re-renders
  const contextValue = useMemo<AuthContextValue>(
    () => ({
      ...state,
      login,
      logout,
      refreshToken,
      updateUser,
      clearError,
      sendOtp,
    }),
    [state, login, logout, refreshToken, updateUser, clearError, sendOtp]
  );

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
}

// ============ Hook ============

/**
 * useAuth hook for accessing authentication context
 * @throws Error if used outside of AuthProvider
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}

export default AuthContext;
