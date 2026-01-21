/**
 * ProjectProgressPage
 *
 * Displays project progress metrics:
 * - Project progress bars
 * - Completion percentages
 * - Task counts per project
 *
 * @validates Requirements 14.4
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  Calendar,
  CheckCircle,
  ListTodo,
  TrendingUp,
  Download,
  FileText,
  FileSpreadsheet,
  ChevronDown,
  Loader2,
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
  Cell,
} from 'recharts';
import { useToast, Skeleton, EmptyState, Breadcrumb } from '@/components/common';
import { reportApi, type ProjectProgress, type ReportFilters } from '@/api/report.api';
import { format, subDays } from 'date-fns';

// ============ Types ============

interface DateRange {
  startDate: string;
  endDate: string;
}

// ============ Constants ============

const getProgressColor = (progress: number): string => {
  if (progress >= 75) return '#22c55e'; // success
  if (progress >= 50) return '#f59e0b'; // warning
  return '#ef4444'; // danger
};

const getProgressClass = (progress: number): string => {
  if (progress >= 75) return 'high';
  if (progress >= 50) return 'medium';
  return 'low';
};

// ============ ProjectProgressPage Component ============

export const ProjectProgressPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  // Date range state - default to last 30 days
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
  });

  const [progressData, setProgressData] = useState<ProjectProgress[]>([]);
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
   * Fetch project progress data
   */
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const filters: ReportFilters = {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      };

      const response = await reportApi.getProjectProgress(filters);
      setProgressData(response.data.data || []);
    } catch (error) {
      console.error('Error fetching project progress:', error);
      toast.error('Failed to load project progress data');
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
   * Navigate to project detail
   */
  const handleProjectClick = (projectId: string) => {
    navigate(`/projects/${projectId}`);
  };

  /**
   * Calculate summary stats
   */
  const getSummaryStats = () => {
    if (progressData.length === 0) {
      return { totalProjects: 0, avgProgress: 0, totalTasks: 0, completedTasks: 0 };
    }

    const totalTasks = progressData.reduce((sum, p) => sum + (p.totalTasks || 0), 0);
    const completedTasks = progressData.reduce((sum, p) => sum + (p.completedTasks || 0), 0);
    const avgProgress = Math.round(
      progressData.reduce((sum, p) => sum + (p.progress || 0), 0) / progressData.length
    );

    return {
      totalProjects: progressData.length,
      avgProgress: isNaN(avgProgress) ? 0 : avgProgress,
      totalTasks,
      completedTasks,
    };
  };

  const stats = getSummaryStats();

  /**
   * Prepare chart data
   */
  const getChartData = () => {
    return [...progressData]
      .sort((a, b) => (b.progress || 0) - (a.progress || 0))
      .slice(0, 10)
      .map((project) => {
        const name = project.projectName || 'Unknown Project';
        return {
          id: project.projectId,
          name: name.length > 15 ? name.slice(0, 15) + '...' : name,
          progress: project.progress || 0,
          fullName: name,
        };
      });
  };

  const handleExportCSV = async () => {
    if (progressData.length === 0) return;
    
    try {
      setIsExporting(true);
      setShowExportMenu(false);
      
      const csvRows = [
        ['Project Progress Report'],
        ['Date Range', `${dateRange.startDate} to ${dateRange.endDate}`],
        ['Generated', format(new Date(), 'yyyy-MM-dd HH:mm:ss')],
        [],
        ['Summary'],
        ['Total Projects', stats.totalProjects.toString()],
        ['Avg Progress', stats.avgProgress.toString() + '%'],
        ['Total Tasks', stats.totalTasks.toString()],
        ['Completed Tasks', stats.completedTasks.toString()],
        [],
        ['Project Details'],
        ['Project Name', 'Progress (%)', 'Total Tasks', 'Completed Tasks', 'Remaining Tasks']
      ];
      
      progressData
        .sort((a, b) => (b.progress || 0) - (a.progress || 0))
        .forEach(project => {
          csvRows.push([
            project.projectName || 'Unknown',
            (project.progress || 0).toString(),
            (project.totalTasks || 0).toString(),
            (project.completedTasks || 0).toString(),
            ((project.totalTasks || 0) - (project.completedTasks || 0)).toString()
          ]);
        });
      
      const csvContent = csvRows.map(row => row.join(',')).join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `project-progress_${dateRange.startDate}_to_${dateRange.endDate}.csv`);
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

  const handleExportPDF = () => {
    if (progressData.length === 0) return;
    
    setShowExportMenu(false);
    setIsExporting(true);
    
    document.body.classList.add('printing-report');
    
    setTimeout(() => {
      window.print();
      document.body.classList.remove('printing-report');
      setIsExporting(false);
    }, 500);
  };

  return (
    <div className="project-progress-page">
      {/* Print Header (Visible only in Print Mode) */}
      <div className="report-print-header" style={{ display: 'none' }}>
        <h1>DOT IT Cloud</h1>
        <p>Project Progress Report • Generated on {format(new Date(), 'MMM dd, yyyy')}</p>
      </div>

      {/* Breadcrumbs */}
      <Breadcrumb 
        items={[
          { label: 'Dashboard', path: '/dashboard' },
          { label: 'Reports', path: '/reports' },
          { label: 'Project Progress' }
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
            <FolderKanban size={28} />
            Project Progress
          </h1>
          <p className="report-page-subtitle">
            Monitor project completion rates and milestones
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
                disabled={isLoading || progressData.length === 0 || isExporting}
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
              <FolderKanban size={20} />
            </div>
          </div>
          <div>
            <div className="kpi-value">
              {isLoading ? <Skeleton width="40px" height="32px" /> : stats.totalProjects}
            </div>
            <div className="kpi-label">Total Projects</div>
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
              {isLoading ? <Skeleton width="50px" height="32px" /> : `${stats.avgProgress}%`}
            </div>
            <div className="kpi-label">Average Progress</div>
          </div>
        </div>

        <div className="user-perf-kpi-card">
          <div className="kpi-header">
            <div className="kpi-icon-wrapper orange">
              <ListTodo size={20} />
            </div>
          </div>
          <div>
            <div className="kpi-value">
              {isLoading ? <Skeleton width="50px" height="32px" /> : stats.totalTasks}
            </div>
            <div className="kpi-label">Total Tasks</div>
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
              {isLoading ? <Skeleton width="50px" height="32px" /> : stats.completedTasks}
            </div>
            <div className="kpi-label">Completed Tasks</div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="report-content">
        {/* Progress Chart */}
        <div className="report-chart-card">
          <div className="report-chart-header">
            <div>
              <h3 className="report-chart-title">Progress Overview</h3>
              <span className="report-chart-subtitle">Top projects by progress</span>
            </div>
          </div>
          {isLoading ? (
            <Skeleton width="100%" height="300px" className="rounded-xl" />
          ) : progressData.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No project data available"
              description="Try adjusting the date range to see project metrics"
            />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={getChartData()}
                layout="vertical"
                margin={{ top: 10, right: 30, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(200,200,200,0.1)" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fontSize: 12, fill: 'var(--theme-text-secondary)' }}
                  axisLine={{ stroke: 'var(--theme-border-subtle)' }}
                  tickLine={false}
                  tickFormatter={(value) => `${value}%`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 12, fill: 'var(--theme-text-secondary)', fontWeight: 500 }}
                  axisLine={{ stroke: 'var(--theme-border-subtle)' }}
                  tickLine={false}
                  width={120}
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
                  formatter={(value, _name, props) => [
                    `${value}%`,
                    (props.payload as { fullName: string }).fullName,
                  ]}
                  labelFormatter={() => 'Progress'}
                />
                <Bar 
                  dataKey="progress" 
                  radius={[0, 6, 6, 0]}
                  barSize={24}
                  onClick={(data) => handleProjectClick(data.id || '')}
                  style={{ cursor: 'pointer' }}
                >
                  {getChartData().map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={getProgressColor(entry.progress)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Project List */}
        <div className="report-chart-card">
          <div className="report-chart-header">
            <div>
              <h3 className="report-chart-title">All Projects</h3>
              <span className="report-chart-subtitle">Click to view details</span>
            </div>
          </div>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} width="100%" height="80px" className="rounded-lg" />
              ))}
            </div>
          ) : progressData.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No projects found"
              description="No projects available for the selected period"
            />
          ) : (
            <div className="progress-list">
              {progressData
                .sort((a, b) => (b.progress || 0) - (a.progress || 0))
                .map((project) => (
                  <ProjectProgressCard
                    key={project.projectId}
                    project={project}
                    onClick={() => handleProjectClick(project.projectId)}
                  />
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============ ProjectProgress Card Component ============

interface ProjectProgressCardProps {
  project: ProjectProgress;
  onClick: () => void;
}

const ProjectProgressCard: React.FC<ProjectProgressCardProps> = ({ project, onClick }) => {
  const progress = project.progress || 0;
  const totalTasks = project.totalTasks || 0;
  const completedTasks = project.completedTasks || 0;
  const remainingTasks = totalTasks - completedTasks;

  return (
    <div
      className="progress-card"
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`View ${project.projectName} details`}
    >
      <div className="progress-card-header">
        <h4 className="progress-card-title">{project.projectName || 'Unknown Project'}</h4>
        <span className="progress-card-percentage">{progress}%</span>
      </div>
      <div className="progress-bar-container">
        <div
          className={`progress-bar-fill ${getProgressClass(progress)}`}
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="progress-card-stats">
        <div className="progress-stat">
          <ListTodo size={14} className="progress-stat-icon" />
          <span>{totalTasks} total</span>
        </div>
        <div className="progress-stat">
          <CheckCircle size={14} className="progress-stat-icon" />
          <span>{completedTasks} completed</span>
        </div>
        <div className="progress-stat">
          <TrendingUp size={14} className="progress-stat-icon" />
          <span>{remainingTasks} remaining</span>
        </div>
      </div>
    </div>
  );
};

export default ProjectProgressPage;
