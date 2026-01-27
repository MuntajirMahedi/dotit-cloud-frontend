/**
 * InvoicesPage
 *
 * Main invoices listing page with:
 * - Table view with status badges
 * - Filters (status, client, date range)
 * - Search and sort functionality
 *
 * @validates Requirements 7.1, 7.2
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Filter,
  X,
  Calendar,
  FileText,
  CheckCircle,
  Clock,
  AlertCircle,
} from 'lucide-react';
import {
  Button,
  DataTable,
  StatusBadge,
  EmptyState,
  useToast,
  PermissionButton,
  Breadcrumb,
} from '@/components/common';
import { InvoiceForm } from '@/components/invoice';
import { invoiceApi, type InvoiceFilters } from '@/api/invoice.api';
import { userApi } from '@/api/user.api';
import type { Invoice, InvoiceStatus, User, Project } from '@/types/api.types';
import type { TableColumn, SortDirection } from '@/components/common/DataTable';
import { format } from 'date-fns';

// ============ Types ============

interface FilterState {
  status: InvoiceStatus | '';
  client: string;
  search: string;
  startDate: string;
  endDate: string;
}

interface PaginationState {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ============ Constants ============

const STATUS_OPTIONS: { value: InvoiceStatus | ''; label: string }[] = [
  { value: '', label: 'All Statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' },
];

const DEFAULT_FILTERS: FilterState = {
  status: '',
  client: '',
  search: '',
  startDate: '',
  endDate: '',
};

// ============ Component ============

export const InvoicesPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  // View state
  const [showFilters, setShowFilters] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Data state
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter state
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState('');

  // Pagination state
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  // Sorting state
  const [sortBy, setSortBy] = useState<string>('createdAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  /**
   * Build API filters from state
   */
  const buildApiFilters = useCallback((): InvoiceFilters => {
    const apiFilters: InvoiceFilters = {
      page: pagination.page,
      limit: pagination.limit,
      sortBy,
      sortOrder: sortDirection,
    };

    if (filters.status) apiFilters.status = filters.status;
    if (filters.client) apiFilters.client = filters.client;
    if (filters.search) apiFilters.search = filters.search;
    if (filters.startDate) apiFilters.startDate = filters.startDate;
    if (filters.endDate) apiFilters.endDate = filters.endDate;

    return apiFilters;
  }, [filters, pagination.page, pagination.limit, sortBy, sortDirection]);

  /**
   * Fetch invoices from API
   */
  const fetchInvoices = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await invoiceApi.getInvoices(buildApiFilters());

      if (response.data.success) {
        setInvoices(response.data.data || []);
        if (response.data.pagination) {
          setPagination((prev) => ({
            ...prev,
            total: response.data.pagination.total,
            totalPages: response.data.pagination.totalPages,
          }));
        }
      }
    } catch (error) {
      console.error('Error fetching invoices:', error);
    } finally {
      setIsLoading(false);
    }
  }, [buildApiFilters]);

  /**
   * Fetch clients for filter dropdown
   */
  const fetchClients = useCallback(async () => {
    try {
      const response = await userApi.getUsers({ isActive: true, limit: 100 });
      if (response.data.success) {
        setClients(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching clients:', error);
    }
  }, []);

  /**
   * Initialize from URL params
   */
  useEffect(() => {
    const status = searchParams.get('status') as InvoiceStatus | null;
    const client = searchParams.get('client');
    const search = searchParams.get('search');

    setFilters((prev) => ({
      ...prev,
      status: status || '',
      client: client || '',
      search: search || '',
    }));
    setSearchInput(search || '');

    // Check for create route
    if (window.location.pathname.endsWith('/new')) {
      setShowCreateModal(true);
    }
  }, [searchParams]);

  /**
   * Fetch data on mount and filter changes
   */
  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  /**
   * Handle search submit
   */
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput }));
    setPagination((prev) => ({ ...prev, page: 1 }));

    const params = new URLSearchParams(searchParams);
    if (searchInput) {
      params.set('search', searchInput);
    } else {
      params.delete('search');
    }
    setSearchParams(params);
  };

  /**
   * Handle filter changes
   */
  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, page: 1 }));

    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    setSearchParams(params);
  };

  /**
   * Clear all filters
   */
  const handleClearFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSearchInput('');
    setPagination((prev) => ({ ...prev, page: 1 }));
    setSearchParams(new URLSearchParams());
  };

  /**
   * Handle sort change
   */
  const handleSort = (key: string, direction: SortDirection) => {
    setSortBy(key);
    setSortDirection(direction);
  };

  /**
   * Handle page change
   */
  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, page }));
  };

  /**
   * Handle invoice click - navigate to detail
   */
  const handleInvoiceClick = (invoice: Invoice) => {
    navigate(`/invoices/${invoice._id}`);
  };

  /**
   * Handle invoice created
   */
  const handleInvoiceCreated = (invoice: Invoice) => {
    setShowCreateModal(false);
    toast.success('Invoice created successfully');
    setInvoices((prev) => [invoice, ...prev]);
    setPagination((prev) => ({ ...prev, total: prev.total + 1 }));
  };

  /**
   * Check if any filters are active
   */
  const hasActiveFilters = useMemo(() => {
    return (
      filters.status !== '' ||
      filters.client !== '' ||
      filters.search !== '' ||
      filters.startDate !== '' ||
      filters.endDate !== ''
    );
  }, [filters]);

  /**
   * Get client name helper
   */
  const getClientName = (client: string | User | undefined): string => {
    if (!client) return 'No client';
    if (typeof client === 'string') {
      const found = clients.find((c) => c._id === client);
      return found?.name || 'Unknown';
    }
    return client.name;
  };

  /**
   * Get project name helper
   */
  const getProjectName = (project: string | Project | undefined): string => {
    if (!project) return 'No project';
    if (typeof project === 'string') return project;
    return project.name;
  };

  /**
   * Format currency
   */
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  /**
   * Table columns configuration
   */
  const columns: TableColumn<Invoice>[] = useMemo(
    () => [
      {
        key: 'invoiceNumber',
        header: 'Invoice #',
        sortable: true,
        width: '120px',
        render: (invoice) => (
          <span className="invoice-number">{invoice.invoiceNumber}</span>
        ),
      },
      {
        key: 'client',
        header: 'Client',
        sortable: true,
        render: (invoice) => (
          <div className="client-cell">
            <span className="client-name">{getClientName(invoice.client)}</span>
          </div>
        ),
      },
      {
        key: 'project',
        header: 'Project',
        sortable: false,
        render: (invoice) => (
          <span className="project-name">{getProjectName(invoice.project)}</span>
        ),
        mobileHidden: true,
      },
      {
        key: 'grandTotal',
        header: 'Amount',
        sortable: true,
        width: '120px',
        render: (invoice) => (
          <span className="invoice-amount">{formatCurrency(invoice.grandTotal)}</span>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        sortable: true,
        width: '120px',
        render: (invoice) => (
          <StatusBadge status={invoice.status} type="invoice" />
        ),
      },
      {
        key: 'dueDate',
        header: 'Due Date',
        sortable: true,
        width: '120px',
        render: (invoice) => {
          if (!invoice.dueDate) return <span className="text-muted">No due date</span>;
          const isOverdue =
            new Date(invoice.dueDate) < new Date() && invoice.status !== 'paid';
          return (
            <span className={isOverdue ? 'text-danger' : ''}>
              {format(new Date(invoice.dueDate), 'MMM d, yyyy')}
            </span>
          );
        },
        mobileHidden: true,
      },
      {
        key: 'createdAt',
        header: 'Created',
        sortable: true,
        width: '120px',
        render: (invoice) => (
          <span className="text-muted">
            {invoice.createdAt ? format(new Date(invoice.createdAt), 'MMM d, yyyy') : '-'}
          </span>
        ),
        mobileHidden: true,
      },
    ],
    [clients]
  );

  return (
    <div className="invoices-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Invoices' }
      ]} />

      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Invoices</h1>
          <p className="page-subtitle">
            Create and manage invoices for your clients.
          </p>
        </div>
        <PermissionButton
          permission="invoice.create"
          onClick={() => setShowCreateModal(true)}
          leftIcon={<Plus size={18} />}
        >
          New Invoice
        </PermissionButton>
      </div>

      {/* KPI Summary Cards */}
      <div className="invoice-kpi-cards">
        <div className="kpi-card kpi-total">
          <div className="kpi-header">
            <h3 className="kpi-title">Total Invoices</h3>
            <div className="kpi-icon">
              <FileText size={20} />
            </div>
          </div>
          <div className="kpi-value">{pagination.total}</div>
          <div className="kpi-subtitle">All invoices</div>
        </div>

        <div className="kpi-card kpi-paid">
          <div className="kpi-header">
            <h3 className="kpi-title">Total Paid</h3>
            <div className="kpi-icon">
              <CheckCircle size={20} />
            </div>
          </div>
          <div className="kpi-value">
            {formatCurrency(
              invoices
                .filter((inv) => inv.status === 'paid')
                .reduce((sum, inv) => sum + inv.grandTotal, 0)
            )}
          </div>
          <div className="kpi-subtitle">Received payments</div>
        </div>

        <div className="kpi-card kpi-pending">
          <div className="kpi-header">
            <h3 className="kpi-title">Pending</h3>
            <div className="kpi-icon">
              <Clock size={20} />
            </div>
          </div>
          <div className="kpi-value">
            {formatCurrency(
              invoices
                .filter((inv) => inv.status === 'sent' || inv.status === 'draft')
                .reduce((sum, inv) => sum + inv.grandTotal, 0)
            )}
          </div>
          <div className="kpi-subtitle">Awaiting payment</div>
        </div>

        <div className="kpi-card kpi-overdue">
          <div className="kpi-header">
            <h3 className="kpi-title">Overdue</h3>
            <div className="kpi-icon">
              <AlertCircle size={20} />
            </div>
          </div>
          <div className="kpi-value">
            {formatCurrency(
              invoices
                .filter((inv) => {
                   // Count as overdue if status is 'overdue' OR if date is past and unpaid
                   const isOverdue = inv.status === 'overdue' || 
                      (inv.dueDate && new Date(inv.dueDate) < new Date() && inv.status !== 'paid');
                   return isOverdue;
                })
                .reduce((sum, inv) => sum + inv.grandTotal, 0)
            )}
          </div>
          <div className="kpi-subtitle">Past due date</div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="invoices-toolbar">
        {/* Search */}
        <form onSubmit={handleSearch} className="search-form">
          <div className="search-input-wrapper">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder="Search invoices..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="search-input"
              aria-label="Search invoices"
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
        <div className="toolbar-actions">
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
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="filters-panel">
          <div className="filters-grid">
            {/* Status Filter */}
            <div className="filter-group">
              <label htmlFor="status-filter" className="filter-label">
                Status
              </label>
              <select
                id="status-filter"
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="filter-select"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Client Filter */}
            <div className="filter-group">
              <label htmlFor="client-filter" className="filter-label">
                Client
              </label>
              <select
                id="client-filter"
                value={filters.client}
                onChange={(e) => handleFilterChange('client', e.target.value)}
                className="filter-select"
              >
                <option value="">All Clients</option>
                {clients.map((client) => (
                  <option key={client._id} value={client._id}>
                    {client.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Date Range Filters */}
            <div className="filter-group">
              <label htmlFor="start-date-filter" className="filter-label">
                From Date
              </label>
              <div className="date-input-wrapper">
                <Calendar size={16} className="date-icon" />
                <input
                  type="date"
                  id="start-date-filter"
                  value={filters.startDate}
                  onChange={(e) => handleFilterChange('startDate', e.target.value)}
                  className="filter-input"
                />
              </div>
            </div>

            <div className="filter-group">
              <label htmlFor="end-date-filter" className="filter-label">
                To Date
              </label>
              <div className="date-input-wrapper">
                <Calendar size={16} className="date-icon" />
                <input
                  type="date"
                  id="end-date-filter"
                  value={filters.endDate}
                  onChange={(e) => handleFilterChange('endDate', e.target.value)}
                  className="filter-input"
                />
              </div>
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
      <div className="invoices-content">
        <DataTable
          data={invoices}
          columns={columns}
          isLoading={isLoading}
          keyExtractor={(invoice) => invoice._id}
          onRowClick={handleInvoiceClick}
          pagination={{
            page: pagination.page,
            limit: pagination.limit,
            total: pagination.total,
            totalPages: pagination.totalPages,
            onPageChange: handlePageChange,
          }}
          sorting={{
            sortBy,
            sortDirection,
            onSort: handleSort,
          }}
          emptyState={
            <EmptyState
              icon={FileText}
              title="No invoices found"
              description={
                hasActiveFilters
                  ? "Try adjusting your filters to find what you're looking for."
                  : 'Get started by creating your first invoice.'
              }
              action={
                !hasActiveFilters
                  ? {
                    label: 'Create Invoice',
                    onClick: () => setShowCreateModal(true),
                  }
                  : undefined
              }
            />
          }
        />
      </div>

      {/* Create Invoice Modal */}
      {showCreateModal && (
        <InvoiceForm
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={handleInvoiceCreated}
        />
      )}
    </div>
  );
};

export default InvoicesPage;
