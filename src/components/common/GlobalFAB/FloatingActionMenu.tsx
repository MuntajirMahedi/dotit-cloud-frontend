import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { FAB_MENU_ITEMS } from './config';
import { usePermission } from '@/contexts/PermissionContext';
import './FloatingActionMenu.scss';

export const FloatingActionMenu: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const { hasPermission } = usePermission();
  const containerRef = useRef<HTMLDivElement>(null);

  /**
   * Filter items based on permissions
   */
  const authorizedItems = FAB_MENU_ITEMS.filter((item) => 
    hasPermission(item.permission)
  );

  /**
   * Handle click outside
   */
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  /**
   * Handle ESC key
   */
  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEsc);
    }
    return () => {
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen]);


  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  const handleItemClick = (path: string) => {
    setIsOpen(false);
    navigate(path);
  };

  // If no items are authorized, don't show the FAB
  if (authorizedItems.length === 0) {
    return null;
  }

  return (
    <>
      <div 
        className={`fab-overlay ${isOpen ? 'open' : ''}`} 
        onClick={() => setIsOpen(false)}
        aria-hidden="true"
      />
      
      <div className="fab-container" ref={containerRef}>
        {/* Menu Items */}
        <div className={`fab-menu ${isOpen ? 'open' : ''}`}>
          {authorizedItems.map((item, index) => (
            <button
              key={item.path}
              className="fab-menu-item"
              onClick={() => handleItemClick(item.path)}
              style={{ transitionDelay: `${index * 50}ms` }} // Stagger animation
              aria-label={item.label}
            >
              <span className="menu-item-label">{item.label}</span>
              <div className="menu-item-icon">
                <item.icon size={20} />
              </div>
            </button>
          ))}
        </div>

        {/* Main FAB */}
        <button
          className="fab-button"
          onClick={toggleMenu}
          aria-label={isOpen ? 'Close menu' : 'Open create menu'}
          aria-expanded={isOpen}
        >
          <Plus size={24} className={`fab-icon ${isOpen ? 'open' : ''}`} />
        </button>
      </div>
    </>
  );
};

export default FloatingActionMenu;
