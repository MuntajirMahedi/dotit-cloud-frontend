/**
 * SystemPage
 *
 * System administration page with:
 * - System health metrics
 * - Error logs viewer
 * - File cleanup action
 * - Maintenance mode toggle
 *
 * @validates Requirements 21.1-21.5
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Server,
  Database,
  HardDrive,
  Clock,
  AlertTriangle,
  Trash2,
  Settings,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  Button,
  EmptyState,
  useToast,
  ConfirmDialog,
  Skeleton,
  Breadcrumb,
} from '@/components/common';
import { usePermission } from '@/contexts/PermissionContext';
import { systemApi, type SystemError } from '@/api/system.api';
import type { SystemHealth } from '@/types/api.types';

// ============ Types ============

interface HealthMetric {
  label: string;
  value: string;
  status: 'healthy' | 'warning' | 'critical';
  icon: React.ReactNode;
}

// ============ Helper Functions ============

const formatUptime = (seconds: number): string => {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
};

const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleString();
};

const getStatusColor = (status: 'healthy' | 'degraded' | 'down'): 'healthy' | 'warning' | 'critical' => {
  switch (status) {
    case 'healthy':
      return 'healthy';
    case 'degraded':
      return 'warning';
    case 'down':
      return 'critical';
    default:
      return 'healthy';
  }
};

const getMemoryStatus = (percentage: number): 'healthy' | 'warning' | 'critical' => {
  if (percentage < 70) return 'healthy';
  if (percentage < 90) return 'warning';
  return 'critical';
};

// ============ Component ============

export const SystemPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = usePermission();

  // Permission checks
  const canViewHealth = hasPermission('system.health.view');
  const canViewErrors = hasPermission('system.errors.view');
  const canCleanup = hasPermission('system.cleanup');
  const canToggleMaintenance = hasPermission('system.maintenance.toggle');

  // State
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [isTogglingMaintenance, setIsTogglingMaintenance] = useState(false);
  const [showCleanupConfirm, setShowCleanupConfirm] = useState(false);
  const [showMaintenanceConfirm, setShowMaintenanceConfirm] = useState(false);

  // Data state
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [errors, setErrors] = useState<SystemError[]>([]);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [expandedErrors, setExpandedErrors] = useState<Set<string>>(new Set());

  /**
   * Fetch system health
   */
  const fetchHealth = useCallback(async () => {
    if (!canViewHealth) return;

    try {
      const response = await systemApi.getHealth();
      if (response.data.success) {
        setHealth(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching health:', error);
    }
  }, [canViewHealth]);

  /**
   * Fetch system errors
   */
  const fetchErrors = useCallback(async () => {
    if (!canViewErrors) return;

    try {
      const response = await systemApi.getErrors(1, 20);
      if (response.data.success) {
        setErrors(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching errors:', error);
    }
  }, [canViewErrors]);

  /**
   * Fetch maintenance status
   */
  const fetchMaintenanceStatus = useCallback(async () => {
    if (!canToggleMaintenance) return;

    try {
      const response = await systemApi.getMaintenanceStatus();
      if (response.data.success) {
        setMaintenanceMode(response.data.data.maintenanceMode);
      }
    } catch (error) {
      console.error('Error fetching maintenance status:', error);
    }
  }, [canToggleMaintenance]);

  /**
   * Fetch all data
   */
  const fetchAllData = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([
      fetchHealth(),
      fetchErrors(),
      fetchMaintenanceStatus(),
    ]);
    setIsLoading(false);
  }, [fetchHealth, fetchErrors, fetchMaintenanceStatus]);

  /**
   * Refresh data
   */
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchAllData();
    setIsRefreshing(false);
    toast.success('System data refreshed');
  };

  /**
   * Handle file cleanup
   */
  const handleCleanup = async () => {
    setShowCleanupConfirm(false);

    try {
      setIsCleaning(true);
      const response = await systemApi.cleanupFiles();

      if (response.data.success) {
        const { deletedFiles, freedSpace } = response.data.data;
        toast.success(
          `Cleanup complete: ${deletedFiles} files removed, ${formatBytes(freedSpace)} freed`
        );
        // Refresh health data
        await fetchHealth();
      }
    } catch (error) {
      toast.error('Failed to run file cleanup');
      console.error('Error running cleanup:', error);
    } finally {
      setIsCleaning(false);
    }
  };

  /**
   * Handle maintenance mode toggle
   */
  const handleToggleMaintenance = async () => {
    setShowMaintenanceConfirm(false);

    try {
      setIsTogglingMaintenance(true);
      const newMode = !maintenanceMode;
      const response = await systemApi.toggleMaintenance(newMode);

      if (response.data.success) {
        setMaintenanceMode(response.data.data.maintenanceMode);
        toast.success(
          newMode
            ? 'Maintenance mode enabled'
            : 'Maintenance mode disabled'
        );
      }
    } catch (error) {
      toast.error('Failed to toggle maintenance mode');
      console.error('Error toggling maintenance:', error);
    } finally {
      setIsTogglingMaintenance(false);
    }
  };

  /**
   * Toggle error expansion
   */
  const toggleErrorExpansion = (errorId: string) => {
    setExpandedErrors((prev) => {
      const next = new Set(prev);
      if (next.has(errorId)) {
        next.delete(errorId);
      } else {
        next.add(errorId);
      }
      return next;
    });
  };

  /**
   * Fetch data on mount
   */
  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  /**
   * Build health metrics
   */
  const healthMetrics: HealthMetric[] = health
    ? [
      {
        label: 'Database',
        value: health.database.status.charAt(0).toUpperCase() + health.database.status.slice(1),
        status: getStatusColor(health.database.status),
        icon: <Database size={20} />,
      },
      {
        label: 'DB Latency',
        value: `${health.database.latency}ms`,
        status: health.database.latency < 100 ? 'healthy' : health.database.latency < 500 ? 'warning' : 'critical',
        icon: <Clock size={20} />,
      },
      {
        label: 'Memory Usage',
        value: `${health.memory.percentage.toFixed(1)}%`,
        status: getMemoryStatus(health.memory.percentage),
        icon: <HardDrive size={20} />,
      },
      {
        label: 'Uptime',
        value: formatUptime(health.uptime),
        status: 'healthy',
        icon: <Server size={20} />,
      },
    ]
    : [];

  /**
   * Render status icon
   */
  const renderStatusIcon = (status: 'healthy' | 'warning' | 'critical') => {
    switch (status) {
      case 'healthy':
        return <CheckCircle size={16} className="status-icon status-healthy" />;
      case 'warning':
        return <AlertCircle size={16} className="status-icon status-warning" />;
      case 'critical':
        return <XCircle size={16} className="status-icon status-critical" />;
    }
  };

  /**
   * Render loading skeleton
   */
  const renderSkeleton = () => (
    <div className="system-content">
      <div className="system-section">
        <Skeleton width={200} height={24} />
        <div className="health-grid">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} width="100%" height={100} />
          ))}
        </div>
      </div>
      <div className="system-section">
        <Skeleton width={200} height={24} />
        <Skeleton width="100%" height={200} />
      </div>
    </div>
  );

  // Access denied state
  if (!canViewHealth && !canViewErrors) {
    return (
      <div className="system-page">
        <EmptyState
          icon={Server}
          title="Access Denied"
          description="You don't have permission to view system information."
        />
      </div>
    );
  }

  return (
    <div className="system-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Settings', path: '/settings' },
        { label: 'System' }
      ]} />

      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">System Administration</h1>
          <p className="page-subtitle">
            Monitor system health and perform maintenance tasks.
          </p>
        </div>
        <div className="page-header-actions">
          <Button
            variant="secondary"
            onClick={handleRefresh}
            leftIcon={<RefreshCw size={18} />}
            disabled={isLoading || isRefreshing}
            isLoading={isRefreshing}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        renderSkeleton()
      ) : (
        <div className="system-content">
          {/* Health Metrics Section */}
          {canViewHealth && health && (
            <div className="system-section">
              <div className="system-section-header">
                <div className="system-section-icon">
                  <Server size={20} />
                </div>
                <div className="system-section-info">
                  <h2 className="system-section-title">System Health</h2>
                  <p className="system-section-description">
                    Real-time system health metrics and status.
                  </p>
                </div>
              </div>

              <div className="health-grid">
                {healthMetrics.map((metric) => (
                  <div key={metric.label} className={`health-card health-${metric.status}`}>
                    <div className="health-card-header">
                      <div className="health-card-icon">{metric.icon}</div>
                      {renderStatusIcon(metric.status)}
                    </div>
                    <div className="health-card-value">{metric.value}</div>
                    <div className="health-card-label">{metric.label}</div>
                  </div>
                ))}
              </div>

              {/* Memory Details */}
              <div className="memory-details">
                <div className="memory-bar-container">
                  <div className="memory-bar-label">
                    <span>Memory</span>
                    <span>
                      {formatBytes(health.memory.used)} / {formatBytes(health.memory.total)}
                    </span>
                  </div>
                  <div className="memory-bar">
                    <div
                      className={`memory-bar-fill memory-${getMemoryStatus(health.memory.percentage)}`}
                      style={{ width: `${health.memory.percentage}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* System Actions Section */}
          {(canCleanup || canToggleMaintenance) && (
            <div className="system-section">
              <div className="system-section-header">
                <div className="system-section-icon">
                  <Settings size={20} />
                </div>
                <div className="system-section-info">
                  <h2 className="system-section-title">System Actions</h2>
                  <p className="system-section-description">
                    Perform maintenance and administrative tasks.
                  </p>
                </div>
              </div>

              <div className="system-actions-card">
                {/* File Cleanup */}
                {canCleanup && (
                  <div className="system-action-item">
                    <div className="system-action-info">
                      <div className="system-action-icon">
                        <Trash2 size={20} />
                      </div>
                      <div className="system-action-text">
                        <span className="system-action-label">File Cleanup</span>
                        <span className="system-action-description">
                          Remove orphaned and temporary files to free up storage space.
                        </span>
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      onClick={() => setShowCleanupConfirm(true)}
                      isLoading={isCleaning}
                      disabled={isCleaning}
                    >
                      Run Cleanup
                    </Button>
                  </div>
                )}

                {/* Maintenance Mode */}
                {canToggleMaintenance && (
                  <div className="system-action-item">
                    <div className="system-action-info">
                      <div className={`system-action-icon ${maintenanceMode ? 'maintenance-active' : ''}`}>
                        <AlertTriangle size={20} />
                      </div>
                      <div className="system-action-text">
                        <span className="system-action-label">
                          Maintenance Mode
                          {maintenanceMode && (
                            <span className="maintenance-badge">Active</span>
                          )}
                        </span>
                        <span className="system-action-description">
                          {maintenanceMode
                            ? 'System is in maintenance mode. Users cannot access the application.'
                            : 'Enable maintenance mode to prevent user access during updates.'}
                        </span>
                      </div>
                    </div>
                    <Button
                      variant={maintenanceMode ? 'danger' : 'secondary'}
                      onClick={() => setShowMaintenanceConfirm(true)}
                      isLoading={isTogglingMaintenance}
                      disabled={isTogglingMaintenance}
                    >
                      {maintenanceMode ? 'Disable' : 'Enable'}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Error Logs Section */}
          {canViewErrors && (
            <div className="system-section">
              <div className="system-section-header">
                <div className="system-section-icon error-icon">
                  <AlertTriangle size={20} />
                </div>
                <div className="system-section-info">
                  <h2 className="system-section-title">Error Logs</h2>
                  <p className="system-section-description">
                    Recent system errors and exceptions.
                  </p>
                </div>
              </div>

              <div className="error-logs-card">
                {errors.length === 0 ? (
                  <div className="error-logs-empty">
                    <CheckCircle size={32} />
                    <span>No errors recorded</span>
                  </div>
                ) : (
                  <div className="error-logs-list">
                    {errors.map((error) => (
                      <div key={error._id} className="error-log-item">
                        <button
                          type="button"
                          className="error-log-header"
                          onClick={() => toggleErrorExpansion(error._id)}
                          aria-expanded={expandedErrors.has(error._id)}
                        >
                          <div className="error-log-info">
                            <XCircle size={16} className="error-log-icon" />
                            <span className="error-log-message">{error.message}</span>
                          </div>
                          <div className="error-log-meta">
                            <span className="error-log-time">
                              {formatDate(error.createdAt)}
                            </span>
                            {expandedErrors.has(error._id) ? (
                              <ChevronUp size={16} />
                            ) : (
                              <ChevronDown size={16} />
                            )}
                          </div>
                        </button>
                        {expandedErrors.has(error._id) && (
                          <div className="error-log-details">
                            {error.endpoint && (
                              <div className="error-detail-row">
                                <span className="error-detail-label">Endpoint:</span>
                                <code className="error-detail-value">{error.endpoint}</code>
                              </div>
                            )}
                            {error.stack && (
                              <div className="error-detail-row">
                                <span className="error-detail-label">Stack Trace:</span>
                                <pre className="error-stack">{error.stack}</pre>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Cleanup Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showCleanupConfirm}
        onClose={() => setShowCleanupConfirm(false)}
        onConfirm={handleCleanup}
        title="Run File Cleanup"
        message="This will remove orphaned and temporary files from the system. This action cannot be undone."
        variant="warning"
        confirmText="Run Cleanup"
        isLoading={isCleaning}
      />

      {/* Maintenance Mode Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showMaintenanceConfirm}
        onClose={() => setShowMaintenanceConfirm(false)}
        onConfirm={handleToggleMaintenance}
        title={maintenanceMode ? 'Disable Maintenance Mode' : 'Enable Maintenance Mode'}
        message={
          maintenanceMode
            ? 'This will allow users to access the application again.'
            : 'This will prevent all users from accessing the application. Only administrators will be able to log in.'
        }
        variant={maintenanceMode ? 'info' : 'danger'}
        confirmText={maintenanceMode ? 'Disable' : 'Enable'}
        isLoading={isTogglingMaintenance}
      />
    </div>
  );
};

export default SystemPage;
