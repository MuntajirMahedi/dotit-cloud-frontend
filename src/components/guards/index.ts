/**
 * Permission and Route Guards
 *
 * Export all guard components for easy importing
 */

export {
  PermissionGuard,
  Can,
  Cannot,
  type PermissionGuardProps,
} from './PermissionGuard';

export {
  RouteGuard,
  OwnerOnlyRoute,
  type RouteGuardProps,
} from './RouteGuard';
