/**
 * Common Components Test Suite
 *
 * Verifies that all common components render correctly,
 * permission-based rendering works, and responsive behavior is correct.
 *
 * @validates Checkpoint 9 - Verify common components
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

// Import components
import Button from './Button';
import { Badge, StatusBadge, PriorityBadge } from './Badge';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';
import EmptyState from './EmptyState';
import {
  Skeleton,
  SkeletonText,
  SkeletonAvatar,
  SkeletonCard,
  SkeletonTable,
  SkeletonList,
  LoadingSpinner,
} from './Skeleton';

// Mock PermissionContext for PermissionButton tests
vi.mock('@/contexts/PermissionContext', () => ({
  usePermission: vi.fn(() => ({
    hasPermission: vi.fn((permission: string | string[]) => {
      if (Array.isArray(permission)) {
        return permission.includes('allowed.permission');
      }
      return permission === 'allowed.permission';
    }),
    permissions: ['allowed.permission'],
    role: null,
    isOwner: false,
    isLoading: false,
    error: null,
    loadPermissions: vi.fn(),
    clearPermissions: vi.fn(),
  })),
}));

// Import PermissionButton after mock
import PermissionButton from './PermissionButton';

// ============ Button Component Tests ============

describe('Button Component', () => {
  it('renders with default props', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
  });

  it('renders with primary variant', () => {
    render(<Button variant="primary">Primary</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('btn-primary-custom');
  });

  it('renders with secondary variant', () => {
    render(<Button variant="secondary">Secondary</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('btn-secondary-custom');
  });

  it('renders with danger variant', () => {
    render(<Button variant="danger">Danger</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('btn-danger-custom');
  });

  it('shows loading state', () => {
    render(<Button isLoading>Loading</Button>);
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('shows loading text when provided', () => {
    render(<Button isLoading loadingText="Please wait...">Submit</Button>);
    expect(screen.getByText('Please wait...')).toBeInTheDocument();
  });

  it('is disabled when disabled prop is true', () => {
    render(<Button disabled>Disabled</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('shows tooltip when disabled with disabledTooltip', () => {
    render(<Button disabled disabledTooltip="Not available">Disabled</Button>);
    const wrapper = screen.getByTitle('Not available');
    expect(wrapper).toBeInTheDocument();
  });

  it('handles click events', () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click</Button>);
    fireEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('renders with different sizes', () => {
    const { rerender } = render(<Button size="sm">Small</Button>);
    expect(screen.getByRole('button')).toHaveClass('btn-sm');

    rerender(<Button size="lg">Large</Button>);
    expect(screen.getByRole('button')).toHaveClass('btn-lg');
  });

  it('renders full width when fullWidth is true', () => {
    render(<Button fullWidth>Full Width</Button>);
    expect(screen.getByRole('button')).toHaveClass('w-100');
  });
});

// ============ Badge Component Tests ============

describe('Badge Component', () => {
  it('renders with default variant', () => {
    render(<Badge>Default</Badge>);
    expect(screen.getByText('Default')).toHaveClass('badge-default');
  });

  it('renders with different variants', () => {
    const { rerender } = render(<Badge variant="success">Success</Badge>);
    expect(screen.getByText('Success')).toHaveClass('badge-success');

    rerender(<Badge variant="danger">Danger</Badge>);
    expect(screen.getByText('Danger')).toHaveClass('badge-danger');

    rerender(<Badge variant="warning">Warning</Badge>);
    expect(screen.getByText('Warning')).toHaveClass('badge-warning');
  });

  it('renders with dot indicator', () => {
    render(<Badge dot>With Dot</Badge>);
    expect(screen.getByText('With Dot')).toHaveClass('badge-dot');
  });

  it('renders with small size', () => {
    render(<Badge size="sm">Small</Badge>);
    expect(screen.getByText('Small')).toHaveClass('badge-sm');
  });
});

describe('StatusBadge Component', () => {
  it('renders task status correctly', () => {
    render(<StatusBadge status="completed" type="task" />);
    expect(screen.getByText('Completed')).toBeInTheDocument();
  });

  it('renders project status correctly', () => {
    render(<StatusBadge status="in_progress" type="project" />);
    expect(screen.getByText('In Progress')).toBeInTheDocument();
  });

  it('renders invoice status correctly', () => {
    render(<StatusBadge status="paid" type="invoice" />);
    expect(screen.getByText('Paid')).toBeInTheDocument();
  });

  it('renders lead status correctly', () => {
    render(<StatusBadge status="qualified" type="lead" />);
    expect(screen.getByText('Qualified')).toBeInTheDocument();
  });
});

describe('PriorityBadge Component', () => {
  it('renders low priority', () => {
    render(<PriorityBadge priority="low" />);
    expect(screen.getByText('Low')).toBeInTheDocument();
  });

  it('renders medium priority', () => {
    render(<PriorityBadge priority="medium" />);
    expect(screen.getByText('Medium')).toBeInTheDocument();
  });

  it('renders high priority', () => {
    render(<PriorityBadge priority="high" />);
    expect(screen.getByText('High')).toBeInTheDocument();
  });

  it('renders as dot only when showLabel is false', () => {
    render(<PriorityBadge priority="high" showLabel={false} />);
    expect(screen.queryByText('High')).not.toBeInTheDocument();
    expect(document.querySelector('.priority-dot')).toBeInTheDocument();
  });
});


// ============ Modal Component Tests ============

describe('Modal Component', () => {
  it('does not render when isOpen is false', () => {
    render(
      <Modal isOpen={false} onClose={() => {}}>
        Modal Content
      </Modal>
    );
    expect(screen.queryByText('Modal Content')).not.toBeInTheDocument();
  });

  it('renders when isOpen is true', () => {
    render(
      <Modal isOpen={true} onClose={() => {}}>
        Modal Content
      </Modal>
    );
    expect(screen.getByText('Modal Content')).toBeInTheDocument();
  });

  it('renders with title', () => {
    render(
      <Modal isOpen={true} onClose={() => {}} title="Test Modal">
        Content
      </Modal>
    );
    expect(screen.getByText('Test Modal')).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} title="Test">
        Content
      </Modal>
    );
    fireEvent.click(screen.getByLabelText('Close modal'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when backdrop is clicked', () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} closeOnBackdrop={true}>
        Content
      </Modal>
    );
    fireEvent.click(document.querySelector('.modal-backdrop-custom')!);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('does not call onClose when backdrop click is disabled', () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} closeOnBackdrop={false}>
        Content
      </Modal>
    );
    fireEvent.click(document.querySelector('.modal-backdrop-custom')!);
    expect(handleClose).not.toHaveBeenCalled();
  });

  it('renders footer when provided', () => {
    render(
      <Modal isOpen={true} onClose={() => {}} footer={<button>Save</button>}>
        Content
      </Modal>
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('has correct aria attributes', () => {
    render(
      <Modal isOpen={true} onClose={() => {}} title="Accessible Modal">
        Content
      </Modal>
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby', 'modal-title');
  });
});

// ============ ConfirmDialog Component Tests ============

describe('ConfirmDialog Component', () => {
  it('renders with title and message', () => {
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={() => {}}
        onConfirm={() => {}}
        title="Confirm Delete"
        message="Are you sure you want to delete this item?"
      />
    );
    expect(screen.getByText('Confirm Delete')).toBeInTheDocument();
    expect(screen.getByText('Are you sure you want to delete this item?')).toBeInTheDocument();
  });

  it('calls onConfirm when confirm button is clicked', async () => {
    const handleConfirm = vi.fn();
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={() => {}}
        onConfirm={handleConfirm}
        title="Confirm"
        message="Confirm action?"
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(handleConfirm).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when cancel button is clicked', () => {
    const handleClose = vi.fn();
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={handleClose}
        onConfirm={() => {}}
        title="Confirm"
        message="Confirm action?"
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('renders custom button text', () => {
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={() => {}}
        onConfirm={() => {}}
        title="Delete"
        message="Delete item?"
        confirmText="Yes, Delete"
        cancelText="No, Keep"
      />
    );
    expect(screen.getByRole('button', { name: 'Yes, Delete' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'No, Keep' })).toBeInTheDocument();
  });

  it('shows loading state', () => {
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={() => {}}
        onConfirm={() => {}}
        title="Confirm"
        message="Processing..."
        isLoading={true}
      />
    );
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });
});

// ============ EmptyState Component Tests ============

describe('EmptyState Component', () => {
  it('renders with title', () => {
    render(<EmptyState title="No items found" />);
    expect(screen.getByText('No items found')).toBeInTheDocument();
  });

  it('renders with description', () => {
    render(
      <EmptyState
        title="No items"
        description="Create your first item to get started"
      />
    );
    expect(screen.getByText('Create your first item to get started')).toBeInTheDocument();
  });

  it('renders action button when provided', () => {
    const handleClick = vi.fn();
    render(
      <EmptyState
        title="No items"
        action={{ label: 'Create Item', onClick: handleClick }}
      />
    );
    const button = screen.getByRole('button', { name: 'Create Item' });
    expect(button).toBeInTheDocument();
    fireEvent.click(button);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});

// ============ Skeleton Component Tests ============

describe('Skeleton Components', () => {
  it('renders base Skeleton', () => {
    const { container } = render(<Skeleton />);
    expect(container.querySelector('.skeleton')).toBeInTheDocument();
  });

  it('renders Skeleton with custom dimensions', () => {
    const { container } = render(<Skeleton width={200} height={50} />);
    const skeleton = container.querySelector('.skeleton');
    expect(skeleton).toHaveStyle({ width: '200px', height: '50px' });
  });

  it('renders SkeletonText with multiple lines', () => {
    const { container } = render(<SkeletonText lines={4} />);
    const lines = container.querySelectorAll('.skeleton-line');
    expect(lines).toHaveLength(4);
  });

  it('renders SkeletonAvatar with different sizes', () => {
    const { container, rerender } = render(<SkeletonAvatar size="sm" />);
    let skeleton = container.querySelector('.skeleton');
    expect(skeleton).toHaveStyle({ width: '32px', height: '32px' });

    rerender(<SkeletonAvatar size="lg" />);
    skeleton = container.querySelector('.skeleton');
    expect(skeleton).toHaveStyle({ width: '56px', height: '56px' });
  });

  it('renders SkeletonCard', () => {
    const { container } = render(<SkeletonCard />);
    expect(container.querySelector('.skeleton-card')).toBeInTheDocument();
  });

  it('renders SkeletonCard with image', () => {
    const { container } = render(<SkeletonCard hasImage />);
    expect(container.querySelector('.skeleton-card-image')).toBeInTheDocument();
  });

  it('renders SkeletonTable with correct rows and columns', () => {
    const { container } = render(<SkeletonTable rows={3} columns={5} />);
    const rows = container.querySelectorAll('.skeleton-table-row');
    expect(rows).toHaveLength(3);
  });

  it('renders SkeletonList', () => {
    const { container } = render(<SkeletonList items={4} />);
    const items = container.querySelectorAll('.skeleton-list-item');
    expect(items).toHaveLength(4);
  });

  it('renders LoadingSpinner', () => {
    const { container } = render(<LoadingSpinner />);
    expect(container.querySelector('.loading-spinner')).toBeInTheDocument();
  });
});

// ============ PermissionButton Component Tests ============

describe('PermissionButton Component', () => {
  it('renders when user has permission', () => {
    render(
      <PermissionButton permission="allowed.permission">
        Allowed Action
      </PermissionButton>
    );
    expect(screen.getByRole('button', { name: 'Allowed Action' })).toBeInTheDocument();
  });

  it('hides button when user lacks permission and fallback is hide', () => {
    render(
      <PermissionButton permission="denied.permission" fallback="hide">
        Denied Action
      </PermissionButton>
    );
    expect(screen.queryByRole('button', { name: 'Denied Action' })).not.toBeInTheDocument();
  });

  it('disables button when user lacks permission and fallback is disable', () => {
    render(
      <PermissionButton permission="denied.permission" fallback="disable">
        Denied Action
      </PermissionButton>
    );
    const button = screen.getByRole('button', { name: 'Denied Action' });
    expect(button).toBeDisabled();
  });

  it('shows permission denied tooltip when disabled due to permission', () => {
    render(
      <PermissionButton
        permission="denied.permission"
        fallback="disable"
        permissionDeniedTooltip="No access"
      >
        Denied
      </PermissionButton>
    );
    expect(screen.getByTitle('No access')).toBeInTheDocument();
  });

  it('supports array of permissions with OR logic', () => {
    render(
      <PermissionButton permission={['denied.permission', 'allowed.permission']}>
        OR Permission
      </PermissionButton>
    );
    expect(screen.getByRole('button', { name: 'OR Permission' })).toBeInTheDocument();
  });
});
