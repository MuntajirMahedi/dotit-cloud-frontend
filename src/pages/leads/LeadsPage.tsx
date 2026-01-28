/**
 * LeadsPage
 *
 * Main leads listing page with:
 * - Kanban board view with 5 columns: New, Contacted, Qualified, Converted, Lost
 * - Drag-and-drop status updates
 * - Filters (status, assignee, source)
 * - View Toggle (List/Kanban)
 *
 * @validates Requirements 8.1, 8.2, 8.3
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Filter,
  X,
  Users,
  UserCheck,
  Phone,
  TrendingUp,
  LayoutGrid,
  List as ListIcon,
} from 'lucide-react';
import {
  Button,
  EmptyState,
  useToast,
  PermissionButton,
  Breadcrumb,
  ConfirmDialog,
} from '@/components/common';
import { LeadKanbanBoard } from '@/components/lead/LeadKanbanBoard';
import { LeadListView } from '@/components/lead/LeadListView';
import { LeadForm } from '@/components/lead/LeadForm';
import { LeadConvertModal } from '@/components/lead/LeadConvertModal';
import { leadApi, type LeadFilters } from '@/api/lead.api';
import { userApi } from '@/api/user.api';
import type { Lead, LeadStatus, User } from '@/types/api.types';
import { useDebounce } from '@/hooks/useDebounce';

// ============ Types ============

interface FilterState {
  status: LeadStatus | '';
  assignee: string;
  source: string;
  search: string;
}

// ============ Constants ============

const STATUS_OPTIONS: { value: LeadStatus | ''; label: string }[] = [
  { value: '', label: 'All Statuses' },
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'converted', label: 'Converted' },
  { value: 'lost', label: 'Lost' },
];

const SOURCE_OPTIONS = [
  { value: '', label: 'All Sources' },
  { value: 'Website', label: 'Website' },
  { value: 'Referral', label: 'Referral' },
  { value: 'Social Media', label: 'Social Media' },
  { value: 'Email Campaign', label: 'Email Campaign' },
  { value: 'Cold Call', label: 'Cold Call' },
  { value: 'Trade Show', label: 'Trade Show' },
  { value: 'Advertisement', label: 'Advertisement' },
  { value: 'Other', label: 'Other' },
];

const DEFAULT_FILTERS: FilterState = {
  status: '',
  assignee: '',
  source: '',
  search: '',
};

// ============ Component ============

export const LeadsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  // View Mode State
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('list');

  // Load view mode from local storage
  useEffect(() => {
    const savedView = localStorage.getItem('leadsViewMode');
    if (savedView === 'kanban' || savedView === 'list') {
      setViewMode(savedView);
    }
  }, []);

  const handleViewModeChange = (mode: 'kanban' | 'list') => {
    setViewMode(mode);
    localStorage.setItem('leadsViewMode', mode);
  };

  // Modal state
  const [showFilters, setShowFilters] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createDefaultStatus, setCreateDefaultStatus] = useState<LeadStatus>('new');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [leadToConvert, setLeadToConvert] = useState<Lead | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);

  // Data state
  const [leads, setLeads] = useState<Lead[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter state
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);

  /**
   * Build API filters from state
   */
  const buildApiFilters = useCallback((): LeadFilters => {
    const apiFilters: LeadFilters = {
      limit: 200, // Load all leads for Kanban view
    };

    if (filters.status) apiFilters.status = filters.status;
    if (filters.assignee) apiFilters.assignedTo = filters.assignee;
    if (filters.source) apiFilters.source = filters.source;
    if (filters.search) apiFilters.search = filters.search;

    return apiFilters;
  }, [filters]);

  /**
   * Fetch leads from API
   */
  const fetchLeads = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await leadApi.getLeads(buildApiFilters());

      if (response.data.success) {
        setLeads(response.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching leads:', error);
    } finally {
      setIsLoading(false);
    }
  }, [buildApiFilters]);

  /**
   * Fetch users for filters
   */
  const fetchUsers = useCallback(async () => {
    try {
      const response = await userApi.getUsers({ isActive: true, limit: 100 });
      if (response.data.success) {
        setUsers(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  }, []);

  /**
   * Initialize from URL params
   */
  useEffect(() => {
    const status = searchParams.get('status') as LeadStatus | null;
    const assignee = searchParams.get('assignee');
    const source = searchParams.get('source');
    const search = searchParams.get('search');

    setFilters((prev) => ({
      ...prev,
      status: status || '',
      assignee: assignee || '',
      source: source || '',
      // search: search || '', // Handled by debouncedSearch effect
    }));
    setSearchInput(search || '');

    // Check for create route
    if (window.location.pathname.endsWith('/new')) {
      setShowCreateModal(true);
    }
  }, [searchParams]);

  /**
   * Effect to update filters when debounced search changes
   * This replaces the manual handleSearch submit
   */
  useEffect(() => {
    setFilters((prev) => {
      if (prev.search === debouncedSearch) return prev;
      return { ...prev, search: debouncedSearch };
    });
    
    // Update URL params
    const params = new URLSearchParams(searchParams);
    if (debouncedSearch) {
      params.set('search', debouncedSearch);
    } else {
      params.delete('search');
    }
    setSearchParams(params);
  }, [debouncedSearch, searchParams, setSearchParams]);

  /**
   * Handle Deep Linking (Open Lead Modal from URL)
   */
  useEffect(() => {
    const leadId = searchParams.get('leadId');
    if (leadId && !showCreateModal) {
      // 1. Try to find in existing leads
      const existingLead = leads.find(l => l._id === leadId);
      
      if (existingLead) {
        setSelectedLead(existingLead);
        setShowCreateModal(true);
      } else {
        // 2. If not found, fetch specifically
        leadApi.getLead(leadId)
          .then(response => {
            if (response.data.success) {
              setSelectedLead(response.data.data);
              setShowCreateModal(true);
            }
          })
          .catch(err => {
            console.error('Failed to load deep-linked lead:', err);
            toast.error('Lead not found or has been deleted');
          });
      }
    }
  }, [searchParams, leads, showCreateModal]);

  /**
   * Fetch data on mount and filter changes
   */
  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  /**
   * Handle search input change (now just updates state, effect handles debounce)
   */
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchInput(e.target.value);
  };

  /**
   * Handle filter changes
   */
  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));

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
    setSearchParams(new URLSearchParams());
  };

  /**
   * Handle lead click - open detailed page
   */
  const handleLeadClick = (lead: Lead) => {
    navigate(`/leads/${lead._id}`);
  };

  /**
   * Handle add lead from Kanban column
   */
  const handleAddLead = (status: LeadStatus) => {
    setCreateDefaultStatus(status);
    setSelectedLead(null);
    setShowCreateModal(true);
  };

  /**
   * Handle lead move (drag-drop) with optimistic update
   * @validates Requirements 8.3
   */
  const handleLeadMove = async (leadId: string, newStatus: LeadStatus) => {
    // Store previous state for rollback
    const previousLeads = [...leads];

    // Optimistic update
    setLeads((prev) =>
      prev.map((lead) =>
        lead._id === leadId ? { ...lead, status: newStatus } : lead
      )
    );

    try {
      const response = await leadApi.updateStatus(leadId, newStatus);

      if (response.data.success) {
        // Update with server response
        setLeads((prev) =>
          prev.map((lead) =>
            lead._id === leadId ? response.data.data : lead
          )
        );
        toast.success('Lead moved successfully');
      }
    } catch (error) {
      // Rollback on failure
      setLeads(previousLeads);
      toast.error('Failed to move lead. Changes have been reverted.');
      console.error('Error moving lead:', error);
    }
  };

  /**
   * Handle delete click
   */
  const handleDeleteClick = (lead: Lead) => {
    setLeadToDelete(lead);
    setShowDeleteDialog(true);
  };

  /**
   * Confirm Delete Lead
   */
  const handleConfirmDelete = async () => {
    if (!leadToDelete) return;

    try {
      await leadApi.deleteLead(leadToDelete._id);
      
      // Update local state
      setLeads((prev) => prev.filter((l) => l._id !== leadToDelete._id));
      
      toast.success('Lead deleted successfully');
      setShowDeleteDialog(false);
      setLeadToDelete(null);
    } catch (error) {
      console.error('Error deleting lead:', error);
      toast.error('Failed to delete lead');
    }
  };

  /**
   * Handle lead created/updated
   */
  const handleLeadSuccess = (lead: Lead) => {
    setShowCreateModal(false);
    setSelectedLead(null);

    // Check if it's an update or create
    const existingIndex = leads.findIndex((l) => l._id === lead._id);
    if (existingIndex >= 0) {
      setLeads((prev) =>
        prev.map((l) => (l._id === lead._id ? lead : l))
      );
    } else {
      setLeads((prev) => [lead, ...prev]);
    }
  };

  /**
   * Handle lead conversion success
   */
  const handleConvertSuccess = (lead: Lead) => {
    setShowConvertModal(false);
    setLeadToConvert(null);

    // Update the lead in the list
    setLeads((prev) =>
      prev.map((l) => (l._id === lead._id ? lead : l))
    );

    toast.success('Lead converted to client successfully!');
  };

  /**
   * Check if any filters are active
   */
  const hasActiveFilters = useMemo(() => {
    return (
      filters.status !== '' ||
      filters.assignee !== '' ||
      filters.source !== '' ||
      filters.search !== ''
    );
  }, [filters]);

  return (
    <div className="leads-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'CRM', path: '/crm' },
        { label: 'Leads' }
      ]} />

      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Leads</h1>
          <p className="page-subtitle">
            Track and manage your sales pipeline.
          </p>
        </div>
        <PermissionButton
          permission="lead.create"
          onClick={() => {
            setCreateDefaultStatus('new');
            setSelectedLead(null);
            setShowCreateModal(true);
          }}
          leftIcon={<Plus size={18} />}
        >
          New Lead
        </PermissionButton>
      </div>

      {/* KPI Summary Cards */}
      <div className="lead-kpi-cards">
        <div className="kpi-card kpi-total">
          <div className="kpi-header">
            <h3 className="kpi-title">Total Leads</h3>
            <div className="kpi-icon">
              <Users size={20} />
            </div>
          </div>
          <div className="kpi-value">{leads.length}</div>
          <div className="kpi-subtitle">All active leads</div>
        </div>

        <div className="kpi-card kpi-qualified">
          <div className="kpi-header">
            <h3 className="kpi-title">Qualified</h3>
            <div className="kpi-icon">
              <UserCheck size={20} />
            </div>
          </div>
          <div className="kpi-value">
            {leads.filter((lead) => lead.status === 'qualified').length}
          </div>
          <div className="kpi-subtitle">Ready to convert</div>
        </div>

        <div className="kpi-card kpi-contacted">
          <div className="kpi-header">
            <h3 className="kpi-title">Contacted</h3>
            <div className="kpi-icon">
              <Phone size={20} />
            </div>
          </div>
          <div className="kpi-value">
            {leads.filter((lead) => lead.status === 'contacted').length}
          </div>
          <div className="kpi-subtitle">In follow-up</div>
        </div>

        <div className="kpi-card kpi-conversion">
          <div className="kpi-header">
            <h3 className="kpi-title">Conversion Rate</h3>
            <div className="kpi-icon">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="kpi-value">
            {leads.length > 0
              ? `${Math.round(
                (leads.filter((lead) => lead.status === 'converted').length /
                  leads.length) *
                100
              )}%`
              : '0%'}
          </div>
          <div className="kpi-subtitle">Success metric</div>
        </div>
      </div>

       {/* View Toggle & Toolbar */}
       <div className="leads-toolbar-container">
        {/* View Toggle */}
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => handleViewModeChange('list')}
            aria-label="List View"
            title="List View"
          >
            <ListIcon size={18} />
          </button>
          <button
            className={`view-toggle-btn ${viewMode === 'kanban' ? 'active' : ''}`}
            onClick={() => handleViewModeChange('kanban')}
            aria-label="Board View"
            title="Board View"
          >
            <LayoutGrid size={18} />
          </button>
        </div>

        {/* Search & Filters */}
        <div className="leads-toolbar">
         {/* Search */}
        <div className="search-form">
          <div className="search-input-wrapper">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder="Search leads..."
              value={searchInput}
              onChange={handleSearchChange}
              className="search-input"
              aria-label="Search leads"
            />
            {searchInput && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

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

            {/* Source Filter */}
            <div className="filter-group">
              <label htmlFor="source-filter" className="filter-label">
                Source
              </label>
              <select
                id="source-filter"
                value={filters.source}
                onChange={(e) => handleFilterChange('source', e.target.value)}
                className="filter-select"
              >
                {SOURCE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Assignee Filter */}
            <div className="filter-group">
              <label htmlFor="assignee-filter" className="filter-label">
                Assigned To
              </label>
              <select
                id="assignee-filter"
                value={filters.assignee}
                onChange={(e) => handleFilterChange('assignee', e.target.value)}
                className="filter-select"
              >
                <option value="">All Assignees</option>
                {users.map((user) => (
                  <option key={user._id} value={user._id}>
                    {user.name}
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
      <div className="leads-content">
        {leads.length === 0 && !isLoading && !hasActiveFilters ? (
          <EmptyState
            icon={Users}
            title="No leads yet"
            description="Start building your sales pipeline by adding your first lead."
            action={{
              label: 'Add Lead',
              onClick: () => {
                setCreateDefaultStatus('new');
                setSelectedLead(null);
                setShowCreateModal(true);
              },
            }}
          />
        ) : viewMode === 'list' ? (
          <LeadListView
            leads={leads}
            onLeadClick={handleLeadClick}
            isLoading={isLoading}
          />
        ) : (
          <LeadKanbanBoard
            leads={leads}
            onLeadClick={handleLeadClick}
            onLeadMove={handleLeadMove}
            onAddLead={handleAddLead}
            onDeleteLead={handleDeleteClick}
            isLoading={isLoading}
          />
        )}
      </div>

      {/* Create/Edit Lead Modal */}
      <LeadForm
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          setSelectedLead(null);
        }}
        onSuccess={handleLeadSuccess}
        lead={selectedLead}
        defaultStatus={createDefaultStatus}
      />

      {/* Convert Lead Modal */}
      <LeadConvertModal
        isOpen={showConvertModal}
        onClose={() => {
          setShowConvertModal(false);
          setLeadToConvert(null);
        }}
        onSuccess={handleConvertSuccess}
        lead={leadToConvert}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Lead"
        message={`Are you sure you want to delete ${leadToDelete?.name}? This action cannot be undone.`}
        variant="danger"
        confirmText="Delete"
      />
    </div>
  );
};

export default LeadsPage;
