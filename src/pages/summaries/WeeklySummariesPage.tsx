/**
 * WeeklySummariesPage
 *
 * Page for viewing and generating weekly summaries:
 * - Weekly summary list with aggregated statistics
 * - Generate summary button
 *
 * @validates Requirements 16.5, 16.6
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { format, parseISO, startOfWeek } from 'date-fns';
import {
  Plus,
  Calendar,
  Clock,
  CheckCircle,
  FolderKanban,
  FileText,
  Filter,
  Loader2,
} from 'lucide-react';
import {
  Button,
  Modal,
  EmptyState,
  Skeleton,
  useToast,
  PermissionButton,
  Breadcrumb,
} from '@/components/common';
import { usePermission } from '@/contexts/PermissionContext';
import { summaryApi, type SummaryFilters } from '@/api/summary.api';
import type { WeeklySummary, User } from '@/types/api.types';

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

// ============ WeeklySummariesPage Component ============

export const WeeklySummariesPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = usePermission();

  // View state
  const [showFilters, setShowFilters] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Data state
  const [summaries, setSummaries] = useState<WeeklySummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter state
  const [filters, setFilters] = useState<FilterState>({
    startDate: '',
    endDate: '',
  });

  // Generate modal state
  const [weekStart, setWeekStart] = useState(
    format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')
  );

  // Pagination state
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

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
      const response = await summaryApi.getWeeklySummaries(buildApiFilters());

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
  }, [buildApiFilters]);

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
   * Handle generate weekly summary
   */
  const handleGenerateSummary = async () => {
    setIsGenerating(true);

    try {
      const response = await summaryApi.generateWeeklySummary(weekStart);

      if (response.data.success) {
        toast.success('Weekly summary generated successfully');
        setShowGenerateModal(false);
        setSummaries((prev) => [response.data.data, ...prev]);
        setPagination((prev) => ({ ...prev, total: prev.total + 1 }));
      }
    } catch (error) {
      toast.error('Failed to generate weekly summary');
      console.error('Error generating summary:', error);
    } finally {
      setIsGenerating(false);
    }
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
        { label: 'Weekly' }
      ]} />

      {/* Page Header */}
      <div className="summaries-header">
        <div className="summaries-title-section">
          <h1 className="summaries-title">Weekly Summaries</h1>
          <p className="summaries-subtitle">
            View aggregated weekly statistics and generate new summaries
          </p>
        </div>
        <PermissionButton
          permission="summary.weekly.generate"
          onClick={() => setShowGenerateModal(true)}
          leftIcon={<Plus size={18} />}
        >
          Generate Summary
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
              <div key={i} className="weekly-summary-card">
                <Skeleton height={24} width="40%" className="mb-3" />
                <div className="weekly-summary-stats">
                  {[1, 2, 3, 4].map((j) => (
                    <div key={j} className="weekly-stat-card">
                      <Skeleton height={32} width="60%" className="mb-2" />
                      <Skeleton height={16} width="80%" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : summaries.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No weekly summaries found"
            description={
              hasActiveFilters
                ? "Try adjusting your filters to find what you're looking for."
                : 'Generate your first weekly summary to see aggregated statistics.'
            }
            action={
              !hasActiveFilters && hasPermission('summary.weekly.generate')
                ? {
                  label: 'Generate Summary',
                  onClick: () => setShowGenerateModal(true),
                }
                : undefined
            }
          />
        ) : (
          <>
            <div className="summaries-list">
              {summaries.map((summary) => (
                <WeeklySummaryCard
                  key={summary._id}
                  summary={summary}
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

      {/* Generate Summary Modal */}
      <Modal
        isOpen={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
        title="Generate Weekly Summary"
        size="sm"
      >
        <div className="summary-form">
          <div className="summary-form-group">
            <label htmlFor="week-start" className="summary-form-label">
              Week Starting
            </label>
            <input
              type="date"
              id="week-start"
              value={weekStart}
              onChange={(e) => setWeekStart(e.target.value)}
              className="summary-form-input"
              max={format(new Date(), 'yyyy-MM-dd')}
            />
            <p className="summary-form-hint">
              Select the Monday of the week you want to generate a summary for.
            </p>
          </div>

          <div className="modal-actions">
            <Button
              variant="outline"
              onClick={() => setShowGenerateModal(false)}
              disabled={isGenerating}
            >
              Cancel
            </Button>
            <Button
              onClick={handleGenerateSummary}
              disabled={isGenerating}
              leftIcon={
                isGenerating ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : undefined
              }
            >
              {isGenerating ? 'Generating...' : 'Generate'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// ============ Weekly Summary Card Component ============

interface WeeklySummaryCardProps {
  summary: WeeklySummary;
  getUserName: (user: string | User) => string;
  getUserInitials: (user: string | User) => string;
  formatTimeSpent: (minutes: number) => string;
}

const WeeklySummaryCard: React.FC<WeeklySummaryCardProps> = ({
  summary,
  getUserName,
  getUserInitials,
  formatTimeSpent,
}) => {
  const weekStartFormatted = format(parseISO(summary.weekStart), 'MMM d');
  const weekEndFormatted = format(parseISO(summary.weekEnd), 'MMM d, yyyy');

  return (
    <div className="weekly-summary-card">
      <div className="weekly-summary-header">
        <h3 className="weekly-summary-period">
          {weekStartFormatted} - {weekEndFormatted}
        </h3>
        <div className="summary-card-user">
          <div className="summary-card-avatar">
            {getUserInitials(summary.user)}
          </div>
          <span>{getUserName(summary.user)}</span>
        </div>
      </div>

      <div className="weekly-summary-stats">
        <div className="weekly-stat-card">
          <div className="weekly-stat-value">
            <CheckCircle size={20} className="stat-icon" />
            {summary.totalTasksCompleted}
          </div>
          <div className="weekly-stat-label">Tasks Completed</div>
        </div>

        <div className="weekly-stat-card">
          <div className="weekly-stat-value">
            <Clock size={20} className="stat-icon" />
            {formatTimeSpent(summary.totalTimeSpent)}
          </div>
          <div className="weekly-stat-label">Time Spent</div>
        </div>

        <div className="weekly-stat-card">
          <div className="weekly-stat-value">
            <FolderKanban size={20} className="stat-icon" />
            {summary.projectsWorkedOn.length}
          </div>
          <div className="weekly-stat-label">Projects</div>
        </div>

        <div className="weekly-stat-card">
          <div className="weekly-stat-value">
            <Calendar size={20} className="stat-icon" />
            {format(parseISO(summary.createdAt), 'MMM d')}
          </div>
          <div className="weekly-stat-label">Generated</div>
        </div>
      </div>
    </div>
  );
};

export default WeeklySummariesPage;
