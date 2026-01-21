/**
 * FilesPage
 *
 * Main files listing page with:
 * - Grid/list view toggle
 * - File type icons and thumbnails
 * - Filters (type) and search
 * - File upload and preview
 *
 * @validates Requirements 12.1, 12.2, 12.9
 */

import React, { useState, useEffect, useCallback, useMemo, Suspense, lazy, useRef } from 'react';
import {
  Plus,
  Grid,
  List,
  Search,
  Filter,
  X,
  Download,
  Trash2,
  Eye,
  File,
  FileText,
  Image,
  Film,
  Music,
  Archive,
  FileSpreadsheet,
  ArrowUpDown,
  Calendar,
  HardDrive,
  CloudUpload,
  MoreVertical,
} from 'lucide-react';
import {
  Button,
  EmptyState,
  useToast,
  PermissionButton,
  ConfirmDialog,
  Breadcrumb,
} from '@/components/common';
import { SkeletonCard } from '@/components/common/Skeleton';
import { type UploadQueueItem } from '@/components/file/UploadQueue';
import { fileApi, getFileUrl, type FileFilters } from '@/api/file.api';
import type { File as FileType } from '@/types/api.types';
import { format } from 'date-fns';

// ============ Lazy Loaded Components ============
const FileUploadZone = lazy(() => import('@/components/file/FileUploadZone').then(module => ({ default: module.FileUploadZone })));
const UploadQueue = lazy(() => import('@/components/file/UploadQueue').then(module => ({ default: module.UploadQueue })));
const FilePreviewModalLazy = lazy(() => import('@/components/file/FilePreviewModal').then(module => ({ default: module.FilePreviewModal })));

// ============ Types ============

type ViewMode = 'grid' | 'list';

interface FilterState {
  mimeType: string;
  search: string;
  dateRange: string;
  sizeRange: string;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

interface PaginationState {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ============ Constants ============

const FILE_TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'image', label: 'Images' },
  { value: 'application/pdf', label: 'PDF' },
  { value: 'document', label: 'Documents' },
  { value: 'video', label: 'Videos' },
  { value: 'audio', label: 'Audio' },
];

const DATE_RANGE_OPTIONS = [
  { value: '', label: 'Any Date' },
  { value: 'today', label: 'Today' },
  { value: '7days', label: 'Last 7 Days' },
  { value: '30days', label: 'Last 30 Days' },
];

const SIZE_RANGE_OPTIONS = [
  { value: '', label: 'Any Size' },
  { value: 'small', label: 'Small (<1MB)' },
  { value: 'medium', label: 'Medium (1-10MB)' },
  { value: 'large', label: 'Large (>10MB)' },
];

const SORT_OPTIONS = [
  { value: 'name', label: 'Name A-Z' },
  { value: 'name-desc', label: 'Name Z-A' },
  { value: 'size', label: 'Size (Smallest)' },
  { value: 'size-desc', label: 'Size (Largest)' },
  { value: 'date', label: 'Date (Oldest)' },
  { value: 'date-desc', label: 'Date (Newest)' },
];

const DEFAULT_FILTERS: FilterState = {
  mimeType: '',
  search: '',
  dateRange: '',
  sizeRange: '',
  sortBy: 'date-desc',
  sortOrder: 'desc',
};

// ============ Helpers ============

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const getFileTypeClass = (mimeType: string): string => {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType.includes('word') || mimeType.includes('document')) return 'doc';
  if (mimeType.includes('sheet') || mimeType.includes('excel')) return 'spreadsheet';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  if (mimeType.includes('zip') || mimeType.includes('archive')) return 'archive';
  return 'default';
};

const getFileIcon = (mimeType: string, size: number = 24) => {
  if (mimeType.startsWith('image/')) return <Image size={size} />;
  if (mimeType === 'application/pdf') return <FileText size={size} />;
  if (mimeType.includes('word') || mimeType.includes('document')) return <FileText size={size} />;
  if (mimeType.includes('sheet') || mimeType.includes('excel')) return <FileSpreadsheet size={size} />;
  if (mimeType.startsWith('video/')) return <Film size={size} />;
  if (mimeType.startsWith('audio/')) return <Music size={size} />;
  if (mimeType.includes('zip') || mimeType.includes('archive')) return <Archive size={size} />;
  return <File size={size} />;
};

const isPreviewable = (mimeType: string): boolean => {
  return mimeType.startsWith('image/') || mimeType === 'application/pdf';
};

// ============ Component ============

export const FilesPage: React.FC = () => {
  const toast = useToast();

  // View state
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [showUploadZone, setShowUploadZone] = useState(false);

  // Data state
  const [files, setFiles] = useState<FileType[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter state
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState('');

  // Pagination state
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  // Upload queue state
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);

  // Preview state
  const [previewFile, setPreviewFile] = useState<FileType | null>(null);

  // Delete confirmation state
  const [deleteFile, setDeleteFile] = useState<FileType | null>(null);

  // Active menu state for 3-dot dropdown
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  /**
   * Build API filters from state
   */
  const buildApiFilters = useCallback((): FileFilters => {
    const apiFilters: FileFilters = {
      page: pagination.page,
      limit: pagination.limit,
    };

    if (filters.mimeType) {
      apiFilters.mimeType = filters.mimeType;
    }
    if (filters.search) {
      apiFilters.search = filters.search;
    }

    return apiFilters;
  }, [filters, pagination.page, pagination.limit]);

  /**
   * Fetch files from API
   */
  const fetchFiles = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fileApi.getFiles(buildApiFilters());

      if (response.data.success) {
        setFiles(response.data.data || []);
        if (response.data.pagination) {
          setPagination((prev) => ({
            ...prev,
            total: response.data.pagination.total,
            totalPages: response.data.pagination.totalPages,
          }));
        }
      }
    } catch (error) {
      console.error('Error fetching files:', error);
    } finally {
      setIsLoading(false);
    }
  }, [buildApiFilters]);

  /**
   * Fetch data on mount and filter changes
   */
  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  /**
   * Handle search submit
   */
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  /**
   * Handle filter changes
   */
  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  /**
   * Clear all filters
   */
  const handleClearFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSearchInput('');
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  /**
   * Check if any filters are active
   */
  const hasActiveFilters = useMemo(() => {
    return (
      filters.mimeType !== '' ||
      filters.search !== '' ||
      filters.dateRange !== '' ||
      filters.sizeRange !== '' ||
      filters.sortBy !== 'date-desc'
    );
  }, [filters]);

  /**
   * Debounced search (300ms)
   */
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    debounceTimerRef.current = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: searchInput }));
    }, 300);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchInput]);

  /**
   * Handle sort change
   */
  const handleSortChange = (sortValue: string) => {
    const isDesc = sortValue.endsWith('-desc');
    setFilters((prev) => ({
      ...prev,
      sortBy: sortValue,
      sortOrder: isDesc ? 'desc' : 'asc',
    }));
  };

  /**
   * Handle file upload
   */
  const handleUpload = async (filesToUpload: globalThis.File[]) => {
    const newQueueItems: UploadQueueItem[] = filesToUpload.map((file) => ({
      id: `upload-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      file,
      progress: 0,
      status: 'pending' as const,
    }));

    setUploadQueue((prev) => [...prev, ...newQueueItems]);

    // Upload files one by one
    for (const item of newQueueItems) {
      try {
        // Update status to uploading
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: 'uploading' as const } : q
          )
        );

        await fileApi.uploadFile(item.file, undefined, (progress) => {
          setUploadQueue((prev) =>
            prev.map((q) =>
              q.id === item.id ? { ...q, progress } : q
            )
          );
        });

        // Update status to success
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? { ...q, status: 'success' as const, progress: 100 }
              : q
          )
        );

        toast.success(`${item.file.name} uploaded successfully`);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Upload failed';
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? { ...q, status: 'error' as const, error: errorMessage }
              : q
          )
        );
        toast.error(`Failed to upload ${item.file.name}`);
      }
    }

    // Refresh file list
    fetchFiles();
  };

  /**
   * Cancel upload
   */
  const handleCancelUpload = (id: string) => {
    setUploadQueue((prev) => prev.filter((q) => q.id !== id));
  };

  /**
   * Clear completed uploads
   */
  const handleClearCompleted = () => {
    setUploadQueue((prev) =>
      prev.filter((q) => q.status !== 'success' && q.status !== 'error')
    );
  };

  /**
   * Handle file click - open preview
   */
  const handleFileClick = (file: FileType) => {
    if (isPreviewable(file.mimeType)) {
      setPreviewFile(file);
    } else {
      handleDownload(file);
    }
  };

  /**
   * Handle file download
   */
  const handleDownload = async (file: FileType) => {
    try {
      // Use direct URL for download (simpler and more reliable)
      const fullFileUrl = getFileUrl(file.url);
      const link = document.createElement('a');
      link.href = fullFileUrl;
      link.download = file.originalName;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('File downloaded');
    } catch (error) {
      toast.error('Failed to download file');
    }
  };

  /**
   * Handle file delete
   */
  const handleDelete = async () => {
    if (!deleteFile) return;

    try {
      await fileApi.deleteFile(deleteFile._id);
      setFiles((prev) => prev.filter((f) => f._id !== deleteFile._id));
      setPagination((prev) => ({ ...prev, total: prev.total - 1 }));
      toast.success('File deleted');
      setDeleteFile(null);
    } catch (error) {
      toast.error('Failed to delete file');
    }
  };

  /**
   * Render file card for grid view
   */
  const renderFileCard = (file: FileType) => {
    const typeClass = getFileTypeClass(file.mimeType);
    const isImageFile = file.mimeType.startsWith('image/');
    const fullFileUrl = getFileUrl(file.url);
    const isMenuOpen = activeMenu === file._id;

    return (
      <div
        key={file._id}
        className="file-card"
        onClick={() => handleFileClick(file)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleFileClick(file);
          }
        }}
        tabIndex={0}
        role="button"
        aria-label={`Open ${file.originalName}`}
      >
        {/* 3-Dot Menu */}
        <div className="file-card-menu">
          <button
            type="button"
            className="file-card-menu-btn"
            onClick={(e) => {
              e.stopPropagation();
              setActiveMenu(isMenuOpen ? null : file._id);
            }}
            aria-label="File actions"
          >
            <MoreVertical size={18} />
          </button>
          {isMenuOpen && (
            <div className="file-card-dropdown">
              {isPreviewable(file.mimeType) && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPreviewFile(file);
                    setActiveMenu(null);
                  }}
                >
                  <Eye size={16} /> View
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDownload(file);
                  setActiveMenu(null);
                }}
              >
                <Download size={16} /> Download
              </button>
              <button
                type="button"
                className="danger"
                onClick={(e) => {
                  e.stopPropagation();
                  setDeleteFile(file);
                  setActiveMenu(null);
                }}
              >
                <Trash2 size={16} /> Delete
              </button>
            </div>
          )}
        </div>

        {/* Full Image Preview or Icon */}
        <div className={`file-card-thumbnail ${isImageFile ? 'has-image' : ''}`}>
          {isImageFile ? (
            <img src={fullFileUrl} alt={file.originalName} loading="lazy" />
          ) : (
            <div className={`file-card-icon ${typeClass}`}>
              {getFileIcon(file.mimeType, 48)}
            </div>
          )}
        </div>

        {/* File Details */}
        <div className="file-card-details">
          <div className="file-card-name" title={file.originalName}>
            {file.originalName}
          </div>
          <div className="file-card-meta">
            <span>{formatFileSize(file.size)}</span>
            {file.createdAt && (
              <>
                <span className="meta-dot">•</span>
                <span>{format(new Date(file.createdAt), 'MMM d')}</span>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  /**
   * Render file item for list view
   */
  const renderFileListItem = (file: FileType) => {
    const typeClass = getFileTypeClass(file.mimeType);

    return (
      <div
        key={file._id}
        className="file-list-item"
        onClick={() => handleFileClick(file)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleFileClick(file);
          }
        }}
        tabIndex={0}
        role="button"
        aria-label={`Open ${file.originalName}`}
      >
        <div className={`file-list-icon ${typeClass}`}>
          {getFileIcon(file.mimeType, 20)}
        </div>
        <div className="file-list-info">
          <div className="file-list-name">{file.originalName}</div>
          <div className="file-list-meta">
            <span>{formatFileSize(file.size)}</span>
            {file.createdAt && (
              <>
                <span>•</span>
                <span>{format(new Date(file.createdAt), 'MMM d, yyyy')}</span>
              </>
            )}
          </div>
        </div>
        <div className="file-list-actions">
          {isPreviewable(file.mimeType) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewFile(file);
              }}
              aria-label="Preview file"
            >
              <Eye size={16} />
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleDownload(file);
            }}
            aria-label="Download file"
          >
            <Download size={16} />
          </Button>
          <PermissionButton
            permission="file.delete"
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setDeleteFile(file);
            }}
            aria-label="Delete file"
          >
            <Trash2 size={16} />
          </PermissionButton>
        </div>
      </div>
    );
  };

  return (
    <div className="files-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Files' }
      ]} />

      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Files</h1>
          <p className="page-subtitle">
            Upload and manage your files in one place.
          </p>
        </div>
        <PermissionButton
          permission="file.upload"
          onClick={() => setShowUploadZone(!showUploadZone)}
          leftIcon={<Plus size={18} />}
        >
          Upload Files
        </PermissionButton>
      </div>

      {/* Upload Zone */}
      <Suspense fallback={
        <div style={{ margin: '20px 0', height: '200px' }}>
          <SkeletonCard />
        </div>
      }>
        {showUploadZone && (
          <div className="file-upload-zone-container">
            <FileUploadZone onUpload={handleUpload} multiple />
          </div>
        )}
      </Suspense>

      {/* Upload Queue */}
      <Suspense fallback={null}>
        {uploadQueue.length > 0 && (
          <UploadQueue
            items={uploadQueue}
            onCancel={handleCancelUpload}
            onClearCompleted={handleClearCompleted}
          />
        )}
      </Suspense>

      {/* Toolbar */}
      <div className="files-toolbar">
        <div className="files-toolbar-left">
          {/* Search */}
          <form onSubmit={handleSearch} className="search-form">
            <div className="search-input-wrapper file-search-input">
              <Search size={18} className="search-icon" />
              <input
                type="text"
                placeholder="Search files..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="search-input"
                aria-label="Search files"
              />
              {searchInput && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => {
                    setSearchInput('');
                    handleFilterChange('search', '');
                  }}
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </form>

          {/* Filter Button */}
          <Button
            variant={showFilters ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            leftIcon={<Filter size={16} />}
          >
            Filters
            {hasActiveFilters && <span className="filter-badge" />}
          </Button>
        </div>

        <div className="files-toolbar-right">
          {/* View Toggle */}
          <div className="view-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              aria-label="Grid view"
            >
              <Grid size={18} />
            </button>
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              aria-label="List view"
            >
              <List size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="filters-panel">
          <div className="filters-grid">
            {/* Type Filter */}
            <div className="filter-group">
              <label htmlFor="type-filter" className="filter-label">
                <FileText size={14} /> File Type
              </label>
              <select
                id="type-filter"
                value={filters.mimeType}
                onChange={(e) => handleFilterChange('mimeType', e.target.value)}
                className="filter-select file-filter-select"
              >
                {FILE_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Date Range Filter */}
            <div className="filter-group">
              <label htmlFor="date-filter" className="filter-label">
                <Calendar size={14} /> Date
              </label>
              <select
                id="date-filter"
                value={filters.dateRange}
                onChange={(e) => handleFilterChange('dateRange', e.target.value)}
                className="filter-select file-filter-select"
              >
                {DATE_RANGE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Size Range Filter */}
            <div className="filter-group">
              <label htmlFor="size-filter" className="filter-label">
                <HardDrive size={14} /> Size
              </label>
              <select
                id="size-filter"
                value={filters.sizeRange}
                onChange={(e) => handleFilterChange('sizeRange', e.target.value)}
                className="filter-select file-filter-select"
              >
                {SIZE_RANGE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort By */}
            <div className="filter-group">
              <label htmlFor="sort-filter" className="filter-label">
                <ArrowUpDown size={14} /> Sort By
              </label>
              <select
                id="sort-filter"
                value={filters.sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                className="filter-select file-filter-select"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearFilters}
              className="clear-filters-btn"
            >
              Clear all filters
            </Button>
          )}
        </div>
      )}

      {/* Content */}
      <div className="files-content">
        {isLoading ? (
          viewMode === 'grid' ? (
            <div className="files-grid">
              {Array.from({ length: 8 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : (
            <div className="files-list">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton file-list-item" style={{ height: 64 }} />
              ))}
            </div>
          )
        ) : files.length === 0 ? (
          <EmptyState
            icon={File}
            title="No files found"
            description={
              hasActiveFilters
                ? "Try adjusting your filters to find what you're looking for."
                : 'Get started by uploading your first file.'
            }
            action={
              !hasActiveFilters
                ? {
                  label: 'Upload Files',
                  onClick: () => setShowUploadZone(true),
                }
                : undefined
            }
          />
        ) : viewMode === 'grid' ? (
          <div className="files-grid">{files.map(renderFileCard)}</div>
        ) : (
          <div className="files-list">{files.map(renderFileListItem)}</div>
        )}
      </div>

      {/* Pagination */}
      {!isLoading && files.length > 0 && pagination.totalPages > 1 && (
        <div className="data-table-pagination">
          <div className="pagination-info">
            Showing {(pagination.page - 1) * pagination.limit + 1} to{' '}
            {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
            {pagination.total} files
          </div>
          <div className="pagination-controls">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page === 1}
              onClick={() =>
                setPagination((prev) => ({ ...prev, page: prev.page - 1 }))
              }
            >
              Previous
            </Button>
            <span className="pagination-pages">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page === pagination.totalPages}
              onClick={() =>
                setPagination((prev) => ({ ...prev, page: prev.page + 1 }))
              }
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      <Suspense fallback={null}>
        {previewFile && (
          <FilePreviewModalLazy
            file={previewFile}
            isOpen={!!previewFile}
            onClose={() => setPreviewFile(null)}
            onDownload={() => handleDownload(previewFile)}
          />
        )}
      </Suspense>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteFile}
        onClose={() => setDeleteFile(null)}
        onConfirm={handleDelete}
        title="Delete File"
        message={`Are you sure you want to delete "${deleteFile?.originalName}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />

      {/* Mobile FAB - Upload Button */}
      <button
        type="button"
        className="upload-fab"
        onClick={() => setShowUploadZone(!showUploadZone)}
        aria-label="Upload files"
      >
        <CloudUpload size={24} />
      </button>
    </div>
  );
};

export default FilesPage;
