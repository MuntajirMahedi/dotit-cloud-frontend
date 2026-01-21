/**
 * Sidebar - Navigation sidebar with permission-filtered menu items
 *
 * Provides:
 * - Permission-filtered navigation items
 * - Active state highlighting
 * - Collapsible on mobile (hamburger menu)
 * - Drawer overlay on mobile
 * - Touch-friendly interactions (min 44px targets)
 * - Full keyboard navigation support
 *
 * @validates Requirements 3.2, 23.2, 23.4, 25.1
 */

import React, { useRef, useCallback, useState, useEffect, KeyboardEvent } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  FileText,
  Users,
  UserCog,
  MessageSquare,
  FileUp,
  Bell,
  BarChart3,
  Settings,
  Activity,
  Link2,
  ChevronLeft,
  ChevronRight,
  X,
  Target,
} from 'lucide-react';
import { usePermission } from '@/contexts/PermissionContext';

// ============ Types ============

interface NavItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  permission?: string | string[];
}

interface NavSection {
  title: string;
  items: NavItem[];
}

interface SidebarProps {
  isOpen: boolean;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onClose: () => void;
  isMobile?: boolean;
}

// ============ Navigation Configuration ============

const navigationSections: NavSection[] = [
  {
    title: 'Main',
    items: [
      {
        path: '/dashboard',
        label: 'Dashboard',
        icon: <LayoutDashboard size={20} />,
        permission: 'report.dashboard',
      },
      {
        path: '/projects',
        label: 'Projects',
        icon: <FolderKanban size={20} />,
        permission: 'project.view',
      },
      {
        path: '/tasks',
        label: 'Tasks',
        icon: <CheckSquare size={20} />,
        permission: 'task.view',
      },
    ],
  },
  {
    title: 'Business',
    items: [
      {
        path: '/invoices',
        label: 'Invoices',
        icon: <FileText size={20} />,
        permission: 'invoice.view',
      },
      {
        path: '/leads',
        label: 'Leads',
        icon: <Target size={20} />,
        permission: 'lead.view',
      },
    ],
  },
  {
    title: 'Team',
    items: [
      {
        path: '/team',
        label: 'Team',
        icon: <Users size={20} />,
        permission: 'user.view',
      },
      {
        path: '/roles',
        label: 'Roles',
        icon: <UserCog size={20} />,
        permission: 'role.manage',
      },
      {
        path: '/chat',
        label: 'Chat',
        icon: <MessageSquare size={20} />,
        permission: 'chat.view',
      },
    ],
  },
  {
    title: 'Resources',
    items: [
      {
        path: '/files',
        label: 'Files',
        icon: <FileUp size={20} />,
        permission: 'file.view',
      },
      {
        path: '/notifications',
        label: 'Notifications',
        icon: <Bell size={20} />,
      },
    ],
  },
  {
    title: 'Analytics',
    items: [
      {
        path: '/reports',
        label: 'Reports',
        icon: <BarChart3 size={20} />,
        permission: ['report.dashboard', 'report.task', 'report.user', 'report.project'],
      },
      {
        path: '/activity',
        label: 'Activity Logs',
        icon: <Activity size={20} />,
        permission: 'activity.view',
      },
      {
        path: '/tracking',
        label: 'Tracking Links',
        icon: <Link2 size={20} />,
        permission: 'tracking.create',
      },
    ],
  },
  {
    title: 'Settings',
    items: [
      {
        path: '/settings',
        label: 'Settings',
        icon: <Settings size={20} />,
        permission: 'settings.view',
      },
    ],
  },
];

// ============ Component ============

export function Sidebar({
  isOpen,
  isCollapsed,
  onToggleCollapse,
  onClose,
  isMobile = false,
}: SidebarProps) {
  const { hasPermission } = usePermission();
  const location = useLocation();
  const navigate = useNavigate();
  const sidebarRef = useRef<HTMLElement>(null);
  const touchStartX = useRef<number | null>(null);
  const navItemsRef = useRef<(HTMLAnchorElement | null)[]>([]);
  const [focusedIndex, setFocusedIndex] = useState(-1);

  /**
   * Filter navigation items based on user permissions
   * @validates Requirements 3.2
   */
  const filterNavItems = (items: NavItem[]): NavItem[] => {
    return items.filter((item) => {
      // No permission required - show to all
      if (!item.permission) {
        return true;
      }
      // Check permission (supports single or array)
      return hasPermission(item.permission);
    });
  };

  /**
   * Get all visible navigation items (flattened)
   */
  const getAllVisibleItems = useCallback((): NavItem[] => {
    return navigationSections.flatMap((section) => filterNavItems(section.items));
  }, []);

  /**
   * Check if a nav item is active
   */
  const isActive = (path: string): boolean => {
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  /**
   * Get sidebar class names
   */
  const getSidebarClasses = (): string => {
    const classes = ['sidebar'];
    if (isOpen) classes.push('open');
    if (isCollapsed && !isMobile) classes.push('collapsed');
    if (isMobile) classes.push('mobile');
    return classes.join(' ');
  };

  /**
   * Handle keyboard navigation in sidebar
   * @validates Requirements 25.1
   */
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    const visibleItems = getAllVisibleItems();
    if (visibleItems.length === 0) return;

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setFocusedIndex((prev) => {
          const next = (prev + 1) % visibleItems.length;
          navItemsRef.current[next]?.focus();
          return next;
        });
        break;
      case 'ArrowUp':
        event.preventDefault();
        setFocusedIndex((prev) => {
          const next = (prev - 1 + visibleItems.length) % visibleItems.length;
          navItemsRef.current[next]?.focus();
          return next;
        });
        break;
      case 'Home':
        event.preventDefault();
        setFocusedIndex(0);
        navItemsRef.current[0]?.focus();
        break;
      case 'End':
        event.preventDefault();
        setFocusedIndex(visibleItems.length - 1);
        navItemsRef.current[visibleItems.length - 1]?.focus();
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (focusedIndex >= 0 && visibleItems[focusedIndex]) {
          navigate(visibleItems[focusedIndex].path);
          if (isMobile) onClose();
        }
        break;
      case 'Escape':
        if (isMobile && isOpen) {
          event.preventDefault();
          onClose();
        }
        break;
    }
  }, [getAllVisibleItems, focusedIndex, navigate, isMobile, isOpen, onClose]);

  /**
   * Handle touch start for swipe to close
   * @validates Requirements 23.4
   */
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (!isMobile) return;
    touchStartX.current = e.touches[0].clientX;
  }, [isMobile]);

  /**
   * Handle touch end for swipe to close
   * Swipe left closes the sidebar
   * @validates Requirements 23.4
   */
  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!isMobile || touchStartX.current === null) return;

    const touchEndX = e.changedTouches[0].clientX;
    const deltaX = touchStartX.current - touchEndX;

    // Swipe left to close sidebar (threshold: 50px)
    if (deltaX > 50 && isOpen) {
      onClose();
    }

    touchStartX.current = null;
  }, [isMobile, isOpen, onClose]);

  // Reset nav items ref when items change
  useEffect(() => {
    navItemsRef.current = [];
  }, []);

  // Track global index for ref assignment
  let globalIndex = 0;

  return (
    <aside
      ref={sidebarRef}
      className={getSidebarClasses()}
      role="navigation"
      aria-label="Main navigation"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onKeyDown={handleKeyDown}
    >
      {/* Header */}
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <span className="sidebar-logo-icon" aria-hidden="true">D</span>
          {(!isCollapsed || isMobile) && <span className="sidebar-logo-text">DOT IT</span>}
        </div>

        {/* Desktop collapse toggle - min 44px touch target */}
        {!isMobile && (
          <button
            className="sidebar-toggle"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!isCollapsed}
          >
            {isCollapsed ? <ChevronRight size={20} aria-hidden="true" /> : <ChevronLeft size={20} aria-hidden="true" />}
          </button>
        )}

        {/* Mobile close button - min 44px touch target */}
        {isMobile && (
          <button
            className="sidebar-toggle sidebar-close-btn"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={20} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav" role="menubar" aria-label="Main menu">
        {navigationSections.map((section) => {
          const filteredItems = filterNavItems(section.items);

          // Don't render empty sections
          if (filteredItems.length === 0) {
            return null;
          }

          return (
            <div key={section.title} className="nav-section" role="group" aria-label={section.title}>
              {(!isCollapsed || isMobile) && (
                <div className="nav-section-title" id={`nav-section-${section.title.toLowerCase()}`}>
                  {section.title}
                </div>
              )}
              {filteredItems.map((item) => {
                const currentIndex = globalIndex++;
                return (
                  <NavLink
                    key={item.path}
                    ref={(el) => { navItemsRef.current[currentIndex] = el; }}
                    to={item.path}
                    className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
                    onClick={isMobile ? onClose : undefined}
                    title={isCollapsed && !isMobile ? item.label : undefined}
                    role="menuitem"
                    tabIndex={focusedIndex === currentIndex ? 0 : -1}
                    aria-current={isActive(item.path) ? 'page' : undefined}
                  >
                    <span className="nav-item-icon" aria-hidden="true">{item.icon}</span>
                    {(!isCollapsed || isMobile) && (
                      <span className="nav-item-text">{item.label}</span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        {(!isCollapsed || isMobile) && (
          <div className="sidebar-version">
            <small>DOT IT Services</small>
          </div>
        )}
      </div>
    </aside>
  );
}

export default Sidebar;
