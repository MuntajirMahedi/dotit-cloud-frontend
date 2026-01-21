/**
 * ReportsPage
 *
 * Main reports hub page displaying:
 * - Summary cards for quick stats
 * - Navigation to specific report pages
 *
 * @validates Requirements 14.1
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Users,
  FolderKanban,
  TrendingUp,
  FileText,
  Clock,
  CheckCircle,
  AlertTriangle,
  ChevronRight,
} from 'lucide-react';
import { StatsCard } from '@/components/dashboard';
import { Breadcrumb } from '@/components/common';
import { usePermission } from '@/contexts/PermissionContext';
import { reportApi, type DashboardStats } from '@/api/report.api';

// ============ Types ============

interface ReportCard {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  path: string;
  permission: string;
  color: 'primary' | 'success' | 'warning' | 'danger' | 'info';
}

// ============ Report Cards Configuration ============

const REPORT_CARDS: ReportCard[] = [
  {
    id: 'task-status',
    title: 'Task Status Report',
    description: 'View task distribution by status with date range filtering',
    icon: BarChart3,
    path: '/reports/tasks',
    permission: 'report.task',
    color: 'info',
  },
  {
    id: 'user-performance',
    title: 'User Performance',
    description: 'Track team member productivity and task completion metrics',
    icon: Users,
    path: '/reports/users',
    permission: 'report.user',
    color: 'success',
  },
  {
    id: 'project-progress',
    title: 'Project Progress',
    description: 'Monitor project completion rates and milestones',
    icon: FolderKanban,
    path: '/reports/projects',
    permission: 'report.project',
    color: 'primary',
  },
  {
    id: 'analytics',
    title: 'Analytics Dashboard',
    description: 'Interactive charts and detailed analytics insights',
    icon: TrendingUp,
    path: '/analytics',
    permission: 'analytics.view',
    color: 'warning',
  },
];

// ============ ReportsPage Component ============

export const ReportsPage: React.FC = () => {
  const navigate = useNavigate();
  const { hasPermission } = usePermission();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  /**
   * Fetch dashboard statistics for summary cards
   */
  const fetchStats = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await reportApi.getDashboard();
      setStats(response.data.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  /**
   * Filter report cards based on user permissions
   */
  const visibleReportCards = REPORT_CARDS.filter((card) =>
    hasPermission(card.permission)
  );

  /**
   * Handle navigation to specific report
   */
  const handleNavigate = (path: string) => {
    navigate(path);
  };

  return (
    <div className="reports-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Reports' }
      ]} />

      {/* Page Header */}
      <div className="reports-header">
        <h1 className="reports-title">Reports</h1>
        <p className="reports-subtitle">
          View detailed reports and analytics for your workspace
        </p>
      </div>

      {/* Summary Stats */}
      <div className="reports-summary">
        <h2 className="reports-section-title">Quick Overview</h2>
        <div className="reports-stats-grid">
          <StatsCard
            icon={FolderKanban}
            value={stats?.totalProjects ?? 0}
            label="Total Projects"
            variant="primary"
            isLoading={isLoading}
          />
          <StatsCard
            icon={CheckCircle}
            value={stats?.totalTasks ?? 0}
            label="Total Tasks"
            variant="success"
            isLoading={isLoading}
          />
          <StatsCard
            icon={Clock}
            value={stats?.pendingApprovals ?? 0}
            label="Pending Approvals"
            variant="warning"
            isLoading={isLoading}
          />
          <StatsCard
            icon={AlertTriangle}
            value={stats?.overdueTasks ?? 0}
            label="Overdue Tasks"
            variant="danger"
            isLoading={isLoading}
          />
        </div>
      </div>

      {/* Report Navigation Cards */}
      <div className="reports-navigation">
        <h2 className="reports-section-title">Available Reports</h2>
        {visibleReportCards.length === 0 ? (
          <div className="reports-empty">
            <FileText size={48} className="reports-empty-icon" />
            <p>You don't have permission to view any reports.</p>
          </div>
        ) : (
          <div className="reports-cards-grid">
            {visibleReportCards.map((card) => (
              <ReportNavigationCard
                key={card.id}
                card={card}
                onClick={() => handleNavigate(card.path)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ============ Report Navigation Card Component ============

interface ReportNavigationCardProps {
  card: ReportCard;
  onClick: () => void;
}

const ReportNavigationCard: React.FC<ReportNavigationCardProps> = ({
  card,
  onClick,
}) => {
  const Icon = card.icon;

  return (
    <div
      className={`report-nav-card report-nav-card-${card.color}`}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Navigate to ${card.title}`}
    >
      <div className={`report-nav-card-icon report-nav-card-icon-${card.color}`}>
        <Icon size={24} aria-hidden="true" />
      </div>
      <div className="report-nav-card-content">
        <h3 className="report-nav-card-title">{card.title}</h3>
        <p className="report-nav-card-description">{card.description}</p>
      </div>
      <div className="report-nav-card-arrow">
        <ChevronRight size={20} aria-hidden="true" />
      </div>
    </div>
  );
};

export default ReportsPage;
