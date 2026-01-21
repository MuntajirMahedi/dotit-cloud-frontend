/**
 * WorkspaceContext - Manages workspace state and operations
 *
 * Provides:
 * - Active workspace state
 * - Workspace switching functionality
 * - Workspace creation
 * - Cache clearing on workspace change
 *
 * @validates Requirements 2.1-2.7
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
import { workspaceApi } from '@/api/workspace.api';
import { storageService } from '@/services/storage.service';
import type { Workspace, WorkspaceMembership } from '@/types/api.types';

// ============ Types ============

export interface WorkspaceState {
  activeWorkspace: Workspace | null;
  workspaces: WorkspaceMembership[];
  isLoading: boolean;
  error: string | null;
}

export interface WorkspaceContextValue extends WorkspaceState {
  setActiveWorkspace: (workspaceId: string) => void;
  createWorkspace: (name: string) => Promise<Workspace>;
  switchWorkspace: (workspaceId: string) => Promise<void>;
  loadWorkspaces: (memberships: WorkspaceMembership[]) => void;
  clearWorkspaceData: () => void;
  clearError: () => void;
}

// ============ Actions ============

type WorkspaceAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_WORKSPACES'; payload: WorkspaceMembership[] }
  | { type: 'SET_ACTIVE_WORKSPACE'; payload: Workspace }
  | { type: 'ADD_WORKSPACE'; payload: WorkspaceMembership }
  | { type: 'SET_ERROR'; payload: string }
  | { type: 'CLEAR_ERROR' }
  | { type: 'CLEAR_ALL' };

// ============ Initial State ============

const initialState: WorkspaceState = {
  activeWorkspace: null,
  workspaces: [],
  isLoading: false,
  error: null,
};

// ============ Reducer ============

function workspaceReducer(
  state: WorkspaceState,
  action: WorkspaceAction
): WorkspaceState {
  switch (action.type) {
    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload,
      };
    case 'SET_WORKSPACES':
      return {
        ...state,
        workspaces: action.payload,
        isLoading: false,
      };
    case 'SET_ACTIVE_WORKSPACE':
      return {
        ...state,
        activeWorkspace: action.payload,
        isLoading: false,
      };
    case 'ADD_WORKSPACE':
      return {
        ...state,
        workspaces: [...state.workspaces, action.payload],
      };
    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload,
        isLoading: false,
      };
    case 'CLEAR_ERROR':
      return {
        ...state,
        error: null,
      };
    case 'CLEAR_ALL':
      return initialState;
    default:
      return state;
  }
}

// ============ Context ============

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(
  undefined
);

// ============ Provider ============

interface WorkspaceProviderProps {
  children: React.ReactNode;
}

export function WorkspaceProvider({ children }: WorkspaceProviderProps) {
  const [state, dispatch] = useReducer(workspaceReducer, initialState);

  /**
   * Helper to extract workspace from membership
   */
  const getWorkspaceFromMembership = (
    membership: WorkspaceMembership
  ): Workspace | null => {
    if (typeof membership.workspace === 'string') {
      return null;
    }
    return membership.workspace;
  };

  /**
   * Load workspaces from user memberships
   * Called after authentication
   */
  const loadWorkspaces = useCallback(
    (memberships: WorkspaceMembership[]): void => {
      dispatch({ type: 'SET_WORKSPACES', payload: memberships });

      // Check for stored active workspace
      const storedWorkspaceId = storageService.getActiveWorkspaceId();

      if (storedWorkspaceId) {
        // Find the stored workspace in memberships
        const membership = memberships.find((m) => {
          const ws = getWorkspaceFromMembership(m);
          return ws?._id === storedWorkspaceId;
        });

        if (membership) {
          const workspace = getWorkspaceFromMembership(membership);
          if (workspace) {
            dispatch({ type: 'SET_ACTIVE_WORKSPACE', payload: workspace });
            return;
          }
        }
        
        // Stored workspace ID doesn't match any membership - clear it
        // This handles stale IDs from previous sessions
        storageService.clearActiveWorkspaceId();
      }

      // Auto-select single workspace
      // @validates Requirements 1.6
      if (memberships.length === 1) {
        const workspace = getWorkspaceFromMembership(memberships[0]);
        if (workspace) {
          storageService.setActiveWorkspaceId(workspace._id);
          dispatch({ type: 'SET_ACTIVE_WORKSPACE', payload: workspace });
        }
      }
    },
    []
  );

  /**
   * Set active workspace by ID
   * @validates Requirements 2.3, 2.4
   */
  const setActiveWorkspace = useCallback(
    (workspaceId: string): void => {
      const membership = state.workspaces.find((m) => {
        const ws = getWorkspaceFromMembership(m);
        return ws?._id === workspaceId;
      });

      if (membership) {
        const workspace = getWorkspaceFromMembership(membership);
        if (workspace) {
          storageService.setActiveWorkspaceId(workspace._id);
          dispatch({ type: 'SET_ACTIVE_WORKSPACE', payload: workspace });
        }
      }
    },
    [state.workspaces]
  );

  /**
   * Switch to a different workspace
   * Clears cached data and reloads permissions
   * @validates Requirements 2.4
   */
  const switchWorkspace = useCallback(
    async (workspaceId: string): Promise<void> => {
      dispatch({ type: 'SET_LOADING', payload: true });

      try {
        // Clear cached data before switching
        // This ensures fresh data is loaded for the new workspace
        storageService.clearRecentSearches();
        storageService.clearTimerState();

        // Find workspace in memberships
        const membership = state.workspaces.find((m) => {
          const ws = getWorkspaceFromMembership(m);
          return ws?._id === workspaceId;
        });

        if (!membership) {
          // Workspace not in local state, fetch from API
          const response = await workspaceApi.getWorkspace(workspaceId);
          if (response.data.success && response.data.data) {
            storageService.setActiveWorkspaceId(workspaceId);
            dispatch({
              type: 'SET_ACTIVE_WORKSPACE',
              payload: response.data.data,
            });
          } else {
            throw new Error('Workspace not found');
          }
        } else {
          const workspace = getWorkspaceFromMembership(membership);
          if (workspace) {
            storageService.setActiveWorkspaceId(workspace._id);
            dispatch({ type: 'SET_ACTIVE_WORKSPACE', payload: workspace });
          }
        }
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Failed to switch workspace';
        dispatch({ type: 'SET_ERROR', payload: message });
        throw error;
      }
    },
    [state.workspaces]
  );

  /**
   * Create a new workspace
   * @validates Requirements 2.1, 2.2
   */
  const createWorkspace = useCallback(
    async (name: string): Promise<Workspace> => {
      dispatch({ type: 'SET_LOADING', payload: true });

      try {
        const response = await authApi.createWorkspace({ name });

        if (response.data.success && response.data.data) {
          const newWorkspace = response.data.data;

          // Add to workspaces list (with a placeholder membership)
          // The actual role will be Owner as per backend logic
          const newMembership: WorkspaceMembership = {
            workspace: newWorkspace,
            role: 'owner', // Placeholder, actual role object will be loaded
          };

          dispatch({ type: 'ADD_WORKSPACE', payload: newMembership });

          // Set as active workspace
          storageService.setActiveWorkspaceId(newWorkspace._id);
          dispatch({ type: 'SET_ACTIVE_WORKSPACE', payload: newWorkspace });

          return newWorkspace;
        }

        throw new Error(response.data.message || 'Failed to create workspace');
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Failed to create workspace';
        dispatch({ type: 'SET_ERROR', payload: message });
        throw error;
      }
    },
    []
  );

  /**
   * Clear all workspace data (used during logout)
   */
  const clearWorkspaceData = useCallback((): void => {
    storageService.clearActiveWorkspaceId();
    dispatch({ type: 'CLEAR_ALL' });
  }, []);

  /**
   * Clear error state
   */
  const clearError = useCallback((): void => {
    dispatch({ type: 'CLEAR_ERROR' });
  }, []);

  /**
   * Restore active workspace from storage on mount
   */
  useEffect(() => {
    const storedWorkspaceId = storageService.getActiveWorkspaceId();

    if (storedWorkspaceId && state.workspaces.length > 0) {
      const membership = state.workspaces.find((m) => {
        const ws = getWorkspaceFromMembership(m);
        return ws?._id === storedWorkspaceId;
      });

      if (membership && !state.activeWorkspace) {
        const workspace = getWorkspaceFromMembership(membership);
        if (workspace) {
          dispatch({ type: 'SET_ACTIVE_WORKSPACE', payload: workspace });
        }
      }
    }
  }, [state.workspaces, state.activeWorkspace]);

  // Memoize context value
  const contextValue = useMemo<WorkspaceContextValue>(
    () => ({
      ...state,
      setActiveWorkspace,
      createWorkspace,
      switchWorkspace,
      loadWorkspaces,
      clearWorkspaceData,
      clearError,
    }),
    [
      state,
      setActiveWorkspace,
      createWorkspace,
      switchWorkspace,
      loadWorkspaces,
      clearWorkspaceData,
      clearError,
    ]
  );

  return (
    <WorkspaceContext.Provider value={contextValue}>
      {children}
    </WorkspaceContext.Provider>
  );
}

// ============ Hook ============

/**
 * useWorkspace hook for accessing workspace context
 * @throws Error if used outside of WorkspaceProvider
 */
export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);

  if (context === undefined) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }

  return context;
}

export default WorkspaceContext;
