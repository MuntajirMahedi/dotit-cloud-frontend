/**
 * PermissionSelector Component
 *
 * Grouped checkboxes for selecting permissions with:
 * - Permissions grouped by category (Tasks, Projects, etc.)
 * - Select all per category
 * - Expandable/collapsible categories
 *
 * @validates Requirements 10.4
 */

import React, { useState, useMemo, useCallback } from 'react';
import {
  ChevronDown,
  FolderKanban,
  ListTodo,
  FileText,
  Users,
  Shield,
  MessageSquare,
  Bell,
  BarChart3,
  Settings,
  Activity,
  Link,
  Clock,
  Download,
  Briefcase,
} from 'lucide-react';
import type { Permission } from '@/types/api.types';

// ============ Types ============

export interface PermissionSelectorProps {
  permissions: Permission[];
  selectedPermissions: string[];
  onChange: (selectedPermissions: string[]) => void;
  disabled?: boolean;
}

interface PermissionCategory {
  key: string;
  label: string;
  icon: React.ReactNode;
  permissions: Permission[];
}

// ============ Constants ============

const CATEGORY_CONFIG: Record<string, { label: string; icon: React.ReactNode }> = {
  project: { label: 'Projects', icon: <FolderKanban size={18} /> },
  task: { label: 'Tasks', icon: <ListTodo size={18} /> },
  invoice: { label: 'Invoices', icon: <FileText size={18} /> },
  user: { label: 'Users', icon: <Users size={18} /> },
  role: { label: 'Roles', icon: <Shield size={18} /> },
  permission: { label: 'Permissions', icon: <Shield size={18} /> },
  chat: { label: 'Chat', icon: <MessageSquare size={18} /> },
  message: { label: 'Messages', icon: <MessageSquare size={18} /> },
  file: { label: 'Files', icon: <FileText size={18} /> },
  notification: { label: 'Notifications', icon: <Bell size={18} /> },
  report: { label: 'Reports', icon: <BarChart3 size={18} /> },
  analytics: { label: 'Analytics', icon: <BarChart3 size={18} /> },
  settings: { label: 'Settings', icon: <Settings size={18} /> },
  activity: { label: 'Activity', icon: <Activity size={18} /> },
  tracking: { label: 'Tracking', icon: <Link size={18} /> },
  summary: { label: 'Summaries', icon: <Clock size={18} /> },
  export: { label: 'Exports', icon: <Download size={18} /> },
  workspace: { label: 'Workspace', icon: <Briefcase size={18} /> },
  lead: { label: 'Leads', icon: <Users size={18} /> },
  client: { label: 'Clients', icon: <Users size={18} /> },
  system: { label: 'System', icon: <Settings size={18} /> },
};

// ============ Component ============

export const PermissionSelector: React.FC<PermissionSelectorProps> = ({
  permissions,
  selectedPermissions,
  onChange,
  disabled = false,
}) => {
  // Track expanded categories
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set()
  );

  /**
   * Group permissions by category
   */
  const categories = useMemo((): PermissionCategory[] => {
    const grouped: Record<string, Permission[]> = {};

    permissions.forEach((permission) => {
      // Extract category from permission key (e.g., "task.create" -> "task")
      const category = permission.key.split('.')[0];
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(permission);
    });

    // Convert to array and sort
    return Object.entries(grouped)
      .map(([key, perms]) => ({
        key,
        label: CATEGORY_CONFIG[key]?.label || key.charAt(0).toUpperCase() + key.slice(1),
        icon: CATEGORY_CONFIG[key]?.icon || <Shield size={18} />,
        permissions: perms.sort((a, b) => a.key.localeCompare(b.key)),
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [permissions]);

  /**
   * Toggle category expansion
   */
  const toggleCategory = useCallback((categoryKey: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryKey)) {
        next.delete(categoryKey);
      } else {
        next.add(categoryKey);
      }
      return next;
    });
  }, []);

  /**
   * Check if all permissions in a category are selected
   */
  const isCategoryFullySelected = useCallback(
    (category: PermissionCategory): boolean => {
      return category.permissions.every((p) =>
        selectedPermissions.includes(p.key)
      );
    },
    [selectedPermissions]
  );

  /**
   * Get selected count for a category
   */
  const getCategorySelectedCount = useCallback(
    (category: PermissionCategory): number => {
      return category.permissions.filter((p) =>
        selectedPermissions.includes(p.key)
      ).length;
    },
    [selectedPermissions]
  );

  /**
   * Toggle all permissions in a category
   */
  const toggleCategoryAll = useCallback(
    (category: PermissionCategory) => {
      if (disabled) return;

      const categoryKeys = category.permissions.map((p) => p.key);
      const isFullySelected = isCategoryFullySelected(category);

      if (isFullySelected) {
        // Deselect all in category
        onChange(selectedPermissions.filter((key) => !categoryKeys.includes(key)));
      } else {
        // Select all in category
        const newSelected = new Set([...selectedPermissions, ...categoryKeys]);
        onChange(Array.from(newSelected));
      }
    },
    [disabled, selectedPermissions, onChange, isCategoryFullySelected]
  );

  /**
   * Toggle a single permission
   */
  const togglePermission = useCallback(
    (permissionKey: string) => {
      if (disabled) return;

      if (selectedPermissions.includes(permissionKey)) {
        onChange(selectedPermissions.filter((key) => key !== permissionKey));
      } else {
        onChange([...selectedPermissions, permissionKey]);
      }
    },
    [disabled, selectedPermissions, onChange]
  );

  /**
   * Clear all permissions
   */
  const clearAll = useCallback(() => {
    if (disabled) return;
    onChange([]);
  }, [disabled, onChange]);

  /**
   * Format permission key for display
   */
  const formatPermissionKey = (key: string): string => {
    // Remove category prefix and format
    const parts = key.split('.');
    if (parts.length > 1) {
      return parts.slice(1).join(' ').replace(/[._]/g, ' ');
    }
    return key.replace(/[._]/g, ' ');
  };

  return (
    <div className="permission-selector">
      {/* Summary */}
      <div className="permission-summary">
        <span className="permission-summary-text">
          <strong>{selectedPermissions.length}</strong> of{' '}
          <strong>{permissions.length}</strong> permissions selected
        </span>
        {selectedPermissions.length > 0 && (
          <button
            type="button"
            className="clear-all-btn"
            onClick={clearAll}
            disabled={disabled}
          >
            Clear all
          </button>
        )}
      </div>

      {/* Categories */}
      {categories.map((category) => {
        const isExpanded = expandedCategories.has(category.key);
        const isFullySelected = isCategoryFullySelected(category);
        const selectedCount = getCategorySelectedCount(category);

        return (
          <div key={category.key} className="permission-category">
            <div
              className="permission-category-header"
              onClick={() => toggleCategory(category.key)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggleCategory(category.key);
                }
              }}
              aria-expanded={isExpanded}
            >
              <div className="permission-category-title">
                <span className="category-icon">{category.icon}</span>
                <span>{category.label}</span>
                <span className="permission-category-count">
                  ({selectedCount}/{category.permissions.length})
                </span>
              </div>
              <div className="permission-category-actions">
                <button
                  type="button"
                  className="select-all-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleCategoryAll(category);
                  }}
                  disabled={disabled}
                >
                  {isFullySelected ? 'Deselect all' : 'Select all'}
                </button>
                <ChevronDown
                  size={18}
                  className={`permission-category-toggle ${isExpanded ? 'expanded' : ''}`}
                />
              </div>
            </div>

            {isExpanded && (
              <div className="permission-list">
                {category.permissions.map((permission) => {
                  const isSelected = selectedPermissions.includes(permission.key);

                  return (
                    <div key={permission.key} className="permission-item">
                      <input
                        type="checkbox"
                        id={`permission-${permission.key}`}
                        checked={isSelected}
                        onChange={() => togglePermission(permission.key)}
                        className="permission-checkbox"
                        disabled={disabled}
                      />
                      <label
                        htmlFor={`permission-${permission.key}`}
                        className="permission-label"
                      >
                        <span className="permission-key">
                          {formatPermissionKey(permission.key)}
                        </span>
                        {permission.description && (
                          <span className="permission-description">
                            {permission.description}
                          </span>
                        )}
                      </label>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default PermissionSelector;
