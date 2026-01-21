/**
 * API Module Exports
 * Central export point for all API services
 */

// Core axios instance
export { axiosInstance, isAuthEndpoint } from './axios';

// API Services
export { authApi } from './auth.api';
export { workspaceApi } from './workspace.api';
export { projectApi } from './project.api';
export { taskApi } from './task.api';
export { invoiceApi } from './invoice.api';
export { leadApi } from './lead.api';
export { userApi } from './user.api';
export { roleApi } from './role.api';
export { chatApi } from './chat.api';
export { messageApi } from './message.api';
export { fileApi, getFileUrl } from './file.api';
export { notificationApi } from './notification.api';
export { reportApi } from './report.api';
export { analyticsApi } from './analytics.api';
export { exportApi } from './export.api';
export { settingsApi } from './settings.api';
export { summaryApi } from './summary.api';
export { trackingApi } from './tracking.api';
export { clientApi } from './client.api';
export { searchApi } from './search.api';
export { systemApi } from './system.api';
export { activityApi } from './activity.api';

// Re-export types for convenience
export type * from './auth.api';
export type * from './workspace.api';
export type * from './project.api';
export type * from './task.api';
export type * from './invoice.api';
export type * from './lead.api';
export type * from './user.api';
export type * from './role.api';
export type * from './chat.api';
export type * from './message.api';
export type * from './file.api';
export type * from './notification.api';
export type * from './report.api';
export type * from './analytics.api';
export type * from './export.api';
export type * from './settings.api';
export type * from './summary.api';
export type * from './tracking.api';
export type * from './client.api';
export type * from './search.api';
export type * from './system.api';
export type * from './activity.api';
