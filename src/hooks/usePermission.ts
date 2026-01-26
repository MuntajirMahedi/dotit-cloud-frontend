import { useAuth } from "@/contexts/AuthContext";
import { useMemo } from "react";
import { storageService } from "@/services/storage.service";
import type { Workspace, Role, Permission } from "@/types/api.types";

// Type guards to check if entities are populated
const isWorkspace = (w: string | Workspace | undefined): w is Workspace => {
  return typeof w === 'object' && w !== null && '_id' in w;
};

const isRole = (r: string | Role | undefined): r is Role => {
  return typeof r === 'object' && r !== null && '_id' in r;
};

const isPermission = (p: string | Permission): p is Permission => {
  return typeof p === 'object' && p !== null && 'key' in p;
};

export function usePermission(requiredPermission: string | string[]): boolean {
  const { user } = useAuth();
  
  // Get active workspace ID
  const activeWorkspaceId = storageService.getActiveWorkspaceId();

  return useMemo(() => {
    if (!user) return false;
    if (user.isSuperAdmin) return true;

    // Find membership in current workspace
    const membership = user.workspaces?.find(
      (w) => {
        const wId = isWorkspace(w.workspace) ? w.workspace._id : w.workspace;
        return wId === activeWorkspaceId;
      }
    );

    // Check if membership and role exist and role is populated
    if (!membership || !isRole(membership.role)) return false;

    // Owner bypass
    if (membership.role.isOwner) return true;

    // Check permissions
    const permissions = membership.role.permissions || [];
    
    // Extract keys whether permissions are strings or objects
    const permissionKeys = permissions.map((p) => 
      isPermission(p) ? p.key : p
    );

    if (Array.isArray(requiredPermission)) {
      // hasAny
      return requiredPermission.some(key => permissionKeys.includes(key));
    }

    return permissionKeys.includes(requiredPermission);
  }, [user, activeWorkspaceId, requiredPermission]);
}
