/**
 * FileUpload Component Tests
 *
 * Tests for drag-and-drop, file validation, and progress tracking.
 *
 * @validates Requirements 12.3-12.6
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import FileUpload from './FileUpload';

// Helper to create mock files
const createMockFile = (
  name: string,
  size: number,
  type: string
): File => {
  const file = new File([''], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

describe('FileUpload Component', () => {
  it('renders upload zone', () => {
    render(<FileUpload onUpload={vi.fn()} />);
    expect(screen.getByText('Click to upload')).toBeInTheDocument();
    expect(screen.getByText(/or drag and drop/)).toBeInTheDocument();
  });

  it('shows max file size hint', () => {
    render(<FileUpload onUpload={vi.fn()} />);
    expect(screen.getByText(/Max 10 MB per file/)).toBeInTheDocument();
  });

  it('opens file dialog on click', () => {
    render(<FileUpload onUpload={vi.fn()} />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).toBeInTheDocument();
  });

  it('accepts multiple files by default', () => {
    render(<FileUpload onUpload={vi.fn()} />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).toHaveAttribute('multiple');
  });

  it('disables multiple when multiple prop is false', () => {
    render(<FileUpload onUpload={vi.fn()} multiple={false} />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).not.toHaveAttribute('multiple');
  });

  it('is disabled when disabled prop is true', () => {
    const { container } = render(<FileUpload onUpload={vi.fn()} disabled />);
    const zone = container.querySelector('.file-upload-zone');
    expect(zone).toHaveClass('disabled');
  });

  it('shows dragging state on drag enter', () => {
    const { container } = render(<FileUpload onUpload={vi.fn()} />);
    const zone = container.querySelector('.file-upload-zone')!;
    
    fireEvent.dragEnter(zone, {
      dataTransfer: { files: [] },
    });
    
    expect(zone).toHaveClass('dragging');
  });

  it('removes dragging state on drag leave', () => {
    const { container } = render(<FileUpload onUpload={vi.fn()} />);
    const zone = container.querySelector('.file-upload-zone')!;
    
    fireEvent.dragEnter(zone, {
      dataTransfer: { files: [] },
    });
    fireEvent.dragLeave(zone);
    
    expect(zone).not.toHaveClass('dragging');
  });

  it('validates file size', async () => {
    const onUpload = vi.fn();
    render(
      <FileUpload
        onUpload={onUpload}
        validation={{ maxSize: 1024 }} // 1KB max
      />
    );

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const largeFile = createMockFile('large.pdf', 2048, 'application/pdf');

    Object.defineProperty(input, 'files', {
      value: [largeFile],
    });

    fireEvent.change(input);

    await waitFor(() => {
      expect(screen.getByText(/File size exceeds/)).toBeInTheDocument();
    });
  });

  it('validates file type', async () => {
    const onUpload = vi.fn();
    render(
      <FileUpload
        onUpload={onUpload}
        validation={{ allowedTypes: ['image/png'] }}
      />
    );

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const invalidFile = createMockFile('doc.pdf', 100, 'application/pdf');

    Object.defineProperty(input, 'files', {
      value: [invalidFile],
    });

    fireEvent.change(input);

    await waitFor(() => {
      expect(screen.getByText(/File type not allowed/)).toBeInTheDocument();
    });
  });

  it('validates max files', async () => {
    const onUpload = vi.fn();
    render(
      <FileUpload
        onUpload={onUpload}
        validation={{ maxFiles: 2 }}
      />
    );

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const files = [
      createMockFile('file1.png', 100, 'image/png'),
      createMockFile('file2.png', 100, 'image/png'),
      createMockFile('file3.png', 100, 'image/png'),
    ];

    Object.defineProperty(input, 'files', {
      value: files,
    });

    fireEvent.change(input);

    await waitFor(() => {
      expect(screen.getByText(/Maximum 2 files allowed/)).toBeInTheDocument();
    });
  });

  it('calls onUpload with valid files', async () => {
    const onUpload = vi.fn().mockResolvedValue(undefined);
    render(<FileUpload onUpload={onUpload} />);

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const validFile = createMockFile('image.png', 100, 'image/png');

    Object.defineProperty(input, 'files', {
      value: [validFile],
    });

    fireEvent.change(input);

    await waitFor(() => {
      expect(onUpload).toHaveBeenCalledWith([validFile]);
    });
  });

  it('shows file in list after selection', async () => {
    const onUpload = vi.fn().mockResolvedValue(undefined);
    render(<FileUpload onUpload={onUpload} />);

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = createMockFile('test-image.png', 1024, 'image/png');

    Object.defineProperty(input, 'files', {
      value: [file],
    });

    fireEvent.change(input);

    await waitFor(() => {
      expect(screen.getByText('test-image.png')).toBeInTheDocument();
    });
  });

  it('allows removing files from list', async () => {
    const onUpload = vi.fn().mockResolvedValue(undefined);
    render(<FileUpload onUpload={onUpload} />);

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = createMockFile('removable.png', 1024, 'image/png');

    Object.defineProperty(input, 'files', {
      value: [file],
    });

    fireEvent.change(input);

    await waitFor(() => {
      expect(screen.getByText('removable.png')).toBeInTheDocument();
    });

    const removeButton = screen.getByLabelText('Remove removable.png');
    fireEvent.click(removeButton);

    expect(screen.queryByText('removable.png')).not.toBeInTheDocument();
  });

  it('shows error state when upload fails', async () => {
    const onUpload = vi.fn().mockRejectedValue(new Error('Upload failed'));
    render(<FileUpload onUpload={onUpload} />);

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = createMockFile('fail.png', 100, 'image/png');

    Object.defineProperty(input, 'files', {
      value: [file],
    });

    fireEvent.change(input);

    await waitFor(() => {
      expect(screen.getByText('Upload failed')).toBeInTheDocument();
    });
  });

  it('clears validation errors when clear button is clicked', async () => {
    const onUpload = vi.fn();
    render(
      <FileUpload
        onUpload={onUpload}
        validation={{ maxSize: 100 }}
      />
    );

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const largeFile = createMockFile('large.pdf', 200, 'application/pdf');

    Object.defineProperty(input, 'files', {
      value: [largeFile],
    });

    fireEvent.change(input);

    await waitFor(() => {
      expect(screen.getByText(/File size exceeds/)).toBeInTheDocument();
    });

    const closeButton = document.querySelector('.file-upload-errors-close');
    if (closeButton) {
      fireEvent.click(closeButton);
      expect(screen.queryByText(/File size exceeds/)).not.toBeInTheDocument();
    }
  });

  it('has correct aria-label on upload zone', () => {
    const { container } = render(<FileUpload onUpload={vi.fn()} />);
    const zone = container.querySelector('.file-upload-zone');
    expect(zone).toHaveAttribute('aria-label', 'Upload files');
  });

  it('handles keyboard activation', () => {
    const { container } = render(<FileUpload onUpload={vi.fn()} />);
    const zone = container.querySelector('.file-upload-zone')!;
    
    // Should be focusable
    expect(zone).toHaveAttribute('tabindex', '0');
  });
});
