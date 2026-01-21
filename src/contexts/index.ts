/**
 * Context Providers Index
 * Re-exports all context providers and hooks for easy importing
 */

// Auth Context
export {
  AuthProvider,
  useAuth,
  default as AuthContext,
} from './AuthContext';
export type { AuthState, AuthContextValue } from './AuthContext';

// Workspace Context
export {
  WorkspaceProvider,
  useWorkspace,
  default as WorkspaceContext,
} from './WorkspaceContext';
export type { WorkspaceState, WorkspaceContextValue } from './WorkspaceContext';

// Permission Context
export {
  PermissionProvider,
  usePermission,
  useHasPermission,
  default as PermissionContext,
} from './PermissionContext';
export type {
  PermissionState,
  PermissionContextValue,
} from './PermissionContext';

// Socket Context
export {
  SocketProvider,
  useSocket,
  default as SocketContext,
} from './SocketContext';
export type {
  SocketState,
  SocketContextValue,
  ConnectionStatus,
} from './SocketContext';
