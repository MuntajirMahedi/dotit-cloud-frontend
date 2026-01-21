/**
 * FileUploadZone Component
 *
 * Drag-and-drop area with click to select and multiple file support.
 *
 * @validates Requirements 12.3, 12.4
 */

import React, { useState, useRef, useCallback } from 'react';
import { Upload, AlertCircle, X } from 'lucide-react';

// ============ Types ============

export interface FileValidationConfig {
  maxSize?: number; // in bytes, default 10MB
  allowedTypes?: string[]; // MIME types
  maxFiles?: number;
}

export interface FileUploadZoneProps {
  onUpload: (files: File[]) => void;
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
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

// ============ Helpers ============

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// ============ Component ============

export const FileUploadZone: React.FC<FileUploadZoneProps> = ({
  onUpload,
  validation = {},
  multiple = true,
  accept,
  disabled = false,
  className = '',
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const maxSize = validation.maxSize ?? DEFAULT_MAX_SIZE;
  const allowedTypes = validation.allowedTypes ?? DEFAULT_ALLOWED_TYPES;
  const maxFiles = validation.maxFiles ?? 10;

  /**
   * Validate files before upload
   */
  const validateFiles = useCallback(
    (fileList: File[]): { valid: File[]; errors: string[] } => {
      const valid: File[] = [];
      const errors: string[] = [];

      // Check max files
      if (fileList.length > maxFiles) {
        errors.push(`Maximum ${maxFiles} files allowed at once`);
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

  /**
   * Handle file selection
   */
  const handleFiles = useCallback(
    (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;

      const filesArray = Array.from(fileList);
      const { valid, errors } = validateFiles(filesArray);

      setValidationErrors(errors);

      if (valid.length > 0) {
        onUpload(valid);
      }

      // Reset input
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    },
    [validateFiles, onUpload]
  );

  /**
   * Drag event handlers
   */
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

  /**
   * Click to select files
   */
  const handleClick = () => {
    if (!disabled) {
      inputRef.current?.click();
    }
  };

  /**
   * Clear validation errors
   */
  const clearErrors = () => {
    setValidationErrors([]);
  };

  return (
    <div className={`file-upload-zone-wrapper ${className}`}>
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
        aria-disabled={disabled}
      >
        <input
          ref={inputRef}
          type="file"
          multiple={multiple}
          accept={accept || allowedTypes.join(',')}
          onChange={(e) => handleFiles(e.target.files)}
          disabled={disabled}
          className="file-upload-input"
          aria-hidden="true"
        />

        <div className="file-upload-content">
          <div className="file-upload-icon">
            <Upload size={32} />
          </div>
          <p className="file-upload-text">
            <span className="file-upload-link">Click to upload</span> or drag and drop
          </p>
          <p className="file-upload-hint">
            Max {formatFileSize(maxSize)} per file • {multiple ? `Up to ${maxFiles} files` : 'Single file'}
          </p>
        </div>
      </div>

      {/* Validation errors */}
      {validationErrors.length > 0 && (
        <div className="file-upload-errors">
          <div className="file-upload-errors-header">
            <AlertCircle size={16} />
            <span>Upload errors</span>
            <button
              type="button"
              onClick={clearErrors}
              className="file-upload-errors-close"
              aria-label="Dismiss errors"
            >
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
    </div>
  );
};

export default FileUploadZone;
