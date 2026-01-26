/**
 * AcceptInvitePage - Handles workspace invitation acceptance
 *
 * Parses the invite token from URL, calls the accept invite API,
 * and redirects to login or dashboard based on authentication status.
 *
 * @validates Requirements 2.7
 */

import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '@/layouts';
import { workspaceApi } from '@/api/workspace.api';
import { useAuth } from '@/contexts/AuthContext';
import './auth-pages.css';

type InviteStatus = 'loading' | 'success' | 'error';

export function AcceptInvitePage() {
  const navigate = useNavigate();
  const { token } = useParams<{ token: string }>();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const [status, setStatus] = useState<InviteStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [workspaceName, setWorkspaceName] = useState<string | null>(null);

  // Get token from URL params or query string
  const inviteToken = token || searchParams.get('token');

  useEffect(() => {
    const acceptInvitation = async () => {
      if (!inviteToken) {
        setStatus('error');
        setError('Invalid invitation link. No token provided.');
        return;
      }

      try {
        const response = await workspaceApi.acceptInvite(inviteToken);

        if (response.data.success && response.data.data) {
          setWorkspaceName(response.data.data.name);
          setStatus('success');

          // Redirect after a short delay
          setTimeout(() => {
            if (isAuthenticated) {
              navigate('/workspace-select', { replace: true });
            } else {
              navigate('/login', { replace: true });
            }
          }, 2000);
        } else {
          throw new Error(response.data.message || 'Failed to accept invitation');
        }
      } catch (err) {
        setStatus('error');
        if (err instanceof Error) {
          // Handle specific error messages
          if (err.message.includes('expired')) {
            setError('This invitation has expired. Please request a new one.');
          } else if (err.message.includes('already')) {
            setError('You have already accepted this invitation.');
          } else if (err.message.includes('invalid')) {
            setError('This invitation link is invalid.');
          } else {
            setError(err.message);
          }
        } else {
          setError('Failed to accept invitation. Please try again.');
        }
      }
    };

    // Wait for auth state to be determined
    if (!authLoading) {
      acceptInvitation();
    }
  }, [inviteToken, isAuthenticated, authLoading, navigate]);

  // Show loading while auth is being determined
  if (authLoading) {
    return (
      <AuthLayout title="Loading..." subtitle="Please wait">
        <div className="auth-loading">
          <div className="spinner" />
        </div>
      </AuthLayout>
    );
  }

  // Loading state while accepting invitation
  if (status === 'loading') {
    return (
      <AuthLayout
        title="Accepting Invitation"
        subtitle="Please wait while we process your invitation..."
      >
        <div className="invite-status">
          <div className="invite-loading">
            <div className="spinner" />
            <p className="text-muted mt-3">Processing invitation...</p>
          </div>
        </div>
      </AuthLayout>
    );
  }

  // Success state
  if (status === 'success') {
    return (
      <AuthLayout
        title="Invitation Accepted!"
        subtitle={`You've been added to ${workspaceName || 'the workspace'}`}
      >
        <div className="invite-status">
          <div className="invite-success">
            <div className="invite-icon success">
              <svg
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <p className="text-muted mt-3">
              Redirecting you {isAuthenticated ? 'to your workspaces' : 'to login'}...
            </p>
          </div>
        </div>
      </AuthLayout>
    );
  }

  // Error state
  return (
    <AuthLayout title="Invitation Error" subtitle="We couldn't process your invitation">
      <div className="invite-status">
        <div className="invite-error">
          <div className="invite-icon error">
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          </div>
          <p className="text-danger mt-3">{error}</p>
        </div>

        <div className="invite-actions mt-4">
          <button
            type="button"
            className="btn btn-primary w-100 mb-2"
            onClick={() => navigate('/login', { replace: true })}
          >
            Go to Login
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary w-100"
            onClick={() => window.location.reload()}
          >
            Try Again
          </button>
        </div>
      </div>
    </AuthLayout>
  );
}

export default AcceptInvitePage;
