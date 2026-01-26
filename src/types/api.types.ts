/**
 * API Response Types
 * Common types used across all API services
 */

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  success: boolean;
  message: string;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiError {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
  statusCode?: number;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    accessToken: string;
    refreshToken: string;
    user: User;
  };
}

export interface RefreshTokenResponse {
  success: boolean;
  message: string;
  data: {
    accessToken: string;
  };
}

// ============ Core Entity Types ============

export interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  role?: Role;
  isActive: boolean;
  isSuperAdmin?: boolean;
  systemRole?: 'SUPER_ADMIN' | 'USER';
  workspaces: WorkspaceMembership[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceMembership {
  workspace: string | Workspace;
  role: string | Role;
}

export interface Workspace {
  _id: string;
  name: string;
  owner: string | User;
  createdAt: string;
  updatedAt: string;
}

export interface Role {
  _id: string;
  name: string;
  workspace: string;
  permissions: string[] | Permission[];
  isOwner: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Permission {
  _id: string;
  key: string;
  description?: string;
}

export type ProjectStatus = 'open' | 'in_progress' | 'completed' | 'on_hold' | 'archived';

export interface ProjectNote {
  text: string;
  createdBy: string | User;
  createdAt: string;
}

export interface ProjectFile {
  name: string;
  path: string;
  uploadedBy: string | User;
  uploadedAt: string;
}

export interface Project {
  _id: string;
  workspace: string;
  name: string;
  description?: string;
  status: ProjectStatus;
  startDate?: string;
  endDate?: string;
  estimatedCompletionDate?: string;
  manager: string | User;
  members: (string | User)[];
  client?: string | User;
  progress: number;
  notes: ProjectNote[];
  files: ProjectFile[];
  createdBy: string | User;
  createdAt: string;
  updatedAt: string;
}

export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface ChecklistItem {
  _id?: string;
  title: string;
  completed: boolean;
}

export interface TaskTimer {
  start: string;
  end?: string;
  pausedAt?: string;
  duration: number;
  isRunning: boolean;
}

export interface Task {
  _id: string;
  workspace: string;
  project: string | Project;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignedTo?: string | User;
  dueDate?: string;
  checklist: ChecklistItem[];
  checklistProgress: number;
  dependencies: string[];
  timers: TaskTimer[];
  files: string[];
  createdBy: string | User;
  createdAt: string;
  updatedAt: string;
}

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';

export interface InvoiceItem {
  title: string;
  quantity: number;
  rate: number;
  total: number;
}

export interface InvoiceBranding {
  logo?: string;
  primaryColor?: string;
  companyName?: string;
}

export interface InvoiceHistoryItem {
  status: string;
  changedAt: string;
}

export interface Invoice {
  _id: string;
  workspace: string;
  project?: string | Project;
  client?: string | User;
  invoiceNumber: string;
  items: InvoiceItem[];
  subTotal: number;
  tax: number;
  grandTotal: number;
  status: InvoiceStatus;
  issuedAt?: string;
  dueDate?: string;
  branding?: InvoiceBranding;
  history: InvoiceHistoryItem[];
  createdBy: string | User;
  createdAt: string;
  updatedAt: string;
}

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'converted' | 'lost';

export interface Lead {
  _id: string;
  workspace: string;
  name: string;
  email?: string;
  phone?: string;
  source?: string;
  status: LeadStatus;
  assignedTo?: string | User;
  notes?: string;
  convertedClient?: string | User;
  createdBy: string | User;
  createdAt: string;
  updatedAt: string;
}

export type ChatType = 'direct' | 'group' | 'task' | 'client' | 'system';

export interface Chat {
  _id: string;
  type: ChatType;
  name?: string;
  participants: (string | User)[];
  taskId?: string;
  clientId?: string;
  lastMessage?: string | Message;
  isArchived: boolean;
  files: string[];
  createdAt: string;
  updatedAt: string;
}

export type MessageType = 'text' | 'image' | 'file' | 'system';

export interface Message {
  _id: string;
  chatId: string;
  sender: string | User;
  content: string;
  type: MessageType;
  files: string[];
  fileUrl?: string;
  readBy: string[];
  createdAt: string;
  updatedAt: string;
}

export interface File {
  _id: string;
  originalName: string;
  fileName: string;
  mimeType: string;
  size: number;
  url: string;
  uploadedBy: string | User;
  linkedTo?: {
    module: string;
    entityId: string;
  };
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  _id: string;
  workspace: string;
  user: string;
  title: string;
  message?: string;
  type?: string;
  isRead: boolean;
  readAt?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  _id: string;
  workspace: string;
  user: string | User;
  actor?: {
    id: string;
    name: string;
    avatar?: string;
    email?: string;
  };
  action: string;
  entityType: string;
  entityName?: string;
  entityId: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  message?: string;
}

export interface DailySummary {
  _id: string;
  workspace: string;
  user: string | User;
  date: string;
  tasksWorkedOn: string[];
  tasksCompleted: string[];
  timeSpent: number;
  blockers?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklySummary {
  _id: string;
  workspace: string;
  user: string | User;
  weekStart: string;
  weekEnd: string;
  totalTasksCompleted: number;
  totalTimeSpent: number;
  projectsWorkedOn: string[];
  createdAt: string;
  updatedAt: string;
}

export interface TrackingLink {
  _id: string;
  workspace: string;
  project: string | Project;
  token: string;
  allowedSections: {
    tasks: boolean;
    invoices: boolean;
    activity: boolean;
  };
  expiresAt?: string;
  passphrase?: string;
  viewCount: number;
  lastViewedAt?: string;
  createdBy: string | User;
  createdAt: string;
  updatedAt: string;
}

export interface ClientFeedback {
  _id: string;
  workspace: string;
  project: string | Project;
  client: string | User;
  rating: number;
  comment?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  _id: string;
  workspace: string;
  branding?: {
    logo?: string;
    primaryColor?: string;
    companyName?: string;
  };
  notifications?: {
    email: boolean;
    inApp: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface SystemHealth {
  database: {
    status: 'healthy' | 'degraded' | 'down';
    latency: number;
  };
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
  uptime: number;
}

// ============ Search Types ============

export interface SearchResult {
  type: 'project' | 'task' | 'user' | 'invoice' | 'lead' | 'file';
  id: string;
  title: string;
  description?: string;
  metadata?: Record<string, unknown>;
}

export interface SearchResponse {
  success: boolean;
  message: string;
  data: {
    results: SearchResult[];
    total: number;
  };
}
