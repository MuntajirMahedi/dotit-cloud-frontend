/**
 * ClientDashboardPage
 *
 * Client-specific dashboard showing:
 * - Projects assigned to the client
 * - Recent tasks from those projects
 * - Pending invoices count
 * - Ability to provide feedback
 *
 * @validates Requirements 18.1, 18.2
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  CheckSquare,
  FileText,
  Clock,
  ChevronRight,
  MessageSquare,
} from 'lucide-react';
import {
  Button,
  EmptyState,
  Skeleton,
  useToast,
  Breadcrumb,
} from '@/components/common';
import { ClientFeedbackForm } from '@/components/client';
import { clientApi, type ClientDashboard } from '@/api/client.api';
import type { Project, Task } from '@/types/api.types';
import { format, formatDistanceToNow } from 'date-fns';

// ============ Component ============

export const ClientDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  // Data state
  const [dashboardData, setDashboardData] = useState<ClientDashboard | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);

  // Feedback modal state
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  /**
   * Fetch dashboard data
   */
  const fetchDashboard = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await clientApi.getDashboard();

      if (response.data.success) {
        setDashboardData(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching client dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Fetch data on mount
   */
  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  /**
   * Handle project click
   */
  const handleProjectClick = (project: Project) => {
    navigate(`/client/projects/${project._id}`);
  };

  /**
   * Handle feedback click
   */
  const handleFeedbackClick = (project: Project) => {
    setSelectedProject(project);
    setShowFeedbackModal(true);
  };

  /**
   * Handle feedback success
   */
  const handleFeedbackSuccess = () => {
    setShowFeedbackModal(false);
    setSelectedProject(null);
    toast.success('Thank you for your feedback!');
  };

  /**
   * Get status color class
   */
  const getStatusClass = (status: string): string => {
    const classes: Record<string, string> = {
      open: 'status-open',
      in_progress: 'status-in-progress',
      completed: 'status-completed',
      on_hold: 'status-on-hold',
      todo: 'status-todo',
      review: 'status-review',
    };
    return classes[status] || 'status-default';
  };

  /**
   * Get status label
   */
  const getStatusLabel = (status: string): string => {
    const labels: Record<string, string> = {
      open: 'Open',
      in_progress: 'In Progress',
      completed: 'Completed',
      on_hold: 'On Hold',
      todo: 'To Do',
      review: 'In Review',
    };
    return labels[status] || status;
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="client-dashboard-page">
        <div className="client-dashboard-header">
          <Skeleton height={40} width={300} />
          <div style={{ marginTop: 8 }}>
            <Skeleton height={20} width={200} />
          </div>
        </div>
        <div className="client-stats-grid">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} height={100} />
          ))}
        </div>
        <div className="client-content-grid">
          <Skeleton height={300} />
          <Skeleton height={300} />
        </div>
      </div>
    );
  }

  // No data state
  if (!dashboardData) {
    return (
      <div className="client-dashboard-page">
        <EmptyState
          icon={FolderKanban}
          title="No projects assigned"
          description="You don't have any projects assigned to you yet. Please contact your project manager."
        />
      </div>
    );
  }

  const { projects, recentTasks, pendingInvoices } = dashboardData;

  return (
    <div className="client-dashboard-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Client Dashboard' }
      ]} />

      {/* Header */}
      <div className="client-dashboard-header">
        <h1 className="page-title">Welcome Back</h1>
        <p className="page-subtitle">
          Here's an overview of your projects and recent activity.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="client-stats-grid">
        <div className="client-stat-card">
          <div className="stat-icon projects">
            <FolderKanban size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{projects.length}</span>
            <span className="stat-label">Active Projects</span>
          </div>
        </div>

        <div className="client-stat-card">
          <div className="stat-icon tasks">
            <CheckSquare size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{recentTasks.length}</span>
            <span className="stat-label">Recent Tasks</span>
          </div>
        </div>

        <div className="client-stat-card">
          <div className="stat-icon invoices">
            <FileText size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{pendingInvoices}</span>
            <span className="stat-label">Pending Invoices</span>
          </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="client-content-grid">
        {/* Projects Section */}
        <div className="client-section">
          <div className="section-header">
            <h2 className="section-title">Your Projects</h2>
          </div>
          <div className="section-content">
            {projects.length === 0 ? (
              <div className="empty-section">
                <FolderKanban size={32} className="empty-icon" />
                <p>No projects assigned yet.</p>
              </div>
            ) : (
              <div className="client-projects-list">
                {projects.map((project) => (
                  <div key={project._id} className="client-project-card">
                    <div
                      className="project-main"
                      onClick={() => handleProjectClick(project)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleProjectClick(project);
                      }}
                    >
                      <div className="project-info">
                        <h3 className="project-name">{project.name}</h3>
                        {project.description && (
                          <p className="project-description">
                            {project.description}
                          </p>
                        )}
                        <div className="project-meta">
                          <span
                            className={`project-status ${getStatusClass(project.status)}`}
                          >
                            {getStatusLabel(project.status)}
                          </span>
                          {project.endDate && (
                            <span className="project-deadline">
                              <Clock size={14} />
                              Due {format(new Date(project.endDate), 'MMM d, yyyy')}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="project-progress">
                        <div className="progress-ring">
                          <svg viewBox="0 0 36 36">
                            <path
                              className="progress-bg"
                              d="M18 2.0845
                                a 15.9155 15.9155 0 0 1 0 31.831
                                a 15.9155 15.9155 0 0 1 0 -31.831"
                            />
                            <path
                              className="progress-fill"
                              strokeDasharray={`${project.progress}, 100`}
                              d="M18 2.0845
                                a 15.9155 15.9155 0 0 1 0 31.831
                                a 15.9155 15.9155 0 0 1 0 -31.831"
                            />
                          </svg>
                          <span className="progress-text">
                            {project.progress}%
                          </span>
                        </div>
                      </div>
                      <ChevronRight size={20} className="project-arrow" />
                    </div>
                    <div className="project-actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleFeedbackClick(project)}
                        leftIcon={<MessageSquare size={16} />}
                      >
                        Give Feedback
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Tasks Section */}
        <div className="client-section">
          <div className="section-header">
            <h2 className="section-title">Recent Tasks</h2>
          </div>
          <div className="section-content">
            {recentTasks.length === 0 ? (
              <div className="empty-section">
                <CheckSquare size={32} className="empty-icon" />
                <p>No recent tasks.</p>
              </div>
            ) : (
              <div className="client-tasks-list">
                {recentTasks.map((task: Task) => (
                  <div key={task._id} className="client-task-item">
                    <div className="task-info">
                      <h4 className="task-title">{task.title}</h4>
                      <div className="task-meta">
                        <span
                          className={`task-status ${getStatusClass(task.status)}`}
                        >
                          {getStatusLabel(task.status)}
                        </span>
                        <span className="task-project">
                          {typeof task.project === 'string'
                            ? task.project
                            : task.project.name}
                        </span>
                      </div>
                    </div>
                    <div className="task-time">
                      {formatDistanceToNow(new Date(task.updatedAt), {
                        addSuffix: true,
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Feedback Modal */}
      <ClientFeedbackForm
        isOpen={showFeedbackModal}
        onClose={() => {
          setShowFeedbackModal(false);
          setSelectedProject(null);
        }}
        onSuccess={handleFeedbackSuccess}
        project={selectedProject}
      />
    </div>
  );
};

export default ClientDashboardPage;
