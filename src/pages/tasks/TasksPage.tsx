/**
 * TasksPage
 *
 * Main tasks listing page with:
 * - Kanban board view (default)
 * - Table/list view option
 * - Filters (status, assignee, project)
 *
 * @validates Requirements 6.1, 6.2
 */

import React, { useState, useEffect, useCallback, useMemo, Suspense, lazy } from 'react';
import { useSearchParams, useParams, useNavigate } from 'react-router-dom';
import {
  Plus,
  LayoutGrid,
  List,
  Calendar,
  Search,
  Filter,
  X,
} from 'lucide-react';
import {
  Button,
  DataTable,
  StatusBadge,
  PriorityBadge,
  useToast,
  PermissionButton,
  Breadcrumb,
} from '@/components/common';
import { SkeletonCard } from '@/components/common/Skeleton';
import { taskApi, type TaskFilters } from '@/api/task.api';
import { projectApi } from '@/api/project.api';
import { userApi } from '@/api/user.api';
import type { Task, TaskStatus, Project, User } from '@/types/api.types';
import type { TableColumn, SortDirection } from '@/components/common/DataTable';
import { format } from 'date-fns';

// ============ Lazy Loaded Components ============
const KanbanBoard = lazy(() => import('@/components/task/KanbanBoard'));
const TaskCalendar = lazy(() => import('@/components/task/TaskCalendar'));
const TaskForm = lazy(() => import('@/components/task/TaskForm'));
const TaskDetailPanel = lazy(() => import('@/components/task/TaskDetailPanel'));

// ============ Types ============

type ViewMode = 'kanban' | 'table' | 'calendar';

interface FilterState {
  status: TaskStatus | '';
  assignee: string;
  project: string;
  priority: string;
  search: string;
}

interface PaginationState {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ============ Constants ============

const STATUS_OPTIONS: { value: TaskStatus | ''; label: string }[] = [
  { value: '', label: 'All Statuses' },
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'review', label: 'In Review' },
  { value: 'completed', label: 'Completed' },
];

const PRIORITY_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'All Priorities' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const DEFAULT_FILTERS: FilterState = {
  status: '',
  assignee: '',
  project: '',
  priority: '',
  search: '',
};

// ============ Component ============

export const TasksPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  // View state
  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [showFilters, setShowFilters] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createDefaultStatus, setCreateDefaultStatus] = useState<TaskStatus>('todo');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  // Data state
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter state
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState('');

  // Pagination state (for table view)
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0,
  });

  // Sorting state (for table view)
  const [sortBy, setSortBy] = useState<string>('createdAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  /**
   * Sync URL param to state
   */
  useEffect(() => {
    if (taskId) {
      setSelectedTaskId(taskId);
    } else {
      setSelectedTaskId(null);
    }
  }, [taskId]);
  
  /**
   * Build API filters from state
   */
  const buildApiFilters = useCallback((): TaskFilters => {
    const apiFilters: TaskFilters = {
      page: pagination.page,
      limit: pagination.limit,
      sortBy,
      sortOrder: sortDirection,
    };

    if (filters.status) apiFilters.status = filters.status;
    if (filters.assignee) apiFilters.assignedTo = filters.assignee;
    if (filters.project) apiFilters.project = filters.project;
    if (filters.priority) apiFilters.priority = filters.priority as any;
    if (filters.search) apiFilters.search = filters.search;

    return apiFilters;
  }, [filters, pagination.page, pagination.limit, sortBy, sortDirection]);

  /**
   * Fetch tasks from API
   */
  const fetchTasks = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await taskApi.getTasks(buildApiFilters());

      if (response.data.success) {
        setTasks(response.data.data || []);
        if (response.data.pagination) {
          setPagination((prev) => ({
            ...prev,
            total: response.data.pagination.total,
            totalPages: response.data.pagination.totalPages,
          }));
        }
      }
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setIsLoading(false);
    }
  }, [buildApiFilters]);

  /**
   * Fetch projects and users for filters
   */
  const fetchFilterData = useCallback(async () => {
    try {
      const [projectsRes, usersRes] = await Promise.all([
        projectApi.getProjects({ limit: 100 }),
        userApi.getUsers({ isActive: true, limit: 100 }),
      ]);

      if (projectsRes.data.success) {
        setProjects(projectsRes.data.data);
      }
      if (usersRes.data.success) {
        setUsers(usersRes.data.data);
      }
    } catch (error) {
      console.error('Error fetching filter data:', error);
    }
  }, []);

  /**
   * Initialize from URL params
   */
  useEffect(() => {
    const status = searchParams.get('status') as TaskStatus | null;
    const assignee = searchParams.get('assignee');
    const project = searchParams.get('project');
    const priority = searchParams.get('priority');
    const search = searchParams.get('search');

    setFilters((prev) => ({
      ...prev,
      status: status || '',
      assignee: assignee || '',
      project: project || '',
      priority: priority || '',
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
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    fetchFilterData();
  }, [fetchFilterData]);

  /**
   * Handle search submit
   */
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput }));
    setPagination((prev) => ({ ...prev, page: 1 }));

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
   * Handle task click - open detail panel
   */
  const handleTaskClick = (task: Task) => {
    navigate(`/tasks/${task._id}`);
  };

  /**
   * Handle add task from Kanban column
   */
  const handleAddTask = (status: TaskStatus) => {
    setCreateDefaultStatus(status);
    setShowCreateModal(true);
  };

  /**
   * Handle task move (drag-drop) with optimistic update
   * @validates Requirements 6.3, 6.4
   */
  const handleTaskMove = async (taskId: string, newStatus: TaskStatus) => {
    // Store previous state for rollback
    const previousTasks = [...tasks];

    // Optimistic update
    setTasks((prev) =>
      prev.map((task) =>
        task._id === taskId ? { ...task, status: newStatus } : task
      )
    );

    try {
      const response = await taskApi.updateStatus(taskId, newStatus);

      if (response.data.success) {
        // Update with server response
        setTasks((prev) =>
          prev.map((task) =>
            task._id === taskId ? response.data.data : task
          )
        );
        toast.success('Task moved successfully');
      }
    } catch (error) {
      // Rollback on failure
      setTasks(previousTasks);
      toast.error('Failed to move task. Changes have been reverted.');
      console.error('Error moving task:', error);
    }
  };

  /**
   * Handle task created
   */
  const handleTaskCreated = () => {
    setShowCreateModal(false);
    // Force refetch to ensure consistent state from server and correct ordering/filtering
    fetchTasks();
  };

  /**
   * Handle task updated
   */
  const handleTaskUpdated = (updatedTask: Task) => {
    setTasks((prev) =>
      prev.map((task) => (task._id === updatedTask._id ? updatedTask : task))
    );
  };

  /**
   * Handle task deleted
   */
  const handleTaskDeleted = (taskId: string) => {
    setTasks((prev) => prev.filter((task) => task._id !== taskId));
    setPagination((prev) => ({ ...prev, total: prev.total - 1 }));
    setSelectedTaskId(null);
  };

  /**
   * Check if any filters are active
   */
  const hasActiveFilters = useMemo(() => {
    return (
      filters.status !== '' ||
      filters.assignee !== '' ||
      filters.project !== '' ||
      filters.priority !== '' ||
      filters.search !== ''
    );
  }, [filters]);

  /**
   * Get user name helper
   */
  const getUserName = (user?: string | User | null): string => {
    if (!user) return 'Unassigned';
    if (typeof user === 'string') {
      const found = users.find((u) => u._id === user);
      return found?.name || 'Unknown';
    }
    // Check if user is an object with a name property
    if (typeof user === 'object' && user && 'name' in user) {
        return user.name;
    }
    return 'Unknown';
  };

  /**
   * Get project name helper
   */
  const getProjectName = (project?: string | Project | null): string => {
    if (!project) return 'Unknown Project';
    if (typeof project === 'string') {
      const found = projects.find((p) => p._id === project);
      return found?.name || 'Unknown';
    }
     // Check if project is an object with a name property
    if (typeof project === 'object' && project && 'name' in project) {
        return project.name;
    }
    return 'Unknown Project';
  };

  /**
   * Table columns configuration
   */
  const columns: TableColumn<Task>[] = useMemo(
    () => [
      {
        key: 'title',
        header: 'Task',
        sortable: true,
        render: (task) => (
          <div className="task-name-cell">
            <span className="task-name">{task.title}</span>
            {task.description && (
              <span className="task-description-preview">
                {task.description.substring(0, 50)}
                {task.description.length > 50 ? '...' : ''}
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'project',
        header: 'Project',
        sortable: true,
        render: (task) => getProjectName(task.project),
        mobileHidden: true,
      },
      {
        key: 'status',
        header: 'Status',
        sortable: true,
        width: '120px',
        render: (task) => <StatusBadge status={task.status} type="task" />,
      },
      {
        key: 'priority',
        header: 'Priority',
        sortable: true,
        width: '100px',
        render: (task) => <PriorityBadge priority={task.priority} size="sm" />,
      },
      {
        key: 'assignedTo',
        header: 'Assignee',
        sortable: true,
        render: (task) => getUserName(task.assignedTo),
        mobileHidden: true,
      },
      {
        key: 'dueDate',
        header: 'Due Date',
        sortable: true,
        width: '120px',
        render: (task) => {
          if (!task.dueDate) return <span className="text-muted">No due date</span>;
          const isOverdue = new Date(task.dueDate) < new Date() && task.status !== 'completed';
          return (
            <span className={isOverdue ? 'text-danger' : ''}>
              {format(new Date(task.dueDate), 'MMM d, yyyy')}
            </span>
          );
        },
        mobileHidden: true,
      },
    ],
    [projects, users]
  );

  return (
    <div className="tasks-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Tasks' }
      ]} />

      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">
            Manage and track all your tasks across projects.
          </p>
        </div>
        <PermissionButton
          permission="task.create"
          onClick={() => {
            setCreateDefaultStatus('todo');
            setShowCreateModal(true);
          }}
          leftIcon={<Plus size={18} />}
        >
          New Task
        </PermissionButton>
      </div>

      {/* Toolbar */}
      <div className="tasks-toolbar">
        {/* Search */}
        <form onSubmit={handleSearch} className="search-form">
          <div className="search-input-wrapper">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="search-input"
              aria-label="Search tasks"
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

          <div className="view-toggle" role="group" aria-label="View mode:">
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'kanban' ? 'active' : ''}`}
              onClick={() => setViewMode('kanban')}
              aria-pressed={viewMode === 'kanban'}
              aria-label="Kanban view"
            >
              <LayoutGrid size={18} />
            </button>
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
              className={`view-toggle-btn ${viewMode === 'calendar' ? 'active' : ''}`}
              onClick={() => setViewMode('calendar')}
              aria-pressed={viewMode === 'calendar'}
              aria-label="Calendar view"
            >
              <Calendar size={18} />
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

            {/* Project Filter */}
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

            {/* Priority Filter */}
            <div className="filter-group">
              <label htmlFor="priority-filter" className="filter-label">
                Priority
              </label>
              <select
                id="priority-filter"
                value={filters.priority}
                onChange={(e) => handleFilterChange('priority', e.target.value)}
                className="filter-select"
              >
                {PRIORITY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Assignee Filter */}
            <div className="filter-group">
              <label htmlFor="assignee-filter" className="filter-label">
                Assignee
              </label>
              <select
                id="assignee-filter"
                value={filters.assignee}
                onChange={(e) => handleFilterChange('assignee', e.target.value)}
                className="filter-select"
              >
                <option value="">All Assignees</option>
                {users.map((user) => (
                  <option key={user._id} value={user._id}>
                    {user.name}
                  </option>
                ))}
              </select>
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
      <Suspense fallback={
        <div style={{ padding: '20px', display: 'flex', gap: '24px' }}>
          {[1, 2, 3].map(i => <SkeletonCard key={i} />)}
        </div>
      }>
        <div className="tasks-content">
          {viewMode === 'kanban' ? (
            <KanbanBoard
              tasks={tasks}
              onTaskClick={handleTaskClick}
              onTaskMove={handleTaskMove}
              onAddTask={handleAddTask}
              isLoading={isLoading}
            />
          ) : viewMode === 'calendar' ? (
            <TaskCalendar
              tasks={tasks}
              onTaskClick={handleTaskClick}
              isLoading={isLoading}
            />
          ) : (
            <DataTable
              data={tasks}
              columns={columns}
              isLoading={isLoading}
              keyExtractor={(task: Task) => task._id}
              onRowClick={handleTaskClick}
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
                <div className="empty-state-glassy">
                  <div className="empty-icon">
                    <Search size={32} />
                  </div>
                  <h3>No tasks found</h3>
                  <p>
                    {hasActiveFilters
                      ? "We couldn't find any tasks matching your current filters. Try adjusting your search or filters."
                      : "Get started by creating your first task."}
                  </p>
                  <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                    {hasActiveFilters ? (
                      <Button
                        variant="outline"
                        onClick={handleClearFilters}
                      >
                       Clear Filters
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        onClick={() => setShowCreateModal(true)}
                      >
                        Create Your First Task
                      </Button>
                    )}
                  </div>
                </div>
              }
            />
          )}
        </div>
      </Suspense>

      {/* Create Task Modal */}
      <Suspense fallback={null}>
        {showCreateModal && (
          <TaskForm
            isOpen={showCreateModal}
            onClose={() => setShowCreateModal(false)}
            onSuccess={handleTaskCreated}
            defaultStatus={createDefaultStatus}
          />
        )}
      </Suspense>

      {/* Task Detail Panel */}
      <Suspense fallback={null}>
        <TaskDetailPanel
          taskId={selectedTaskId}
          isOpen={!!selectedTaskId}
          onClose={() => {
            setSelectedTaskId(null);
            navigate('/tasks');
          }}
          onUpdate={handleTaskUpdated}
          onDelete={handleTaskDeleted}
        />
      </Suspense>
    </div>
  );
};

export default TasksPage;
