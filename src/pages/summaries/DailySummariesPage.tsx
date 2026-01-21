/**
 * DailySummariesPage
 *
 * Page for viewing and creating daily work summaries:
 * - List of daily summaries
 * - Create summary button
 * - Filter by date range
 *
 * @validates Requirements 16.1-16.3
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import {
  Plus,
  Calendar,
  AlertTriangle,
  FileText,
  Filter,
} from 'lucide-react';
import {
  Button,
  EmptyState,
  Skeleton,
  useToast,
  PermissionButton,
  Breadcrumb,
} from '@/components/common';
import { DailySummaryForm } from './DailySummaryForm';
import { usePermission } from '@/contexts/PermissionContext';
import { summaryApi, type SummaryFilters } from '@/api/summary.api';
import type { DailySummary, User } from '@/types/api.types';

// ============ Types ============

interface FilterState {
  startDate: string;
  endDate: string;
}

interface PaginationState {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ============ DailySummariesPage Component ============

export const DailySummariesPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = usePermission();

  // View state
  const [showFilters, setShowFilters] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Data state
  const [summaries, setSummaries] = useState<DailySummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter state
  const [filters, setFilters] = useState<FilterState>({
    startDate: '',
    endDate: '',
  });

  // Pagination state
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  // Check if user can view all summaries (manager view)
  const canViewAll = hasPermission('summary.daily.view.all');

  /**
   * Build API filters from state
   */
  const buildApiFilters = useCallback((): SummaryFilters => {
    const apiFilters: SummaryFilters = {
      page: pagination.page,
      limit: pagination.limit,
    };

    if (filters.startDate) apiFilters.startDate = filters.startDate;
    if (filters.endDate) apiFilters.endDate = filters.endDate;

    return apiFilters;
  }, [filters, pagination.page, pagination.limit]);

  /**
   * Fetch summaries from API
   */
  const fetchSummaries = useCallback(async () => {
    try {
      setIsLoading(true);
      const apiFilters = buildApiFilters();

      // Use appropriate endpoint based on permissions
      const response = canViewAll
        ? await summaryApi.getAllDailySummaries(apiFilters)
        : await summaryApi.getMyDailySummaries(apiFilters);

      if (response.data.success) {
        setSummaries(response.data.data || []);
        if (response.data.pagination) {
          setPagination((prev) => ({
            ...prev,
            total: response.data.pagination.total,
            totalPages: response.data.pagination.totalPages,
          }));
        }
      }
    } catch (error) {
      console.error('Error fetching summaries:', error);
    } finally {
      setIsLoading(false);
    }
  }, [buildApiFilters, canViewAll]);

  useEffect(() => {
    fetchSummaries();
  }, [fetchSummaries]);

  /**
   * Handle filter changes
   */
  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  /**
   * Clear all filters
   */
  const handleClearFilters = () => {
    setFilters({ startDate: '', endDate: '' });
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  /**
   * Handle summary created
   */
  const handleSummaryCreated = (summary: DailySummary) => {
    setShowCreateModal(false);
    toast.success('Daily summary created successfully');
    setSummaries((prev) => [summary, ...prev]);
    setPagination((prev) => ({ ...prev, total: prev.total + 1 }));
  };

  /**
   * Handle page change
   */
  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, page }));
  };

  /**
   * Check if any filters are active
   */
  const hasActiveFilters = useMemo(() => {
    return filters.startDate !== '' || filters.endDate !== '';
  }, [filters]);

  /**
   * Get user name helper
   */
  const getUserName = (summaryUser: string | User): string => {
    if (typeof summaryUser === 'string') return 'Unknown';
    return summaryUser.name;
  };

  /**
   * Get user initials helper
   */
  const getUserInitials = (summaryUser: string | User): string => {
    if (typeof summaryUser === 'string') return '?';
    return summaryUser.name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  /**
   * Format time spent
   */
  const formatTimeSpent = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
  };

  return (
    <div className="summaries-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Summaries', path: '/summaries' },
        { label: 'Daily' }
      ]} />

      {/* Page Header */}
      <div className="summaries-header">
        <div className="summaries-title-section">
          <h1 className="summaries-title">Daily Summaries</h1>
          <p className="summaries-subtitle">
            {canViewAll
              ? 'View and manage daily work summaries from your team'
              : 'Track your daily work progress and accomplishments'}
          </p>
        </div>
        <PermissionButton
          permission="summary.daily.create"
          onClick={() => setShowCreateModal(true)}
          leftIcon={<Plus size={18} />}
        >
          New Summary
        </PermissionButton>
      </div>

      {/* Toolbar */}
      <div className="summaries-toolbar">
        <Button
          variant={showFilters ? 'primary' : 'outline'}
          size="sm"
          onClick={() => setShowFilters(!showFilters)}
          leftIcon={<Filter size={16} />}
        >
          Filters
          {hasActiveFilters && <span className="filter-badge" />}
        </Button>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="filters-panel">
          <div className="filters-grid">
            <div className="filter-group">
              <label htmlFor="start-date-filter" className="filter-label">
                From Date
              </label>
              <div className="date-input-wrapper">
                <Calendar size={16} className="date-icon" />
                <input
                  type="date"
                  id="start-date-filter"
                  value={filters.startDate}
                  onChange={(e) => handleFilterChange('startDate', e.target.value)}
                  className="filter-input"
                />
              </div>
            </div>

            <div className="filter-group">
              <label htmlFor="end-date-filter" className="filter-label">
                To Date
              </label>
              <div className="date-input-wrapper">
                <Calendar size={16} className="date-icon" />
                <input
                  type="date"
                  id="end-date-filter"
                  value={filters.endDate}
                  onChange={(e) => handleFilterChange('endDate', e.target.value)}
                  className="filter-input"
                />
              </div>
            </div>
          </div>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearFilters}
              className="clear-filters-btn"
            >
              Clear all filters
            </Button>
          )}
        </div>
      )}

      {/* Content */}
      <div className="summaries-content">
        {isLoading ? (
          <div className="summaries-list">
            {[1, 2, 3].map((i) => (
              <div key={i} className="summary-card">
                <Skeleton height={24} width="30%" className="mb-3" />
                <Skeleton height={16} width="100%" className="mb-2" />
                <Skeleton height={16} width="80%" />
              </div>
            ))}
          </div>
        ) : summaries.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No daily summaries found"
            description={
              hasActiveFilters
                ? "Try adjusting your filters to find what you're looking for."
                : "Get started by creating your first daily summary."
            }
            action={
              !hasActiveFilters && hasPermission('summary.daily.create')
                ? {
                  label: 'Create Summary',
                  onClick: () => setShowCreateModal(true),
                }
                : undefined
            }
          />
        ) : (
          <>
            <div className="summaries-list">
              {summaries.map((summary) => (
                <DailySummaryCard
                  key={summary._id}
                  summary={summary}
                  showUser={canViewAll}
                  getUserName={getUserName}
                  getUserInitials={getUserInitials}
                  formatTimeSpent={formatTimeSpent}
                />
              ))}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="pagination">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                >
                  Previous
                </Button>
                <span className="pagination-info">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.totalPages}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Summary Modal */}
      {showCreateModal && (
        <DailySummaryForm
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={handleSummaryCreated}
        />
      )}
    </div>
  );
};

// ============ Daily Summary Card Component ============

interface DailySummaryCardProps {
  summary: DailySummary;
  showUser: boolean;
  getUserName: (user: string | User) => string;
  getUserInitials: (user: string | User) => string;
  formatTimeSpent: (minutes: number) => string;
}

const DailySummaryCard: React.FC<DailySummaryCardProps> = ({
  summary,
  showUser,
  getUserName,
  getUserInitials,
  formatTimeSpent,
}) => {
  return (
    <div className="summary-card">
      <div className="summary-card-header">
        <h3 className="summary-card-date">
          {format(parseISO(summary.date), 'EEEE, MMMM d, yyyy')}
        </h3>
        {showUser && (
          <div className="summary-card-user">
            <div className="summary-card-avatar">
              {getUserInitials(summary.user)}
            </div>
            <span>{getUserName(summary.user)}</span>
          </div>
        )}
      </div>

      <div className="summary-card-stats">
        <div className="summary-stat">
          <span className="summary-stat-label">Tasks Worked On</span>
          <span className="summary-stat-value">
            {summary.tasksWorkedOn.length}
          </span>
        </div>
        <div className="summary-stat">
          <span className="summary-stat-label">Tasks Completed</span>
          <span className="summary-stat-value">
            {summary.tasksCompleted.length}
          </span>
        </div>
        <div className="summary-stat">
          <span className="summary-stat-label">Time Spent</span>
          <span className="summary-stat-value">
            {formatTimeSpent(summary.timeSpent)}
          </span>
        </div>
      </div>

      <div className="summary-card-content">
        {summary.blockers && (
          <div className="summary-section">
            <h4 className="summary-section-title">
              <AlertTriangle size={14} className="text-warning" /> Blockers
            </h4>
            <p className="summary-section-content">{summary.blockers}</p>
          </div>
        )}

        {summary.notes && (
          <div className="summary-section">
            <h4 className="summary-section-title">Notes</h4>
            <p className="summary-section-content">{summary.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DailySummariesPage;
