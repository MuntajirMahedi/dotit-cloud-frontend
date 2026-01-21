/**
 * LeadConvertModal Component
 *
 * Modal for converting a lead to a client with:
 * - Confirmation dialog
 * - Client creation
 *
 * @validates Requirements 8.6, 8.7
 */

import React, { useState } from 'react';
import { UserPlus, AlertCircle } from 'lucide-react';
import { Modal, Button, useToast } from '@/components/common';
import { leadApi } from '@/api/lead.api';
import type { Lead, User } from '@/types/api.types';

// ============ Types ============

export interface LeadConvertModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (lead: Lead, client?: User) => void;
  lead: Lead | null;
}

// ============ Helper Functions ============

const getLeadDisplayInfo = (lead: Lead | null) => {
  if (!lead) return { name: '', email: '', phone: '' };
  return {
    name: lead.name,
    email: lead.email || 'Not provided',
    phone: lead.phone || 'Not provided',
  };
};

// ============ Component ============

export const LeadConvertModal: React.FC<LeadConvertModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  lead,
}) => {
  const toast = useToast();
  const [isConverting, setIsConverting] = useState(false);

  const leadInfo = getLeadDisplayInfo(lead);

  /**
   * Handle convert action
   */
  const handleConvert = async () => {
    if (!lead) return;

    setIsConverting(true);

    try {
      const response = await leadApi.convertToClient(lead._id);

      if (response.data.success) {
        const { lead: updatedLead, client } = response.data.data;
        toast.success(`${lead.name} has been converted to a client!`);
        onSuccess(updatedLead, client);
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : 'Failed to convert lead to client';
      toast.error(errorMessage);
      console.error('Error converting lead:', error);
    } finally {
      setIsConverting(false);
    }
  };

  /**
   * Handle edit lead instead
   */
  const handleEditLead = () => {
    // Close this modal - parent will handle opening edit modal
    onClose();
  };

  if (!lead) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Convert Lead to Client"
      size="sm"
    >
      <div className="lead-convert-modal">
        {/* Icon */}
        <div className="convert-icon">
          <UserPlus size={48} />
        </div>

        {/* Lead Info */}
        <div className="convert-lead-info">
          <h3 className="lead-name">{leadInfo.name}</h3>
          <div className="lead-details">
            <div className="detail-row">
              <span className="detail-label">Email:</span>
              <span className="detail-value">{leadInfo.email}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Phone:</span>
              <span className="detail-value">{leadInfo.phone}</span>
            </div>
          </div>
        </div>

        {/* Warning */}
        <div className="convert-warning">
          <AlertCircle size={16} />
          <span>
            This will create a new client user and mark the lead as converted.
            This action cannot be undone.
          </span>
        </div>

        {/* Actions */}
        <div className="convert-actions">
          <Button
            variant="ghost"
            onClick={handleEditLead}
            disabled={isConverting}
          >
            Edit Lead Instead
          </Button>
          <Button
            variant="primary"
            onClick={handleConvert}
            isLoading={isConverting}
            loadingText="Converting..."
            leftIcon={<UserPlus size={16} />}
          >
            Convert to Client
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default LeadConvertModal;
