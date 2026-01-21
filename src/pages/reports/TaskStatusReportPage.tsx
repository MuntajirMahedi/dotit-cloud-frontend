/**
 * TaskStatusReportPage
 *
 * Displays task status distribution with:
 * - Task status distribution chart (pie chart)
 * - Date range filter
 * - Status summary cards
 * - Task trend over time
 * - PDF and CSV export
 *
 * @validates Requirements 14.2
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  BarChart3, 
  Calendar, 
  Download, 
  FileText, 
  FileSpreadsheet, 
  ChevronDown, 
  Loader2,
  RefreshCw
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { Skeleton, Breadcrumb, useToast } from '@/components/common';
import { reportApi, type TaskStatusReport, type ReportFilters } from '@/api/report.api';
import { analyticsApi, type TaskAnalytics } from '@/api/analytics.api';
import { format, subDays } from 'date-fns';

// ============ Types ============

interface DateRange {
  startDate: string;
  endDate: string;
}

// ============ Constants ============

const STATUS_COLORS: Record<string, string> = {
  todo: '#94a3b8',
  in_progress: '#3b82f6',
  review: '#f59e0b',
  completed: '#22c55e',
};

const STATUS_LABELS: Record<string, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  review: 'In Review',
  completed: 'Completed',
};

// ============ TaskStatusReportPage Component ============

export const TaskStatusReportPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  // Date range state - default to last 30 days
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
  });

  const [taskStatus, setTaskStatus] = useState<TaskStatusReport | null>(null);
  const [taskAnalytics, setTaskAnalytics] = useState<TaskAnalytics | null>(null);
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
   * Fetch task status data
   */
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const filters: ReportFilters = {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      };

      const [statusRes, analyticsRes] = await Promise.all([
        reportApi.getTaskStatus(filters),
        analyticsApi.getTaskAnalytics(filters),
      ]);

      setTaskStatus(statusRes.data.data);
      setTaskAnalytics(analyticsRes.data.data);
    } catch (error) {
      console.error('Error fetching task status:', error);
      toast.error('Failed to load report data');
    } finally {
      setIsLoading(false);
    }
  }, [dateRange, toast]);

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
   * Manual refresh handler
   */
  const handleRefresh = () => {
    fetchData();
    toast.success('Report data refreshed');
  };

  /**
   * Prepare pie chart data
   */
  const getPieChartData = () => {
    if (!taskStatus) return [];
    return [
      { name: STATUS_LABELS.todo, value: taskStatus.todo, status: 'todo' },
      { name: STATUS_LABELS.in_progress, value: taskStatus.in_progress, status: 'in_progress' },
      { name: STATUS_LABELS.review, value: taskStatus.review, status: 'review' },
      { name: STATUS_LABELS.completed, value: taskStatus.completed, status: 'completed' },
    ].filter((item) => item.value > 0);
  };

  /**
   * Prepare bar chart data for weekly trends
   */
  const getWeeklyTrendData = () => {
    if (!taskAnalytics?.weekly) return [];
    return taskAnalytics.weekly.map((item) => ({
      week: item.week,
      created: item.created,
      completed: item.completed,
    }));
  };

  /**
   * Calculate total tasks
   */
  const getTotalTasks = () => {
    if (!taskStatus) return 0;
    return taskStatus.todo + taskStatus.in_progress + taskStatus.review + taskStatus.completed;
  };

  /**
   * Export as CSV
   */
  const handleExportCSV = async () => {
    if (!taskStatus) return;
    
    try {
      setIsExporting(true);
      setShowExportMenu(false);
      
      // Create CSV content
      const csvRows = [
        ['Task Status Report'],
        ['Date Range', `${dateRange.startDate} to ${dateRange.endDate}`],
        ['Generated', format(new Date(), 'yyyy-MM-dd HH:mm:ss')],
        [],
        ['Status Summary'],
        ['Status', 'Count'],
        ['To Do', taskStatus.todo.toString()],
        ['In Progress', taskStatus.in_progress.toString()],
        ['In Review', taskStatus.review.toString()],
        ['Completed', taskStatus.completed.toString()],
        ['Total', getTotalTasks().toString()],
      ];
      
      // Add weekly trend data if available
      if (taskAnalytics?.weekly && taskAnalytics.weekly.length > 0) {
        csvRows.push([]);
        csvRows.push(['Weekly Trend']);
        csvRows.push(['Week', 'Created', 'Completed']);
        taskAnalytics.weekly.forEach((item) => {
          csvRows.push([item.week, item.created.toString(), item.completed.toString()]);
        });
      }
      
      const csvContent = csvRows.map(row => row.join(',')).join('\n');
      
      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `task-status-report_${dateRange.startDate}_to_${dateRange.endDate}.csv`);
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
    if (!taskStatus) return;
    
    setShowExportMenu(false);
    setIsExporting(true);
    
    // Add print class to body for print-specific styling
    document.body.classList.add('printing-report');
    
    // Trigger print
    setTimeout(() => {
      window.print();
      document.body.classList.remove('printing-report');
      setIsExporting(false);
      toast.success('PDF print dialog opened');
    }, 200);
  };

  return (
    <div className="task-status-report">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Reports', path: '/reports' },
        { label: 'Task Status' }
      ]} />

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
            <BarChart3 size={28} />
            Task Status Report
          </h1>
          <p className="report-page-subtitle">
            View task distribution by status across your workspace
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
            <button 
              className="report-action-btn"
              onClick={handleRefresh}
              disabled={isLoading}
              title="Refresh Data"
            >
              <RefreshCw size={16} className={isLoading ? 'spinning' : ''} />
            </button>
            
            <div className="report-export-container" ref={exportMenuRef}>
              <button
                className="report-action-btn primary"
                onClick={() => setShowExportMenu(!showExportMenu)}
                disabled={isLoading || !taskStatus || isExporting}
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

      {/* Status Summary Pills */}
      <div className="status-summary-grid">
        <StatusPill
          status="todo"
          value={taskStatus?.todo ?? 0}
          label="To Do"
          isLoading={isLoading}
        />
        <StatusPill
          status="in_progress"
          value={taskStatus?.in_progress ?? 0}
          label="In Progress"
          isLoading={isLoading}
        />
        <StatusPill
          status="review"
          value={taskStatus?.review ?? 0}
          label="In Review"
          isLoading={isLoading}
        />
        <StatusPill
          status="completed"
          value={taskStatus?.completed ?? 0}
          label="Completed"
          isLoading={isLoading}
        />
      </div>

      {/* Charts Section */}
      <div className="report-content">
        {/* Pie Chart: Status Distribution */}
        <div className="report-chart-card">
          <div className="report-chart-header">
            <div>
              <h3 className="report-chart-title">Status Distribution</h3>
              <span className="report-chart-subtitle">Total: {getTotalTasks()} tasks</span>
            </div>
          </div>
          
          {isLoading ? (
            <Skeleton width="100%" height="300px" />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={getPieChartData()}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={110}
                  paddingAngle={4}
                  dataKey="value"
                  nameKey="name"
                >
                  {getPieChartData().map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={STATUS_COLORS[entry.status]}
                      stroke="rgba(255,255,255,0.1)"
                      strokeWidth={1}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    padding: '12px'
                  }}
                  formatter={(value) => [`${value} tasks`, '']}
                  itemStyle={{ color: '#374151', fontSize: '14px', fontWeight: 500 }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(value) => (
                    <span style={{ color: '#6b7280', fontSize: '13px', fontWeight: 500, paddingLeft: '4px' }}>{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Bar Chart: Weekly Trend */}
        <div className="report-chart-card">
          <div className="report-chart-header">
            <div>
              <h3 className="report-chart-title">Weekly Task Trend</h3>
              <span className="report-chart-subtitle">Created vs Completed</span>
            </div>
          </div>

          {isLoading ? (
            <Skeleton width="100%" height="300px" />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={getWeeklyTrendData()}
                margin={{ top: 20, right: 10, left: -10, bottom: 0 }}
                barSize={32}
              >
                <CartesianGrid 
                  strokeDasharray="3 3" 
                  stroke="var(--theme-border-subtle)" 
                  vertical={false} 
                  opacity={0.5}
                />
                <XAxis
                  dataKey="week"
                  tick={{ fontSize: 12, fill: '#6b7280' }}
                  axisLine={false}
                  tickLine={false}
                  dy={10}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#6b7280' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(0,0,0,0.02)' }}
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    padding: '12px'
                  }}
                />
                <Bar
                  dataKey="created"
                  name="Created"
                  fill="#3b82f6"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="completed"
                  name="Completed"
                  fill="#22c55e"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};

// ============ Status Pill Component ============

interface StatusPillProps {
  status: string;
  value: number;
  label: string;
  isLoading?: boolean;
}

const StatusPill: React.FC<StatusPillProps> = ({
  status,
  value,
  label,
  isLoading = false,
}) => {
  if (isLoading) {
    return (
      <div className="status-pill-card">
        <div className="status-pill-header">
          <Skeleton width="100px" height="14px" />
          <Skeleton width="12px" height="12px" borderRadius="50%" />
        </div>
        <Skeleton width="40px" height="32px" />
      </div>
    );
  }

  return (
    <div className="status-pill-card">
      <div className="status-pill-header">
        <span className="status-label">{label}</span>
        <div className={`status-dot ${status}`} />
      </div>
      <div className="status-count">{value}</div>
    </div>
  );
};

export default TaskStatusReportPage;
