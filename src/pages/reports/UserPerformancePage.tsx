/**
 * UserPerformancePage
 *
 * Displays user performance metrics:
 * - User performance table
 * - Tasks completed, time spent metrics
 * - Date range filter
 *
 * @validates Requirements 14.3
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, 
  Calendar, 
  CheckCircle, 
  Clock, 
  TrendingUp,
  Download,
  FileText,
  FileSpreadsheet,
  ChevronDown,
  Loader2,
  BarChart2,
  ArrowLeft
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';
import { useToast, Skeleton, EmptyState, Breadcrumb } from '@/components/common';
import { reportApi, type UserPerformanceReport, type ReportFilters } from '@/api/report.api';
import { format, subDays } from 'date-fns';

// ============ Types ============

interface DateRange {
  startDate: string;
  endDate: string;
}

// ============ UserPerformancePage Component ============

export const UserPerformancePage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  // Date range state - default to last 30 days
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
  });

  const [reportData, setReportData] = useState<UserPerformanceReport | null>(null);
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
   * Fetch user performance data
   */
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const filters: ReportFilters = {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      };

      const response = await reportApi.getUserPerformance(filters);
      setReportData(response.data.data);
    } catch (error) {
      console.error('Error fetching user performance:', error);
      toast.error('Failed to load user performance details');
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

  const formatTimeHours = (minutes: number): string => {
    if (!minutes || isNaN(minutes)) return '0h 0m';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}h ${m}m`;
  };

  /**
   * Get chart data - Top 10 users by completed tasks
   */
  const getChartData = () => {
    if (!reportData?.users) return [];
    
    return [...reportData.users]
      .sort((a, b) => b.tasksCompleted - a.tasksCompleted)
      .slice(0, 10)
      .map((user) => ({
        id: user.id,
        name: (user.name || 'Unknown').split(' ')[0], 
        tasksCompleted: user.tasksCompleted || 0,
        hours: Math.round((user.timeMinutes || 0) / 60),
      }));
  };
  
  // Safe Access to Summary Data
  const summary = reportData?.summary || {
    teamMembers: 0,
    tasksCompleted: 0,
    totalTimeMinutes: 0,
    avgTasksPerMember: 0
  };

  /**
   * Navigate to user details
   */
  const handleUserClick = (userId: string) => {
    navigate(`/team/${userId}`);
  };


  const handleExportCSV = async () => {
    if (!reportData?.users) return;
    
    try {
      setIsExporting(true);
      setShowExportMenu(false);
      
      const csvRows = [
        ['User Performance Report'],
        ['Date Range', `${dateRange.startDate} to ${dateRange.endDate}`],
        ['Generated', format(new Date(), 'yyyy-MM-dd HH:mm:ss')],
        [],
        ['Summary'],
        ['Team Members', summary.teamMembers.toString()],
        ['Total Tasks Completed', summary.tasksCompleted.toString()],
        ['Total Time (hrs)', Math.round(summary.totalTimeMinutes / 60).toString()],
        ['Avg Tasks/Member', summary.avgTasksPerMember.toString()],
        [],
        ['Detailed Performance'],
        ['User Name', 'Tasks Completed', 'Time Spent (hours)', 'Avg Time per Task (min)']
      ];
      
      reportData.users.forEach(user => {
        const timeHours = (user.timeMinutes / 60).toFixed(1);
        const avgTimePerTask = user.tasksCompleted > 0 
          ? Math.round(user.timeMinutes / user.tasksCompleted).toString() 
          : '0';
          
        csvRows.push([
          user.name || 'Unknown',
          user.tasksCompleted.toString(),
          timeHours,
          avgTimePerTask
        ]);
      });
      
      const csvContent = csvRows.map(row => row.join(',')).join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `user-performance_${dateRange.startDate}_to_${dateRange.endDate}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('CSV exported successfully');
    } catch (error) {
      toast.error('Failed to export CSV');
    } finally {
      setIsExporting(false);
    }
  };

  /**
   * Export as PDF
   */
  const handleExportPDF = () => {
    if (!reportData) return;
    
    setShowExportMenu(false);
    setIsExporting(true);
    
    document.body.classList.add('printing-report');
    
    // Allow time for styles to apply
    setTimeout(() => {
      window.print();
      document.body.classList.remove('printing-report');
      setIsExporting(false);
    }, 500);
  };

  return (
    <div className="user-performance-page">
      {/* Print Header (Visible only in Print Mode) */}
      <div className="report-print-header" style={{ display: 'none' }}>
        <h1>DOT IT Cloud</h1>
        <p>User Performance Report • Generated on {format(new Date(), 'MMM dd, yyyy')}</p>
      </div>

      {/* Breadcrumbs */}
      <Breadcrumb 
        items={[
          { label: 'Dashboard', path: '/dashboard' },
          { label: 'Reports', path: '/reports' },
          { label: 'User Performance' }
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
            <Users size={28} />
            User Performance
          </h1>
          <p className="report-page-subtitle">
            Track team member productivity and task completion metrics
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
                disabled={isLoading || !reportData || isExporting}
                aria-expanded={showExportMenu}
                aria-haspopup="true"
              >
                {isExporting ? <Loader2 size={16} className="spinning" /> : <Download size={16} />}
                Export
                <ChevronDown size={14} />
              </button>
              
              {showExportMenu && (
                <div className="report-export-menu" role="menu">
                  <button className="report-export-option" onClick={handleExportPDF}>
                    <FileText size={16} /> Download PDF
                  </button>
                  <button className="report-export-option" onClick={handleExportCSV}>
                    <FileSpreadsheet size={16} /> Download CSV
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
              <Users size={20} />
            </div>
          </div>
          <div>
            <div className="kpi-value">
              {isLoading ? <Skeleton width="40px" height="32px" /> : summary.teamMembers}
            </div>
            <div className="kpi-label">Team Members</div>
          </div>
        </div>

        <div className="user-perf-kpi-card">
          <div className="kpi-header">
            <div className="kpi-icon-wrapper green">
              <CheckCircle size={20} />
            </div>
          </div>
          <div>
            <div className="kpi-value">
              {isLoading ? <Skeleton width="50px" height="32px" /> : summary.tasksCompleted}
            </div>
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
            <div className="kpi-value">
              {isLoading ? <Skeleton width="80px" height="32px" /> : formatTimeHours(summary.totalTimeMinutes)}
            </div>
            <div className="kpi-label">Total Time Logged</div>
          </div>
        </div>

        <div className="user-perf-kpi-card">
          <div className="kpi-header">
            <div className="kpi-icon-wrapper purple">
              <TrendingUp size={20} />
            </div>
          </div>
          <div>
            <div className="kpi-value">
              {isLoading ? <Skeleton width="40px" height="32px" /> : summary.avgTasksPerMember}
            </div>
            <div className="kpi-label">Avg Tasks/Member</div>
          </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="report-content">
        {/* Top Performers Chart */}
        <div className="report-chart-card">
          <div className="report-chart-header">
            <div>
              <h3 className="report-chart-title flex items-center gap-2">
                <BarChart2 size={18} className="text-primary-500" />
                Top Performers
              </h3>
              <span className="report-chart-subtitle">Tasks completed by team member</span>
            </div>
          </div>
          
          {isLoading ? (
            <Skeleton width="100%" height="300px" className="rounded-xl" />
          ) : !reportData?.users.length ? (
            <EmptyState
              icon={Users}
              title="No performance data available"
              description="Try adjusting the date range to see user metrics"
            />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={getChartData()}
                layout="vertical"
                margin={{ top: 10, right: 20, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(200,200,200,0.1)" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 12, fill: 'var(--theme-text-secondary)' }}
                  axisLine={{ stroke: 'var(--theme-border-subtle)' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 12, fill: 'var(--theme-text-secondary)', fontWeight: 500 }}
                  axisLine={{ stroke: 'var(--theme-border-subtle)' }}
                  tickLine={false}
                  width={80}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                  contentStyle={{
                    backgroundColor: 'var(--theme-bg-surface)',
                    border: '1px solid var(--theme-border-subtle)',
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    color: 'var(--theme-text-primary)'
                  }}
                />
                <Bar
                  dataKey="tasksCompleted"
                  name="Tasks Completed"
                  radius={[0, 6, 6, 0]}
                  barSize={24}
                  onClick={(data) => handleUserClick(data.id || '')}
                  style={{ cursor: 'pointer' }}
                >
                  {getChartData().map((_, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill="var(--color-primary)" 
                      fillOpacity={0.8 + (index * 0.02)} // Slight gradient variation
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Detailed Performance Table */}
        <div className="report-chart-card">
          <div className="report-chart-header">
            <div>
              <h3 className="report-chart-title">Performance Details</h3>
              <span className="report-chart-subtitle">Comprehensive breakdown by user</span>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} width="100%" height="56px" className="rounded-lg" />
              ))}
            </div>
          ) : !reportData?.users.length ? (
             <EmptyState
              icon={Users}
              title="No records found"
              description="Data will appear here once users complete tasks"
            />
          ) : (
            <div className="performance-table-card">
              <table className="performance-table">
                <thead>
                  <tr>
                    <th>Team Member</th>
                    <th>Tasks Completed</th>
                    <th>Time Spent</th>
                    <th>Avg. Completion</th>
                  </tr>
                </thead>
                <tbody>
                  {[...(reportData?.users || [])]
                    .sort((a, b) => b.tasksCompleted - a.tasksCompleted)
                    .map((user) => (
                      <tr 
                        key={user.id} 
                        onClick={() => handleUserClick(user.id)}
                      >
                        <td>
                          <div className="performance-user-cell">
                            <div className="performance-user-avatar">
                              {(user.name || '?').charAt(0).toUpperCase()}
                            </div>
                            <div className="performance-user-info">
                              <span className="performance-user-name">{user.name || 'Unknown'}</span>
                              <span className="performance-user-role">Member</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="performance-metric">
                            <CheckCircle size={15} className="performance-metric-icon" />
                            <span>{user.tasksCompleted}</span>
                          </div>
                        </td>
                        <td>
                          <div className="performance-metric">
                            <Clock size={15} className="performance-metric-icon" />
                            <span>{formatTimeHours(user.timeMinutes)}</span>
                          </div>
                        </td>
                        <td>
                          <div className="performance-metric">
                            <TrendingUp size={15} className="performance-metric-icon" />
                            <span>
                              {user.tasksCompleted > 0 
                                ? `${Math.round(user.timeMinutes / user.tasksCompleted)} min/task` 
                                : '—'}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserPerformancePage;
