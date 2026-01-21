/**
 * ExportsPage
 *
 * Main exports page displaying:
 * - Export options for projects, tasks, summaries
 * - Download buttons with progress indicators
 *
 * @validates Requirements 15.1-15.5
 */

import React, { useState } from 'react';
import {
  Download,
  FileText,
  FileSpreadsheet,
  FolderKanban,
  CheckSquare,
  Calendar,
  Clock,
  Loader2,
} from 'lucide-react';
import { Button, useToast, Breadcrumb } from '@/components/common';
import { usePermission } from '@/contexts/PermissionContext';
import { exportApi, type ExportFilters } from '@/api/export.api';
import { format, subDays } from 'date-fns';

// ============ Types ============

interface ExportOption {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  permission: string;
  formats: ExportFormat[];
  category: 'data' | 'summaries';
}

interface ExportFormat {
  type: 'pdf' | 'excel';
  label: string;
  icon: React.ElementType;
  handler: (filters?: ExportFilters) => Promise<void>;
}

interface ExportState {
  [key: string]: boolean;
}

// ============ Export Options Configuration ============

const createExportOptions = (
  exportHandlers: Record<string, (filters?: ExportFilters) => Promise<void>>
): ExportOption[] => [
    {
      id: 'projects',
      title: 'Projects Export',
      description: 'Export all projects with details, status, and progress',
      icon: FolderKanban,
      permission: 'export.project',
      category: 'data',
      formats: [
        {
          type: 'pdf',
          label: 'PDF',
          icon: FileText,
          handler: exportHandlers.projectsPdf,
        },
        {
          type: 'excel',
          label: 'Excel',
          icon: FileSpreadsheet,
          handler: exportHandlers.projectsExcel,
        },
      ],
    },
    {
      id: 'tasks',
      title: 'Tasks Export',
      description: 'Export all tasks with assignments, status, and time tracking',
      icon: CheckSquare,
      permission: 'export.task',
      category: 'data',
      formats: [
        {
          type: 'pdf',
          label: 'PDF',
          icon: FileText,
          handler: exportHandlers.tasksPdf,
        },
        {
          type: 'excel',
          label: 'Excel',
          icon: FileSpreadsheet,
          handler: exportHandlers.tasksExcel,
        },
      ],
    },
    {
      id: 'daily-summaries',
      title: 'Daily Summaries Export',
      description: 'Export daily work summaries and productivity reports',
      icon: Calendar,
      permission: 'export.summary',
      category: 'summaries',
      formats: [
        {
          type: 'pdf',
          label: 'PDF',
          icon: FileText,
          handler: exportHandlers.dailySummariesPdf,
        },
      ],
    },
    {
      id: 'weekly-summaries',
      title: 'Weekly Summaries Export',
      description: 'Export weekly aggregated summaries and statistics',
      icon: Clock,
      permission: 'export.summary',
      category: 'summaries',
      formats: [
        {
          type: 'pdf',
          label: 'PDF',
          icon: FileText,
          handler: exportHandlers.weeklySummariesPdf,
        },
      ],
    },
  ];

// ============ ExportsPage Component ============

export const ExportsPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = usePermission();

  // Export loading states
  const [exportingStates, setExportingStates] = useState<ExportState>({});

  // Date filter state
  const [startDate, setStartDate] = useState(
    format(subDays(new Date(), 30), 'yyyy-MM-dd')
  );
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  /**
   * Create export handlers with error handling
   */
  const exportHandlers = {
    projectsPdf: async (filters?: ExportFilters) => {
      await exportApi.exportProjectsPdf(filters);
    },
    projectsExcel: async (filters?: ExportFilters) => {
      await exportApi.exportProjectsExcel(filters);
    },
    tasksPdf: async (filters?: ExportFilters) => {
      await exportApi.exportTasksPdf(filters);
    },
    tasksExcel: async (filters?: ExportFilters) => {
      await exportApi.exportTasksExcel(filters);
    },
    dailySummariesPdf: async (filters?: ExportFilters) => {
      await exportApi.exportDailySummariesPdf(filters);
    },
    weeklySummariesPdf: async (filters?: ExportFilters) => {
      await exportApi.exportWeeklySummariesPdf(filters);
    },
  };

  const EXPORT_OPTIONS = createExportOptions(exportHandlers);

  /**
   * Handle export action
   */
  const handleExport = async (
    optionId: string,
    formatType: string,
    handler: (filters?: ExportFilters) => Promise<void>
  ) => {
    const stateKey = `${optionId}-${formatType}`;
    setExportingStates((prev) => ({ ...prev, [stateKey]: true }));

    try {
      const filters: ExportFilters = {
        startDate,
        endDate,
      };
      await handler(filters);
      toast.success('Export downloaded successfully');
    } catch (error) {
      toast.error('Failed to export. Please try again.');
      console.error('Export error:', error);
    } finally {
      setExportingStates((prev) => ({ ...prev, [stateKey]: false }));
    }
  };

  /**
   * Filter export options based on permissions
   */
  const visibleOptions = EXPORT_OPTIONS.filter((option) =>
    hasPermission(option.permission)
  );

  const dataExports = visibleOptions.filter((opt) => opt.category === 'data');
  const summaryExports = visibleOptions.filter(
    (opt) => opt.category === 'summaries'
  );

  return (
    <div className="exports-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Exports' }
      ]} />

      {/* Page Header */}
      <div className="exports-header">
        <h1 className="exports-title">Exports</h1>
        <p className="exports-subtitle">
          Download your workspace data in PDF or Excel format
        </p>
      </div>

      {/* Date Range Filter */}
      <div className="exports-filters">
        <h2 className="exports-section-title">Date Range</h2>
        <div className="exports-date-filters">
          <div className="filter-group">
            <label htmlFor="start-date" className="filter-label">
              From
            </label>
            <input
              type="date"
              id="start-date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="filter-date-input"
            />
          </div>
          <div className="filter-group">
            <label htmlFor="end-date" className="filter-label">
              To
            </label>
            <input
              type="date"
              id="end-date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="filter-date-input"
            />
          </div>
        </div>
      </div>

      {/* Data Exports Section */}
      {dataExports.length > 0 && (
        <div className="exports-section">
          <h2 className="exports-section-title">Data Exports</h2>
          <div className="exports-grid">
            {dataExports.map((option) => (
              <ExportCard
                key={option.id}
                option={option}
                exportingStates={exportingStates}
                onExport={handleExport}
              />
            ))}
          </div>
        </div>
      )}

      {/* Summary Exports Section */}
      {summaryExports.length > 0 && (
        <div className="exports-section">
          <h2 className="exports-section-title">Summary Exports</h2>
          <div className="exports-grid">
            {summaryExports.map((option) => (
              <ExportCard
                key={option.id}
                option={option}
                exportingStates={exportingStates}
                onExport={handleExport}
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {visibleOptions.length === 0 && (
        <div className="exports-empty">
          <Download size={48} className="exports-empty-icon" />
          <p>You don't have permission to export any data.</p>
        </div>
      )}
    </div>
  );
};

// ============ Export Card Component ============

interface ExportCardProps {
  option: ExportOption;
  exportingStates: ExportState;
  onExport: (
    optionId: string,
    formatType: string,
    handler: (filters?: ExportFilters) => Promise<void>
  ) => void;
}

const ExportCard: React.FC<ExportCardProps> = ({
  option,
  exportingStates,
  onExport,
}) => {
  const Icon = option.icon;

  return (
    <div className="export-card">
      <div className="export-card-header">
        <div className="export-card-icon">
          <Icon size={24} aria-hidden="true" />
        </div>
        <div className="export-card-info">
          <h3 className="export-card-title">{option.title}</h3>
          <p className="export-card-description">{option.description}</p>
        </div>
      </div>
      <div className="export-card-actions">
        {option.formats.map((format) => {
          const stateKey = `${option.id}-${format.type}`;
          const isExporting = exportingStates[stateKey];
          const FormatIcon = format.icon;

          return (
            <Button
              key={format.type}
              variant="outline"
              size="sm"
              onClick={() => onExport(option.id, format.type, format.handler)}
              disabled={isExporting}
              leftIcon={
                isExporting ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <FormatIcon size={16} />
                )
              }
              aria-label={`Export ${option.title} as ${format.label}`}
            >
              {isExporting ? 'Exporting...' : format.label}
            </Button>
          );
        })}
      </div>
    </div>
  );
};

export default ExportsPage;
