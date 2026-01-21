/**
 * FileUpload Component
 * 
 * Drag-and-drop zone with progress tracking and file validation.
 * 
 * @validates Requirements 12.3-12.6
 */

import React, { useState, useRef, useCallback } from 'react';
import { Upload, X, File, Image, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import Button from './Button';

// ============ Types ============

export interface FileValidationConfig {
  maxSize?: number; // in bytes, default 10MB
  allowedTypes?: string[]; // MIME types
  maxFiles?: number;
}

export interface UploadedFile {
  id: string;
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
}

export interface FileUploadProps {
  onUpload: (files: File[]) => Promise<void>;
  validation?: FileValidationConfig;
  multiple?: boolean;
  accept?: string;
  disabled?: boolean;
  className?: string;
}

// ============ Constants ============

const DEFAULT_MAX_SIZE = 10 * 1024 * 1024; // 10MB
const DEFAULT_ALLOWED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/gif',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

// ============ Helpers ============

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const getFileIcon = (mimeType: string): React.ReactNode => {
  if (mimeType.startsWith('image/')) {
    return <Image size={20} />;
  }
  if (mimeType === 'application/pdf') {
    return <FileText size={20} />;
  }
  return <File size={20} />;
};

const generateId = () => `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// ============ Component ============

const FileUpload: React.FC<FileUploadProps> = ({
  onUpload,
  validation = {},
  multiple = true,
  accept,
  disabled = false,
  className = '',
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const maxSize = validation.maxSize ?? DEFAULT_MAX_SIZE;
  const allowedTypes = validation.allowedTypes ?? DEFAULT_ALLOWED_TYPES;
  const maxFiles = validation.maxFiles ?? 10;

  // Validate files
  const validateFiles = useCallback(
    (fileList: File[]): { valid: File[]; errors: string[] } => {
      const valid: File[] = [];
      const errors: string[] = [];

      // Check max files
      if (fileList.length > maxFiles) {
        errors.push(`Maximum ${maxFiles} files allowed`);
        fileList = fileList.slice(0, maxFiles);
      }

      for (const file of fileList) {
        // Check file size
        if (file.size > maxSize) {
          errors.push(`${file.name}: File size exceeds ${formatFileSize(maxSize)}`);
          continue;
        }

        // Check file type
        if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
          errors.push(`${file.name}: File type not allowed`);
          continue;
        }

        valid.push(file);
      }

      return { valid, errors };
    },
    [maxSize, allowedTypes, maxFiles]
  );

  // Handle file selection
  const handleFiles = useCallback(
    async (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;

      const filesArray = Array.from(fileList);
      const { valid, errors } = validateFiles(filesArray);

      setValidationErrors(errors);

      if (valid.length === 0) return;

      // Create upload entries
      const uploadFiles: UploadedFile[] = valid.map((file) => ({
        id: generateId(),
        file,
        progress: 0,
        status: 'pending',
      }));

      setFiles((prev) => [...prev, ...uploadFiles]);

      // Start upload
      try {
        // Update status to uploading
        setFiles((prev) =>
          prev.map((f) =>
            uploadFiles.find((uf) => uf.id === f.id)
              ? { ...f, status: 'uploading' as const, progress: 50 }
              : f
          )
        );

        await onUpload(valid);

        // Update status to success
        setFiles((prev) =>
          prev.map((f) =>
            uploadFiles.find((uf) => uf.id === f.id)
              ? { ...f, status: 'success' as const, progress: 100 }
              : f
          )
        );
      } catch (error) {
        // Update status to error
        const errorMessage = error instanceof Error ? error.message : 'Upload failed';
        setFiles((prev) =>
          prev.map((f) =>
            uploadFiles.find((uf) => uf.id === f.id)
              ? { ...f, status: 'error' as const, error: errorMessage }
              : f
          )
        );
      }
    },
    [validateFiles, onUpload]
  );

  // Drag handlers
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (disabled) return;
    handleFiles(e.dataTransfer.files);
  };

  // Click to select
  const handleClick = () => {
    if (!disabled) {
      inputRef.current?.click();
    }
  };

  // Remove file from list
  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  // Clear all errors
  const clearErrors = () => {
    setValidationErrors([]);
  };

  return (
    <div className={`file-upload ${className}`}>
      {/* Drop zone */}
      <div
        className={`file-upload-zone ${isDragging ? 'dragging' : ''} ${disabled ? 'disabled' : ''}`}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={handleClick}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            handleClick();
          }
        }}
        aria-label="Upload files"
      >
        <input
          ref={inputRef}
          type="file"
          multiple={multiple}
          accept={accept || allowedTypes.join(',')}
          onChange={(e) => handleFiles(e.target.files)}
          disabled={disabled}
          className="file-upload-input"
        />

        <div className="file-upload-content">
          <div className="file-upload-icon">
            <Upload size={32} />
          </div>
          <p className="file-upload-text">
            <span className="file-upload-link">Click to upload</span> or drag and drop
          </p>
          <p className="file-upload-hint">
            Max {formatFileSize(maxSize)} per file
          </p>
        </div>
      </div>

      {/* Validation errors */}
      {validationErrors.length > 0 && (
        <div className="file-upload-errors">
          <div className="file-upload-errors-header">
            <AlertCircle size={16} />
            <span>Upload errors</span>
            <button type="button" onClick={clearErrors} className="file-upload-errors-close">
              <X size={14} />
            </button>
          </div>
          <ul>
            {validationErrors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      {/* File list */}
      {files.length > 0 && (
        <div className="file-upload-list">
          {files.map((uploadedFile) => (
            <div key={uploadedFile.id} className={`file-upload-item ${uploadedFile.status}`}>
              <div className="file-upload-item-icon">
                {getFileIcon(uploadedFile.file.type)}
              </div>

              <div className="file-upload-item-info">
                <span className="file-upload-item-name">{uploadedFile.file.name}</span>
                <span className="file-upload-item-size">
                  {formatFileSize(uploadedFile.file.size)}
                </span>

                {uploadedFile.status === 'uploading' && (
                  <div className="file-upload-progress">
                    <div
                      className="file-upload-progress-bar"
                      style={{ width: `${uploadedFile.progress}%` }}
                    />
                  </div>
                )}

                {uploadedFile.status === 'error' && uploadedFile.error && (
                  <span className="file-upload-item-error">{uploadedFile.error}</span>
                )}
              </div>

              <div className="file-upload-item-status">
                {uploadedFile.status === 'success' && (
                  <CheckCircle size={16} className="status-success" />
                )}
                {uploadedFile.status === 'error' && (
                  <AlertCircle size={16} className="status-error" />
                )}
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeFile(uploadedFile.id)}
                aria-label={`Remove ${uploadedFile.file.name}`}
              >
                <X size={16} />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FileUpload;
