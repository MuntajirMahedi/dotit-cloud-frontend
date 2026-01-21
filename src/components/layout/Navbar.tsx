/**
 * Navbar - Top navigation bar with search, notifications, and user menu
 *
 * Provides:
 * - Global search trigger (Cmd+K / Ctrl+K)
 * - NotificationBell with unread count
 * - WorkspaceSwitcher dropdown
 * - UserMenu with profile/logout
 * - Hamburger menu toggle for mobile
 * - Touch-friendly interactions (min 44px targets)
 *
 * @validates Requirements 13.1, 2.3, 23.2, 23.4
 */

import { useState, useEffect, useCallback } from 'react';
import { Menu, Search } from 'lucide-react';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { WorkspaceSwitcher } from '@/components/layout/WorkspaceSwitcher';
import { UserMenu } from '@/components/layout/UserMenu';
import { GlobalSearchModal } from '@/components/search';
import { ThemeToggle } from '@/components/common';

interface NavbarProps {
  onToggleSidebar: () => void;
  isMobile?: boolean;
}

export function Navbar({ onToggleSidebar, isMobile = false }: NavbarProps) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  /**
   * Handle global search keyboard shortcut
   * @validates Requirements 19.1
   */
  const handleSearchShortcut = useCallback((e: KeyboardEvent) => {
    // Cmd+K (Mac) or Ctrl+K (Windows/Linux)
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      setIsSearchOpen(true);
    }
  }, []);

  useEffect(() => {
    document.addEventListener('keydown', handleSearchShortcut);
    return () => document.removeEventListener('keydown', handleSearchShortcut);
  }, [handleSearchShortcut]);

  /**
   * Handle search click
   */
  const handleSearchClick = () => {
    setIsSearchOpen(true);
  };

  /**
   * Get keyboard shortcut display text based on OS
   */
  const getShortcutText = (): string => {
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    return isMac ? '⌘K' : 'Ctrl+K';
  };

  return (
    <>
      <header className={`navbar-custom ${isMobile ? 'is-mobile' : ''}`} role="banner">
        {/* Left section */}
        <div className="navbar-left">
          {/* Mobile menu toggle - hamburger button with min 44px touch target */}
          <button
            className="navbar-mobile-toggle"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation menu"
            aria-expanded={false}
          >
            <Menu size={24} />
          </button>

          {/* Search trigger */}
          <button
            className="navbar-search"
            onClick={handleSearchClick}
            aria-label="Open search"
          >
            <Search size={18} />
            <span className="search-text">Search...</span>
            {!isMobile && <span className="search-shortcut">{getShortcutText()}</span>}
          </button>
        </div>

        {/* Right section */}
        <div className="navbar-right">
          {/* Notification bell */}
          <NotificationBell />

          {/* Theme toggle */}
          <ThemeToggle />

          {/* Workspace switcher - Visible on mobile/tablet/desktop */}
          <WorkspaceSwitcher />

          {/* User menu */}
          <UserMenu />
        </div>
      </header>

      {/* Global Search Modal */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />
    </>
  );
}

export default Navbar;
