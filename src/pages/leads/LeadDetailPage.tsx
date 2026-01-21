import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Mail, 
  Phone, 
  Globe, 
  Edit, 
  Trash2, 
  CheckCircle,
  User 
} from 'lucide-react';
import { 
  PermissionButton, 
  Breadcrumb, 
  useToast, 
  ConfirmDialog 
} from '@/components/common';
import { leadApi } from '@/api/lead.api';
import { Lead, LeadStatus } from '@/types/api.types';
import { format } from 'date-fns';
import { LeadForm } from '@/components/lead/LeadForm';
import { LeadConvertModal } from '@/components/lead/LeadConvertModal';

export const LeadDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const [lead, setLead] = useState<Lead | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  useEffect(() => {
    if (id) {
      fetchLead(id);
    }
  }, [id]);

  const fetchLead = async (leadId: string) => {
    try {
      setIsLoading(true);
      const response = await leadApi.getLead(leadId);
      if (response.data.success) {
        setLead(response.data.data);
      } else {
        toast.error('Failed to load lead details');
        navigate('/leads');
      }
    } catch (error) {
      console.error('Error fetching lead:', error);
      toast.error('Lead not found');
      navigate('/leads');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!lead) return;
    try {
      await leadApi.deleteLead(lead._id);
      toast.success('Lead deleted successfully');
      navigate('/leads');
    } catch (error) {
      toast.error('Failed to delete lead');
    }
  };

  const handleStatusChange = async (newStatus: LeadStatus) => {
    if (!lead) return;
    try {
      // Optimistic update
      setLead({ ...lead, status: newStatus });
      await leadApi.updateStatus(lead._id, newStatus);
      toast.success(`Status updated to ${newStatus}`);
    } catch (error) {
      // Revert on failure
      fetchLead(lead._id);
      toast.error('Failed to update status');
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center">Loading lead details...</div>;
  }

  if (!lead) {
    return null;
  }

  return (
    <div className="lead-detail-page">
      <Breadcrumb items={[
        { label: 'Leads', path: '/leads' },
        { label: lead.name }
      ]} />

      {/* Header */}
      <div className="detail-header">
        <div className="header-left">
          <button 
            onClick={() => navigate('/leads')} 
            className="back-button"
            aria-label="Back to leads"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="lead-title">{lead.name}</h1>
            <div className="lead-meta">
              <span className={`status-badge status-${lead.status}`}>
                {lead.status.charAt(0).toUpperCase() + lead.status.slice(1)}
              </span>
              <span className="separator">•</span>
              <span className="created-at">
                Added {format(new Date(lead.createdAt), 'MMM d, yyyy')}
              </span>
            </div>
          </div>
        </div>

        <div className="header-actions">
          {lead.status === 'qualified' && (
            <PermissionButton
              permission="lead.edit" // Assuming update permission allows convert
              onClick={() => setShowConvertModal(true)}
              variant="primary"
              leftIcon={<CheckCircle size={18} />}
            >
              Convert to Client
            </PermissionButton>
          )}
          
          <PermissionButton
            permission="lead.edit"
            onClick={() => setShowEditModal(true)}
            variant="outline"
            leftIcon={<Edit size={18} />}
          >
            Edit
          </PermissionButton>

          <div className="dropdown-trigger">
             <PermissionButton
                permission="lead.delete"
                onClick={() => setShowDeleteDialog(true)}
                variant="danger"
                leftIcon={<Trash2 size={18} />}
              >
                Delete
              </PermissionButton>
          </div>
        </div>
      </div>

      <div className="detail-grid">
        {/* Left Column: Info */}
        <div className="detail-left">
          {/* Main Info Card */}
          <div className="info-card">
            <h3 className="card-title">Contact Information</h3>
            <div className="info-list">
              <div className="info-item">
                <div className="icon-wrapper"><Mail size={18} /></div>
                <div className="info-content">
                  <label>Email</label>
                  <a href={`mailto:${lead.email}`} className="info-link">{lead.email || 'N/A'}</a>
                </div>
              </div>
              <div className="info-item">
                <div className="icon-wrapper"><Phone size={18} /></div>
                <div className="info-content">
                  <label>Phone</label>
                  <a href={`tel:${lead.phone}`} className="info-link">{lead.phone || 'N/A'}</a>
                </div>
              </div>
              <div className="info-item">
                <div className="icon-wrapper"><Globe size={18} /></div>
                <div className="info-content">
                  <label>Source</label>
                  <span>{lead.source || 'Unknown'}</span>
                </div>
              </div>
              <div className="info-item">
                <div className="icon-wrapper"><User size={18} /></div>
                <div className="info-content">
                  <label>Assigned To</label>
                   {/* In real app, this would be a user object. Assuming string ID or populated object */}
                  <span>{typeof lead.assignedTo === 'object' ? (lead.assignedTo as any).name : 'Unassigned'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Notes Card */}
          <div className="info-card">
            <h3 className="card-title">Notes</h3>
            <div className="notes-content">
              {lead.notes ? (
                <p>{lead.notes}</p>
              ) : (
                <span className="text-muted">No notes added.</span>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Activity / Status Pipeline */}
        <div className="detail-right">
          <div className="pipeline-card">
            <h3 className="card-title">Pipeline Status</h3>
            <div className="pipeline-steps">
               {['new', 'contacted', 'qualified', 'converted'].map((step) => {
                 const isCurrent = lead.status === step;
                 const isPast = ['new', 'contacted', 'qualified', 'converted'].indexOf(step) < ['new', 'contacted', 'qualified', 'converted'].indexOf(lead.status) && lead.status !== 'lost';
                 const isLost = lead.status === 'lost';
                 
                 return (
                   <div 
                      key={step} 
                      className={`pipeline-step ${isCurrent ? 'current' : ''} ${isPast ? 'completed' : ''} ${isLost ? 'lost' : ''}`}
                      onClick={() => !isLost && handleStatusChange(step as LeadStatus)}
                   >
                     <div className="step-circle">
                       {isPast ? <CheckCircle size={14} /> : (isCurrent ? <div className="current-dot"/> : null)}
                     </div>
                     <span className="step-label">{step.charAt(0).toUpperCase() + step.slice(1)}</span>
                   </div>
                 );
               })}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <LeadForm
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        onSuccess={(updatedLead) => {
            setLead(updatedLead);
            setShowEditModal(false);
            toast.success('Lead updated successfully');
        }}
        lead={lead}
      />

      <LeadConvertModal
        isOpen={showConvertModal}
        onClose={() => setShowConvertModal(false)}
        onSuccess={(convertedLead) => {
            setLead(convertedLead);
            setShowConvertModal(false);
            toast.success('Lead converted successfully');
        }}
        lead={lead}
      />

      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDelete}
        title="Delete Lead"
        message="Are you sure you want to delete this lead? This action cannot be undone."
        variant="danger"
        confirmText="Delete Lead"
      />
    </div>
  );
};

export default LeadDetailPage;
