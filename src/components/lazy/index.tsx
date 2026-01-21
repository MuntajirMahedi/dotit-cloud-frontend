/**
 * Lazy Loaded Heavy Components
 *
 * Provides lazy-loaded versions of heavy components like charts and editors.
 * These components are loaded on-demand to reduce initial bundle size.
 *
 * @validates Requirements 24.1
 */

import React, { Suspense, lazy, ComponentType } from 'react';
import { ChartLoadingFallback, ComponentLoadingFallback } from '@/components/common/LoadingFallback';

// ============ Lazy Loaded Chart Components ============

/**
 * Lazy loaded Recharts components
 * These are heavy dependencies that should only load when needed
 */
export const LazyBarChart = lazy(() =>
  import('recharts').then((module) => ({ default: module.BarChart as ComponentType<any> }))
);

export const LazyLineChart = lazy(() =>
  import('recharts').then((module) => ({ default: module.LineChart as ComponentType<any> }))
);

export const LazyPieChart = lazy(() =>
  import('recharts').then((module) => ({ default: module.PieChart as ComponentType<any> }))
);

export const LazyAreaChart = lazy(() =>
  import('recharts').then((module) => ({ default: module.AreaChart as ComponentType<any> }))
);

// ============ Lazy Loaded Application Components ============

/**
 * Lazy loaded InteractiveChart component
 */
export const LazyInteractiveChart = lazy(() =>
  import('@/components/reports/InteractiveChart').then((module) => ({
    default: module.InteractiveChart,
  }))
);

/**
 * Lazy loaded DashboardCharts components
 */
export const LazyWeeklyTaskChart = lazy(() =>
  import('@/components/dashboard/DashboardCharts').then((module) => ({
    default: module.WeeklyTaskChart,
  }))
);

export const LazyTaskStatusChart = lazy(() =>
  import('@/components/dashboard/DashboardCharts').then((module) => ({
    default: module.TaskStatusChart,
  }))
);

export const LazyTeamContributionChart = lazy(() =>
  import('@/components/dashboard/DashboardCharts').then((module) => ({
    default: module.TeamContributionChart,
  }))
);

/**
 * Lazy loaded KanbanBoard component
 */
export const LazyKanbanBoard = lazy(() =>
  import('@/components/task/KanbanBoard').then((module) => ({
    default: module.KanbanBoard,
  }))
);

/**
 * Lazy loaded LeadKanbanBoard component
 */
export const LazyLeadKanbanBoard = lazy(() =>
  import('@/components/lead/LeadKanbanBoard').then((module) => ({
    default: module.LeadKanbanBoard,
  }))
);

/**
 * Lazy loaded DataTable component
 */
export const LazyDataTable = lazy(() =>
  import('@/components/common/DataTable')
);

/**
 * Lazy loaded FilePreviewModal component
 */
export const LazyFilePreviewModal = lazy(() =>
  import('@/components/file/FilePreviewModal').then((module) => ({
    default: module.FilePreviewModal,
  }))
);

// ============ Suspense Wrappers ============

interface SuspenseChartProps {
  children: React.ReactNode;
}

/**
 * Wrapper for lazy-loaded chart components with appropriate fallback
 */
export function SuspenseChart({ children }: SuspenseChartProps): React.JSX.Element {
  return <Suspense fallback={<ChartLoadingFallback />}>{children}</Suspense>;
}

interface SuspenseComponentProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Wrapper for lazy-loaded components with customizable fallback
 */
export function SuspenseComponent({
  children,
  fallback,
}: SuspenseComponentProps): React.JSX.Element {
  return <Suspense fallback={fallback || <ComponentLoadingFallback />}>{children}</Suspense>;
}

// ============ Higher Order Component for Lazy Loading ============

/**
 * HOC to wrap any component with Suspense and a loading fallback
 */
export function withLazyLoading<P extends object>(
  LazyComponent: React.LazyExoticComponent<ComponentType<P>>,
  FallbackComponent: React.ComponentType = ComponentLoadingFallback
) {
  return function LazyWrapper(props: P): React.JSX.Element {
    return (
      <Suspense fallback={<FallbackComponent />}>
        <LazyComponent {...props} />
      </Suspense>
    );
  };
}

export default {
  LazyBarChart,
  LazyLineChart,
  LazyPieChart,
  LazyAreaChart,
  LazyInteractiveChart,
  LazyWeeklyTaskChart,
  LazyTaskStatusChart,
  LazyTeamContributionChart,
  LazyKanbanBoard,
  LazyLeadKanbanBoard,
  LazyDataTable,
  LazyFilePreviewModal,
  SuspenseChart,
  SuspenseComponent,
  withLazyLoading,
};
