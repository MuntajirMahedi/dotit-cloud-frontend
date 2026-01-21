/**
 * DataTable Component Tests
 *
 * Tests for sortable columns, pagination, row click handler, and responsive behavior.
 *
 * @validates Requirements 5.5, 23.3
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import DataTable, { TableColumn } from './DataTable';

interface TestItem {
  id: string;
  name: string;
  status: string;
  count: number;
}

const testData: TestItem[] = [
  { id: '1', name: 'Item 1', status: 'active', count: 10 },
  { id: '2', name: 'Item 2', status: 'inactive', count: 20 },
  { id: '3', name: 'Item 3', status: 'active', count: 30 },
];

const testColumns: TableColumn<TestItem>[] = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'status', header: 'Status' },
  { key: 'count', header: 'Count', sortable: true },
];

describe('DataTable Component', () => {
  let originalInnerWidth: number;

  beforeEach(() => {
    originalInnerWidth = window.innerWidth;
  });

  afterEach(() => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: originalInnerWidth,
    });
  });

  it('renders table with data', () => {
    render(
      <DataTable
        data={testData}
        columns={testColumns}
        keyExtractor={(item) => item.id}
      />
    );
    expect(screen.getByText('Item 1')).toBeInTheDocument();
    expect(screen.getByText('Item 2')).toBeInTheDocument();
    expect(screen.getByText('Item 3')).toBeInTheDocument();
  });

  it('renders column headers', () => {
    render(
      <DataTable
        data={testData}
        columns={testColumns}
        keyExtractor={(item) => item.id}
      />
    );
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Count')).toBeInTheDocument();
  });

  it('shows loading state', () => {
    const { container } = render(
      <DataTable
        data={[]}
        columns={testColumns}
        keyExtractor={(item) => item.id}
        isLoading={true}
      />
    );
    expect(container.querySelector('.skeleton-table')).toBeInTheDocument();
  });

  it('shows empty state when no data', () => {
    render(
      <DataTable
        data={[]}
        columns={testColumns}
        keyExtractor={(item) => item.id}
      />
    );
    expect(screen.getByText('No data found')).toBeInTheDocument();
  });

  it('shows custom empty state', () => {
    render(
      <DataTable
        data={[]}
        columns={testColumns}
        keyExtractor={(item) => item.id}
        emptyState={<div>Custom empty message</div>}
      />
    );
    expect(screen.getByText('Custom empty message')).toBeInTheDocument();
  });

  it('handles row click', () => {
    const handleRowClick = vi.fn();
    render(
      <DataTable
        data={testData}
        columns={testColumns}
        keyExtractor={(item) => item.id}
        onRowClick={handleRowClick}
      />
    );
    fireEvent.click(screen.getByText('Item 1'));
    expect(handleRowClick).toHaveBeenCalledWith(testData[0]);
  });

  it('handles sorting when sortable column is clicked', () => {
    const handleSort = vi.fn();
    render(
      <DataTable
        data={testData}
        columns={testColumns}
        keyExtractor={(item) => item.id}
        sorting={{
          sortBy: 'name',
          sortDirection: 'asc',
          onSort: handleSort,
        }}
      />
    );
    fireEvent.click(screen.getByText('Name'));
    expect(handleSort).toHaveBeenCalledWith('name', 'desc');
  });

  it('toggles sort direction', () => {
    const handleSort = vi.fn();
    const { rerender } = render(
      <DataTable
        data={testData}
        columns={testColumns}
        keyExtractor={(item) => item.id}
        sorting={{
          sortBy: 'count',
          sortDirection: 'asc',
          onSort: handleSort,
        }}
      />
    );

    fireEvent.click(screen.getByText('Count'));
    expect(handleSort).toHaveBeenCalledWith('count', 'desc');

    rerender(
      <DataTable
        data={testData}
        columns={testColumns}
        keyExtractor={(item) => item.id}
        sorting={{
          sortBy: 'count',
          sortDirection: 'desc',
          onSort: handleSort,
        }}
      />
    );

    fireEvent.click(screen.getByText('Count'));
    expect(handleSort).toHaveBeenCalledWith('count', 'asc');
  });

  it('renders pagination when provided', () => {
    const { container } = render(
      <DataTable
        data={testData}
        columns={testColumns}
        keyExtractor={(item) => item.id}
        pagination={{
          page: 1,
          limit: 10,
          total: 30,
          totalPages: 3,
          onPageChange: vi.fn(),
        }}
      />
    );
    // Check pagination container exists
    expect(container.querySelector('.data-table-pagination')).toBeInTheDocument();
    expect(container.querySelector('.pagination-info')).toBeInTheDocument();
    expect(container.querySelector('.pagination-controls')).toBeInTheDocument();
  });

  it('handles pagination page change', () => {
    const handlePageChange = vi.fn();
    render(
      <DataTable
        data={testData}
        columns={testColumns}
        keyExtractor={(item) => item.id}
        pagination={{
          page: 1,
          limit: 10,
          total: 30,
          totalPages: 3,
          onPageChange: handlePageChange,
        }}
      />
    );
    fireEvent.click(screen.getByLabelText(/go to next page/i));
    expect(handlePageChange).toHaveBeenCalledWith(2);
  });

  it('disables previous button on first page', () => {
    render(
      <DataTable
        data={testData}
        columns={testColumns}
        keyExtractor={(item) => item.id}
        pagination={{
          page: 1,
          limit: 10,
          total: 30,
          totalPages: 3,
          onPageChange: vi.fn(),
        }}
      />
    );
    expect(screen.getByLabelText(/go to previous page/i)).toBeDisabled();
  });

  it('disables next button on last page', () => {
    render(
      <DataTable
        data={testData}
        columns={testColumns}
        keyExtractor={(item) => item.id}
        pagination={{
          page: 3,
          limit: 10,
          total: 30,
          totalPages: 3,
          onPageChange: vi.fn(),
        }}
      />
    );
    expect(screen.getByLabelText(/go to next page/i)).toBeDisabled();
  });

  it('uses custom render function for columns', () => {
    const columnsWithRender: TableColumn<TestItem>[] = [
      {
        key: 'name',
        header: 'Name',
        render: (item) => <strong data-testid="custom-render">{item.name}</strong>,
      },
    ];
    render(
      <DataTable
        data={testData}
        columns={columnsWithRender}
        keyExtractor={(item) => item.id}
      />
    );
    expect(screen.getAllByTestId('custom-render')).toHaveLength(3);
  });

  it('has correct aria-sort attribute on sorted column', () => {
    render(
      <DataTable
        data={testData}
        columns={testColumns}
        keyExtractor={(item) => item.id}
        sorting={{
          sortBy: 'name',
          sortDirection: 'asc',
          onSort: vi.fn(),
        }}
      />
    );
    const nameHeader = screen.getByText('Name').closest('th');
    expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
  });
});
