/**
 * LeadCard Component
 *
 * Displays lead information in a card format for Kanban board:
 * - Name, email, phone, source
 * - Assigned to avatar
 *
 * @validates Requirements 8.2
 */

import React, { useState, useRef, useEffect } from 'react';
import { Mail, Phone, Globe, MoreVertical, Edit, Trash2 } from 'lucide-react';
import type { Lead, User } from '@/types/api.types';

// ============ Types ============

export interface LeadCardProps {
  lead: Lead;
  onClick?: () => void;
  onDelete?: () => void;
  isDragging?: boolean;
}

// ============ Helper Functions ============

const getAssigneeName = (assignee?: string | User): string => {
  if (!assignee) return '';
  if (typeof assignee === 'string') return '';
  return assignee.name;
};

const getAssigneeAvatar = (assignee?: string | User): string | undefined => {
  if (!assignee) return undefined;
  if (typeof assignee === 'string') return undefined;
  return assignee.avatar;
};

const getInitials = (name: string): string => {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);
};

const getSourceIcon = (source?: string): React.ReactNode => {
  if (!source) return null;
  const lowerSource = source.toLowerCase();
  if (lowerSource.includes('web') || lowerSource.includes('website')) {
    return <Globe size={12} />;
  }
  return null;
};

// ============ Component ============

export const LeadCard: React.FC<LeadCardProps> = ({
  lead,
  onClick,
  onDelete,
  isDragging = false,
}) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const assigneeName = getAssigneeName(lead.assignedTo);
  const assigneeAvatar = getAssigneeAvatar(lead.assignedTo);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    if (showDropdown) {
        document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showDropdown]);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClick?.();
  };

  const handleActionClick = (e: React.MouseEvent, action: () => void) => {
    e.stopPropagation();
    setShowDropdown(false);
    action();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick?.();
    }
  };

  return (
    <div
      className={`lead-card status-${lead.status} ${isDragging ? 'dragging' : ''}`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`Lead: ${lead.name}`}
    >
      {/* Header */}
      <div className="lead-card-header">
        <h4 className="lead-card-name">{lead.name}</h4>
        
        {/* Actions Dropdown */}
        <div className="lead-card-actions" ref={dropdownRef}>
            <button 
                className={`icon-btn-ghost ${showDropdown ? 'active' : ''}`}
                onClick={(e) => {
                    e.stopPropagation();
                    setShowDropdown(!showDropdown);
                }}
                aria-label="Lead actions"
            >
                <MoreVertical size={16} />
            </button>

            {showDropdown && (
                <div className="actions-dropdown-menu right-aligned">
                    <button className="dropdown-item" onClick={(e) => handleActionClick(e, () => onClick?.())}>
                        <Edit size={14} className="dropdown-icon" /> Edit
                    </button>
                    {onDelete && (
                         <button className="dropdown-item danger" onClick={(e) => handleActionClick(e, onDelete)}>
                            <Trash2 size={14} className="dropdown-icon" /> Delete
                        </button>
                    )}
                </div>
            )}
        </div>
      </div>

      {/* Contact Info */}
      <div className="lead-card-contact">
         {/* ... (rest of content) */}
        {lead.email && (
          <div className="contact-item">
            <Mail size={12} />
            <span className="contact-text">{lead.email}</span>
          </div>
        )}
        {lead.phone && (
          <div className="contact-item">
            <Phone size={12} />
            <span className="contact-text">{lead.phone}</span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="lead-card-footer">
        {/* Source */}
        {lead.source && (
          <div className="lead-card-source">
            {getSourceIcon(lead.source)}
            <span>{lead.source}</span>
          </div>
        )}

        {/* Assignee Avatar */}
        {assigneeName && (
          <div className="lead-card-assignee" title={assigneeName}>
            {assigneeAvatar ? (
              <img
                src={assigneeAvatar}
                alt={assigneeName}
                className="assignee-img"
              />
            ) : (
              <div className="assignee-avatar">
                {getInitials(assigneeName)}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default LeadCard;
