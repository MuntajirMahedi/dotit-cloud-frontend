/**
 * Routes Configuration with Code Splitting
 *
 * Implements lazy loading for all route pages to improve initial load time.
 * Heavy components like charts are also lazy loaded.
 * Each route is wrapped with module-level error boundaries to prevent full app crashes.
 *
 * @validates Requirements 24.1, 24.8
 */

import React, { Suspense, lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { PageLoadingFallback } from '@/components/common/LoadingFallback';
import { RouteErrorBoundary } from '@/components/error';
import { RouteGuard } from '@/components/guards';

// ============ Lazy Loaded Layouts ============
const WorkspaceLayout = lazy(() => import('@/layouts/WorkspaceLayout'));
const AuthLayout = lazy(() => import('@/layouts/AuthLayout'));

// ============ Lazy Loaded Auth Pages ============
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const AcceptInvitePage = lazy(() => import('@/pages/auth/AcceptInvitePage'));
const WorkspaceSelectPage = lazy(() => import('@/pages/auth/WorkspaceSelectPage'));

// ============ Lazy Loaded Dashboard ============
const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage'));

// ============ Lazy Loaded Projects ============
const ProjectsPage = lazy(() => import('@/pages/projects/ProjectsPage'));
const ProjectDetailPage = lazy(() => import('@/pages/projects/ProjectDetailPage'));

// ============ Lazy Loaded Tasks ============
const TasksPage = lazy(() => import('@/pages/tasks/TasksPage'));

// ============ Lazy Loaded Invoices ============
const InvoicesPage = lazy(() => import('@/pages/invoices/InvoicesPage'));
const InvoiceDetailPage = lazy(() => import('@/pages/invoices/InvoiceDetailPage'));

// ============ Lazy Loaded Leads ============
const LeadsPage = lazy(() => import('@/pages/leads/LeadsPage'));
const LeadDetailPage = lazy(() => import('@/pages/leads/LeadDetailPage'));

// ============ Lazy Loaded Team/Users ============
const TeamPage = lazy(() => import('@/pages/users/TeamPage'));
const UserDetailPage = lazy(() => import('@/pages/users/UserDetailPage'));
const MyProfilePage = lazy(() => import('@/pages/users/MyProfilePage'));

// ============ Lazy Loaded Roles ============
const RolesPage = lazy(() => import('@/pages/roles/RolesPage'));

// ============ Lazy Loaded Chat ============
const ChatPage = lazy(() => import('@/pages/chat/ChatPage'));

// ============ Lazy Loaded Files ============
const FilesPage = lazy(() => import('@/pages/files/FilesPage'));

// ============ Lazy Loaded Notifications ============
const NotificationsPage = lazy(() => import('@/pages/notifications/NotificationsPage'));

// ============ Lazy Loaded Reports & Analytics ============
const ReportsPage = lazy(() => import('@/pages/reports/ReportsPage'));
const TaskStatusReportPage = lazy(() => import('@/pages/reports/TaskStatusReportPage'));
const UserPerformancePage = lazy(() => import('@/pages/reports/UserPerformancePage'));
const ProjectProgressPage = lazy(() => import('@/pages/reports/ProjectProgressPage'));
const AnalyticsPage = lazy(() => import('@/pages/analytics/AnalyticsPage'));

// ============ Lazy Loaded Exports ============
const ExportsPage = lazy(() => import('@/pages/exports/ExportsPage'));

// ============ Lazy Loaded Summaries ============
const DailySummariesPage = lazy(() => import('@/pages/summaries/DailySummariesPage'));
const WeeklySummariesPage = lazy(() => import('@/pages/summaries/WeeklySummariesPage'));

// ============ Lazy Loaded Tracking ============
const TrackingLinksPage = lazy(() => import('@/pages/tracking/TrackingLinksPage'));
const PublicTrackingPage = lazy(() => import('@/pages/tracking/PublicTrackingPage'));

// ============ Lazy Loaded Client Portal ============
const ClientDashboardPage = lazy(() => import('@/pages/client/ClientDashboardPage'));

// ============ Lazy Loaded Settings ============
const SettingsPage = lazy(() => import('@/pages/settings/SettingsPage'));

// ============ Lazy Loaded System Admin ============
const SystemPage = lazy(() => import('@/pages/system/SystemPage'));

// ============ Lazy Loaded Activity Logs ============
const ActivityLogsPage = lazy(() => import('@/pages/activity/ActivityLogsPage'));

/**
 * Suspense wrapper for lazy loaded components with error boundary
 * Wraps each route with module-level error boundary to prevent full app crashes
 * @validates Requirements 24.8
 */
function SuspenseWrapper({ children, routeName }: { children: React.ReactNode; routeName?: string }) {
  return (
    <RouteErrorBoundary routeName={routeName}>
      <Suspense fallback={<PageLoadingFallback />}>{children}</Suspense>
    </RouteErrorBoundary>
  );
}

/**
 * Create the router with all routes configured
 * Each route is wrapped with module-level error boundary
 * @validates Requirements 24.8
 */
export const router = createBrowserRouter([
  // Public routes
  {
    path: '/login',
    element: (
      <SuspenseWrapper routeName="Login">
        <AuthLayout>
          <LoginPage />
        </AuthLayout>
      </SuspenseWrapper>
    ),
  },
  {
    path: '/accept-invite/:token',
    element: (
      <SuspenseWrapper routeName="Accept Invite">
        <AcceptInvitePage />
      </SuspenseWrapper>
    ),
  },
  {
    path: '/workspace-select',
    element: (
      <SuspenseWrapper routeName="Workspace Select">
        <WorkspaceSelectPage />
      </SuspenseWrapper>
    ),
  },
  {
    path: '/tracking/:token',
    element: (
      <SuspenseWrapper routeName="Public Tracking">
        <PublicTrackingPage />
      </SuspenseWrapper>
    ),
  },

  // Protected workspace routes
  {
    path: '/',
    element: (
      <SuspenseWrapper routeName="Workspace Layout">
        <WorkspaceLayout />
      </SuspenseWrapper>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: 'dashboard',
        element: (
          <SuspenseWrapper routeName="Dashboard">
            <DashboardPage />
          </SuspenseWrapper>
        ),
      },
      // Projects
      {
        path: 'projects',
        element: (
          <SuspenseWrapper routeName="Projects">
            <ProjectsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'projects/create',
        element: (
          <SuspenseWrapper routeName="Projects">
            <ProjectsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'projects/:id',
        element: (
          <SuspenseWrapper routeName="Project Details">
            <ProjectDetailPage />
          </SuspenseWrapper>
        ),
      },
      // Tasks
      {
        path: 'tasks',
        element: (
          <SuspenseWrapper routeName="Tasks">
            <TasksPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'tasks/create',
        element: (
          <SuspenseWrapper routeName="Tasks">
            <TasksPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'tasks/:taskId',
        element: (
          <SuspenseWrapper routeName="Task Details">
            <TasksPage />
          </SuspenseWrapper>
        ),
      },
      // Invoices
      {
        path: 'invoices',
        element: (
          <SuspenseWrapper routeName="Invoices">
            <InvoicesPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'invoices/new',
        element: (
          <SuspenseWrapper routeName="Invoices">
            <InvoicesPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'invoices/:id',
        element: (
          <SuspenseWrapper routeName="Invoice Details">
            <InvoiceDetailPage />
          </SuspenseWrapper>
        ),
      },
      // Leads
      {
        path: 'leads',
        element: (
          <SuspenseWrapper routeName="Leads">
            <LeadsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'leads/new',
        element: (
          <SuspenseWrapper routeName="Leads">
            <LeadsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'leads/:id',
        element: (
          <SuspenseWrapper routeName="Lead Details">
            <LeadDetailPage />
          </SuspenseWrapper>
        ),
      },
      // Team/Users
      {
        path: 'team',
        element: (
          <SuspenseWrapper routeName="Team">
            <TeamPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'team/invite',
        element: (
          <SuspenseWrapper routeName="Team">
            <TeamPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'team/:id',
        element: (
          <SuspenseWrapper routeName="User Details">
            <UserDetailPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'profile',
        element: (
          <SuspenseWrapper routeName="My Profile">
            <MyProfilePage />
          </SuspenseWrapper>
        ),
      },
      // Roles
      {
        path: 'roles',
        element: (
          <RouteGuard permission="role.manage">
            <SuspenseWrapper routeName="Roles">
              <RolesPage />
            </SuspenseWrapper>
          </RouteGuard>
        ),
      },
      // Chat
      {
        path: 'chat',
        element: (
          <SuspenseWrapper routeName="Chat">
            <ChatPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'chat/:chatId',
        element: (
          <SuspenseWrapper routeName="Chat">
            <ChatPage />
          </SuspenseWrapper>
        ),
      },
      // Files
      {
        path: 'files',
        element: (
          <SuspenseWrapper routeName="Files">
            <FilesPage />
          </SuspenseWrapper>
        ),
      },
      // Notifications
      {
        path: 'notifications',
        element: (
          <SuspenseWrapper routeName="Notifications">
            <NotificationsPage />
          </SuspenseWrapper>
        ),
      },
      // Reports
      {
        path: 'reports',
        element: (
          <SuspenseWrapper routeName="Reports">
            <ReportsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'reports/tasks',
        element: (
          <SuspenseWrapper routeName="Task Status Report">
            <TaskStatusReportPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'reports/users',
        element: (
          <SuspenseWrapper routeName="User Performance">
            <UserPerformancePage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'reports/projects',
        element: (
          <SuspenseWrapper routeName="Project Progress">
            <ProjectProgressPage />
          </SuspenseWrapper>
        ),
      },
      // Analytics
      {
        path: 'analytics',
        element: (
          <SuspenseWrapper routeName="Analytics">
            <AnalyticsPage />
          </SuspenseWrapper>
        ),
      },
      // Exports
      {
        path: 'exports',
        element: (
          <SuspenseWrapper routeName="Exports">
            <ExportsPage />
          </SuspenseWrapper>
        ),
      },
      // Summaries
      {
        path: 'summaries/daily',
        element: (
          <SuspenseWrapper routeName="Daily Summaries">
            <DailySummariesPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'summaries/weekly',
        element: (
          <SuspenseWrapper routeName="Weekly Summaries">
            <WeeklySummariesPage />
          </SuspenseWrapper>
        ),
      },
      // Tracking
      {
        path: 'tracking',
        element: (
          <SuspenseWrapper routeName="Tracking Links">
            <TrackingLinksPage />
          </SuspenseWrapper>
        ),
      },
      // Client Portal
      {
        path: 'client',
        element: (
          <SuspenseWrapper routeName="Client Dashboard">
            <ClientDashboardPage />
          </SuspenseWrapper>
        ),
      },
      // Settings
      {
        path: 'settings',
        element: (
          <SuspenseWrapper routeName="Settings">
            <SettingsPage />
          </SuspenseWrapper>
        ),
      },
      // System Admin
      {
        path: 'system',
        element: (
          <SuspenseWrapper routeName="System">
            <SystemPage />
          </SuspenseWrapper>
        ),
      },
      // Activity Logs
      {
        path: 'activity',
        element: (
          <SuspenseWrapper routeName="Activity Logs">
            <ActivityLogsPage />
          </SuspenseWrapper>
        ),
      },
    ],
  },

  // Catch-all redirect
  {
    path: '*',
    element: <Navigate to="/dashboard" replace />,
  },
]);

export default router;
