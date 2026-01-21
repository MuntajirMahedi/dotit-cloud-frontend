import React from 'react';
import { format } from 'date-fns';
import { Mail, Phone, Calendar, ArrowRight, User } from 'lucide-react';
import { Lead } from '@/types/api.types';
import { PermissionButton } from '@/components/common';

interface LeadListViewProps {
  leads: Lead[];
  onLeadClick: (lead: Lead) => void;
  isLoading?: boolean;
}

export const LeadListView: React.FC<LeadListViewProps> = ({
  leads,
  onLeadClick,
  isLoading = false,
}) => {
  if (isLoading) {
    return (
      <div className="leads-list-view">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="lead-list-row skeleton">
            <div className="skeleton-line width-20" />
            <div className="skeleton-line width-30" />
            <div className="skeleton-line width-15" />
            <div className="skeleton-line width-15" />
          </div>
        ))}
      </div>
    );
  }

  if (leads.length === 0) {
    return (
      <div className="lead-list-empty">
        <User size={48} className="empty-icon-large" />
        <h3>No leads found</h3>
        <p>Try adjusting your search or filters.</p>
      </div>
    );
  }

  return (
    <div className="leads-list-view">
      <div className="leads-list-header">
        <div className="col-name">Name</div>
        <div className="col-contact">Contact Info</div>
        <div className="col-status">Status</div>
        <div className="col-source">Source</div>
        <div className="col-date">Created</div>
        <div className="col-action"></div>
      </div>

      <div className="leads-list-body">
        {leads.map((lead) => (
          <div
            key={lead._id}
            className="lead-list-row"
            onClick={() => onLeadClick(lead)}
            role="button"
            tabIndex={0}
          >
            {/* Name & Avatar */}
            <div className="col-name">
              <div className="lead-avatar-small">
                {lead.name.charAt(0).toUpperCase()}
              </div>
              <div className="lead-name-text">
                <span className="name">{lead.name}</span>
                <span className="subtitle mobile-only">{lead.status}</span>
              </div>
            </div>

            {/* Contact */}
            <div className="col-contact">
              {lead.email && (
                <div className="contact-line">
                  <Mail size={14} />
                  <span>{lead.email}</span>
                </div>
              )}
              {lead.phone && (
                <div className="contact-line">
                  <Phone size={14} />
                  <span>{lead.phone}</span>
                </div>
              )}
            </div>

            {/* Status */}
            <div className="col-status">
              <span className={`status-badge status-${lead.status}`}>
                {lead.status.charAt(0).toUpperCase() + lead.status.slice(1)}
              </span>
            </div>

            {/* Source */}
            <div className="col-source">
              <span className="source-tag">{lead.source || 'Unknown'}</span>
            </div>

            {/* Date */}
            <div className="col-date">
              <div className="date-line">
                <Calendar size={14} />
                <span>{format(new Date(lead.createdAt), 'MMM d, yyyy')}</span>
              </div>
            </div>

            {/* Action */}
            <div className="col-action">
              <ArrowRight size={18} className="action-arrow" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
