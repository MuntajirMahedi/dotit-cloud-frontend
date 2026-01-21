/**
 * TrackingLinksPage
 *
 * Main tracking links page displaying:
 * - List of tracking links
 * - Create link button
 * - View count and last viewed timestamp
 *
 * @validates Requirements 17.1
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Link2,
  Eye,
  Clock,
  Copy,
  Trash2,
  ExternalLink,
  Lock,
  Calendar,
} from 'lucide-react';
import {
  Button,
  EmptyState,
  useToast,
  PermissionButton,
  DataTable,
  ConfirmDialog,
  Skeleton,
  Breadcrumb,
} from '@/components/common';
import { TrackingLinkForm } from '@/components/tracking';
import { trackingApi, type TrackingLinkFilters } from '@/api/tracking.api';
import { projectApi } from '@/api/project.api';
import type { TrackingLink, Project } from '@/types/api.types';
import { format, formatDistanceToNow, isPast } from 'date-fns';


// ============ Types ============

interface FilterState {
  project: string;
}

// ============ Component ============

export const TrackingLinksPage: React.FC = () => {
  const toast = useToast();

  // Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedLink, setSelectedLink] = useState<TrackingLink | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [linkToDelete, setLinkToDelete] = useState<TrackingLink | null>(null);

  // Data state
  const [trackingLinks, setTrackingLinks] = useState<TrackingLink[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);

  // Filter state
  const [filters, setFilters] = useState<FilterState>({ project: '' });

  // Pagination state
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  /**
   * Build API filters from state
   */
  const buildApiFilters = useCallback((): TrackingLinkFilters => {
    const apiFilters: TrackingLinkFilters = {
      page: pagination.page,
      limit: pagination.limit,
    };

    if (filters.project) apiFilters.project = filters.project;

    return apiFilters;
  }, [filters, pagination.page, pagination.limit]);

  /**
   * Fetch tracking links from API
   */
  const fetchTrackingLinks = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await trackingApi.getTrackingLinks(buildApiFilters());

      if (response.data.success) {
        setTrackingLinks(response.data.data || []);
        if (response.data.pagination) {
          setPagination((prev) => ({
            ...prev,
            total: response.data.pagination.total,
            totalPages: response.data.pagination.totalPages,
          }));
        }
      }
    } catch (error) {
      console.error('Error fetching tracking links:', error);
    } finally {
      setIsLoading(false);
    }
  }, [buildApiFilters]);

  /**
   * Fetch projects for filter
   */
  const fetchProjects = useCallback(async () => {
    try {
      const response = await projectApi.getProjects({ limit: 1000 }); // Increased limit to ensure better coverage
      if (response.data.success) {
        setProjects(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  }, []);

  /**
   * Fetch data on mount and filter changes
   */
  useEffect(() => {
    fetchTrackingLinks();
  }, [fetchTrackingLinks]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  /**
   * Handle filter changes
   */
  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  /**
   * Handle page change
   */
  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, page }));
  };

  /**
   * Copy tracking link to clipboard
   */
  const handleCopyLink = async (link: TrackingLink) => {
    const url = `${window.location.origin}/tracking/${link.token}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied to clipboard');
    } catch (error) {
      toast.error('Failed to copy link');
    }
  };

  /**
   * Open tracking link in new tab
   */
  const handleOpenLink = (link: TrackingLink) => {
    const url = `${window.location.origin}/tracking/${link.token}`;
    window.open(url, '_blank');
  };

  /**
   * Handle delete confirmation
   */
  const handleDeleteClick = (link: TrackingLink) => {
    setLinkToDelete(link);
    setShowDeleteConfirm(true);
  };

  /**
   * Handle delete tracking link
   */
  const handleDeleteConfirm = async () => {
    if (!linkToDelete) return;

    setIsDeleting(true);
    try {
      const response = await trackingApi.revokeTrackingLink(linkToDelete._id);
      if (response.data.success) {
        toast.success('Tracking link revoked successfully');
        setTrackingLinks((prev) =>
          prev.filter((l) => l._id !== linkToDelete._id)
        );
      }
    } catch (error) {
      toast.error('Failed to revoke tracking link');
      console.error('Error revoking tracking link:', error);
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
      setLinkToDelete(null);
    }
  };

  /**
   * Handle link created/updated
   */
  const handleLinkSuccess = (link: TrackingLink) => {
    setShowCreateModal(false);
    setSelectedLink(null);

    const existingIndex = trackingLinks.findIndex((l) => l._id === link._id);
    if (existingIndex >= 0) {
      setTrackingLinks((prev) =>
        prev.map((l) => (l._id === link._id ? link : l))
      );
    } else {
      setTrackingLinks((prev) => [link, ...prev]);
    }
  };

  /**
   * Get project name from link
   */
  const getProjectName = (link: TrackingLink): string => {
    if (!link.project) return 'Project Deleted';
    
    if (typeof link.project === 'string') {
      const project = projects.find((p) => p._id === link.project);
      return project?.name || 'Unknown Project';
    }
    
    // If popluated but name is somehow missing
    return link.project.name || 'Unknown Project';
  };

  /**
   * Check if link is expired
   */
  const isExpired = (link: TrackingLink): boolean => {
    if (!link.expiresAt) return false;
    return isPast(new Date(link.expiresAt));
  };

  /**
   * Table columns configuration
   */
  const columns = [
    {
      key: 'project',
      header: 'Project',
      render: (link: TrackingLink) => (
        <div className="tracking-project-cell">
          <Link2 size={16} className="project-icon" />
          <span className="project-name">{getProjectName(link)}</span>
        </div>
      ),
    },
    {
      key: 'sections',
      header: 'Visible Sections',
      render: (link: TrackingLink) => {
        const sections = link.allowedSections || { tasks: false, invoices: false, activity: false };
        return (
          <div className="tracking-sections-cell">
            {sections.tasks && <span className="section-badge">Tasks</span>}
            {sections.invoices && (
              <span className="section-badge">Invoices</span>
            )}
            {sections.activity && (
              <span className="section-badge">Activity</span>
            )}
          </div>
        );
      },
    },
    {
      key: 'security',
      header: 'Security',
      render: (link: TrackingLink) => (
        <div className="tracking-security-cell">
          {link.passphrase && (
            <span className="security-badge protected">
              <Lock size={12} />
              Protected
            </span>
          )}
          {link.expiresAt && (
            <span
              className={`security-badge ${isExpired(link) ? 'expired' : 'expires'}`}
            >
              <Calendar size={12} />
              {isExpired(link)
                ? 'Expired'
                : `Expires ${format(new Date(link.expiresAt), 'MMM d, yyyy')}`}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'views',
      header: 'Views',
      render: (link: TrackingLink) => (
        <div className="tracking-views-cell">
          <Eye size={14} />
          <span>{link.viewCount}</span>
        </div>
      ),
    },
    {
      key: 'lastViewed',
      header: 'Last Viewed',
      render: (link: TrackingLink) => (
        <div className="tracking-last-viewed-cell">
          {link.lastViewedAt ? (
            <>
              <Clock size={14} />
              <span>
                {formatDistanceToNow(new Date(link.lastViewedAt), {
                  addSuffix: true,
                })}
              </span>
            </>
          ) : (
            <span className="never-viewed">Never</span>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (link: TrackingLink) => (
        <div className="tracking-actions-cell">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleCopyLink(link)}
            title="Copy link"
            aria-label="Copy tracking link"
          >
            <Copy size={16} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleOpenLink(link)}
            title="Open link"
            aria-label="Open tracking link"
          >
            <ExternalLink size={16} />
          </Button>
          <PermissionButton
            permission="tracking.revoke"
            variant="ghost"
            size="sm"
            onClick={() => handleDeleteClick(link)}
            title="Revoke link"
            aria-label="Revoke tracking link"
          >
            <Trash2 size={16} />
          </PermissionButton>
        </div>
      ),
    },
  ];

  return (
    <div className="tracking-links-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Tracking Links' }
      ]} />

      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Tracking Links</h1>
          <p className="page-subtitle">
            Create shareable links for clients to view project progress.
          </p>
        </div>
        <PermissionButton
          permission="tracking.create"
          onClick={() => {
            setSelectedLink(null);
            setShowCreateModal(true);
          }}
          leftIcon={<Plus size={18} />}
        >
          Create Link
        </PermissionButton>
      </div>

      {/* Filters */}
      <div className="tracking-filters">
        <div className="filter-group">
          <label htmlFor="project-filter" className="filter-label">
            Project
          </label>
          <select
            id="project-filter"
            value={filters.project}
            onChange={(e) => handleFilterChange('project', e.target.value)}
            className="filter-select"
          >
            <option value="">All Projects</option>
            {projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Content */}
      <div className="tracking-content">
        {isLoading ? (
          <div className="tracking-loading">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} height={60} />
            ))}
          </div>
        ) : trackingLinks.length === 0 ? (
          <EmptyState
            icon={Link2}
            title="No tracking links yet"
            description="Create a tracking link to share project progress with clients."
            action={{
              label: 'Create Link',
              onClick: () => {
                setSelectedLink(null);
                setShowCreateModal(true);
              },
            }}
          />
        ) : (
          <DataTable
            data={trackingLinks}
            columns={columns}
            isLoading={isLoading}
            keyExtractor={(link) => link._id}
            pagination={{
              page: pagination.page,
              limit: pagination.limit,
              total: pagination.total,
              totalPages: pagination.totalPages,
              onPageChange: handlePageChange,
            }}
          />
        )}
      </div>

      {/* Create/Edit Modal */}
      <TrackingLinkForm
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          setSelectedLink(null);
        }}
        onSuccess={handleLinkSuccess}
        trackingLink={selectedLink}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setLinkToDelete(null);
        }}
        onConfirm={handleDeleteConfirm}
        title="Revoke Tracking Link"
        message="Are you sure you want to revoke this tracking link? Clients will no longer be able to access the project through this link."
        confirmText="Revoke"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
};

export default TrackingLinksPage;
