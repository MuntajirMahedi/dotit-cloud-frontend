/**
 * TrackingLinkForm Component
 *
 * Modal form for creating tracking links with:
 * - Project selector
 * - Section visibility toggles
 * - Expiration date picker
 * - Optional passphrase
 *
 * @validates Requirements 17.2, 17.3
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Modal, Button, useToast } from '@/components/common';
import { trackingApi, type CreateTrackingLinkRequest } from '@/api/tracking.api';
import { projectApi } from '@/api/project.api';
import type { TrackingLink, Project } from '@/types/api.types';
import { format, addDays } from 'date-fns';

// ============ Types ============

export interface TrackingLinkFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (link: TrackingLink) => void;
  trackingLink?: TrackingLink | null;
}

interface FormData {
  project: string;
  sections: {
    tasks: boolean;
    invoices: boolean;
    activity: boolean;
  };
  expiresAt: string;
  passphrase: string;
  hasExpiration: boolean;
  hasPassphrase: boolean;
}

interface FormErrors {
  project?: string;
  sections?: string;
  expiresAt?: string;
  passphrase?: string;
}

// ============ Constants ============

const INITIAL_FORM_DATA: FormData = {
  project: '',
  sections: {
    tasks: true,
    invoices: false,
    activity: true,
  },
  expiresAt: format(addDays(new Date(), 30), 'yyyy-MM-dd'),
  passphrase: '',
  hasExpiration: false,
  hasPassphrase: false,
};

const SECTION_OPTIONS = [
  {
    key: 'tasks' as const,
    label: 'Tasks',
    description: 'Show task list with status and progress',
  },
  {
    key: 'invoices' as const,
    label: 'Invoices',
    description: 'Show invoice list with amounts and status',
  },
  {
    key: 'activity' as const,
    label: 'Activity',
    description: 'Show recent project activity feed',
  },
];

// ============ Component ============

export const TrackingLinkForm: React.FC<TrackingLinkFormProps> = ({
  isOpen,
  onClose,
  onSuccess,
  trackingLink,
}) => {
  const toast = useToast();
  const isEditing = !!trackingLink;

  // Form state
  const [formData, setFormData] = useState<FormData>(INITIAL_FORM_DATA);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);

  /**
   * Fetch projects for selector
   */
  const fetchProjects = useCallback(async () => {
    try {
      setIsLoadingProjects(true);
      const response = await projectApi.getProjects({ limit: 100 });
      if (response.data.success) {
        setProjects(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setIsLoadingProjects(false);
    }
  }, []);

  /**
   * Initialize form data
   */
  useEffect(() => {
    if (isOpen) {
      fetchProjects();

      if (trackingLink) {
        setFormData({
          project:
            typeof trackingLink.project === 'string'
              ? trackingLink.project
              : trackingLink.project._id,
          sections: { ...trackingLink.allowedSections },
          expiresAt: trackingLink.expiresAt
            ? format(new Date(trackingLink.expiresAt), 'yyyy-MM-dd')
            : format(addDays(new Date(), 30), 'yyyy-MM-dd'),
          passphrase: '',
          hasExpiration: !!trackingLink.expiresAt,
          hasPassphrase: !!trackingLink.passphrase,
        });
      } else {
        setFormData(INITIAL_FORM_DATA);
      }
      setErrors({});
    }
  }, [isOpen, trackingLink, fetchProjects]);

  /**
   * Handle input change
   */
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear error when user starts typing
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  /**
   * Handle section toggle
   */
  const handleSectionToggle = (sectionKey: keyof FormData['sections']) => {
    setFormData((prev) => ({
      ...prev,
      sections: {
        ...prev.sections,
        [sectionKey]: !prev.sections[sectionKey],
      },
    }));

    // Clear sections error
    if (errors.sections) {
      setErrors((prev) => ({ ...prev, sections: undefined }));
    }
  };

  /**
   * Handle checkbox toggle
   */
  const handleCheckboxToggle = (field: 'hasExpiration' | 'hasPassphrase') => {
    setFormData((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  /**
   * Validate form
   */
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.project) {
      newErrors.project = 'Please select a project';
    }

    // At least one section must be visible
    if (
      !formData.sections.tasks &&
      !formData.sections.invoices &&
      !formData.sections.activity
    ) {
      newErrors.sections = 'At least one section must be visible';
    }

    if (formData.hasExpiration && !formData.expiresAt) {
      newErrors.expiresAt = 'Please select an expiration date';
    }

    if (formData.hasPassphrase && !formData.passphrase.trim()) {
      newErrors.passphrase = 'Please enter a passphrase';
    }

    if (
      formData.hasPassphrase &&
      formData.passphrase.trim() &&
      formData.passphrase.length < 4
    ) {
      newErrors.passphrase = 'Passphrase must be at least 4 characters';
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
      const requestData: CreateTrackingLinkRequest = {
        project: formData.project,
        sections: formData.sections,
        expiresAt: formData.hasExpiration ? formData.expiresAt : undefined,
        passphrase:
          formData.hasPassphrase && formData.passphrase.trim()
            ? formData.passphrase.trim()
            : undefined,
      };

      let response;
      if (isEditing && trackingLink) {
        response = await trackingApi.updateTrackingLink(
          trackingLink._id,
          requestData
        );
      } else {
        response = await trackingApi.createTrackingLink(requestData);
      }

      if (response.data.success) {
        toast.success(
          isEditing
            ? 'Tracking link updated successfully'
            : 'Tracking link created successfully'
        );
        onSuccess(response.data.data);
        onClose();
      }
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to save tracking link';
      toast.error(errorMessage);
      console.error('Error saving tracking link:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Tracking Link' : 'Create Tracking Link'}
      size="md"
    >
      <form onSubmit={handleSubmit} className="tracking-link-form">
        {/* Project Selector */}
        <div className="form-group">
          <label htmlFor="tracking-project" className="form-label required">
            Project
          </label>
          <select
            id="tracking-project"
            name="project"
            value={formData.project}
            onChange={handleChange}
            className={`form-select ${errors.project ? 'error' : ''}`}
            disabled={isLoadingProjects || isEditing}
          >
            <option value="">Select a project</option>
            {projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.name}
              </option>
            ))}
          </select>
          {errors.project && (
            <span className="form-error">{errors.project}</span>
          )}
        </div>

        {/* Section Visibility Toggles */}
        <div className="form-group">
          <label className="form-label">Visible Sections</label>
          <div className="section-toggles">
            {SECTION_OPTIONS.map((section) => (
              <div key={section.key} className="section-toggle">
                <div className="toggle-info">
                  <span className="toggle-label">{section.label}</span>
                  <span className="toggle-description">
                    {section.description}
                  </span>
                </div>
                <label className="toggle-switch">
                  <input
                    type="checkbox"
                    checked={formData.sections[section.key]}
                    onChange={() => handleSectionToggle(section.key)}
                  />
                  <span className="toggle-slider" />
                </label>
              </div>
            ))}
          </div>
          {errors.sections && (
            <span className="form-error">{errors.sections}</span>
          )}
        </div>

        {/* Expiration Date */}
        <div className="form-group">
          <div className="section-toggle">
            <div className="toggle-info">
              <span className="toggle-label">Set Expiration Date</span>
              <span className="toggle-description">
                Link will stop working after this date
              </span>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={formData.hasExpiration}
                onChange={() => handleCheckboxToggle('hasExpiration')}
              />
              <span className="toggle-slider" />
            </label>
          </div>
          {formData.hasExpiration && (
            <div style={{ marginTop: '12px' }}>
              <input
                type="date"
                name="expiresAt"
                value={formData.expiresAt}
                onChange={handleChange}
                className={`form-input ${errors.expiresAt ? 'error' : ''}`}
                min={format(new Date(), 'yyyy-MM-dd')}
              />
              {errors.expiresAt && (
                <span className="form-error">{errors.expiresAt}</span>
              )}
            </div>
          )}
        </div>

        {/* Passphrase */}
        <div className="form-group">
          <div className="section-toggle">
            <div className="toggle-info">
              <span className="toggle-label">Require Passphrase</span>
              <span className="toggle-description">
                Clients must enter a passphrase to view
              </span>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={formData.hasPassphrase}
                onChange={() => handleCheckboxToggle('hasPassphrase')}
              />
              <span className="toggle-slider" />
            </label>
          </div>
          {formData.hasPassphrase && (
            <div style={{ marginTop: '12px' }}>
              <input
                type="text"
                name="passphrase"
                value={formData.passphrase}
                onChange={handleChange}
                className={`form-input ${errors.passphrase ? 'error' : ''}`}
                placeholder="Enter passphrase"
              />
              {errors.passphrase && (
                <span className="form-error">{errors.passphrase}</span>
              )}
              <span className="form-hint">
                Share this passphrase securely with your client
              </span>
            </div>
          )}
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
            {isEditing ? 'Save Changes' : 'Create Link'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default TrackingLinkForm;
