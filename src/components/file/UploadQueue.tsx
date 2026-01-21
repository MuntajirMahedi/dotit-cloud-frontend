/**
 * UploadQueue Component
 *
 * Displays upload queue with individual file progress bars and cancel option.
 *
 * @validates Requirements 12.6
 */

import React from 'react';
import {
  X,
  CheckCircle,
  AlertCircle,
  File,
  FileText,
  Image,
  Loader,
} from 'lucide-react';
import { Button } from '@/components/common';

// ============ Types ============

export type UploadStatus = 'pending' | 'uploading' | 'success' | 'error';

export interface UploadQueueItem {
  id: string;
  file: File;
  progress: number;
  status: UploadStatus;
  error?: string;
}

export interface UploadQueueProps {
  items: UploadQueueItem[];
  onCancel: (id: string) => void;
  onClearCompleted: () => void;
}

// ============ Helpers ============

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const getFileIcon = (mimeType: string, size: number = 20) => {
  if (mimeType.startsWith('image/')) return <Image size={size} />;
  if (mimeType === 'application/pdf') return <FileText size={size} />;
  return <File size={size} />;
};

// ============ Component ============

export const UploadQueue: React.FC<UploadQueueProps> = ({
  items,
  onCancel,
  onClearCompleted,
}) => {
  const hasCompleted = items.some(
    (item) => item.status === 'success' || item.status === 'error'
  );

  const pendingCount = items.filter(
    (item) => item.status === 'pending' || item.status === 'uploading'
  ).length;

  return (
    <div className="upload-queue">
      <div className="upload-queue-header">
        <h3>
          Uploads {pendingCount > 0 && `(${pendingCount} in progress)`}
        </h3>
        {hasCompleted && (
          <Button variant="ghost" size="sm" onClick={onClearCompleted}>
            Clear completed
          </Button>
        )}
      </div>

      <div className="upload-queue-list">
        {items.map((item) => (
          <div
            key={item.id}
            className={`upload-queue-item ${item.status}`}
          >
            <div className="upload-queue-icon">
              {getFileIcon(item.file.type)}
            </div>

            <div className="upload-queue-info">
              <div className="upload-queue-name">{item.file.name}</div>
              <div className="upload-queue-size">
                {formatFileSize(item.file.size)}
              </div>

              {item.status === 'uploading' && (
                <div className="upload-queue-progress">
                  <div className="upload-queue-progress-bar">
                    <div
                      className="upload-queue-progress-fill"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                </div>
              )}

              {item.status === 'error' && item.error && (
                <div className="upload-queue-error">{item.error}</div>
              )}
            </div>

            <div className="upload-queue-status">
              {item.status === 'pending' && (
                <span className="text-muted">Waiting...</span>
              )}
              {item.status === 'uploading' && (
                <Loader size={16} className="btn-spinner" />
              )}
              {item.status === 'success' && (
                <CheckCircle size={16} className="status-success" />
              )}
              {item.status === 'error' && (
                <AlertCircle size={16} className="status-error" />
              )}
            </div>

            <div className="upload-queue-actions">
              {(item.status === 'pending' || item.status === 'uploading') && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onCancel(item.id)}
                  aria-label={`Cancel upload of ${item.file.name}`}
                >
                  <X size={16} />
                </Button>
              )}
              {(item.status === 'success' || item.status === 'error') && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onCancel(item.id)}
                  aria-label={`Remove ${item.file.name} from queue`}
                >
                  <X size={16} />
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UploadQueue;
