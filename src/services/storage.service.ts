/**
 * StorageService - Manages localStorage operations for workspace and user preferences
 * 
 * @validates Requirements 2.4
 */

const STORAGE_KEYS = {
  ACTIVE_WORKSPACE_ID: 'dotit_active_workspace_id',
  USER_PREFERENCES: 'dotit_user_preferences',
  RECENT_SEARCHES: 'dotit_recent_searches',
  TIMER_STATE: 'dotit_timer_state',
} as const;

export interface UserPreferences {
  theme?: 'light' | 'dark' | 'system';
  sidebarCollapsed?: boolean;
  defaultView?: 'kanban' | 'table' | 'list';
  notificationsEnabled?: boolean;
  soundEnabled?: boolean;
}

export interface TimerState {
  taskId: string;
  startTime: number;
  pausedDuration: number;
  isRunning: boolean;
}

export const storageService = {
  // ============ Workspace ID Storage ============

  /**
   * Get the active workspace ID
   */
  getActiveWorkspaceId(): string | null {
    try {
      return localStorage.getItem(STORAGE_KEYS.ACTIVE_WORKSPACE_ID);
    } catch {
      return null;
    }
  },

  /**
   * Set the active workspace ID
   */
  setActiveWorkspaceId(workspaceId: string | null): void {
    try {
      if (workspaceId) {
        localStorage.setItem(STORAGE_KEYS.ACTIVE_WORKSPACE_ID, workspaceId);
      } else {
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_WORKSPACE_ID);
      }
    } catch {
      console.warn('Unable to access localStorage for workspace ID');
    }
  },

  /**
   * Clear the active workspace ID
   */
  clearActiveWorkspaceId(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_WORKSPACE_ID);
    } catch {
      // Handle cases where localStorage is not available
    }
  },

  // ============ User Preferences Storage ============

  /**
   * Get user preferences
   */
  getUserPreferences(): UserPreferences {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.USER_PREFERENCES);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  },

  /**
   * Set user preferences (merges with existing)
   */
  setUserPreferences(preferences: Partial<UserPreferences>): void {
    try {
      const current = this.getUserPreferences();
      const updated = { ...current, ...preferences };
      localStorage.setItem(STORAGE_KEYS.USER_PREFERENCES, JSON.stringify(updated));
    } catch {
      console.warn('Unable to save user preferences');
    }
  },

  /**
   * Clear user preferences
   */
  clearUserPreferences(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.USER_PREFERENCES);
    } catch {
      // Handle cases where localStorage is not available
    }
  },

  // ============ Recent Searches Storage ============

  /**
   * Get recent searches
   */
  getRecentSearches(): string[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.RECENT_SEARCHES);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },

  /**
   * Add a search to recent searches (max 10)
   */
  addRecentSearch(query: string): void {
    try {
      const searches = this.getRecentSearches();
      const filtered = searches.filter((s) => s !== query);
      const updated = [query, ...filtered].slice(0, 10);
      localStorage.setItem(STORAGE_KEYS.RECENT_SEARCHES, JSON.stringify(updated));
    } catch {
      console.warn('Unable to save recent search');
    }
  },

  /**
   * Clear recent searches
   */
  clearRecentSearches(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.RECENT_SEARCHES);
    } catch {
      // Handle cases where localStorage is not available
    }
  },

  // ============ Timer State Storage ============

  /**
   * Get timer state for task persistence
   */
  getTimerState(): TimerState | null {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.TIMER_STATE);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },

  /**
   * Set timer state
   */
  setTimerState(state: TimerState | null): void {
    try {
      if (state) {
        localStorage.setItem(STORAGE_KEYS.TIMER_STATE, JSON.stringify(state));
      } else {
        localStorage.removeItem(STORAGE_KEYS.TIMER_STATE);
      }
    } catch {
      console.warn('Unable to save timer state');
    }
  },

  /**
   * Clear timer state
   */
  clearTimerState(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.TIMER_STATE);
    } catch {
      // Handle cases where localStorage is not available
    }
  },

  // ============ Clear All Storage ============

  /**
   * Clear all app-related storage (used during logout)
   */
  clearAll(): void {
    this.clearActiveWorkspaceId();
    this.clearUserPreferences();
    this.clearRecentSearches();
    this.clearTimerState();
  },
};

export default storageService;
