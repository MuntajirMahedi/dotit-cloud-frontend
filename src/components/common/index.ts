/**
 * Common Components Index
 * 
 * Exports all reusable common components.
 */

// Button components
export { default as Button } from './Button';
export type { ButtonProps, ButtonVariant, ButtonSize } from './Button';

export { default as PermissionButton } from './PermissionButton';
export type { PermissionButtonProps, PermissionFallback } from './PermissionButton';

// Modal components
export { default as Modal } from './Modal';
export type { ModalProps, ModalSize } from './Modal';

export { default as ConfirmDialog } from './ConfirmDialog';
export type { ConfirmDialogProps, ConfirmDialogVariant } from './ConfirmDialog';

// Toast components
export { ToastProvider, useToast } from './Toast';
export type { Toast, ToastVariant, ToastOptions, ToastAction } from './Toast';

// Empty state
export { default as EmptyState } from './EmptyState';
export type { EmptyStateProps, EmptyStateAction } from './EmptyState';

// Loading/Skeleton components
export {
  Skeleton,
  SkeletonText,
  SkeletonAvatar,
  SkeletonCard,
  SkeletonTable,
  SkeletonList,
  LoadingSpinner,
  LoadingOverlay,
} from './Skeleton';
export type {
  SkeletonProps,
  SkeletonTextProps,
  SkeletonAvatarProps,
  SkeletonCardProps,
  SkeletonTableProps,
  SkeletonListProps,
  LoadingSpinnerProps,
  LoadingOverlayProps,
} from './Skeleton';

// Badge components
export { Badge, StatusBadge, PriorityBadge } from './Badge';
export type {
  BadgeProps,
  BadgeVariant,
  StatusBadgeProps,
  PriorityBadgeProps,
} from './Badge';

// Avatar component
export { Avatar } from './Avatar';
export type { AvatarProps } from './Avatar';

// DataTable component
export { default as DataTable } from './DataTable';
export type {
  DataTableProps,
  TableColumn,
  PaginationConfig,
  SortingConfig,
  SortDirection,
} from './DataTable';

// FileUpload component
export { default as FileUpload } from './FileUpload';
export type {
  FileUploadProps,
  FileValidationConfig,
  UploadedFile,
} from './FileUpload';

// Loading Fallback components
export {
  PageLoadingFallback,
  ComponentLoadingFallback,
  ChartLoadingFallback,
  TableLoadingFallback,
  ModalLoadingFallback,
} from './LoadingFallback';

// Virtualized List components
export {
  VirtualizedList,
  VirtualizedGrid,
  useVirtualization,
} from './VirtualizedList';
export type {
  VirtualizedListProps,
  VirtualizedGridProps,
  UseVirtualizationOptions,
  UseVirtualizationReturn,
} from './VirtualizedList';

// Animation components
export { ConfettiProvider, useConfetti } from './Confetti';
export { default as SuccessAnimation } from './SuccessAnimation';
export type { SuccessAnimationProps, AnimationType } from './SuccessAnimation';

// Tooltip component
export { default as Tooltip } from './Tooltip';
export type { TooltipProps, TooltipPosition } from './Tooltip';

// Breadcrumb component
export { default as Breadcrumb } from './Breadcrumb';
export type { BreadcrumbProps, BreadcrumbItem } from './Breadcrumb';

// ThemeToggle component
export { ThemeToggle } from './ThemeToggle';

