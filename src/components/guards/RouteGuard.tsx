/**
 * RouteGuard - Route-level permission enforcement
 *
 * Wraps routes to enforce permission requirements
 * Redirects to unauthorized page if user lacks permission
 *
 * Usage in route configuration:
 * <Route
 *   path="/tasks"
 *   element={
 *     <RouteGuard permission="task.view">
 *       <TasksPage />
 *     </RouteGuard>
 *   }
 * />
 */

import React from 'react';
import { Navigate } from 'react-router-dom';
import { usePermission } from '@/contexts/PermissionContext';
import { useAuth } from '@/contexts/AuthContext';

export interface RouteGuardProps {
  /**
   * Permission key(s) required to access this route
   * - Single string: Require one specific permission
   * - Array: Require at least one permission from array (OR logic)
   */
  permission: string | string[];

  /**
   * Require ALL permissions when array is provided (AND logic)
   * Default: false (OR logic - user needs at least one permission)
   */
  requireAll?: boolean;

  /**
   * Custom redirect path when permission is denied
   * Default: '/unauthorized'
   */
  redirectTo?: string;

  /**
   * Loading component to show while checking permissions
   */
  loading?: React.ReactNode;

  /**
   * Children to render when user has permission
   */
  children: React.ReactNode;
}

/**
 * Guard component that protects routes based on permissions
 */
export function RouteGuard({
  permission,
  requireAll = false,
  redirectTo = '/unauthorized',
  loading,
  children,
}: RouteGuardProps) {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { hasPermission, isOwner, isLoading: permissionLoading } = usePermission();

  // Show loading state while checking authentication and permissions
  if (authLoading || permissionLoading) {
    return loading ? <>{loading}</> : <div>Loading...</div>;
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Owner bypasses all permission checks
  if (isOwner) {
    return <>{children}</>;
  }

  // Check single permission
  if (typeof permission === 'string') {
    return hasPermission(permission) ? (
      <>{children}</>
    ) : (
      <Navigate to={redirectTo} replace />
    );
  }

  // Check multiple permissions
  if (Array.isArray(permission)) {
    const checkResult = requireAll
      ? permission.every((p) => hasPermission(p)) // AND logic
      : permission.some((p) => hasPermission(p)); // OR logic

    return checkResult ? (
      <>{children}</>
    ) : (
      <Navigate to={redirectTo} replace />
    );
  }

  // Invalid permission format - deny access
  return <Navigate to={redirectTo} replace />;
}

/**
 * Guard for owner-only routes
 *
 * Usage:
 * <Route
 *   path="/settings/roles"
 *   element={
 *     <OwnerOnlyRoute>
 *       <RolesPage />
 *     </OwnerOnlyRoute>
 *   }
 * />
 */
export function OwnerOnlyRoute({
  redirectTo = '/unauthorized',
  children,
}: Pick<RouteGuardProps, 'redirectTo' | 'children'>) {
  const { isOwner } = usePermission();
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return isOwner ? <>{children}</> : <Navigate to={redirectTo} replace />;
}
