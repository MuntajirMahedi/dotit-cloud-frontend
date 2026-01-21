/**
 * Dashboard Charts Components
 *
 * Provides chart components for the dashboard:
 * - Weekly task completion bar chart
 * - Task status pie chart
 * - Team contribution horizontal bar chart
 *
 * @validates Requirements 4.3-4.5
 */

import React from 'react';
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
} from 'recharts';
import { Skeleton } from '@/components/common';

// ============ Types ============

export interface WeeklyTaskData {
  week: string;
  created: number;
  completed: number;
}

export interface TaskStatusData {
  status: string;
  count: number;
}

export interface TeamContributionData {
  userId: string;
  userName: string;
  tasksCompleted: number;
}

// ============ Color Constants ============

// ============ Color Constants ============

const CHART_COLORS = {
  primary: '#6366f1',   // Violet (Brand)
  success: '#10b981',   // Emerald
  warning: '#f59e0b',   // Amber
  danger: '#ef4444',    // Red
  info: '#3b82f6',      // Blue
  secondary: '#64748b', // Slate
  purple: '#8b5cf6',    // Violet
  pink: '#ec4899',      // Pink
};

const STATUS_COLORS: Record<string, string> = {
  todo: CHART_COLORS.secondary,
  in_progress: CHART_COLORS.info,
  review: CHART_COLORS.warning,
  completed: CHART_COLORS.success,
};

const PIE_COLORS = [
  CHART_COLORS.secondary,
  CHART_COLORS.info,
  CHART_COLORS.warning,
  CHART_COLORS.success,
];

// Hook to detect theme change for re-rendering
const useChartThemeKey = () => {
    // We can use a simple observer or just rely on CSS variables if implemented perfectly,
    // but Recharts often needs a re-mount to pick up new variable values if used directly in props.
    // Ideally we pass a key that changes with the theme.
    // Assuming 'data-theme' attribute on root.
    const [theme, setTheme] = React.useState('light');
    
    React.useEffect(() => {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes' && mutation.attributeName === 'data-theme') {
                   setTheme(document.documentElement.getAttribute('data-theme') || 'light');
                }
            });
        });
        
        observer.observe(document.documentElement, { attributes: true });
        return () => observer.disconnect();
    }, []);
    return theme;
};

// ============ Weekly Task Completion Chart ============

export interface WeeklyTaskChartProps {
  data: WeeklyTaskData[];
  isLoading?: boolean;
  className?: string;
}

export const WeeklyTaskChart: React.FC<WeeklyTaskChartProps> = ({
  data,
  isLoading = false,
  className = '',
}) => {
  const themeKey = useChartThemeKey();

  if (isLoading) {
    return (
      <div className={`chart-container ${className}`}>
        <div className="chart-header">
          <Skeleton width="60%" height="1.25rem" />
        </div>
        <div className="chart-body">
          <Skeleton width="100%" height="250px" />
        </div>
      </div>
    );
  }

  return (
    <div className={`chart-container ${className}`}>
      <div className="chart-header">
        <h3 className="chart-title">Weekly Task Completion</h3>
      </div>
      <div className="chart-body">
        {/* Key forces re-render on theme change to update colors/fonts */}
        <ResponsiveContainer width="100%" height="100%" key={`weekly-${themeKey}`}>
          <BarChart data={data} margin={{ top: 20, right: 10, left: -20, bottom: 0 }} barSize={44}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
            <XAxis
              dataKey="week"
              tick={{ fontSize: 12, fill: 'var(--theme-text-secondary)', fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
              dy={10}
              padding={{ left: 10, right: 10 }}
            />
            <YAxis
              tick={{ fontSize: 12, fill: 'var(--theme-text-secondary)', fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
              dx={-10}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--theme-glass-bg)', // Glass tooltip
                backdropFilter: 'blur(12px)',
                border: '1px solid var(--theme-glass-border)',
                borderRadius: '12px',
                boxShadow: '0 8px 16px rgba(0,0,0,0.2)',
                color: 'var(--theme-text-primary)'
              }}
              cursor={{ fill: 'rgba(255,255,255,0.05)' }}
              itemStyle={{ color: 'var(--theme-text-primary)' }}
            />
            <Bar
              dataKey="created"
              name="Created"
              fill={CHART_COLORS.info}
              radius={[10, 10, 0, 0]}
            />
            <Bar
              dataKey="completed"
              name="Completed"
              fill={CHART_COLORS.success}
              radius={[10, 10, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};


// ============ Task Status Pie Chart ============

export interface TaskStatusChartProps {
  data: TaskStatusData[];
  isLoading?: boolean;
  className?: string;
}

const formatStatusLabel = (status: string): string => {
  const labels: Record<string, string> = {
    todo: 'To Do',
    in_progress: 'In Progress',
    review: 'In Review',
    completed: 'Completed',
  };
  return labels[status] || status;
};

export const TaskStatusChart: React.FC<TaskStatusChartProps> = ({
  data,
  isLoading = false,
  className = '',
}) => {
  const themeKey = useChartThemeKey();

  if (isLoading) {
    return (
      <div className={`chart-container ${className}`}>
        <div className="chart-header">
          <Skeleton width="50%" height="1.25rem" />
        </div>
        <div className="chart-body chart-body-centered">
          <Skeleton width="200px" height="200px" borderRadius="50%" />
        </div>
      </div>
    );
  }

  const formattedData = data.map((item) => ({
    ...item,
    name: formatStatusLabel(item.status),
  }));

  const total = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className={`chart-container ${className}`}>
      <div className="chart-header">
        <h3 className="chart-title">Task Status Distribution</h3>
        <span className="chart-subtitle">Total: {total} tasks</span>
      </div>
      <div className="chart-body">
        <ResponsiveContainer width="100%" height="100%" key={`pie-${themeKey}`}>
          <PieChart>
            <Pie
              data={formattedData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={90}
              paddingAngle={2}
              dataKey="count"
              nameKey="name"
              stroke="none"
            >
              {formattedData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={STATUS_COLORS[entry.status] || PIE_COLORS[index % PIE_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--theme-glass-bg)',
                backdropFilter: 'blur(12px)',
                border: '1px solid var(--theme-glass-border)',
                borderRadius: '12px',
                boxShadow: '0 8px 16px rgba(0,0,0,0.2)',
                color: 'var(--theme-text-primary)'
              }}
              itemStyle={{ color: 'var(--theme-text-primary)' }}
              formatter={(value) => [`${value} tasks`, '']}
            />
            <Legend
              verticalAlign="bottom"
              height={36}
              iconType="circle"
              formatter={(value) => (
                <span style={{ color: 'var(--theme-text-secondary)', fontSize: '12px' }}>{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

// ============ Team Contribution Chart ============

export interface TeamContributionChartProps {
  data: TeamContributionData[];
  isLoading?: boolean;
  className?: string;
}

export const TeamContributionChart: React.FC<TeamContributionChartProps> = ({
  data,
  isLoading = false,
  className = '',
}) => {
  const themeKey = useChartThemeKey();

  if (isLoading) {
    return (
      <div className={`chart-container ${className}`}>
        <div className="chart-header">
          <Skeleton width="55%" height="1.25rem" />
        </div>
        <div className="chart-body">
          <Skeleton width="100%" height="250px" />
        </div>
      </div>
    );
  }

  // Sort by tasks completed and take top 5
  const sortedData = [...data]
    .sort((a, b) => b.tasksCompleted - a.tasksCompleted)
    .slice(0, 5);

  return (
    <div className={`chart-container ${className}`}>
      <div className="chart-header">
        <h3 className="chart-title">Team Contribution</h3>
        <span className="chart-subtitle">Top performers</span>
      </div>
      <div className="chart-body">
        <ResponsiveContainer width="100%" height="100%" key={`team-${themeKey}`}>
          <BarChart
            data={sortedData}
            layout="vertical"
            margin={{ top: 10, right: 30, left: 10, bottom: 0 }}
            barSize={44}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" horizontal={false} />
            <XAxis
              type="number"
              tick={{ fontSize: 12, fill: 'var(--theme-text-secondary)', fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="userName"
              tick={{ fontSize: 12, fill: 'var(--theme-text-secondary)', fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
              width={100}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--theme-glass-bg)',
                backdropFilter: 'blur(12px)',
                border: '1px solid var(--theme-glass-border)',
                borderRadius: '12px',
                boxShadow: '0 8px 16px rgba(0,0,0,0.2)',
                color: 'var(--theme-text-primary)'
              }}
              cursor={{ fill: 'rgba(255,255,255,0.05)' }}
              itemStyle={{ color: 'var(--theme-text-primary)' }}
              formatter={(value) => [`${value} tasks completed`, '']}
            />
            <Bar
              dataKey="tasksCompleted"
              name="Tasks Completed"
              fill={CHART_COLORS.primary}
              radius={[0, 10, 10, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default {
  WeeklyTaskChart,
  TaskStatusChart,
  TeamContributionChart,
};
