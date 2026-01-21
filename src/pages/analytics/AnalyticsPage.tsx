/**
 * AnalyticsPage
 *
 * Interactive analytics dashboard with:
 * - Interactive charts with tooltips
 * - Date range picker
 * - Multiple chart types (bar, line, pie)
 * - Drill-down capabilities
 * - PDF and CSV export
 *
 * @validates Requirements 14.5-14.8
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  TrendingUp,
  Calendar,
  BarChart3,
  PieChart as PieChartIcon,
  Clock,
  Users,
  Download,
  FileText,
  FileSpreadsheet,
  ChevronDown,
  Loader2,
  CheckCircle,
  ListTodo,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
  Area,
  AreaChart,
} from 'recharts';
import { Skeleton, Breadcrumb, useToast } from '@/components/common';
import {
  analyticsApi,
  type TaskAnalytics,
  type TeamAnalytics,
  type ProjectAnalytics,
  type AnalyticsFilters,
} from '@/api/analytics.api';
import { format, subDays } from 'date-fns';

// ============ Types ============

interface DateRange {
  startDate: string;
  endDate: string;
}

interface AnalyticsData {
  tasks: TaskAnalytics | null;
  team: TeamAnalytics | null;
  projects: ProjectAnalytics | null;
  time: {
    totalHours: number;
    byProject: { projectId: string; projectName: string; hours: number }[];
    byUser: { userId: string; userName: string; hours: number }[];
    trend: { date: string; hours: number }[];
  } | null;
}

// ============ Constants ============

const CHART_COLORS = {
  primary: '#4f46e5',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',
  info: '#3b82f6',
  secondary: '#64748b',
};

const STATUS_COLORS: Record<string, string> = {
  todo: '#94a3b8',
  in_progress: '#3b82f6',
  review: '#f59e0b',
  completed: '#22c55e',
};

const PRIORITY_COLORS: Record<string, string> = {
  low: '#22c55e',
  medium: '#f59e0b',
  high: '#ef4444',
};

const PIE_COLORS = ['#4f46e5', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#64748b'];

// ============ AnalyticsPage Component ============

export const AnalyticsPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  // Date range state - default to last 30 days
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
  });

  const [data, setData] = useState<AnalyticsData>({
    tasks: null,
    team: null,
    projects: null,
    time: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  
  // Export state
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  // Click outside to close export menu
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /**
   * Fetch all analytics data
   */
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const filters: AnalyticsFilters = {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      };

      const [tasksRes, teamRes, projectsRes, timeRes] = await Promise.all([
        analyticsApi.getTaskAnalytics(filters),
        analyticsApi.getTeamAnalytics(filters),
        analyticsApi.getProjectAnalytics(filters),
        analyticsApi.getTimeAnalytics(filters),
      ]);

      setData({
        tasks: tasksRes.data.data,
        team: teamRes.data.data,
        projects: projectsRes.data.data,
        time: timeRes.data.data,
      });
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setIsLoading(false);
    }
  }, [dateRange]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /**
   * Handle date range change
   */
  const handleDateChange = (field: 'startDate' | 'endDate', value: string) => {
    setDateRange((prev) => ({ ...prev, [field]: value }));
  };

  /**
   * Handle chart click for drill-down
   */
  const handleTaskStatusClick = (status: string) => {
    navigate(`/tasks?status=${status}`);
  };

  const handleUserClick = (userId: string) => {
    navigate(`/team/${userId}`);
  };

  /**
   * Prepare task status pie chart data
   */
  const getTaskStatusData = () => {
    if (!data.tasks?.byStatus) return [];
    return data.tasks.byStatus.map((item) => ({
      name: formatStatusLabel(item.status),
      value: item.count,
      status: item.status,
    }));
  };

  /**
   * Prepare task priority pie chart data
   */
  const getTaskPriorityData = () => {
    if (!data.tasks?.byPriority) return [];
    return data.tasks.byPriority.map((item) => ({
      name: item.priority.charAt(0).toUpperCase() + item.priority.slice(1),
      value: item.count,
      priority: item.priority,
    }));
  };

  /**
   * Prepare daily task trend data
   */
  const getDailyTrendData = () => {
    if (!data.tasks?.daily) return [];
    return data.tasks.daily.map((item) => ({
      date: format(new Date(item.date), 'MMM dd'),
      created: item.created,
      completed: item.completed,
    }));
  };

  /**
   * Prepare time tracking trend data
   */
  const getTimeTrendData = () => {
    if (!data.time?.trend) return [];
    return data.time.trend.map((item) => ({
      date: format(new Date(item.date), 'MMM dd'),
      hours: item.hours,
    }));
  };

  /**
   * Prepare top performers data
   */
  const getTopPerformersData = () => {
    if (!data.team?.topPerformers) return [];
    return data.team.topPerformers.slice(0, 5).map((user) => ({
      name: user.userName.split(' ')[0],
      score: user.score,
      userId: user.userId,
    }));
  };

  /**
   * Get KPI metrics
   */
  const getKPIMetrics = () => {
    const totalCreated = data.tasks?.daily?.reduce((sum, d) => sum + d.created, 0) ?? 0;
    const totalCompleted = data.tasks?.daily?.reduce((sum, d) => sum + d.completed, 0) ?? 0;
    const totalHours = data.time?.totalHours ?? 0;
    const activeUsers = data.team?.topPerformers?.length ?? 0;
    
    return { totalCreated, totalCompleted, totalHours, activeUsers };
  };

  /**
   * Export as CSV
   */
  const handleExportCSV = async () => {
    try {
      setIsExporting(true);
      setShowExportMenu(false);
      
      const kpi = getKPIMetrics();
      
      // Create CSV content
      const csvRows = [
        ['Analytics Dashboard Report'],
        ['Date Range', `${dateRange.startDate} to ${dateRange.endDate}`],
        ['Generated', format(new Date(), 'yyyy-MM-dd HH:mm:ss')],
        [],
        ['KPI Summary'],
        ['Metric', 'Value'],
        ['Total Tasks Created', kpi.totalCreated.toString()],
        ['Total Tasks Completed', kpi.totalCompleted.toString()],
        ['Total Time Logged (hrs)', kpi.totalHours.toString()],
        ['Active Contributors', kpi.activeUsers.toString()],
      ];
      
      // Add task status data
      if (data.tasks?.byStatus) {
        csvRows.push([]);
        csvRows.push(['Task Status Distribution']);
        csvRows.push(['Status', 'Count']);
        data.tasks.byStatus.forEach((item) => {
          csvRows.push([formatStatusLabel(item.status), item.count.toString()]);
        });
      }
      
      // Add daily trend data
      if (data.tasks?.daily && data.tasks.daily.length > 0) {
        csvRows.push([]);
        csvRows.push(['Daily Task Trend']);
        csvRows.push(['Date', 'Created', 'Completed']);
        data.tasks.daily.forEach((item) => {
          csvRows.push([item.date, item.created.toString(), item.completed.toString()]);
        });
      }
      
      // Add top performers
      if (data.team?.topPerformers && data.team.topPerformers.length > 0) {
        csvRows.push([]);
        csvRows.push(['Top Performers']);
        csvRows.push(['Name', 'Score']);
        data.team.topPerformers.slice(0, 10).forEach((user) => {
          csvRows.push([user.userName, user.score.toString()]);
        });
      }
      
      const csvContent = csvRows.map(row => row.join(',')).join('\n');
      
      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `analytics-dashboard_${dateRange.startDate}_to_${dateRange.endDate}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success('CSV report downloaded successfully');
    } catch (error) {
      toast.error('Failed to export CSV');
      console.error('CSV export error:', error);
    } finally {
      setIsExporting(false);
    }
  };

  /**
   * Export as PDF (Print)
   */
  const handleExportPDF = () => {
    setShowExportMenu(false);
    setIsExporting(true);
    
    document.body.classList.add('printing-report');
    
    setTimeout(() => {
      window.print();
      document.body.classList.remove('printing-report');
      setIsExporting(false);
      toast.success('PDF print dialog opened');
    }, 200);
  };

  const kpi = getKPIMetrics();
  const hasData = data.tasks !== null || data.team !== null;

  return (
    <div className="analytics-page">
      {/* Print Header (Visible only in Print Mode) */}
      <div className="report-print-header" style={{ display: 'none' }}>
        <h1>DOT IT Cloud</h1>
        <p>Analytics Dashboard • Generated on {format(new Date(), 'MMM dd, yyyy')}</p>
      </div>

      {/* Breadcrumb */}
      <Breadcrumb 
        items={[
          { label: 'Home', path: '/' },
          { label: 'Reports', path: '/reports' },
          { label: 'Analytics' }
        ]} 
        className="mb-6 report-print-header-hidden"
      />

      {/* Back Button */}
      <button
        className="report-back-button"
        onClick={() => navigate('/reports')}
        aria-label="Back to reports"
      >
        <ArrowLeft size={16} />
        Back to Reports
      </button>

      {/* Header & Filters Section */}
      <div className="report-header-flex">
        <div className="report-page-header">
          <h1 className="report-page-title">
            <TrendingUp size={28} />
            Analytics Dashboard
          </h1>
          <p className="report-page-subtitle">
            Interactive charts and detailed analytics insights
          </p>
        </div>

        {/* Glassy Filter Bar */}
        <div className="report-filter-bar">
          {/* Date Range Controls */}
          <div className="report-date-group">
            <Calendar size={16} className="date-icon" />
            <input
              type="date"
              className="report-date-input"
              value={dateRange.startDate}
              onChange={(e) => handleDateChange('startDate', e.target.value)}
              aria-label="Start date"
            />
            <span>to</span>
            <input
              type="date"
              className="report-date-input"
              value={dateRange.endDate}
              onChange={(e) => handleDateChange('endDate', e.target.value)}
              aria-label="End date"
            />
          </div>

          {/* Action Buttons */}
          <div className="report-actions">
            <div className="report-export-container" ref={exportMenuRef}>
              <button
                className="report-action-btn primary"
                onClick={() => setShowExportMenu(!showExportMenu)}
                disabled={isLoading || !hasData || isExporting}
                aria-expanded={showExportMenu}
                aria-haspopup="true"
              >
                {isExporting ? (
                  <Loader2 size={16} className="spinning" />
                ) : (
                  <Download size={16} />
                )}
                Export
                <ChevronDown size={14} />
              </button>
              
              {showExportMenu && (
                <div className="report-export-menu" role="menu">
                  <button
                    type="button"
                    className="report-export-option"
                    onClick={handleExportPDF}
                    role="menuitem"
                  >
                    <FileText size={16} />
                    Download PDF
                  </button>
                  <button
                    type="button"
                    className="report-export-option"
                    onClick={handleExportCSV}
                    role="menuitem"
                  >
                    <FileSpreadsheet size={16} />
                    Download CSV
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="status-summary-grid">
        <div className="user-perf-kpi-card">
          <div className="kpi-header">
            <div className="kpi-icon-wrapper blue">
              <ListTodo size={20} />
            </div>
          </div>
          <div>
            {isLoading ? (
              <Skeleton width="60px" height="32px" />
            ) : (
              <div className="kpi-value">{kpi.totalCreated}</div>
            )}
            <div className="kpi-label">Tasks Created</div>
          </div>
        </div>

        <div className="user-perf-kpi-card">
          <div className="kpi-header">
            <div className="kpi-icon-wrapper green">
              <CheckCircle size={20} />
            </div>
          </div>
          <div>
            {isLoading ? (
              <Skeleton width="60px" height="32px" />
            ) : (
              <div className="kpi-value">{kpi.totalCompleted}</div>
            )}
            <div className="kpi-label">Tasks Completed</div>
          </div>
        </div>

        <div className="user-perf-kpi-card">
          <div className="kpi-header">
            <div className="kpi-icon-wrapper orange">
              <Clock size={20} />
            </div>
          </div>
          <div>
            {isLoading ? (
              <Skeleton width="60px" height="32px" />
            ) : (
              <div className="kpi-value">{kpi.totalHours}h</div>
            )}
            <div className="kpi-label">Time Logged</div>
          </div>
        </div>

        <div className="user-perf-kpi-card">
          <div className="kpi-header">
            <div className="kpi-icon-wrapper purple">
              <Users size={20} />
            </div>
          </div>
          <div>
            {isLoading ? (
              <Skeleton width="60px" height="32px" />
            ) : (
              <div className="kpi-value">{kpi.activeUsers}</div>
            )}
            <div className="kpi-label">Contributors</div>
          </div>
        </div>
      </div>

      {/* Analytics Grid */}
      <div className="report-content">
        {/* Task Trend Chart */}
        <div className="report-chart-card" style={{ gridColumn: '1 / -1' }}>
          <div className="report-chart-header">
            <div>
              <h3 className="report-chart-title">Task Activity Trend</h3>
              <span className="report-chart-subtitle">Created vs Completed tasks over time</span>
            </div>
          </div>
          {isLoading ? (
            <Skeleton width="100%" height="250px" />
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={getDailyTrendData()} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.info} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={CHART_COLORS.info} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.success} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={CHART_COLORS.success} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--theme-bg-surface)',
                    border: '1px solid var(--theme-border-subtle)',
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    color: 'var(--theme-text-primary)'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke={CHART_COLORS.info}
                  fillOpacity={1}
                  fill="url(#colorCreated)"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke={CHART_COLORS.success}
                  fillOpacity={1}
                  fill="url(#colorCompleted)"
                />
                <Legend />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Task Status Distribution */}
        <div className="report-chart-card">
          <div className="report-chart-header">
            <div>
              <h3 className="report-chart-title">Task Status Distribution</h3>
              <span className="report-chart-subtitle">Tasks by status</span>
            </div>
          </div>
          {isLoading ? (
            <Skeleton width="100%" height="250px" />
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={getTaskStatusData()}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                  nameKey="name"
                  onClick={(data) => handleTaskStatusClick(data.status)}
                  style={{ cursor: 'pointer' }}
                >
                  {getTaskStatusData().map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={STATUS_COLORS[entry.status] || PIE_COLORS[index % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  }}
                  formatter={(value) => [`${value} tasks`, '']}
                />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Task Priority Distribution */}
        <div className="report-chart-card">
          <div className="report-chart-header">
            <div>
              <h3 className="report-chart-title">Task Priority Distribution</h3>
              <span className="report-chart-subtitle">Tasks by priority level</span>
            </div>
          </div>
          {isLoading ? (
            <Skeleton width="100%" height="250px" />
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={getTaskPriorityData()}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                  nameKey="name"
                >
                  {getTaskPriorityData().map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={PRIORITY_COLORS[entry.priority] || PIE_COLORS[index % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  }}
                  formatter={(value) => [`${value} tasks`, '']}
                />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Time Tracking Trend */}
        <div className="report-chart-card">
          <div className="report-chart-header">
            <div>
              <h3 className="report-chart-title">Time Logged Trend</h3>
              <span className="report-chart-subtitle">Hours logged over time</span>
            </div>
          </div>
          {isLoading ? (
            <Skeleton width="100%" height="250px" />
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={getTimeTrendData()} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickLine={false}
                  tickFormatter={(value) => `${value}h`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--theme-bg-surface)',
                    border: '1px solid var(--theme-border-subtle)',
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    color: 'var(--theme-text-primary)'
                  }}
                  formatter={(value) => [`${value} hours`, 'Time Logged']}
                />
                <Line
                  type="monotone"
                  dataKey="hours"
                  stroke={CHART_COLORS.primary}
                  strokeWidth={2}
                  dot={{ fill: CHART_COLORS.primary, strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: CHART_COLORS.primary }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top Performers */}
        <div className="report-chart-card">
          <div className="report-chart-header">
            <div>
              <h3 className="report-chart-title">Top Performers</h3>
              <span className="report-chart-subtitle">Top 5 contributors by score</span>
            </div>
          </div>
          {isLoading ? (
            <Skeleton width="100%" height="250px" />
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart
                data={getTopPerformersData()}
                layout="vertical"
                margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickLine={false}
                  width={70}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--theme-bg-surface)',
                    border: '1px solid var(--theme-border-subtle)',
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    color: 'var(--theme-text-primary)'
                  }}
                  formatter={(value) => [`Score: ${value}`, '']}
                />
                <Bar
                  dataKey="score"
                  fill={CHART_COLORS.primary}
                  radius={[0, 4, 4, 0]}
                  onClick={(data) => handleUserClick(data.payload?.userId as string)}
                  style={{ cursor: 'pointer' }}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};

// ============ Helper Functions ============

const formatStatusLabel = (status: string): string => {
  const labels: Record<string, string> = {
    todo: 'To Do',
    in_progress: 'In Progress',
    review: 'In Review',
    completed: 'Completed',
    open: 'Open',
    on_hold: 'On Hold',
    archived: 'Archived',
  };
  return labels[status] || status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ');
};

export default AnalyticsPage;
