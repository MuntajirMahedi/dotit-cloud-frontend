/**
 * Hooks Index
 * Re-exports all custom hooks for easy importing
 */

// Re-export context hooks
export { useAuth } from '@/contexts/AuthContext';
export { useWorkspace } from '@/contexts/WorkspaceContext';
export { usePermission, useHasPermission } from '@/contexts/PermissionContext';
export { useSocket } from '@/contexts/SocketContext';

// Custom hooks
export { useOptimisticUpdate, useOptimisticList } from './useOptimisticUpdate';
export type {
  OptimisticUpdateOptions,
  UseOptimisticUpdateReturn,
  OptimisticListUpdateOptions,
  UseOptimisticListReturn,
} from './useOptimisticUpdate';

export { useDesktopNotifications } from './useDesktopNotifications';
export type {
  UseDesktopNotificationsOptions,
  UseDesktopNotificationsReturn,
} from './useDesktopNotifications';

export { useKeyboardNavigation, useRovingTabIndex } from './useKeyboardNavigation';
export type {
  UseKeyboardNavigationOptions,
  UseKeyboardNavigationReturn,
} from './useKeyboardNavigation';

// Data fetching and caching hooks
export { useQuery, useMutation, prefetchQuery } from './useQuery';
export type {
  UseQueryOptions,
  UseQueryResult,
  UseMutationOptions,
  UseMutationResult,
} from './useQuery';

// Workspace readiness hook
export { useWorkspaceReady } from './useWorkspaceReady';
export type { UseWorkspaceReadyReturn } from './useWorkspaceReady';
