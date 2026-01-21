/**
 * LeadForm Component
 *
 * Modal form for creating and editing leads with:
 * - All lead fields
 * - Assignee selector
 *
 * @validates Requirements 8.4, 8.5
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Modal, Button, useToast } from '@/components/common';
import { leadApi, type CreateLeadRequest, type UpdateLeadRequest } from '@/api/lead.api';
import { userApi } from '@/api/user.api';
import type { Lead, LeadStatus, User } from '@/types/api.types';

// ============ Types ============

export interface LeadFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (lead: Lead) => void;
  lead?: Lead | null;
  defaultStatus?: LeadStatus;
}

interface FormData {
  name: string;
  email: string;
  phone: string;
  source: string;
  status: LeadStatus;
  assignedTo: string;
  notes: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
}

// ============ Constants ============

const STATUS_OPTIONS: { value: LeadStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'converted', label: 'Converted' },
  { value: 'lost', label: 'Lost' },
];

const SOURCE_OPTIONS = [
  'Website',
  'Referral',
  'Social Media',
  'Email Campaign',
  'Cold Call',
  'Trade Show',
  'Advertisement',
  'Other',
];

const INITIAL_FORM_DATA: FormData = {
  name: '',
  email: '',
  phone: '',
  source: '',
  status: 'new',
  assignedTo: '',
  notes: '',
};

// ============ Component ============

export const LeadForm: React.FC<LeadFormProps> = ({
  isOpen,
  onClose,
  onSuccess,
  lead,
  defaultStatus = 'new',
}) => {
  const toast = useToast();
  const isEditing = !!lead;

  // Form state
  const [formData, setFormData] = useState<FormData>(INITIAL_FORM_DATA);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

  /**
   * Fetch users for assignee selector
   */
  const fetchUsers = useCallback(async () => {
    try {
      setIsLoadingUsers(true);
      const response = await userApi.getUsers({ isActive: true, limit: 100 });
      if (response.data.success) {
        setUsers(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setIsLoadingUsers(false);
    }
  }, []);

  /**
   * Initialize form data
   */
  useEffect(() => {
    if (isOpen) {
      fetchUsers();
      
      if (lead) {
        setFormData({
          name: lead.name,
          email: lead.email || '',
          phone: lead.phone || '',
          source: lead.source || '',
          status: lead.status,
          assignedTo: typeof lead.assignedTo === 'string' 
            ? lead.assignedTo 
            : lead.assignedTo?._id || '',
          notes: lead.notes || '',
        });
      } else {
        setFormData({
          ...INITIAL_FORM_DATA,
          status: defaultStatus,
        });
      }
      setErrors({});
    }
  }, [isOpen, lead, defaultStatus, fetchUsers]);

  /**
   * Handle input change
   */
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  /**
   * Validate form
   */
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Handle form submit
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      const requestData: CreateLeadRequest | UpdateLeadRequest = {
        name: formData.name.trim(),
        email: formData.email.trim() || undefined,
        phone: formData.phone.trim() || undefined,
        source: formData.source || undefined,
        status: formData.status,
        assignedTo: formData.assignedTo || undefined,
        notes: formData.notes.trim() || undefined,
      };

      let response;
      if (isEditing && lead) {
        response = await leadApi.updateLead(lead._id, requestData);
      } else {
        response = await leadApi.createLead(requestData as CreateLeadRequest);
      }

      if (response.data.success) {
        toast.success(isEditing ? 'Lead updated successfully' : 'Lead created successfully');
        onSuccess(response.data.data);
        onClose();
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to save lead';
      toast.error(errorMessage);
      console.error('Error saving lead:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Lead' : 'New Lead'}
      size="md"
    >
      <form onSubmit={handleSubmit} className="lead-form">
        {/* Name */}
        <div className="form-group">
          <label htmlFor="lead-name" className="form-label required">
            Name
          </label>
          <input
            id="lead-name"
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className={`form-input ${errors.name ? 'error' : ''}`}
            placeholder="Enter lead name"
            autoFocus
          />
          {errors.name && <span className="form-error">{errors.name}</span>}
        </div>

        {/* Email & Phone Row */}
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="lead-email" className="form-label">
              Email
            </label>
            <input
              id="lead-email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className={`form-input ${errors.email ? 'error' : ''}`}
              placeholder="email@example.com"
            />
            {errors.email && <span className="form-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="lead-phone" className="form-label">
              Phone
            </label>
            <input
              id="lead-phone"
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              className={`form-input ${errors.phone ? 'error' : ''}`}
              placeholder="+1 (555) 000-0000"
            />
            {errors.phone && <span className="form-error">{errors.phone}</span>}
          </div>
        </div>

        {/* Source & Status Row */}
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="lead-source" className="form-label">
              Source
            </label>
            <select
              id="lead-source"
              name="source"
              value={formData.source}
              onChange={handleChange}
              className="form-select"
            >
              <option value="">Select source</option>
              {SOURCE_OPTIONS.map((source) => (
                <option key={source} value={source}>
                  {source}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="lead-status" className="form-label">
              Status
            </label>
            <select
              id="lead-status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="form-select"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Assignee */}
        <div className="form-group">
          <label htmlFor="lead-assignee" className="form-label">
            Assigned To
          </label>
          <select
            id="lead-assignee"
            name="assignedTo"
            value={formData.assignedTo}
            onChange={handleChange}
            className="form-select"
            disabled={isLoadingUsers}
          >
            <option value="">Unassigned</option>
            {users.map((user) => (
              <option key={user._id} value={user._id}>
                {user.name}
              </option>
            ))}
          </select>
        </div>

        {/* Notes */}
        <div className="form-group">
          <label htmlFor="lead-notes" className="form-label">
            Notes
          </label>
          <textarea
            id="lead-notes"
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            className="form-textarea"
            placeholder="Add any notes about this lead..."
            rows={3}
          />
        </div>

        {/* Actions */}
        <div className="form-actions">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            loadingText={isEditing ? 'Saving...' : 'Creating...'}
          >
            {isEditing ? 'Save Changes' : 'Create Lead'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default LeadForm;
