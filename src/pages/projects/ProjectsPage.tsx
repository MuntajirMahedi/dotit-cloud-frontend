/**
 * ProjectsPage
 *
 * Main projects listing page with:
 * - Table/card view toggle
 * - Filters (status, manager, date range)
 * - Search and sort functionality
 *
 * @validates Requirements 5.1-5.5
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Grid,
  List,
  Search,
  Filter,
  X,
  Calendar,
} from 'lucide-react';
import {
  Button,
  DataTable,
  StatusBadge,
  EmptyState,
  useToast,
  PermissionButton,
  Breadcrumb,
} from '@/components/common';
import { SkeletonCard } from '@/components/common/Skeleton';
import { ProjectCard } from '@/components/project';
import { ProjectForm } from '@/components/project';
import { projectApi, type ProjectFilters } from '@/api/project.api';
import { userApi } from '@/api/user.api';
import type { Project, ProjectStatus, User } from '@/types/api.types';
import type { TableColumn, SortDirection } from '@/components/common/DataTable';
import { format } from 'date-fns';

// ============ Types ============

type ViewMode = 'table' | 'card';

interface FilterState {
  status: ProjectStatus | '';
  manager: string;
  search: string;
  startDate: string;
  endDate: string;
}

interface PaginationState {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ============ Constants ============

const STATUS_OPTIONS: { value: ProjectStatus | ''; label: string }[] = [
  { value: '', label: 'All Statuses' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'archived', label: 'Archived' },
];

const DEFAULT_FILTERS: FilterState = {
  status: '',
  manager: '',
  search: '',
  startDate: '',
  endDate: '',
};

// ============ Component ============

export const ProjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  // View state
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [showFilters, setShowFilters] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Data state
  const [projects, setProjects] = useState<Project[]>([]);
  const [managers, setManagers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter state
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState('');

  // Pagination state
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  // Sorting state
  const [sortBy, setSortBy] = useState<string>('createdAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  /**
   * Build API filters from state
   */
  const buildApiFilters = useCallback((): ProjectFilters => {
    const apiFilters: ProjectFilters = {
      page: pagination.page,
      limit: pagination.limit,
      sortBy,
      sortOrder: sortDirection,
    };

    if (filters.status) apiFilters.status = filters.status;
    if (filters.manager) apiFilters.manager = filters.manager;
    if (filters.search) apiFilters.search = filters.search;

    return apiFilters;
  }, [filters, pagination.page, pagination.limit, sortBy, sortDirection]);

  /**
   * Fetch projects from API
   */
  const fetchProjects = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await projectApi.getProjects(buildApiFilters());

      if (response.data.success) {
        setProjects(response.data.data || []);
        if (response.data.pagination) {
          setPagination((prev) => ({
            ...prev,
            total: response.data.pagination.total,
            totalPages: response.data.pagination.totalPages,
          }));
        }
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setIsLoading(false);
    }
  }, [buildApiFilters]);

  /**
   * Fetch managers for filter dropdown
   */
  const fetchManagers = useCallback(async () => {
    try {
      const response = await userApi.getUsers({ isActive: true, limit: 100 });
      if (response.data.success) {
        setManagers(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching managers:', error);
    }
  }, []);

  /**
   * Initialize from URL params
   */
  useEffect(() => {
    const status = searchParams.get('status') as ProjectStatus | null;
    const manager = searchParams.get('manager');
    const search = searchParams.get('search');

    setFilters((prev) => ({
      ...prev,
      status: status || '',
      manager: manager || '',
      search: search || '',
    }));
    setSearchInput(search || '');

    // Check for create route
    if (window.location.pathname.endsWith('/create')) {
      setShowCreateModal(true);
    }
  }, [searchParams]);

  /**
   * Fetch data on mount and filter changes
   */
  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    fetchManagers();
  }, [fetchManagers]);

  /**
   * Handle search submit
   */
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput }));
    setPagination((prev) => ({ ...prev, page: 1 }));

    // Update URL params
    const params = new URLSearchParams(searchParams);
    if (searchInput) {
      params.set('search', searchInput);
    } else {
      params.delete('search');
    }
    setSearchParams(params);
  };

  /**
   * Handle filter changes
   */
  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, page: 1 }));

    // Update URL params
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    setSearchParams(params);
  };

  /**
   * Clear all filters
   */
  const handleClearFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSearchInput('');
    setPagination((prev) => ({ ...prev, page: 1 }));
    setSearchParams(new URLSearchParams());
  };

  /**
   * Handle sort change
   */
  const handleSort = (key: string, direction: SortDirection) => {
    setSortBy(key);
    setSortDirection(direction);
  };

  /**
   * Handle page change
   */
  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, page }));
  };

  /**
   * Handle project click - navigate to detail
   */
  const handleProjectClick = (project: Project) => {
    navigate(`/projects/${project._id}`);
  };

  /**
   * Handle project created
   */
  const handleProjectCreated = (project: Project) => {
    setShowCreateModal(false);
    toast.success('Project created successfully');
    // Add to list optimistically
    setProjects((prev) => [project, ...prev]);
    setPagination((prev) => ({ ...prev, total: prev.total + 1 }));
  };

  /**
   * Check if any filters are active
   */
  const hasActiveFilters = useMemo(() => {
    return (
      filters.status !== '' ||
      filters.manager !== '' ||
      filters.search !== '' ||
      filters.startDate !== '' ||
      filters.endDate !== ''
    );
  }, [filters]);

  /**
   * Get manager name helper
   */
  const getManagerName = (manager: string | User): string => {
    if (typeof manager === 'string') {
      const found = managers.find((m) => m._id === manager);
      return found?.name || 'Unknown';
    }
    return manager.name;
  };

  /**
   * Table columns configuration
   */
  const columns: TableColumn<Project>[] = useMemo(
    () => [
      {
        key: 'name',
        header: 'Project Name',
        sortable: true,
        render: (project) => (
          <div className="project-name-cell">
            <span className="project-name">{project.name}</span>
            {project.description && (
              <span className="project-description-preview">
                {project.description.substring(0, 50)}
                {project.description.length > 50 ? '...' : ''}
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        sortable: true,
        width: '120px',
        render: (project) => (
          <StatusBadge status={project.status} type="project" />
        ),
      },
      {
        key: 'manager',
        header: 'Manager',
        sortable: true,
        render: (project) => (
          <div className="manager-cell">
            <span className="manager-name">{getManagerName(project.manager)}</span>
          </div>
        ),
        mobileHidden: true,
      },
      {
        key: 'progress',
        header: 'Progress',
        sortable: true,
        width: '150px',
        render: (project) => (
          <div className="progress-cell">
            <div className="progress-bar-container">
              <div
                className="progress-bar-fill"
                style={{ width: `${project.progress}%` }}
              />
            </div>
            <span className="progress-text">{project.progress}%</span>
          </div>
        ),
      },
      {
        key: 'endDate',
        header: 'Deadline',
        sortable: true,
        width: '120px',
        render: (project) => {
          if (!project.endDate) return <span className="text-muted">No deadline</span>;
          const isOverdue = new Date(project.endDate) < new Date() && project.status !== 'completed';
          return (
            <span className={isOverdue ? 'text-danger' : ''}>
              {format(new Date(project.endDate), 'MMM d, yyyy')}
            </span>
          );
        },
        mobileHidden: true,
      },
      {
        key: 'members',
        header: 'Team',
        width: '80px',
        render: (project) => (
          <span className="team-count">{project.members.length} members</span>
        ),
        mobileHidden: true,
      },
    ],
    [managers]
  );

  return (
    <div className="projects-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Projects' }
      ]} />

      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">
            Manage and track all your projects in one place.
          </p>
        </div>
        <PermissionButton
          permission="project.create"
          onClick={() => setShowCreateModal(true)}
          leftIcon={<Plus size={18} />}
        >
          New Project
        </PermissionButton>
      </div>

      {/* Toolbar */}
      <div className="projects-toolbar">
        {/* Search */}
        <form onSubmit={handleSearch} className="search-form">
          <div className="search-input-wrapper">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder="Search projects..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="search-input"
              aria-label="Search projects"
            />
            {searchInput && (
              <button
                type="button"
                className="search-clear"
                onClick={() => {
                  setSearchInput('');
                  handleFilterChange('search', '');
                }}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </form>

        {/* View Toggle & Filter Button */}
        <div className="toolbar-actions">
          <Button
            variant={showFilters ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            leftIcon={<Filter size={16} />}
          >
            Filters
            {hasActiveFilters && <span className="filter-badge" />}
          </Button>

          <div className="view-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              aria-label="Table view"
            >
              <List size={18} />
            </button>
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'card' ? 'active' : ''}`}
              onClick={() => setViewMode('card')}
              aria-pressed={viewMode === 'card'}
              aria-label="Card view"
            >
              <Grid size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="filters-panel">
          <div className="filters-grid">
            {/* Status Filter */}
            <div className="filter-group">
              <label htmlFor="status-filter" className="filter-label">
                Status
              </label>
              <select
                id="status-filter"
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="filter-select"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Manager Filter */}
            <div className="filter-group">
              <label htmlFor="manager-filter" className="filter-label">
                Manager
              </label>
              <select
                id="manager-filter"
                value={filters.manager}
                onChange={(e) => handleFilterChange('manager', e.target.value)}
                className="filter-select"
              >
                <option value="">All Managers</option>
                {managers.map((manager) => (
                  <option key={manager._id} value={manager._id}>
                    {manager.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Date Range Filters */}
            <div className="filter-group">
              <label htmlFor="start-date-filter" className="filter-label">
                Start Date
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
                End Date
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

          {/* Clear Filters */}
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
      <div className="projects-content">
        {viewMode === 'table' ? (
          <DataTable
            data={projects}
            columns={columns}
            isLoading={isLoading}
            keyExtractor={(project) => project._id}
            onRowClick={handleProjectClick}
            pagination={{
              page: pagination.page,
              limit: pagination.limit,
              total: pagination.total,
              totalPages: pagination.totalPages,
              onPageChange: handlePageChange,
            }}
            sorting={{
              sortBy,
              sortDirection,
              onSort: handleSort,
            }}
            emptyState={
              <EmptyState
                icon={Grid}
                title="No projects found"
                description={
                  hasActiveFilters
                    ? 'Try adjusting your filters to find what you\'re looking for.'
                    : 'Get started by creating your first project.'
                }
                action={
                  !hasActiveFilters
                    ? {
                      label: 'Create Project',
                      onClick: () => setShowCreateModal(true),
                    }
                    : undefined
                }
              />
            }
          />
        ) : (
          <div className="projects-grid">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))
            ) : projects.length === 0 ? (
              <EmptyState
                icon={Grid}
                title="No projects found"
                description={
                  hasActiveFilters
                    ? 'Try adjusting your filters to find what you\'re looking for.'
                    : 'Get started by creating your first project.'
                }
                action={
                  !hasActiveFilters
                    ? {
                      label: 'Create Project',
                      onClick: () => setShowCreateModal(true),
                    }
                    : undefined
                }
              />
            ) : (
              projects.map((project) => (
                <ProjectCard
                  key={project._id}
                  project={project}
                  onClick={() => handleProjectClick(project)}
                />
              ))
            )}
          </div>
        )}
      </div>

      {/* Create Project Modal */}
      {showCreateModal && (
        <ProjectForm
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={handleProjectCreated}
        />
      )}
    </div>
  );
};

export default ProjectsPage;
