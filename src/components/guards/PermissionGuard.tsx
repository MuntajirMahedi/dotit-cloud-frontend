/**
 * PermissionGuard - Component-level permission enforcement
 *
 * Conditionally renders children based on user permissions
 * Owner role bypasses all checks
 *
 * Usage:
 * <PermissionGuard permission="task.create">
 *   <Button>Create Task</Button>
 * </PermissionGuard>
 *
 * <PermissionGuard permission={["task.update", "task.delete"]} requireAll={false}>
 *   <Button>Edit or Delete</Button>
 * </PermissionGuard>
 */

import React from 'react';
import { usePermission } from '@/contexts/PermissionContext';

export interface PermissionGuardProps {
  /**
   * Permission key(s) to check
   * - Single string: Check for one specific permission
   * - Array: Check for multiple permissions (OR logic by default)
   */
  permission: string | string[];

  /**
   * Require ALL permissions when array is provided (AND logic)
   * Default: false (OR logic - user needs at least one permission)
   */
  requireAll?: boolean;

  /**
   * Content to render when user lacks permission
   * Default: null (renders nothing)
   */
  fallback?: React.ReactNode;

  /**
   * Children to render when user has permission
   */
  children: React.ReactNode;
}

/**
 * Guard component that shows/hides content based on permissions
 */
export function PermissionGuard({
  permission,
  requireAll = false,
  fallback = null,
  children,
}: PermissionGuardProps) {
  const { hasPermission, isOwner } = usePermission();

  // Owner bypasses all permission checks
  if (isOwner) {
    return <>{children}</>;
  }

  // Check single permission
  if (typeof permission === 'string') {
    return hasPermission(permission) ? <>{children}</> : <>{fallback}</>;
  }

  // Check multiple permissions
  if (Array.isArray(permission)) {
    const checkResult = requireAll
      ? permission.every((p) => hasPermission(p)) // AND logic
      : permission.some((p) => hasPermission(p)); // OR logic

    return checkResult ? <>{children}</> : <>{fallback}</>;
  }

  // Invalid permission format
  return <>{fallback}</>;
}

/**
 * Shorthand component for common "Can" pattern
 *
 * Usage:
 * <Can permission="task.create">
 *   <CreateTaskButton />
 * </Can>
 */
export function Can({ permission, children }: Pick<PermissionGuardProps, 'permission' | 'children'>) {
  return <PermissionGuard permission={permission}>{children}</PermissionGuard>;
}

/**
 * Inverse permission guard - shows content when user LACKS permission
 *
 * Usage:
 * <Cannot permission="task.create">
 *   <p>You don't have permission to create tasks</p>
 * </Cannot>
 */
export function Cannot({ permission, children }: Pick<PermissionGuardProps, 'permission' | 'children'>) {
  const { hasPermission, isOwner } = usePermission();

  // Owner has all permissions, so never show "cannot" content
  if (isOwner) {
    return null;
  }

  const lackPermission = typeof permission === 'string'
    ? !hasPermission(permission)
    : !permission.some((p) => hasPermission(p));

  return lackPermission ? <>{children}</> : null;
}
