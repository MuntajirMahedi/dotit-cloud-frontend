/**
 * PublicTrackingPage
 *
 * Public view of project progress for clients:
 * - Project overview with progress
 * - Tasks list (if enabled)
 * - Invoices list (if enabled)
 * - Activity feed (if enabled)
 * - Passphrase input if required
 *
 * @validates Requirements 17.5
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  Lock,
  AlertCircle,
  CheckSquare,
  FileText,
  Activity,
  Clock,
} from 'lucide-react';
import { Button, Skeleton } from '@/components/common';
import { trackingApi, type PublicTrackingData } from '@/api/tracking.api';
import { formatDistanceToNow } from 'date-fns';

// ============ Types ============

type PageState = 'loading' | 'passphrase' | 'content' | 'error' | 'expired';

interface ErrorState {
  title: string;
  message: string;
}

// ============ Component ============

export const PublicTrackingPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();

  // Page state
  const [pageState, setPageState] = useState<PageState>('loading');
  const [trackingData, setTrackingData] = useState<PublicTrackingData | null>(
    null
  );
  const [error, setError] = useState<ErrorState | null>(null);

  // Passphrase state
  const [passphrase, setPassphrase] = useState('');
  const [passphraseError, setPassphraseError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  /**
   * Fetch tracking data
   */
  const fetchTrackingData = useCallback(
    async (passphraseValue?: string) => {
      if (!token) {
        setError({
          title: 'Invalid Link',
          message: 'This tracking link is invalid or malformed.',
        });
        setPageState('error');
        return;
      }

      try {
        setIsVerifying(true);
        const response = await trackingApi.getPublicTracking(
          token,
          passphraseValue
        );

        if (response.data.success) {
          setTrackingData(response.data.data);
          setPageState('content');
        }
      } catch (err: unknown) {
        const axiosError = err as {
          response?: { status?: number; data?: { message?: string } };
        };

        if (axiosError.response?.status === 401) {
          // Passphrase required or incorrect
          if (passphraseValue) {
            setPassphraseError('Incorrect passphrase. Please try again.');
          } else {
            setPageState('passphrase');
          }
        } else if (axiosError.response?.status === 410) {
          // Link expired
          setError({
            title: 'Link Expired',
            message: 'This tracking link has expired and is no longer available.',
          });
          setPageState('expired');
        } else if (axiosError.response?.status === 404) {
          // Link not found
          setError({
            title: 'Link Not Found',
            message:
              'This tracking link does not exist or has been revoked.',
          });
          setPageState('error');
        } else {
          setError({
            title: 'Something Went Wrong',
            message:
              'Unable to load project information. Please try again later.',
          });
          setPageState('error');
        }
      } finally {
        setIsVerifying(false);
      }
    },
    [token]
  );

  /**
   * Initial load
   */
  useEffect(() => {
    fetchTrackingData();
  }, [fetchTrackingData]);

  /**
   * Handle passphrase submit
   */
  const handlePassphraseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPassphraseError('');

    if (!passphrase.trim()) {
      setPassphraseError('Please enter the passphrase');
      return;
    }

    fetchTrackingData(passphrase.trim());
  };

  /**
   * Get status label
   */
  const getStatusLabel = (status: string): string => {
    const labels: Record<string, string> = {
      todo: 'To Do',
      in_progress: 'In Progress',
      review: 'In Review',
      completed: 'Completed',
      draft: 'Draft',
      sent: 'Sent',
      paid: 'Paid',
      overdue: 'Overdue',
    };
    return labels[status] || status;
  };

  /**
   * Format currency
   */
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  // Loading state
  if (pageState === 'loading') {
    return (
      <div className="public-tracking-page">
        <div className="public-tracking-container">
          <div className="public-tracking-header">
            <Skeleton height={40} width={300} />
            <div style={{ marginTop: 12 }}>
              <Skeleton height={20} width={400} />
            </div>
          </div>
          <Skeleton height={150} />
          <div style={{ marginTop: 24 }}>
            <Skeleton height={200} />
          </div>
        </div>
      </div>
    );
  }

  // Passphrase required state
  if (pageState === 'passphrase') {
    return (
      <div className="public-tracking-page">
        {/* Aurora Background - Same as Dashboard */}
        <div className="aurora-canvas">
          <div className="aurora-blob blob-1"></div>
          <div className="aurora-blob blob-2"></div>
          <div className="aurora-blob blob-3"></div>
          <div className="aurora-blob blob-4"></div>
          <div className="noise-texture"></div>
        </div>
        <div className={`passphrase-form ${passphraseError ? 'error-shake' : ''}`}>
          <div className="passphrase-icon">
            <Lock size={36} />
          </div>
          <h1 className="passphrase-title">Protected Link</h1>
          <p className="passphrase-description">
            This project tracking link is protected. Please enter the passphrase
            to continue.
          </p>
          <form onSubmit={handlePassphraseSubmit}>
            <div className="passphrase-input-group">
              <input
                type="password"
                value={passphrase}
                onChange={(e) => {
                  setPassphrase(e.target.value);
                  setPassphraseError('');
                }}
                className={`form-input ${passphraseError ? 'error' : ''}`}
                placeholder="Enter passphrase"
                autoFocus
                aria-label="Passphrase"
                aria-invalid={!!passphraseError}
                aria-describedby={passphraseError ? 'passphrase-error' : undefined}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handlePassphraseSubmit(e);
                  }
                }}
              />
              {passphraseError && (
                <span className="form-error" id="passphrase-error" role="alert">
                  {passphraseError}
                </span>
              )}
            </div>
            <Button
              type="submit"
              variant="primary"
              isLoading={isVerifying}
              loadingText="Verifying..."
              fullWidth
              aria-label="Submit passphrase"
            >
              Continue
            </Button>
          </form>
        </div>
      </div>
    );
  }

  // Error/Expired state
  if (pageState === 'error' || pageState === 'expired') {
    return (
      <div className="public-tracking-page">
        {/* Aurora Background - Same as Dashboard */}
        <div className="aurora-canvas">
          <div className="aurora-blob blob-1"></div>
          <div className="aurora-blob blob-2"></div>
          <div className="aurora-blob blob-3"></div>
          <div className="aurora-blob blob-4"></div>
          <div className="noise-texture"></div>
        </div>
        <div className="tracking-error-state" role="alert" aria-live="polite">
          <div className="error-icon">
            <AlertCircle size={36} />
          </div>
          <h1 className="error-title">{error?.title}</h1>
          <p className="error-description">{error?.message}</p>
        </div>
      </div>
    );
  }

  // Content state
  if (!trackingData) return null;

  // Content state
  if (!trackingData) return null;

  const { project, sections, tasks, invoices, activity } = trackingData;

  return (
    <div className="public-tracking-page">
      {/* Aurora Background - Same as Dashboard */}
      <div className="aurora-canvas">
        <div className="aurora-blob blob-1"></div>
        <div className="aurora-blob blob-2"></div>
        <div className="aurora-blob blob-3"></div>
        <div className="aurora-blob blob-4"></div>
        <div className="noise-texture"></div>
      </div>
      
      <div className="public-tracking-container">
        
        {/* Hero Card (Header + Progress) */}
        <div className="public-hero-card glass-card">
          <div className="public-header-content">
            <h1 className="project-name">{project.name}</h1>
            {project.description && (
              <p className="project-description">{project.description}</p>
            )}
            
            <div className="project-meta-badges">
              <span className="meta-badge">DOT IT Cloud Tracking</span>
              {project.status && (
                <span className={`meta-badge status-${project.status}`}>
                  {getStatusLabel(project.status)}
                </span>
              )}
            </div>
          </div>

          <div className="public-progress-wrapper">
            <div className="progress-header">
              <span className="progress-label">Project Completion</span>
              <span className="progress-percentage">
                {typeof project.progress === 'number' && !isNaN(project.progress) 
                  ? `${Math.round(project.progress)}%` 
                  : '0%'}
              </span>
            </div>
            <div className="progress-bar-track">
              <div
                className="progress-bar-fill"
                style={{ 
                  width: `${typeof project.progress === 'number' && !isNaN(project.progress) 
                    ? Math.min(100, Math.max(0, project.progress)) 
                    : 0}%` 
                }}
              />
            </div>
          </div>
        </div>

        {/* Tasks Section */}
        {sections.tasks && (
          <div className="public-section-card glass-card">
            <div className="section-header">
              <div className="section-title-wrapper">
                <CheckSquare size={20} className="section-icon" />
                <h2 className="section-title">Tasks</h2>
              </div>
              {tasks && tasks.length > 0 && (
                <span className="section-count">{tasks.length}</span>
              )}
            </div>
            
            <div className="section-content">
              {!tasks || tasks.length === 0 ? (
                <div className="section-empty">
                  <p>No tasks to display yet.</p>
                </div>
              ) : (
                <div className="public-tasks-list">
                  {tasks.map((task) => (
                    <div key={task._id} className="public-task-row">
                      <div className="task-info">
                        <span className="task-title">{task.title}</span>
                      </div>
                      <span className={`task-status-badge status-${task.status}`}>
                        {getStatusLabel(task.status)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Invoices Section */}
        {sections.invoices && (
          <div className="public-section-card glass-card">
            <div className="section-header">
              <div className="section-title-wrapper">
                <FileText size={20} className="section-icon" />
                <h2 className="section-title">Invoices</h2>
              </div>
              {invoices && invoices.length > 0 && (
                <span className="section-count">{invoices.length}</span>
              )}
            </div>

            <div className="section-content">
              {!invoices || invoices.length === 0 ? (
                <div className="section-empty">
                  <p>No invoices to display yet.</p>
                </div>
              ) : (
                <div className="public-invoices-list">
                  {invoices.map((invoice) => (
                    <div key={invoice._id} className="public-invoice-row">
                      <div className="invoice-info">
                        <span className="invoice-id">{invoice.invoiceNumber}</span>
                        <span className="invoice-amount">
                          {typeof invoice.grandTotal === 'number' && !isNaN(invoice.grandTotal)
                            ? formatCurrency(invoice.grandTotal)
                            : '$0.00'}
                        </span>
                      </div>
                      <span className={`invoice-status-badge status-${invoice.status}`}>
                        {getStatusLabel(invoice.status)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Activity Section */}
        {sections.activity && (
          <div className="public-section-card glass-card">
            <div className="section-header">
              <div className="section-title-wrapper">
                <Activity size={20} className="section-icon" />
                <h2 className="section-title">Recent Activity</h2>
              </div>
            </div>

            <div className="section-content">
              {!activity || activity.length === 0 ? (
                <div className="section-empty">
                  <p>No recent activity yet.</p>
                </div>
              ) : (
                <div className="public-activity-timeline">
                  {activity.map((item, index) => (
                    <div key={index} className="public-activity-row">
                      <div className="activity-icon-wrapper">
                        <Clock size={14} />
                      </div>
                      <div className="activity-details">
                        <span className="activity-text">
                          <span className="activity-action">{item.action}</span>
                          {' '}
                          <span className="activity-entity">{item.entityType}</span>
                        </span>
                        <span className="activity-time">
                          {formatDistanceToNow(new Date(item.createdAt), {
                            addSuffix: true,
                          })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PublicTrackingPage;
