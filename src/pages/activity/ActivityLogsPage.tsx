/**
 * ActivityLogsPage
 *
 * Activity logs page with:
 * - Timeline view of activities
 * - Filters by entity type and user
 * - Delete functionality with confirmation
 *
 * @validates Requirements 22.1-22.4
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Activity,
  RefreshCw,
  Filter,
  X,
  Download,
} from 'lucide-react';
import {
  Button,
  EmptyState,
  useToast,
  ConfirmDialog,
  Breadcrumb,
} from '@/components/common';
import { SkeletonList } from '@/components/common/Skeleton';
import { ActivityLogItem } from '@/components/activity';
import { activityApi, type ActivityFilters } from '@/api/activity.api';
import { userApi } from '@/api/user.api';
import { usePermission } from '@/contexts/PermissionContext';
import { useDebounce } from '@/hooks/useDebounce';
import type { ActivityLog, User } from '@/types/api.types';
import { format, isToday, isYesterday, isThisWeek, parseISO } from 'date-fns';

// ============ Types ============

interface GroupedLogs {
  [key: string]: ActivityLog[];
}

interface FilterState {
  entityType: string;
  userId: string;
  startDate: string;
  endDate: string;
}

// ============ Constants ============

const ENTITY_TYPES = [
  { value: '', label: 'All Entity Types' },
  { value: 'project', label: 'Projects' },
  { value: 'task', label: 'Tasks' },
  { value: 'invoice', label: 'Invoices' },
  { value: 'lead', label: 'Leads' },
  { value: 'user', label: 'Users' },
  { value: 'file', label: 'Files' },
  { value: 'chat', label: 'Chats' },
  { value: 'role', label: 'Roles' },
  { value: 'settings', label: 'Settings' },
];

// ============ Helpers ============

/**
 * Get date group label for an activity log
 */
const getDateGroupLabel = (dateString: string): string => {
  if (!dateString) return 'Unknown Date';
  
  let date;
  try {
    date = parseISO(dateString);
  } catch (e) {
    return 'Invalid Date';
  }

  if (isToday(date)) {
    return 'Today';
  }
  if (isYesterday(date)) {
    return 'Yesterday';
  }
  if (isThisWeek(date)) {
    return format(date, 'EEEE'); // Day name
  }
  return format(date, 'MMMM d, yyyy');
};

/**
 * Group activity logs by date
 */
const groupLogsByDate = (logs: ActivityLog[]): GroupedLogs => {
  return logs.reduce((groups, log) => {
    const label = getDateGroupLabel(log.createdAt);
    if (!groups[label]) {
      groups[label] = [];
    }
    groups[label].push(log);
    return groups;
  }, {} as GroupedLogs);
};

// ============ Component ============

// ============ Component ============

export const ActivityLogsPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = usePermission();

  // Data state
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false); // For infinite scroll

  // Pagination state
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [total, setTotal] = useState(0);

  // Filter & Search state
  const [filters, setFilters] = useState<FilterState>({
    entityType: '',
    userId: '',
    startDate: '',
    endDate: '',
  });
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [showFilters, setShowFilters] = useState(false);

  // Delete state
  const [deleteLog, setDeleteLog] = useState<ActivityLog | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Permission checks
  const canViewActivity = hasPermission('activity.view');
  const canDeleteActivity = hasPermission('activity.delete');

  // Infinite Scroll Observer
  const observerTarget = useRef<HTMLDivElement>(null);

  /**
   * Fetch users for filter dropdown
   */
  const fetchUsers = useCallback(async () => {
    try {
      const response = await userApi.getUsers({ limit: 100 });
      if (response.data.success) {
        setUsers(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  }, []);

  /**
   * Fetch activity logs from API
   */
  const fetchLogs = useCallback(
    async (pageNum: number, isRefresh = false) => {
      if (!canViewActivity) return;

      try {
        if (pageNum === 1) {
          if (isRefresh) setIsRefreshing(true);
          else setIsLoading(true);
        } else {
          setIsLoadingMore(true);
        }

        const apiFilters: ActivityFilters = {
          page: pageNum,
          limit: 20,
          search: debouncedSearch,
          ...filters,
        };

        const response = await activityApi.getActivityLogs(apiFilters);

        if (response.data.success) {
          const newLogs = response.data.data || [];
          const paginationData = response.data.pagination;

          if (pageNum === 1) {
            setLogs(newLogs);
          } else {
            setLogs((prev) => [...prev, ...newLogs]);
          }

          if (paginationData) {
            setHasMore(paginationData.page < paginationData.totalPages);
            setTotal(paginationData.total);
          } else {
            setHasMore(newLogs.length === 20); // Fallback assumption
          }
        }
      } catch (error) {
        console.error('Error fetching activity logs:', error);
        toast.error('Failed to load activity logs');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [canViewActivity, debouncedSearch, filters, toast]
  );

  /**
   * Initial Fetch & on Filter/Search Change
   */
  useEffect(() => {
    setPage(1);
    fetchLogs(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, filters]);

  /**
   * Load More (Infinite Scroll)
   */
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoading && !isLoadingMore) {
          setPage((prev) => {
            const nextPage = prev + 1;
            fetchLogs(nextPage);
            return nextPage;
          });
        }
      },
      { threshold: 1.0 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => {
      if (observerTarget.current) {
        observer.unobserve(observerTarget.current);
      }
    };
  }, [hasMore, isLoading, isLoadingMore, fetchLogs]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  /**
   * Group logs by date for timeline view
   */
  const groupedLogs = useMemo(() => {
    return groupLogsByDate(logs);
  }, [logs]);

  const orderedGroupKeys = useMemo(() => {
    return Object.keys(groupedLogs);
  }, [groupedLogs]);

  /**
   * Check if any filters are active
   */
  const hasActiveFilters = useMemo(() => {
    return (
      filters.entityType ||
      filters.userId ||
      filters.startDate ||
      filters.endDate ||
      searchQuery
    );
  }, [filters, searchQuery]);

  /**
   * Handle filter change
   */
  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  /**
   * Clear all filters
   */
  const handleClearFilters = () => {
    setFilters({
      entityType: '',
      userId: '',
      startDate: '',
      endDate: '',
    });
    setSearchQuery('');
  };

  /**
   * Handle delete activity log
   */
  const handleDelete = async () => {
    if (!deleteLog || !canDeleteActivity) return;

    try {
      setIsDeleting(true);
      await activityApi.deleteActivityLog(deleteLog._id);
      setLogs((prev) => prev.filter((l) => l._id !== deleteLog._id));
      setTotal((prev) => prev - 1);
      toast.success('Activity log deleted');
      setDeleteLog(null);
    } catch (error) {
      toast.error('Failed to delete activity log');
    } finally {
      setIsDeleting(false);
    }
  };

  /**
   * Handle refresh
   */
  const handleRefresh = () => {
    setPage(1);
    fetchLogs(1, true);
  };

  /**
   * Handle Export
   */
  const handleExport = () => {
    // Demo export functionality
    toast.success('Exporting activity logs...');
    // In real app: window.open(`${activityApi.defaults.baseURL}/export/activity?${new URLSearchParams(filters as any)}`);
  };

  // Permission check
  if (!canViewActivity) {
    return (
      <div className="activity-page">
        <EmptyState
          icon={Activity}
          title="Access Denied"
          description="You don't have permission to view activity logs."
        />
      </div>
    );
  }

  return (
    <div className="activity-page">
      {/* Aurora Background - Same as Dashboard */}
      <div className="aurora-canvas">
        <div className="aurora-blob blob-1"></div>
        <div className="aurora-blob blob-2"></div>
        <div className="aurora-blob blob-3"></div>
        <div className="aurora-blob blob-4"></div>
        <div className="noise-texture"></div>
      </div>
      
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Activity Logs' }
      ]} className="mb-6" />

      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Activity Logs</h1>
          <p className="page-subtitle">
            Track all actions ({total}) and changes in your workspace.
          </p>
        </div>
        <div className="page-header-actions">
           {/* Search Input */}
           <div className="search-container">
            <input
              type="text"
              placeholder="Search logs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="search-icon"
              >
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
          </div>

          <Button
            variant="outline"
            onClick={handleExport}
            leftIcon={<Download size={18} />}
          >
            Export
          </Button>

          <Button
            variant="ghost"
            onClick={handleRefresh}
            disabled={isRefreshing}
            leftIcon={<RefreshCw size={18} className={isRefreshing ? 'animate-spin' : ''} />}
            aria-label="Refresh activity logs"
          >
            Refresh
          </Button>
          <Button
            variant={showFilters ? 'primary' : 'outline'}
            onClick={() => setShowFilters(!showFilters)}
            leftIcon={<Filter size={18} />}
          >
            Filters
            {hasActiveFilters && !showFilters && (
              <span className="ml-2 bg-indigo-100 text-indigo-700 text-xs px-2 py-0.5 rounded-full font-bold">
                !
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="activity-filters">
          <div className="filters-grid">
            {/* Entity Type Filter */}
            <div className="filter-group">
              <label htmlFor="entityType">Entity Type</label>
              <select
                id="entityType"
                value={filters.entityType}
                onChange={(e) => handleFilterChange('entityType', e.target.value)}
              >
                {ENTITY_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            {/* User Filter */}
            <div className="filter-group">
              <label htmlFor="userId">User</label>
              <select
                id="userId"
                value={filters.userId}
                onChange={(e) => handleFilterChange('userId', e.target.value)}
              >
                <option value="">All Users</option>
                {users.map((user) => (
                  <option key={user._id} value={user._id}>
                    {user.name || user.email}
                  </option>
                ))}
              </select>
            </div>

            {/* Start Date Filter */}
            <div className="filter-group">
              <label htmlFor="startDate">Start Date</label>
              <input
                type="date"
                id="startDate"
                value={filters.startDate}
                onChange={(e) => handleFilterChange('startDate', e.target.value)}
              />
            </div>

            {/* End Date Filter */}
            <div className="filter-group">
              <label htmlFor="endDate">End Date</label>
              <input
                type="date"
                id="endDate"
                value={filters.endDate}
                onChange={(e) => handleFilterChange('endDate', e.target.value)}
              />
            </div>
          </div>

          {/* Clear Filters */}
          <div className="mt-4 flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearFilters}
              leftIcon={<X size={14} />}
            >
              Clear Filters
            </Button>
             <Button
              variant="primary"
              size="sm"
              onClick={() => setShowFilters(false)}
            >
              Apply Filters
            </Button>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="activity-timeline">
        {isLoading && page === 1 ? (
          <div className="activity-logs-skeleton">
            <SkeletonList items={5} />
          </div>
        ) : logs.length === 0 ? (
          <div className="activity-empty">
            <Activity className="activity-empty-icon" />
            <h3 className="activity-empty-title">No activity logs found</h3>
            <p className="activity-empty-text">
              {hasActiveFilters
                ? 'Try adjusting your search or filters'
                : 'Activities will appear here once they occur'}
            </p>
            {hasActiveFilters && (
               <Button
                variant="outline"
                className="mt-4"
                onClick={handleClearFilters}
              >
                Clear All Filters
              </Button>
            )}
          </div>
        ) : (
          <>
            {orderedGroupKeys.map((groupLabel) => (
              <div key={groupLabel} className="activity-date-group">
                <div className="activity-date-header">
                  <h3>{groupLabel}</h3>
                </div>
                <div className="activity-list">
                  {groupedLogs[groupLabel].map((log) => (
                    <ActivityLogItem
                      key={log._id}
                      log={log}
                      onDelete={() => setDeleteLog(log)}
                      showDeleteButton={canDeleteActivity}
                    />
                  ))}
                </div>
              </div>
            ))}
            
            {/* Infinite Scroll Loader */}
            <div ref={observerTarget} className="py-4 text-center">
              {isLoadingMore && (
                <div className="flex justify-center items-center gap-2 text-gray-500">
                   <div className="animate-spin rounded-full h-4 w-4 border-2 border-indigo-500 border-t-transparent"></div>
                   <span>Loading more...</span>
                </div>
              )}
              {!hasMore && logs.length > 0 && (
                 <span className="text-gray-400 text-sm">End of activity logs</span>
              )}
            </div>
          </>
        )}
      </div>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteLog}
        onClose={() => setDeleteLog(null)}
        onConfirm={handleDelete}
        title="Delete Activity Log"
        message="Are you sure you want to delete this activity log? This action cannot be undone."
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
};

export default ActivityLogsPage;
