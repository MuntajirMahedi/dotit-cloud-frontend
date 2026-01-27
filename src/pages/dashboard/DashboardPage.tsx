/**
 * DashboardPage
 *
 * Main dashboard page displaying:
 * - KPI cards grid layout
 * - Charts section (weekly tasks, status distribution, team contribution)
 * - Recent activity feed
 *
 * @validates Requirements 4.1-4.7
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  Users,
  CheckSquare,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { Breadcrumb } from '@/components/common';
import { Can } from '@/components/guards';
import {
  StatsCard,
  WeeklyTaskChart,
  TaskStatusChart,
  TeamContributionChart,
  RecentActivity,
} from '@/components/dashboard';
import { reportApi, type DashboardStats, type TaskStatusReport } from '@/api/report.api';
import { analyticsApi, type TaskAnalytics, type TeamAnalytics } from '@/api/analytics.api';
import type { ActivityLog } from '@/types/api.types';

// ============ Types ============

interface DashboardData {
  stats: DashboardStats | null;
  taskStatus: TaskStatusReport | null;
  taskAnalytics: TaskAnalytics | null;
  teamAnalytics: TeamAnalytics | null;
  activities: ActivityLog[];
}

interface LoadingState {
  stats: boolean;
  charts: boolean;
  activity: boolean;
}

// ============ Dashboard Page Component ============

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();

  const [data, setData] = useState<DashboardData>({
    stats: null,
    taskStatus: null,
    taskAnalytics: null,
    teamAnalytics: null,
    activities: [],
  });

  const [loading, setLoading] = useState<LoadingState>({
    stats: true,
    charts: true,
    activity: true,
  });

  /**
   * Fetch dashboard statistics
   */
  const fetchStats = useCallback(async () => {
    try {
      setLoading((prev) => ({ ...prev, stats: true }));
      const response = await reportApi.getDashboard();
      if (response.data.data) {
        setData((prev) => ({ ...prev, stats: response.data.data }));
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading((prev) => ({ ...prev, stats: false }));
    }
  }, []);

  /**
   * Fetch chart data (task analytics and team analytics)
   */
  const fetchChartData = useCallback(async () => {
    try {
      setLoading((prev) => ({ ...prev, charts: true }));

      // Use allSettled to allow partial success (e.g. if user has permission for one but not others)
      const results = await Promise.allSettled([
        reportApi.getTaskStatus(),
        analyticsApi.getTaskAnalytics(),
        analyticsApi.getTeamAnalytics(),
      ]);

      const [taskStatusRes, taskAnalyticsRes, teamAnalyticsRes] = results;

      setData((prev) => ({
        ...prev,
        taskStatus: taskStatusRes.status === 'fulfilled' ? taskStatusRes.value.data.data : null,
        taskAnalytics: taskAnalyticsRes.status === 'fulfilled' ? taskAnalyticsRes.value.data.data : null,
        teamAnalytics: teamAnalyticsRes.status === 'fulfilled' ? teamAnalyticsRes.value.data.data : null,
      }));

      // Log errors for debugging if needed
      if (taskStatusRes.status === 'rejected') console.error('Task Status API failed:', taskStatusRes.reason);
      if (taskAnalyticsRes.status === 'rejected') console.error('Task Analytics API failed:', taskAnalyticsRes.reason);
      if (teamAnalyticsRes.status === 'rejected') console.error('Team Analytics API failed:', teamAnalyticsRes.reason);

    } catch (error) {
      console.error('Error fetching chart data:', error);
    } finally {
      setLoading((prev) => ({ ...prev, charts: false }));
    }
  }, []);

  /**
   * Fetch recent activity
   */
  const fetchActivity = useCallback(async () => {
    try {
      setLoading((prev) => ({ ...prev, activity: true }));
      const response = await reportApi.getActivity({ limit: 10 });
      if (response.data.data) {
        setData((prev) => ({ ...prev, activities: response.data.data }));
      }
    } catch (error) {
      console.error('Error fetching activity:', error);
    } finally {
      setLoading((prev) => ({ ...prev, activity: false }));
    }
  }, []);

  /**
   * Initial data fetch
   */
  useEffect(() => {
    fetchStats();
    fetchChartData();
    fetchActivity();
  }, [fetchStats, fetchChartData, fetchActivity]);


  /**
   * Prepare task status data for pie chart
   */
  const getTaskStatusChartData = () => {
    if (!data.taskStatus) return [];
    return [
      { status: 'todo', count: data.taskStatus.todo },
      { status: 'in_progress', count: data.taskStatus.in_progress },
      { status: 'review', count: data.taskStatus.review },
      { status: 'completed', count: data.taskStatus.completed },
    ];
  };

  /**
   * Prepare weekly task data for bar chart
   */
  const getWeeklyTaskData = () => {
    if (!data.taskAnalytics?.weekly) return [];
    return data.taskAnalytics.weekly.map((item) => ({
      week: item.week,
      created: item.created,
      completed: item.completed,
    }));
  };

  /**
   * Prepare team contribution data for horizontal bar chart
   */
  const getTeamContributionData = () => {
    if (!data.teamAnalytics?.members) return [];
    return data.teamAnalytics.members.map((member) => ({
      userId: member.userId,
      userName: member.userName,
      tasksCompleted: member.tasksCompleted,
    }));
  };

  /**
   * Navigation handlers for KPI cards
   */
  const handleNavigateToProjects = () => navigate('/projects');
  const handleNavigateToTeam = () => navigate('/team');
  const handleNavigateToTasks = () => navigate('/tasks');
  const handleNavigateToPendingApprovals = () => navigate('/tasks?status=review');
  const handleNavigateToOverdueTasks = () => navigate('/tasks?overdue=true');
  const handleNavigateToActivity = () => navigate('/activity');

  return (
    <div className="dashboard-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Dashboard' }
      ]} />

      {/* Page Header */}
      <div className="dashboard-header">
        <h1 className="dashboard-title">Dashboard</h1>
        <p className="dashboard-subtitle">
          Welcome back! Here's an overview of your workspace.
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div className="dashboard-stats">
        <Can permission="project.view">
          <StatsCard
            icon={FolderKanban}
            value={data.stats?.totalProjects ?? 0}
            label="Total Projects"
            variant="primary"
            isLoading={loading.stats}
            onClick={handleNavigateToProjects}
          />
        </Can>
        <Can permission="user.view">
          <StatsCard
            icon={Users}
            value={data.stats?.activeEmployees ?? 0}
            label="Active Employees"
            variant="info"
            isLoading={loading.stats}
            onClick={handleNavigateToTeam}
          />
        </Can>
        <Can permission="task.view">
          <StatsCard
            icon={CheckSquare}
            value={data.stats?.totalTasks ?? 0}
            label="Total Tasks"
            variant="success"
            isLoading={loading.stats}
            onClick={handleNavigateToTasks}
          />
        </Can>
        <Can permission="task.view">
          <StatsCard
            icon={Clock}
            value={data.stats?.pendingApprovals ?? 0}
            label="Pending Approvals"
            variant="warning"
            isLoading={loading.stats}
            onClick={handleNavigateToPendingApprovals}
          />
        </Can>
        <Can permission="task.view">
          <StatsCard
            icon={AlertTriangle}
            value={data.stats?.overdueTasks ?? 0}
            label="Overdue Tasks"
            variant="danger"
            isLoading={loading.stats}
            onClick={handleNavigateToOverdueTasks}
          />
        </Can>
      </div>

      {/* Charts Section */}
      <Can permission="report.dashboard">
        <div className="dashboard-charts">
          <div className="dashboard-charts-row">
            <Can permission="analytics.view">
              <WeeklyTaskChart
                data={getWeeklyTaskData()}
                isLoading={loading.charts}
                className="dashboard-chart-wide"
              />
            </Can>
            <Can permission="report.task">
              <TaskStatusChart
                data={getTaskStatusChartData()}
                isLoading={loading.charts}
                className="dashboard-chart-narrow"
              />
            </Can>
          </div>
          <div className="dashboard-charts-row">
            <Can permission="analytics.view">
              <TeamContributionChart
                data={getTeamContributionData()}
                isLoading={loading.charts}
                className="dashboard-chart-full"
              />
            </Can>
          </div>
        </div>
      </Can>

      {/* Recent Activity Section */}
      <Can permission="workspace.view">
        <div className="dashboard-activity">
          <RecentActivity
            activities={data.activities}
            isLoading={loading.activity}
            maxItems={10}
            showViewAll
            onViewAll={handleNavigateToActivity}
          />
        </div>
      </Can>
    </div>
  );
};

export default DashboardPage;
