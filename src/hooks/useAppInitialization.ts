/**
 * useAppInitialization - Orchestrates app initialization after login
 *
 * This hook manages the proper sequence of loading:
 * 1. User authentication (AuthContext)
 * 2. Workspace selection (WorkspaceContext)
 * 3. Permission loading (PermissionContext)
 *
 * Usage: Call this hook once in the app root after authentication
 */

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { usePermission } from '@/contexts/PermissionContext';

export interface AppInitializationState {
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  step: 'auth' | 'workspace' | 'permissions' | 'complete' | 'idle';
}

/**
 * Initialize the application state after login
 * Ensures proper loading sequence: Auth → Workspace → Permissions
 */
export function useAppInitialization() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { 
    activeWorkspace, 
    workspaces, 
    loadWorkspaces
  } = useWorkspace();
  const { 
    loadPermissions, 
    permissions
  } = usePermission();

  const [state, setState] = useState<AppInitializationState>({
    isInitialized: false,
    isLoading: true, // Start loading immediately to block UI
    error: null,
    step: 'auth',
  });

  useEffect(() => {
    const initializeApp = async () => {
      // Wait for auth to finish loading
      if (authLoading) {
        return;
      }

      // Not authenticated - stop loading, user needs to login
      if (!isAuthenticated || !user) {
        setState({
          isInitialized: false,
          isLoading: false,
          error: null,
          step: 'idle',
        });
        return;
      }

      // If we are authenticated, we continue loading...
      // (The rest of the logic handles workspaces and permissions)

      try {
        // Step 1: Load workspaces from user data
        if (user.workspaces && user.workspaces.length > 0) {
          setState(prev => ({ ...prev, isLoading: true, step: 'workspace' }));
          loadWorkspaces(user.workspaces);
        } else {
          // User has no workspaces - needs to create one
          setState({
            isInitialized: true,
            isLoading: false,
            error: null,
            step: 'complete',
          });
          return;
        }

        // Step 2: Wait for workspace to be selected
        if (!activeWorkspace) {
          return; // Waiting for workspace selection
        }

        // Step 3: Load permissions for active workspace
        setState(prev => ({ ...prev, isLoading: true, step: 'permissions' }));
        
        // Find the membership for the active workspace
        const membership = user.workspaces.find((m: any) => {
          const wsId = typeof m.workspace === 'string' 
            ? m.workspace 
            : m.workspace._id;
          return wsId === activeWorkspace._id;
        });

        if (membership) {
          await loadPermissions(membership);
        }

        // Initialization complete
        setState({
          isInitialized: true,
          isLoading: false,
          error: null,
          step: 'complete',
        });

      } catch (error) {
        console.error('App initialization error:', error);
        setState({
          isInitialized: false,
          isLoading: false,
          error: error instanceof Error ? error.message : 'Initialization failed',
          step: 'idle',
        });
      }
    };

    initializeApp();
  }, [
    user, 
    isAuthenticated, 
    authLoading, 
    activeWorkspace, 
    workspaces,
    loadWorkspaces,
    loadPermissions,
  ]);

  return {
    ...state,
    hasWorkspaces: (user?.workspaces?.length || 0) > 0,
    needsWorkspace: isAuthenticated && (user?.workspaces?.length || 0) === 0,
    hasPermissions: (permissions?.length || 0) > 0,
  };
}

/**
 * Determine the correct route to navigate to based on app state
 */
export function useInitialRoute() {
  const { isAuthenticated } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const initState = useAppInitialization();

  if (!isAuthenticated) {
    return '/login';
  }

  // User needs to create a workspace
  if (initState.needsWorkspace) {
    return '/workspace/create';
  }

  // User needs to select a workspace
  if (!activeWorkspace && initState.hasWorkspaces) {
    return '/workspace/select';
  }

  // All set - go to dashboard
  if (initState.isInitialized && activeWorkspace) {
    return '/dashboard';
  }

  // Still loading
  return null;
}
