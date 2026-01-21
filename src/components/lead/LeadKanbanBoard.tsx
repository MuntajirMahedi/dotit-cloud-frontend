/**
 * LeadKanbanBoard Component
 *
 * Displays leads in a Kanban board layout with:
 * - 5 columns: New, Contacted, Qualified, Converted, Lost
 * - Drag-and-drop between columns
 * - Add New button per column
 *
 * @validates Requirements 8.1, 8.2, 8.3
 */

import React, { useState, useCallback } from 'react';
import { Plus, Inbox } from 'lucide-react';
import { LeadCard } from './LeadCard';
import { PermissionButton } from '@/components/common';
import type { Lead, LeadStatus } from '@/types/api.types';

// ============ Types ============

export interface LeadKanbanColumn {
  id: LeadStatus;
  title: string;
  color: string;
}

export interface LeadKanbanBoardProps {
  leads: Lead[];
  onLeadClick: (lead: Lead) => void;
  onLeadMove: (leadId: string, newStatus: LeadStatus) => void;
  onAddLead: (status: LeadStatus) => void;
  onDeleteLead?: (lead: Lead) => void;
  isLoading?: boolean;
}

// ============ Column Configuration ============

const LEAD_KANBAN_COLUMNS: LeadKanbanColumn[] = [
  { id: 'new', title: 'New', color: '#6b7280' },
  { id: 'contacted', title: 'Contacted', color: '#3b82f6' },
  { id: 'qualified', title: 'Qualified', color: '#8b5cf6' },
  { id: 'converted', title: 'Converted', color: '#10b981' },
  { id: 'lost', title: 'Lost', color: '#ef4444' },
];

// ============ Component ============

export const LeadKanbanBoard: React.FC<LeadKanbanBoardProps> = ({
  leads,
  onLeadClick,
  onLeadMove,
  onAddLead,
  onDeleteLead,
  isLoading = false,
}) => {
  const [draggedLead, setDraggedLead] = useState<Lead | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<LeadStatus | null>(null);

  /**
   * Get leads for a specific column
   */
  const getColumnLeads = useCallback(
    (status: LeadStatus): Lead[] => {
      return leads.filter((lead) => lead.status === status);
    },
    [leads]
  );

  /**
   * Handle drag start
   */
  const handleDragStart = (e: React.DragEvent, lead: Lead) => {
    setDraggedLead(lead);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', lead._id);
    
    const target = e.target as HTMLElement;
    setTimeout(() => {
      target.classList.add('dragging');
    }, 0);
  };

  /**
   * Handle drag end
   */
  const handleDragEnd = (e: React.DragEvent) => {
    const target = e.target as HTMLElement;
    target.classList.remove('dragging');
    setDraggedLead(null);
    setDragOverColumn(null);
  };

  /**
   * Handle drag over column
   */
  const handleDragOver = (e: React.DragEvent, status: LeadStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverColumn(status);
  };

  /**
   * Handle drag leave column
   */
  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  /**
   * Handle drop on column
   */
  const handleDrop = (e: React.DragEvent, newStatus: LeadStatus) => {
    e.preventDefault();
    setDragOverColumn(null);

    if (draggedLead && draggedLead.status !== newStatus) {
      onLeadMove(draggedLead._id, newStatus);
    }
    
    setDraggedLead(null);
  };

  return (
    <div className="lead-kanban-board">
      {LEAD_KANBAN_COLUMNS.map((column) => {
        const columnLeads = getColumnLeads(column.id);
        const isDragOver = dragOverColumn === column.id;
        const isConvertedOrLost = column.id === 'converted' || column.id === 'lost';

        return (
          <div key={column.id} className="lead-kanban-column">
            {/* Column Header */}
            <div className={`lead-kanban-column-header status-${column.id}`}>
              <div className="lead-kanban-column-title">
                <span className="column-name">{column.title}</span>
                <span className="column-count">{columnLeads.length}</span>
              </div>
              {!isConvertedOrLost && (
                <PermissionButton
                  permission="lead.create"
                  onClick={() => onAddLead(column.id)}
                  variant="ghost"
                  size="sm"
                  className="lead-kanban-add-btn"
                  aria-label={`Add lead to ${column.title}`}
                  fallback="hide"
                >
                  <Plus size={16} />
                </PermissionButton>
              )}
            </div>

            {/* Column Content */}
            <div
              className="lead-kanban-column-content"
              onDragOver={(e) => handleDragOver(e, column.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, column.id)}
            >
              <div
                className={`lead-kanban-cards ${isDragOver ? 'drag-over' : ''}`}
              >
                {isLoading ? (
                  // Loading skeleton
                  Array.from({ length: 2 }).map((_, i) => (
                    <div key={i} className="lead-card skeleton">
                      <div className="skeleton-line" style={{ width: '80%', height: 16 }} />
                      <div className="skeleton-line" style={{ width: '60%', height: 12, marginTop: 8 }} />
                      <div className="skeleton-line" style={{ width: '100%', height: 24, marginTop: 12 }} />
                    </div>
                  ))
                ) : columnLeads.length === 0 ? (
                  <div className="lead-kanban-empty">
                    <Inbox size={24} className="empty-icon" />
                    <span className="empty-text">No leads here</span>
                  </div>
                ) : (
                  columnLeads.map((lead) => (
                    <div
                      key={lead._id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, lead)}
                      onDragEnd={handleDragEnd}
                    >
                      <LeadCard
                        lead={lead}
                        onClick={() => onLeadClick(lead)}
                        onDelete={onDeleteLead ? () => onDeleteLead(lead) : undefined}
                        isDragging={draggedLead?._id === lead._id}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default LeadKanbanBoard;
