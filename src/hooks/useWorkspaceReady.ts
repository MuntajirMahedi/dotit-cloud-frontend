/**
 * useWorkspaceReady Hook
 * 
 * Provides a way to check if the workspace context is fully ready
 * before making API calls. This prevents race conditions where
 * API calls are made before the workspace ID is available.
 * 
 * @returns Object with isReady boolean and workspaceId
 */

import { useMemo } from 'react';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { usePermission } from '@/contexts/PermissionContext';
import { storageService } from '@/services/storage.service';

export interface UseWorkspaceReadyReturn {
  /** Whether the workspace context is fully ready for API calls */
  isReady: boolean;
  /** The active workspace ID (null if not ready) */
  workspaceId: string | null;
  /** Whether permissions have been loaded */
  permissionsLoaded: boolean;
  /** Whether the user is an owner (bypasses permission checks) */
  isOwner: boolean;
}

export function useWorkspaceReady(): UseWorkspaceReadyReturn {
  const { activeWorkspace, isLoading: workspaceLoading } = useWorkspace();
  const { isLoading: permissionsLoading, isOwner, permissions } = usePermission();

  const result = useMemo(() => {
    // Check if workspace ID is in localStorage (needed for API calls)
    const storedWorkspaceId = storageService.getActiveWorkspaceId();
    
    // Workspace is ready when:
    // 1. Not loading workspace
    // 2. Not loading permissions
    // 3. Active workspace exists
    // 4. Workspace ID is in localStorage (for axios interceptor)
    // 5. Permissions have been loaded (permissions array exists, even if empty)
    const isReady = 
      !workspaceLoading &&
      !permissionsLoading &&
      !!activeWorkspace &&
      !!storedWorkspaceId &&
      storedWorkspaceId === activeWorkspace._id;

    return {
      isReady,
      workspaceId: activeWorkspace?._id || null,
      permissionsLoaded: !permissionsLoading && (permissions.length > 0 || isOwner),
      isOwner,
    };
  }, [activeWorkspace, workspaceLoading, permissionsLoading, isOwner, permissions]);

  return result;
}

export default useWorkspaceReady;
