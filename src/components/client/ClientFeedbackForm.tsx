/**
 * ClientFeedbackForm Component
 *
 * Modal form for clients to submit project feedback with:
 * - Rating (1-5 stars)
 * - Comment textarea
 *
 * @validates Requirements 18.4, 18.5
 */

import React, { useState, useEffect } from 'react';
import { Star, FolderKanban } from 'lucide-react';
import { Modal, Button, useToast } from '@/components/common';
import { clientApi, type CreateFeedbackRequest } from '@/api/client.api';
import type { Project } from '@/types/api.types';

// ============ Types ============

export interface ClientFeedbackFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  project: Project | null;
}

interface FormData {
  rating: number;
  comment: string;
}

interface FormErrors {
  rating?: string;
  comment?: string;
}

// ============ Constants ============

const RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

const INITIAL_FORM_DATA: FormData = {
  rating: 0,
  comment: '',
};

// ============ Component ============

export const ClientFeedbackForm: React.FC<ClientFeedbackFormProps> = ({
  isOpen,
  onClose,
  onSuccess,
  project,
}) => {
  const toast = useToast();

  // Form state
  const [formData, setFormData] = useState<FormData>(INITIAL_FORM_DATA);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hoveredRating, setHoveredRating] = useState(0);

  /**
   * Reset form when modal opens
   */
  useEffect(() => {
    if (isOpen) {
      setFormData(INITIAL_FORM_DATA);
      setErrors({});
      setHoveredRating(0);
    }
  }, [isOpen]);

  /**
   * Handle rating click
   */
  const handleRatingClick = (rating: number) => {
    setFormData((prev) => ({ ...prev, rating }));
    if (errors.rating) {
      setErrors((prev) => ({ ...prev, rating: undefined }));
    }
  };

  /**
   * Handle comment change
   */
  const handleCommentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, comment: e.target.value }));
  };

  /**
   * Validate form
   */
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (formData.rating === 0) {
      newErrors.rating = 'Please select a rating';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Handle form submit
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm() || !project) return;

    setIsSubmitting(true);

    try {
      const requestData: CreateFeedbackRequest = {
        rating: formData.rating,
        comment: formData.comment.trim() || undefined,
      };

      const response = await clientApi.submitFeedback(project._id, requestData);

      if (response.data.success) {
        onSuccess();
      }
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to submit feedback';
      toast.error(errorMessage);
      console.error('Error submitting feedback:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Get status label
   */
  const getStatusLabel = (status: string): string => {
    const labels: Record<string, string> = {
      open: 'Open',
      in_progress: 'In Progress',
      completed: 'Completed',
      on_hold: 'On Hold',
    };
    return labels[status] || status;
  };

  /**
   * Get displayed rating (hovered or selected)
   */
  const displayedRating = hoveredRating || formData.rating;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Project Feedback"
      size="md"
    >
      <form onSubmit={handleSubmit} className="client-feedback-form">
        {/* Project Info */}
        {project && (
          <div className="feedback-project-info">
            <div className="project-icon">
              <FolderKanban size={24} />
            </div>
            <div className="project-details">
              <h3 className="project-name">{project.name}</h3>
              <span className="project-status">
                {getStatusLabel(project.status)}
              </span>
            </div>
          </div>
        )}

        {/* Rating */}
        <div className="form-group">
          <label className="form-label required">How would you rate this project?</label>
          <div
            className="star-rating"
            role="radiogroup"
            aria-label="Project rating"
          >
            {[1, 2, 3, 4, 5].map((rating) => (
              <button
                key={rating}
                type="button"
                className={`star-button ${rating <= displayedRating ? 'active' : ''}`}
                onClick={() => handleRatingClick(rating)}
                onMouseEnter={() => setHoveredRating(rating)}
                onMouseLeave={() => setHoveredRating(0)}
                aria-label={`${rating} star${rating > 1 ? 's' : ''} - ${RATING_LABELS[rating]}`}
                aria-checked={formData.rating === rating}
                role="radio"
              >
                <Star
                  size={32}
                  fill={rating <= displayedRating ? 'currentColor' : 'none'}
                />
              </button>
            ))}
          </div>
          {displayedRating > 0 && (
            <p className="rating-label">{RATING_LABELS[displayedRating]}</p>
          )}
          {errors.rating && <span className="form-error">{errors.rating}</span>}
        </div>

        {/* Comment */}
        <div className="form-group">
          <label htmlFor="feedback-comment" className="form-label">
            Additional Comments (Optional)
          </label>
          <textarea
            id="feedback-comment"
            value={formData.comment}
            onChange={handleCommentChange}
            className="form-textarea"
            placeholder="Share your thoughts about the project, what went well, or areas for improvement..."
            rows={5}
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
            loadingText="Submitting..."
          >
            Submit Feedback
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default ClientFeedbackForm;
