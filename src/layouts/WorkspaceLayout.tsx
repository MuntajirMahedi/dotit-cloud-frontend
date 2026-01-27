/**
 * WorkspaceLayout - Main layout for authenticated workspace pages
 *
 * Provides:
 * - Authentication check (redirects to /login if not authenticated)
 * - Workspace selection check (redirects to /workspace-select if no workspace)
 * - Permission loading from workspace membership
 * - Sidebar + Navbar + Main content structure
 * - Responsive collapse for mobile (below 768px)
 * - Mobile drawer overlay with hamburger menu
 * - Touch-friendly interactions
 *
 * @validates Requirements 23.2
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Outlet, useLocation, Navigate } from 'react-router-dom';
import { Sidebar } from '@/components/layout/Sidebar';
import { Navbar } from '@/components/layout/Navbar';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';

import { PageLoadingFallback } from '@/components/common/LoadingFallback';
import { storageService } from '@/services/storage.service';
import { useAppInitialization } from '@/hooks/useAppInitialization';
import { FloatingActionMenu } from '@/components/common/GlobalFAB/FloatingActionMenu';

interface WorkspaceLayoutProps {
  children?: React.ReactNode;
}

const MOBILE_BREAKPOINT = 768;

export function WorkspaceLayout({ children }: WorkspaceLayoutProps): React.JSX.Element {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const location = useLocation();
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  // Use new hook for initialization orchestration
  // This handles:
  // 1. Loading workspaces from user data
  // 2. Setting active workspace
  // 3. Loading permissions for the active workspace
  const { isLoading: initLoading } = useAppInitialization();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { activeWorkspace } = useWorkspace();

  /**
   * Check if viewport is mobile
   */
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  /**
   * Toggle mobile sidebar open/close
   */
  const toggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, []);

  /**
   * Close mobile sidebar
   */
  const closeSidebar = useCallback(() => {
    setSidebarOpen(false);
  }, []);

  /**
   * Toggle sidebar collapsed state (desktop)
   */
  const toggleCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  /**
   * Close sidebar on route change (mobile)
   */
  useEffect(() => {
    if (isMobile) {
      closeSidebar();
    }
  }, [location.pathname, isMobile, closeSidebar]);

  /**
   * Close sidebar on resize to desktop
   */
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= MOBILE_BREAKPOINT) {
        setSidebarOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  /**
   * Handle escape key to close sidebar
   */
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && sidebarOpen) {
        closeSidebar();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [sidebarOpen, closeSidebar]);

  /**
   * Prevent body scroll when mobile sidebar is open
   */
  useEffect(() => {
    if (sidebarOpen && isMobile) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [sidebarOpen, isMobile]);

  /**
   * Handle touch start for swipe gesture to open sidebar
   * @validates Requirements 23.4
   */
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (!isMobile) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  }, [isMobile]);

  /**
   * Handle touch end for swipe gesture
   * Swipe right from left edge opens sidebar
   * @validates Requirements 23.4
   */
  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!isMobile || touchStartX.current === null || touchStartY.current === null) return;

    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    const deltaX = touchEndX - touchStartX.current;
    const deltaY = Math.abs(touchEndY - touchStartY.current);

    // Swipe right from left edge (within 50px) to open sidebar
    if (touchStartX.current < 50 && deltaX > 50 && deltaY < 50 && !sidebarOpen) {
      setSidebarOpen(true);
    }

    touchStartX.current = null;
    touchStartY.current = null;
  }, [isMobile, sidebarOpen]);

  // Show loading while checking auth or initializing app
  if (authLoading || initLoading) {
    return <PageLoadingFallback />;
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Redirect to workspace selection if no active workspace
  if (!activeWorkspace) {
    return <Navigate to="/workspace-select" replace />;
  }

  // Ensure workspace ID is in localStorage before rendering children
  const storedWorkspaceId = storageService.getActiveWorkspaceId();
  if (storedWorkspaceId !== activeWorkspace._id) {
     return <PageLoadingFallback />;
  }

  return (
    <div 
      className={`workspace-layout ${isMobile ? 'is-mobile' : ''}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Global Aurora Background - Same as Auth Pages */}
      <div className="aurora-canvas">
        <div className="aurora-blob blob-1"></div>
        <div className="aurora-blob blob-2"></div>
        <div className="aurora-blob blob-3"></div>
        <div className="aurora-blob blob-4"></div>
        <div className="noise-texture"></div>
      </div>

      {/* Mobile overlay with fade animation */}
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'visible' : ''}`}
        onClick={closeSidebar}
        aria-hidden="true"
      />

      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={toggleCollapsed}
        onClose={closeSidebar}
        isMobile={isMobile}
      />

      {/* Main content area */}
      <div className={`main-content ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        {/* Navbar */}
        <Navbar onToggleSidebar={toggleSidebar} isMobile={isMobile} />

        {/* Page content */}
        <main className="page-content">
          {children || <Outlet />}
        </main>

        {/* Global Floating Action Button */}
        <FloatingActionMenu />
      </div>
    </div>
  );
}

export default WorkspaceLayout;
