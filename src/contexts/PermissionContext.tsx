/**
 * PermissionContext - Manages user permissions within active workspace
 *
 * Provides:
 * - Permission loading from workspace membership
 * - Permission checking with OR logic support
 * - Owner role bypass for all permission checks
 *
 * @validates Requirements 3.1-3.7
 */

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useMemo,
  useEffect,
} from 'react';
import { useAuth } from './AuthContext';
import { useWorkspace } from './WorkspaceContext';
import { roleApi } from '@/api/role.api';
import type { Role, Permission, WorkspaceMembership } from '@/types/api.types';

// ============ Types ============

export interface PermissionState {
  permissions: string[] | null;
  role: Role | null;
  isOwner: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface PermissionContextValue extends PermissionState {
  hasPermission: (permission: string | string[]) => boolean;
  loadPermissions: (membership: WorkspaceMembership) => Promise<void>;
  clearPermissions: () => void;
}

// ============ Actions ============

type PermissionAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | {
      type: 'SET_PERMISSIONS';
      payload: { permissions: string[]; role: Role; isOwner: boolean };
    }
  | { type: 'SET_ERROR'; payload: string }
  | { type: 'CLEAR_PERMISSIONS' };

// ============ Initial State ============

const initialState: PermissionState = {
  permissions: null,
  role: null,
  isOwner: false,
  isLoading: false,
  error: null,
};

// ============ Reducer ============

function permissionReducer(
  state: PermissionState,
  action: PermissionAction
): PermissionState {
  switch (action.type) {
    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload,
      };
    case 'SET_PERMISSIONS':
      return {
        ...state,
        permissions: action.payload.permissions,
        role: action.payload.role,
        isOwner: action.payload.isOwner,
        isLoading: false,
        error: null,
      };
    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload,
        isLoading: false,
      };
    case 'CLEAR_PERMISSIONS':
      return initialState;
    default:
      return state;
  }
}

// ============ Context ============

const PermissionContext = createContext<PermissionContextValue | undefined>(
  undefined
);

// ============ Provider ============

interface PermissionProviderProps {
  children: React.ReactNode;
}

export function PermissionProvider({ children }: PermissionProviderProps) {
  const [state, dispatch] = useReducer(permissionReducer, initialState);
  const { user } = useAuth();
  
  const { activeWorkspace } = useWorkspace(); 

  /**
   * Extract permission keys from role permissions
   * Handles both string[] and Permission[] formats
   */
  const extractPermissionKeys = (
    permissions: string[] | Permission[]
  ): string[] => {
    return permissions.map((p) => {
      if (typeof p === 'string') {
        return p;
      }
      return p.key;
    });
  };

  /**
   * Load permissions from workspace membership
   * @validates Requirements 3.1
   */
  const loadPermissions = useCallback(
    async (membership: WorkspaceMembership): Promise<void> => {
      dispatch({ type: 'SET_LOADING', payload: true });

      try {
        let role: Role;

        // Handle role as string (ID) or Role object
        if (typeof membership.role === 'string') {
          // Fetch role details from API
          const response = await roleApi.getRole(membership.role);
          if (response.data.success && response.data.data) {
            role = response.data.data;
          } else {
            throw new Error('Failed to load role');
          }
        } else {
          role = membership.role;
        }

        // Extract permission keys
        const permissionKeys = extractPermissionKeys(role.permissions);

        dispatch({
          type: 'SET_PERMISSIONS',
          payload: {
            permissions: permissionKeys,
            role,
            isOwner: role.isOwner,
          },
        });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Failed to load permissions';
        dispatch({ type: 'SET_ERROR', payload: message });
        throw error;
      }
    },
    []
  );

  /**
   * 🔄 AUTO-SYNC PERMISSIONS
   * Whenever activeWorkspace or User changes, update permissions immediately.
   */
  useEffect(() => {
    if (!user || !activeWorkspace) {
      if (state.permissions) {
        dispatch({ type: 'CLEAR_PERMISSIONS' });
      }
      return;
    }

    // Find membership for the current active workspace
    const membership = user.workspaces?.find(m => {
      const wsId = typeof m.workspace === 'string' ? m.workspace : m.workspace._id;
      return wsId === activeWorkspace._id;
    });

    if (membership) {
      loadPermissions(membership);
    } else {
      // User is Super Admin (who might not have membership) -> handled by hasPermission check
      // OR user is truly not a member -> clear permissions
      dispatch({ type: 'CLEAR_PERMISSIONS' });
    }
  }, [user, activeWorkspace, loadPermissions]);

  /**
   * Check if user has a specific permission or any of multiple permissions
   * Owner role bypasses all permission checks
   *
   * @param permission - Single permission key or array of permission keys
   * @returns true if user has permission (or is Owner)
   *
   * @validates Requirements 3.4, 3.5, 3.7
   */
  const hasPermission = useCallback(
    (permission: string | string[]): boolean => {
      // Super Admin bypasses all permission checks
      if (user?.isSuperAdmin) {
        return true;
      }

      // Owner bypasses all permission checks
      // @validates Requirements 3.4
      if (state.isOwner) {
        return true;
      }

      // If permissions not loaded yet, default to false (safe fail)
      if (!state.permissions) {
        return false;
      }

      // Handle array of permissions (OR logic)
      // @validates Requirements 3.7
      if (Array.isArray(permission)) {
        return permission.some((p) => state.permissions!.includes(p));
      }

      // Single permission check
      // @validates Requirements 3.5
      return state.permissions.includes(permission);
    },
    [state.isOwner, state.permissions, user]
  );

  /**
   * Clear all permission data (used during logout or workspace switch)
   */
  const clearPermissions = useCallback((): void => {
    dispatch({ type: 'CLEAR_PERMISSIONS' });
  }, []);

  // Memoize context value
  const contextValue = useMemo<PermissionContextValue>(
    () => ({
      ...state,
      hasPermission,
      loadPermissions,
      clearPermissions,
    }),
    [state, hasPermission, loadPermissions, clearPermissions]
  );

  return (
    <PermissionContext.Provider value={contextValue}>
      {children}
    </PermissionContext.Provider>
  );
}

// ============ Hook ============

/**
 * usePermission hook for accessing permission context
 * @throws Error if used outside of PermissionProvider
 */
export function usePermission(): PermissionContextValue {
  const context = useContext(PermissionContext);

  if (context === undefined) {
    throw new Error('usePermission must be used within a PermissionProvider');
  }

  return context;
}

/**
 * Convenience hook for checking a single permission
 * Returns boolean directly instead of the full context
 *
 * @param permission - Permission key or array of keys to check
 * @returns true if user has permission
 */
export function useHasPermission(permission: string | string[]): boolean {
  const { hasPermission } = usePermission();
  return hasPermission(permission);
}

export default PermissionContext;
