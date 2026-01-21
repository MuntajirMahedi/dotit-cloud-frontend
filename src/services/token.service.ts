/**
 * TokenService - Manages authentication tokens
 * 
 * Access tokens are stored in memory (not localStorage) for security
 * Refresh tokens are stored in localStorage for persistence across sessions
 * 
 * @validates Requirements 1.4
 */

const REFRESH_TOKEN_KEY = 'dotit_refresh_token';

// In-memory storage for access token (more secure than localStorage)
let accessToken: string | null = null;

export const tokenService = {
  /**
   * Get the current access token from memory
   */
  getAccessToken(): string | null {
    return accessToken;
  },

  /**
   * Set the access token in memory
   */
  setAccessToken(token: string | null): void {
    accessToken = token;
  },

  /**
   * Get the refresh token from localStorage
   */
  getRefreshToken(): string | null {
    try {
      return localStorage.getItem(REFRESH_TOKEN_KEY);
    } catch {
      // Handle cases where localStorage is not available
      return null;
    }
  },

  /**
   * Set the refresh token in localStorage
   */
  setRefreshToken(token: string | null): void {
    try {
      if (token) {
        localStorage.setItem(REFRESH_TOKEN_KEY, token);
      } else {
        localStorage.removeItem(REFRESH_TOKEN_KEY);
      }
    } catch {
      // Handle cases where localStorage is not available
      console.warn('Unable to access localStorage for refresh token');
    }
  },

  /**
   * Clear all tokens (used during logout)
   */
  clearTokens(): void {
    accessToken = null;
    try {
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch {
      // Handle cases where localStorage is not available
    }
  },

  /**
   * Check if user has valid tokens
   */
  hasTokens(): boolean {
    return !!accessToken || !!this.getRefreshToken();
  },
};

export default tokenService;
