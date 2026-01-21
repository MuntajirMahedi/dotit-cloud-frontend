/**
 * TaskReviewPanel Component
 *
 * Displays task review status and actions:
 * - Submit for review button
 * - Approve/Reject buttons (manager only)
 * - Review history timeline
 *
 * @validates Requirements 6.11, 6.12
 */

import React, { useState } from 'react';
import { Send, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import { Button, PermissionButton, useToast, Modal } from '@/components/common';
import { taskApi } from '@/api/task.api';
import type { Task } from '@/types/api.types';
import { format } from 'date-fns';

// ============ Types ============

export interface TaskReviewPanelProps {
  task: Task;
  onUpdate: (task: Task) => void;
}

interface ReviewHistoryItem {
  action: 'submitted' | 'approved' | 'rejected';
  user?: string;
  date: string;
  reason?: string;
}

// ============ Component ============

export const TaskReviewPanel: React.FC<TaskReviewPanelProps> = ({
  task,
  onUpdate,
}) => {
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const isInReview = task.status === 'review';
  const isCompleted = task.status === 'completed';
  const canSubmitForReview = task.status === 'in_progress' || task.status === 'todo';

  /**
   * Handle submit for review
   */
  const handleSubmitForReview = async () => {
    try {
      setIsSubmitting(true);
      const response = await taskApi.submitForReview(task._id);
      
      if (response.data.success) {
        onUpdate(response.data.data);
        toast.success('Task submitted for review');
      }
    } catch (error) {
      toast.error('Failed to submit task for review');
      console.error('Error submitting for review:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Handle approve review
   */
  const handleApprove = async () => {
    try {
      setIsApproving(true);
      const response = await taskApi.approveReview(task._id);
      
      if (response.data.success) {
        onUpdate(response.data.data);
        toast.success('Task approved');
      }
    } catch (error) {
      toast.error('Failed to approve task');
      console.error('Error approving task:', error);
    } finally {
      setIsApproving(false);
    }
  };

  /**
   * Handle reject review
   */
  const handleReject = async () => {
    try {
      setIsRejecting(true);
      const response = await taskApi.rejectReview(task._id, rejectReason || undefined);
      
      if (response.data.success) {
        onUpdate(response.data.data);
        setShowRejectModal(false);
        setRejectReason('');
        toast.success('Task rejected');
      }
    } catch (error) {
      toast.error('Failed to reject task');
      console.error('Error rejecting task:', error);
    } finally {
      setIsRejecting(false);
    }
  };

  /**
   * Get review status display
   */
  const getReviewStatus = (): { icon: React.ReactNode; text: string; className: string } => {
    if (isCompleted) {
      return {
        icon: <CheckCircle size={20} />,
        text: 'Approved & Completed',
        className: 'approved',
      };
    }
    if (isInReview) {
      return {
        icon: <Clock size={20} />,
        text: 'Pending Review',
        className: 'pending',
      };
    }
    return {
      icon: <AlertCircle size={20} />,
      text: 'Not Submitted',
      className: '',
    };
  };

  const reviewStatus = getReviewStatus();

  // Mock review history - in a real app, this would come from the task data
  const reviewHistory: ReviewHistoryItem[] = [];

  return (
    <div className="task-review-panel">
      {/* Review Status */}
      <div className={`review-status ${reviewStatus.className}`}>
        {reviewStatus.icon}
        <span>{reviewStatus.text}</span>
      </div>

      {/* Review Actions */}
      <div className="review-actions">
        {/* Submit for Review Button */}
        {canSubmitForReview && (
          <PermissionButton
            permission="task.submit"
            onClick={handleSubmitForReview}
            variant="primary"
            isLoading={isSubmitting}
            loadingText="Submitting..."
            leftIcon={<Send size={16} />}
            fallback="hide"
          >
            Submit for Review
          </PermissionButton>
        )}

        {/* Manager Review Actions */}
        {isInReview && (
          <>
            <PermissionButton
              permission="task.review"
              onClick={handleApprove}
              variant="primary"
              isLoading={isApproving}
              loadingText="Approving..."
              leftIcon={<CheckCircle size={16} />}
              fallback="hide"
            >
              Approve
            </PermissionButton>

            <PermissionButton
              permission="task.review"
              onClick={() => setShowRejectModal(true)}
              variant="danger"
              leftIcon={<XCircle size={16} />}
              fallback="hide"
            >
              Reject
            </PermissionButton>
          </>
        )}
      </div>

      {/* Review History */}
      {reviewHistory.length > 0 && (
        <div className="review-history">
          <h4 className="history-title">Review History</h4>
          <div className="review-timeline">
            {reviewHistory.map((item, index) => (
              <div key={index} className="review-item">
                <div className={`review-marker ${item.action}`} />
                <div className="review-content">
                  <div className="review-action">
                    {item.action === 'submitted' && 'Submitted for review'}
                    {item.action === 'approved' && 'Approved'}
                    {item.action === 'rejected' && 'Rejected'}
                  </div>
                  {item.user && (
                    <div className="review-user">by {item.user}</div>
                  )}
                  <div className="review-date">
                    {format(new Date(item.date), 'MMM d, yyyy h:mm a')}
                  </div>
                  {item.reason && (
                    <div className="review-reason">{item.reason}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reject Modal */}
      <Modal
        isOpen={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        title="Reject Task"
        size="sm"
        footer={
          <div className="modal-footer-actions">
            <Button
              variant="ghost"
              onClick={() => setShowRejectModal(false)}
              disabled={isRejecting}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleReject}
              isLoading={isRejecting}
              loadingText="Rejecting..."
            >
              Reject Task
            </Button>
          </div>
        }
      >
        <div className="form-group">
          <label htmlFor="rejectReason" className="form-label">
            Reason for rejection (optional)
          </label>
          <textarea
            id="rejectReason"
            className="form-textarea"
            placeholder="Provide feedback for the assignee..."
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
};

export default TaskReviewPanel;
