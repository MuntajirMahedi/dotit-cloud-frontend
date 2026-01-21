/**
 * UserMenu - User profile dropdown menu
 *
 * Provides:
 * - Profile link
 * - Settings link
 * - Logout button
 * - Full keyboard navigation support
 *
 * @validates Requirements 1.7, 25.1
 */

import { useState, useRef, useEffect, useCallback, KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Settings, LogOut, ChevronDown } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getAvatarImageUrl, getInitials } from '@/utils/avatar';

export function UserMenu() {
  const navigate = useNavigate();
  const { user, logout, isLoading } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const menuItemsRef = useRef<(HTMLButtonElement | null)[]>([]);

  const menuItems = [
    { id: 'profile', label: 'My Profile', icon: User, action: () => handleNavigate('/profile') },
    { id: 'settings', label: 'Settings', icon: Settings, action: () => handleNavigate('/settings') },
    { id: 'logout', label: isLoggingOut ? 'Logging out...' : 'Logout', icon: LogOut, action: handleLogout, isLogout: true },
  ];

  /**
   * Handle logout
   * @validates Requirements 1.7
   */
  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      setIsLoggingOut(false);
    }
  }

  /**
   * Handle navigation
   */
  const handleNavigate = (path: string) => {
    navigate(path);
    setIsOpen(false);
  };

  /**
   * Toggle dropdown
   */
  const toggleDropdown = () => {
    const newIsOpen = !isOpen;
    setIsOpen(newIsOpen);
    if (newIsOpen) {
      setFocusedIndex(0);
      // Focus first item after dropdown opens
      setTimeout(() => {
        menuItemsRef.current[0]?.focus();
      }, 0);
    }
  };

  /**
   * Handle keyboard navigation in dropdown
   * @validates Requirements 25.1
   */
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!isOpen) {
      // Open dropdown on Enter/Space/ArrowDown when button is focused
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
        event.preventDefault();
        setIsOpen(true);
        setFocusedIndex(0);
        setTimeout(() => {
          menuItemsRef.current[0]?.focus();
        }, 0);
      }
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setFocusedIndex((prev) => {
          const next = (prev + 1) % menuItems.length;
          menuItemsRef.current[next]?.focus();
          return next;
        });
        break;
      case 'ArrowUp':
        event.preventDefault();
        setFocusedIndex((prev) => {
          const next = (prev - 1 + menuItems.length) % menuItems.length;
          menuItemsRef.current[next]?.focus();
          return next;
        });
        break;
      case 'Home':
        event.preventDefault();
        setFocusedIndex(0);
        menuItemsRef.current[0]?.focus();
        break;
      case 'End':
        event.preventDefault();
        setFocusedIndex(menuItems.length - 1);
        menuItemsRef.current[menuItems.length - 1]?.focus();
        break;
      case 'Escape':
        event.preventDefault();
        setIsOpen(false);
        setFocusedIndex(-1);
        break;
      case 'Tab':
        // Close dropdown on Tab
        setIsOpen(false);
        setFocusedIndex(-1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (focusedIndex >= 0) {
          menuItems[focusedIndex].action();
        }
        break;
    }
  }, [isOpen, focusedIndex, menuItems]);

  /**
   * Close dropdown when clicking outside
   */
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setFocusedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /**
   * Get display name
   */
  const getDisplayName = (): string => {
    if (user?.name) return user.name;
    if (user?.email) return user.email.split('@')[0];
    return 'User';
  };

  return (
    <div className="user-menu" ref={dropdownRef} onKeyDown={handleKeyDown}>
      <button
        className="user-menu-button"
        onClick={toggleDropdown}
        aria-label="User menu"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-controls={isOpen ? 'user-menu-dropdown' : undefined}
        disabled={isLoading}
      >
        <div className="user-avatar">
          {user?.avatar ? (
            <img src={getAvatarImageUrl(user.avatar)} alt={user.name || 'User'} />
          ) : (
            <span>{user?.name ? getInitials(user.name) : <User size={16} />}</span>
          )}
        </div>
        <span className="user-name d-none d-lg-inline">
          {getDisplayName()}
        </span>
        <ChevronDown
          size={16}
          className={`user-chevron ${isOpen ? 'open' : ''}`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div 
          id="user-menu-dropdown"
          className="user-dropdown" 
          role="menu"
          aria-label="User menu options"
        >
          {/* User info header */}
          <div className="user-dropdown-header">
            <div className="user-dropdown-avatar">
              {user?.avatar ? (
                <img src={getAvatarImageUrl(user.avatar)} alt={user.name || 'User'} />
              ) : (
                <span>
                  {user?.name ? getInitials(user.name) : <User size={20} />}
                </span>
              )}
            </div>
            <div className="user-dropdown-info">
              <span className="user-dropdown-name">{user?.name || 'User'}</span>
              <span className="user-dropdown-email">{user?.email}</span>
            </div>
          </div>

          {/* Menu items */}
          <div className="user-dropdown-menu">
            <button
              ref={(el) => { menuItemsRef.current[0] = el; }}
              className="user-dropdown-item"
              onClick={() => handleNavigate('/profile')}
              role="menuitem"
              tabIndex={focusedIndex === 0 ? 0 : -1}
              aria-current={focusedIndex === 0 ? 'true' : undefined}
            >
              <User size={16} aria-hidden="true" />
              <span>My Profile</span>
            </button>

            <button
              ref={(el) => { menuItemsRef.current[1] = el; }}
              className="user-dropdown-item"
              onClick={() => handleNavigate('/settings')}
              role="menuitem"
              tabIndex={focusedIndex === 1 ? 0 : -1}
              aria-current={focusedIndex === 1 ? 'true' : undefined}
            >
              <Settings size={16} aria-hidden="true" />
              <span>Settings</span>
            </button>
          </div>

          {/* Logout */}
          <div className="user-dropdown-footer">
            <button
              ref={(el) => { menuItemsRef.current[2] = el; }}
              className="user-dropdown-item logout"
              onClick={handleLogout}
              disabled={isLoggingOut}
              role="menuitem"
              tabIndex={focusedIndex === 2 ? 0 : -1}
              aria-current={focusedIndex === 2 ? 'true' : undefined}
            >
              <LogOut size={16} aria-hidden="true" />
              <span>{isLoggingOut ? 'Logging out...' : 'Logout'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserMenu;
