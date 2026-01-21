import React, { memo, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckSquare, Search, Filter, X } from 'lucide-react';
import { PermissionButton, StatusBadge, Button } from '@/components/common';
import { Task } from '@/types/api.types';
import { format, isPast } from 'date-fns';

interface TasksTabProps {
  tasks: Task[];
  projectId: string;
}

const TaskItem = memo(({ task, onClick }: { task: Task; onClick: (task: Task) => void }) => {
  const isOverdue = task.dueDate && isPast(new Date(task.dueDate)) && task.status !== 'completed';

  return (
    <div
      className="task-item"
      onClick={() => onClick(task)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onClick(task);
        }
      }}
    >
      <div className="task-info">
        <StatusBadge status={task.status} type="task" size="sm" />
        <span className="task-title">{task.title}</span>
      </div>
      <div className="task-meta">
        {task.assignedTo && typeof task.assignedTo !== 'string' && (
          <span className="task-assignee">{task.assignedTo.name}</span>
        )}
        {task.dueDate && (
          <span className={`task-due ${isOverdue ? 'overdue' : ''}`}>
            {format(new Date(task.dueDate), 'MMM d')}
          </span>
        )}
      </div>
    </div>
  );
});

const TasksTab: React.FC<TasksTabProps> = ({ tasks, projectId }) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);

  const handleTaskClick = (task: Task) => {
    navigate(`/tasks/${task._id}`);
  };

  const handleCreateTask = () => {
    navigate(`/tasks/new?project=${projectId}`);
  };

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch = task.title.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter ? task.status === statusFilter : true;
      return matchesSearch && matchesStatus;
    });
  }, [tasks, search, statusFilter]);

  if (tasks.length === 0) {
    return (
      <div className="empty-tab">
        <CheckSquare size={48} className="empty-icon" />
        <h3>No tasks yet</h3>
        <p>Create your first task to get started.</p>
        <PermissionButton permission="task.create" onClick={handleCreateTask}>
          Create Task
        </PermissionButton>
      </div>
    );
  }

  return (
    <div className="tasks-tab">
      {/* Toolbar */}
      <div className="tasks-toolbar">
        <div className="search-form">
          <div className="search-input-wrapper">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="search-input"
            />
            {search && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearch('')}
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        <div className="toolbar-actions">
           <Button
            variant={showFilters ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            leftIcon={<Filter size={16} />}
          >
            Filters
          </Button>
          <PermissionButton
            permission="task.create"
            size="sm"
            onClick={handleCreateTask}
          >
            Add Task
          </PermissionButton>
        </div>
      </div>

       {/* Filters Panel */}
       {showFilters && (
        <div className="filters-panel">
          <div className="filters-grid">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="filter-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Task List */}
      <div className="tasks-list">
        {filteredTasks.length > 0 ? (
          filteredTasks.map((task) => (
            <TaskItem key={task._id} task={task} onClick={handleTaskClick} />
          ))
        ) : (
             <div className="empty-tab" style={{ background: 'transparent', border: 'none', padding: '32px' }}>
                <p>No tasks found matching your filters.</p>
             </div>
        )}
      </div>
    </div>
  );
};

export default TasksTab;
