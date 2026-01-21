/**
 * FilePreviewModal Component
 *
 * Modal for previewing files with image preview, PDF preview (iframe),
 * and download button.
 *
 * @validates Requirements 12.7
 */

import React from 'react';
import { Download, X, File, ExternalLink } from 'lucide-react';
import { Modal, Button } from '@/components/common';
import type { File as FileType } from '@/types/api.types';
import { format } from 'date-fns';
import { fileApi, getFileUrl } from '@/api/file.api';

// ============ Types ============

export interface FilePreviewModalProps {
  file: FileType;
  isOpen: boolean;
  onClose: () => void;
  onDownload: () => void;
}

// ============ Helpers ============

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const isImage = (mimeType: string): boolean => {
  return mimeType.startsWith('image/');
};

const isPdf = (mimeType: string): boolean => {
  return mimeType === 'application/pdf';
};

// ============ Component ============

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({
  file,
  isOpen,
  onClose,
  onDownload,
}) => {
  const previewUrl = fileApi.getPreviewUrl(file._id);
  const fullFileUrl = getFileUrl(file.url);

  const renderPreview = () => {
    if (isImage(file.mimeType)) {
      return (
        <img
          src={fullFileUrl}
          alt={file.originalName}
          className="file-preview-image"
        />
      );
    }

    if (isPdf(file.mimeType)) {
      return (
        <iframe
          src={previewUrl}
          title={file.originalName}
          className="file-preview-pdf"
        />
      );
    }

    // Unsupported file type
    return (
      <div className="file-preview-unsupported">
        <div className="preview-icon">
          <File size={64} />
        </div>
        <h4>Preview not available</h4>
        <p>This file type cannot be previewed in the browser.</p>
        <Button onClick={onDownload} leftIcon={<Download size={18} />}>
          Download File
        </Button>
      </div>
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      showCloseButton={false}
      className="file-preview-modal"
    >
      <div className="file-preview-container">
        {/* Header */}
        <div className="file-preview-header">
          <div className="file-preview-title" title={file.originalName}>
            {file.originalName}
          </div>
          <div className="file-preview-actions">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(fullFileUrl, '_blank')}
              leftIcon={<ExternalLink size={16} />}
            >
              Open in new tab
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={onDownload}
              leftIcon={<Download size={16} />}
            >
              Download
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              aria-label="Close preview"
            >
              <X size={20} />
            </Button>
          </div>
        </div>

        {/* Preview Content */}
        <div className="file-preview-content">{renderPreview()}</div>

        {/* Footer */}
        <div className="file-preview-footer">
          <div className="file-preview-meta">
            <span>Size: {formatFileSize(file.size)}</span>
            <span>Type: {file.mimeType}</span>
            <span>
              Uploaded: {format(new Date(file.createdAt), 'MMM d, yyyy h:mm a')}
            </span>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default FilePreviewModal;
