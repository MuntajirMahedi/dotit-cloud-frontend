import React, { useMemo } from 'react';
import { Project, Task } from '@/types/api.types';
import { StatusBadge } from '@/components/common';
import { format, isPast } from 'date-fns';
import { 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  ListTodo 
} from 'lucide-react';

// ============ Progress Ring Component ============

interface ProgressRingProps {
  progress: number;
  size?: number;
  strokeWidth?: number;
}

const ProgressRing: React.FC<ProgressRingProps> = ({
  progress,
  size = 140, // Increased size for better visibility
  strokeWidth = 10,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;

  const getProgressColor = () => {
    if (progress >= 75) return 'var(--color-success)';
    if (progress >= 50) return 'var(--color-primary)';
    if (progress >= 25) return 'var(--color-warning)';
    return 'var(--color-danger)';
  };

  return (
    <div className="progress-ring-large" style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} aria-label={`Progress: ${progress}%`}>
        {/* Track circle */}
        <circle
          stroke="var(--theme-glass-border)"
          strokeWidth={strokeWidth}
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        {/* Progress circle */}
        <circle
          stroke={getProgressColor()}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
          style={{
            strokeDasharray: circumference,
            strokeDashoffset: offset,
            transform: 'rotate(-90deg)',
            transformOrigin: '50% 50%',
            transition: 'stroke-dashoffset 0.8s ease-out',
            filter: 'drop-shadow(0 0 4px currentColor)', // Glow effect
          }}
        />
      </svg>
      <div className="progress-ring-content" style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
      }}>
        <span className="progress-value" style={{ 
          fontSize: '32px', 
          fontWeight: 700, 
          color: 'var(--theme-text-primary)' 
        }}>{progress}%</span>
        <span className="progress-label" style={{ 
          fontSize: '13px', 
          color: 'var(--theme-text-muted)',
          fontWeight: 500 
        }}>Complete</span>
      </div>
    </div>
  );
};

// ============ Overview Tab Component ============

interface OverviewTabProps {
  project: Project;
  tasks: Task[];
}

const OverviewTab: React.FC<OverviewTabProps> = ({ project, tasks }) => {
  const manager = typeof project.manager === 'string' ? null : project.manager;
  const client = typeof project.client === 'string' ? null : project.client;

  // Calculate task statistics with useMemo
  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'completed').length;
    const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
    const todo = tasks.filter((t) => t.status === 'todo').length;
    const review = tasks.filter((t) => t.status === 'review').length;
    
    // Calculate overdue (only for non-completed tasks)
    const overdue = tasks.filter(t => 
      t.status !== 'completed' && 
      t.dueDate && 
      isPast(new Date(t.dueDate))
    ).length;

    return { total, completed, inProgress, todo, review, overdue };
  }, [tasks]);

  return (
    <div className="project-overview">
      
      {/* Top Stats Grid */}
      <div className="overview-stats-grid">
        <div className="stat-card-glass">
          <div className="stat-card-icon blue">
            <ListTodo size={20} />
          </div>
          <span className="stat-card-label">Total Tasks</span>
          <span className="stat-card-value">{stats.total}</span>
        </div>

        <div className="stat-card-glass">
          <div className="stat-card-icon green">
            <CheckCircle2 size={20} />
          </div>
          <span className="stat-card-label">Completed</span>
          <span className="stat-card-value">{stats.completed}</span>
        </div>

        <div className="stat-card-glass">
          <div className="stat-card-icon amber">
            <Clock size={20} />
          </div>
          <span className="stat-card-label">Pending</span>
          <span className="stat-card-value">{stats.todo + stats.inProgress + stats.review}</span>
        </div>

        <div className="stat-card-glass">
          <div className="stat-card-icon red">
            <AlertCircle size={20} />
          </div>
          <span className="stat-card-label">Overdue</span>
          <span className="stat-card-value">{stats.overdue}</span>
        </div>
      </div>

      <div className="overview-grid">
        {/* Progress Section */}
        <div className="overview-card progress-card">
          <h3 className="card-title">Project Progress</h3>
          <div className="progress-section">
            <ProgressRing progress={project.progress} />
            <div className="progress-stats">
              <div className="stat-item">
                <span className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.completed}</span>
                <span className="stat-label">Done</span>
              </div>
              <div className="stat-item">
                <span className="stat-value" style={{ color: 'var(--color-primary)' }}>{stats.inProgress}</span>
                <span className="stat-label">Active</span>
              </div>
              <div className="stat-item">
                <span className="stat-value" style={{ color: 'var(--theme-text-primary)' }}>{stats.todo}</span>
                <span className="stat-label">To Do</span>
              </div>
              <div className="stat-item">
                <span className="stat-value" style={{ color: 'var(--color-warning)' }}>{stats.review}</span>
                <span className="stat-label">Review</span>
              </div>
            </div>
          </div>
        </div>

        {/* Details Section */}
        <div className="overview-card details-card">
          <h3 className="card-title">Project Details</h3>
          <div className="details-list">
            <div className="detail-item">
              <span className="detail-label">Status</span>
              <StatusBadge status={project.status} type="project" />
            </div>
            <div className="detail-item">
              <span className="detail-label">Manager</span>
              <span className="detail-value">{manager?.name || 'Not assigned'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Client</span>
              <span className="detail-value">{client?.name || 'No client'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Start Date</span>
              <span className="detail-value">
                {project.startDate
                  ? format(new Date(project.startDate), 'MMM d, yyyy')
                  : 'Not set'}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">End Date</span>
              <span className="detail-value">
                {project.endDate
                  ? format(new Date(project.endDate), 'MMM d, yyyy')
                  : 'Not set'}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Team Size</span>
              <span className="detail-value">{project.members.length} members</span>
            </div>
          </div>
        </div>

        {/* Description Section */}
        {project.description && (
          <div className="overview-card description-card">
            <h3 className="card-title">Description</h3>
            <p className="project-description">{project.description}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default OverviewTab;
