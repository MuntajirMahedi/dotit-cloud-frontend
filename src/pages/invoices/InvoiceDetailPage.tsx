/**
 * InvoiceDetailPage
 *
 * Full invoice display with:
 * - Invoice details and line items
 * - Status timeline
 * - Send/Download actions
 *
 * @validates Requirements 7.9, 7.10
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Send,
  Edit,
  Trash2,
  CheckCircle,
  Clock,
  AlertCircle,
  FileText,
  MoreVertical,
  Printer,
  Copy,
  PlusCircle,
  XCircle,
  RefreshCw
} from 'lucide-react';
import {
  Button,
  StatusBadge,
  useToast,
  PermissionButton,
  ConfirmDialog,
  Breadcrumb,
} from '@/components/common';
import { SkeletonCard } from '@/components/common/Skeleton';
import { InvoiceForm } from '@/components/invoice';
import { invoiceApi } from '@/api/invoice.api';
import type { Invoice, User, Project } from '@/types/api.types';
import { formatCurrency } from '@/utils/invoiceCalculations';
import { format } from 'date-fns';

// ============ Component ============

export const InvoiceDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  // State
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showSendDialog, setShowSendDialog] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  
  // Actions Dropdown State
  const [showActionsDropdown, setShowActionsDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  /**
   * Close dropdown on click outside
   */
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowActionsDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /**
   * Fetch invoice details
   */
  const fetchInvoice = useCallback(async () => {
    if (!id) return;

    try {
      setIsLoading(true);
      const response = await invoiceApi.getInvoice(id);

      if (response.data.success) {
        setInvoice(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching invoice:', error);
      navigate('/invoices');
    } finally {
      setIsLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchInvoice();
  }, [fetchInvoice]);

  /**
   * Handle PDF download
   */
  const handleDownloadPdf = async () => {
    if (!invoice) return;

    try {
      setIsDownloading(true);
      const response = await invoiceApi.downloadPdf(invoice._id);

      // Create blob and trigger download
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${invoice.invoiceNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success('Invoice downloaded successfully');
    } catch (error) {
      console.error('Error downloading PDF:', error);
      toast.error('Failed to download invoice');
    } finally {
      setIsDownloading(false);
    }
  };

  /**
   * Handle send invoice
   */
  const handleSendInvoice = async () => {
    if (!invoice) return;

    try {
      setIsSending(true);
      const response = await invoiceApi.sendInvoice(invoice._id);

      if (response.data.success) {
        setInvoice(response.data.data);
        toast.success(invoice.status === 'sent' ? 'Invoice resent successfully' : 'Invoice sent successfully');
        setShowSendDialog(false);
      }
    } catch (error) {
      console.error('Error sending invoice:', error);
      toast.error('Failed to send invoice');
    } finally {
      setIsSending(false);
    }
  };

  /**
   * Handle delete invoice
   */
  const handleDeleteInvoice = async () => {
    if (!invoice) return;

    try {
      await invoiceApi.deleteInvoice(invoice._id);
      toast.success('Invoice deleted successfully');
      navigate('/invoices');
    } catch (error) {
      console.error('Error deleting invoice:', error);
      toast.error('Failed to delete invoice');
    }
  };

  /**
   * Handle mark as paid
   */
  const handleMarkAsPaid = async () => {
    if (!invoice) return;

    try {
      const response = await invoiceApi.markAsPaid(invoice._id);

      if (response.data.success) {
        setInvoice(response.data.data);
        toast.success('Invoice marked as paid');
      }
    } catch (error) {
      console.error('Error marking invoice as paid:', error);
      toast.error('Failed to update invoice');
    }
  };

  /**
   * Handle Duplicate Invoice
   */
  const handleDuplicate = async () => {
    if (!invoice) return;
    
    try {
        const dupData = {
            project: typeof invoice.project === 'object' ? invoice.project?._id : invoice.project,
            client: typeof invoice.client === 'object' ? invoice.client?._id : invoice.client,
            items: invoice.items.map(i => ({
                title: i.title,
                quantity: i.quantity,
                rate: i.rate,
                total: i.total
            })),
            tax: invoice.tax,
            branding: invoice.branding
        };

        const response = await invoiceApi.createInvoice(dupData);
        if (response.data.success) {
             toast.success('Invoice duplicated successfully');
             navigate(`/invoices/${response.data.data._id}`);
             setShowActionsDropdown(false);
        }
    } catch (error) {
        console.error('Error duplicating invoice:', error);
        toast.error('Failed to duplicate invoice');
    }
  };

   /**
   * Handle Cancel Invoice
   */
  const handleCancelInvoice = async () => {
      if (!invoice) return;
      try {
           // We use updateInvoice here assuming there is a generic update or we need to add a specific status endpoint if strictly required. 
           // However based on API file, updateInvoice allows status update OR we might need a status endpoint.
           // Looking at invoice.routes.js, there is `updateInvoiceStatus` endpoint. Let's use that if possible via API wrapper.
           // But since `updateInvoice` in API type has `status`, we can try that first.
           
           // Actually, reviewing api.ts, there isn't a dedicated `updateStatus` method exposed cleanly, but `updateInvoice` takes `UpdateInvoiceRequest` which has `status`.
           const response = await invoiceApi.updateInvoice(invoice._id, { status: 'cancelled' } as any);

           if (response.data.success) {
               setInvoice(response.data.data);
               toast.success('Invoice cancelled');
               setShowCancelDialog(false);
               setShowActionsDropdown(false);
           }
      } catch (error) {
        console.error('Error cancelling invoice:', error);
        toast.error('Failed to cancel invoice');
      }
  };


  /**
   * Handle invoice updated
   */
  const handleInvoiceUpdated = (updatedInvoice: Invoice) => {
    setInvoice(updatedInvoice);
    setShowEditModal(false);
    toast.success('Invoice updated successfully');
  };

  // Placeholder Handlers for Missing APIs
  const handlePrint = () => {
    window.print();
    setShowActionsDropdown(false);
  };

  const handleAddPayment = () => {
    toast.info('Feature coming soon: Manual Payment Entry');
    setShowActionsDropdown(false);
  };

  /**
   * Get client name
   */
  const getClientName = (client: string | User | undefined): string => {
    if (!client) return 'No client';
    if (typeof client === 'string') return client;
    return client.name;
  };

  /**
   * Get client email
   */
  const getClientEmail = (client: string | User | undefined): string => {
    if (!client || typeof client === 'string') return '';
    return client.email;
  };

  /**
   * Get project name
   */
  const getProjectName = (project: string | Project | undefined): string => {
    if (!project) return 'No project';
    if (typeof project === 'string') return project;
    return project.name;
  };

  /**
   * Get status icon
   */
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
        return <CheckCircle size={16} className="status-icon success" />;
      case 'sent':
        return <Send size={16} className="status-icon info" />;
      case 'overdue':
        return <AlertCircle size={16} className="status-icon danger" />;
      case 'cancelled':
        return <XCircle size={16} className="status-icon secondary" />;
      default:
        return <Clock size={16} className="status-icon secondary" />;
    }
  };

  if (isLoading) {
    return (
      <div className="invoice-detail-page">
        <div className="page-header">
          <SkeletonCard />
        </div>
        <div className="invoice-content">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="invoice-detail-page">
        <div className="empty-state">
          <FileText size={48} />
          <h2>Invoice not found</h2>
          <Button onClick={() => navigate('/invoices')}>Back to Invoices</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="invoice-detail-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Invoices', path: '/invoices' },
        { label: `#${invoice.invoiceNumber}` }
      ]} />

      {/* Page Header */}
      <div className="page-header">
        <div className="header-left">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/invoices')}
            leftIcon={<ArrowLeft size={18} />}
          >
            Back
          </Button>
          <div className="header-title-section">
            <h1 className="page-title">Invoice #{invoice.invoiceNumber}</h1>
            <StatusBadge status={invoice.status} type="invoice" />
          </div>
        </div>

        <div className="header-actions">
           {/* PRIMARY ACTIONS - VISIBLE */}
          {invoice.status === 'draft' && (
            <>
              <PermissionButton
                permission="invoice.update"
                variant="ghost"
                size="sm"
                onClick={() => setShowEditModal(true)}
                leftIcon={<Edit size={16} />}
              >
                Edit
              </PermissionButton>
              <PermissionButton
                permission="invoice.send"
                variant="primary"
                size="sm"
                onClick={() => setShowSendDialog(true)}
                leftIcon={<Send size={16} />}
              >
                Send Invoice
              </PermissionButton>
            </>
          )}

          {invoice.status === 'sent' && (
             <>
                <PermissionButton
                  permission="invoice.send"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowSendDialog(true)}
                  leftIcon={<RefreshCw size={16} />}
                >
                  Resend
                </PermissionButton>
                <PermissionButton
                  permission="invoice.update"
                  variant="primary"
                  size="sm"
                  onClick={handleMarkAsPaid}
                  leftIcon={<CheckCircle size={16} />}
                >
                  Mark Paid
                </PermissionButton>
            </>
          )}
          
          {invoice.status === 'paid' && (
             <PermissionButton
                permission="invoice.send"
                variant="ghost"
                size="sm"
                onClick={() => setShowSendDialog(true)}
                leftIcon={<Send size={16} />}
              >
                Send Receipt
              </PermissionButton>
          )}

          <PermissionButton
            permission="invoice.download"
            variant="outline"
            size="sm"
            onClick={handleDownloadPdf}
            isLoading={isDownloading}
            leftIcon={<Download size={16} />}
          >
            PDF
          </PermissionButton>

          {/* MORE ACTIONS DROPDOWN */}
          <div className="actions-dropdown-container" ref={dropdownRef}>
            <button 
                className={`icon-btn-ghost ${showActionsDropdown ? 'active' : ''}`}
                onClick={() => setShowActionsDropdown(!showActionsDropdown)}
            >
                <MoreVertical size={20} />
            </button>

            {showActionsDropdown && (
                <div className="actions-dropdown-menu">
                    {/* General Actions */}
                    <button className="dropdown-item" onClick={handlePrint}>
                        <Printer size={16} className="dropdown-icon"/> Print
                    </button>
                    <button className="dropdown-item" onClick={handleDuplicate}>
                        <Copy size={16} className="dropdown-icon"/> Duplicate
                    </button>

                    <div className="dropdown-divider" />

                    {/* Status Specific Actions */}
                     {invoice.status !== 'paid' && invoice.status !== 'draft' && invoice.status !== 'cancelled' && (
                         <button className="dropdown-item" onClick={handleAddPayment}>
                            <PlusCircle size={16} className="dropdown-icon"/> Add Manual Payment
                        </button>
                    )}

                    {invoice.status !== 'paid' && invoice.status !== 'cancelled' && (
                         <button className="dropdown-item" onClick={() => {
                             setShowCancelDialog(true);
                             setShowActionsDropdown(false);
                         }}>
                            <XCircle size={16} className="dropdown-icon"/> Cancel Invoice
                        </button>
                    )}
                    
                     {invoice.status === 'draft' && (
                        <button className="dropdown-item" onClick={handleMarkAsPaid}>
                            <CheckCircle size={16} className="dropdown-icon"/> Mark as Paid
                        </button>
                    )}

                    {/* Destructive Actions */}
                    {invoice.status === 'draft' && (
                        <>
                            <div className="dropdown-divider" />
                            <button className="dropdown-item danger" onClick={() => {
                                setShowDeleteDialog(true);
                                setShowActionsDropdown(false);
                            }}>
                                <Trash2 size={16} className="dropdown-icon"/> Delete
                            </button>
                        </>
                    )}
                </div>
            )}
          </div>
        </div>
      </div>

      {/* Invoice Content */}
      <div className="invoice-content">
        <div className="invoice-main">
          {/* Invoice Details Card */}
          <div className="invoice-card">
            <div className="invoice-header-info">
              <div className="invoice-meta">
                <div className="meta-item">
                  <span className="meta-label">Invoice Number</span>
                  <span className="meta-value">{invoice.invoiceNumber}</span>
                </div>
                <div className="meta-item">
                  <span className="meta-label">Issue Date</span>
                  <span className="meta-value">
                    {invoice.issuedAt
                      ? format(new Date(invoice.issuedAt), 'MMM d, yyyy')
                      : format(new Date(invoice.createdAt), 'MMM d, yyyy')}
                  </span>
                </div>
                <div className="meta-item">
                  <span className="meta-label">Due Date</span>
                  <span className={`meta-value ${invoice.status === 'overdue' ? 'text-danger' : ''}`}>
                    {invoice.dueDate
                      ? format(new Date(invoice.dueDate), 'MMM d, yyyy')
                      : 'No due date'}
                  </span>
                </div>
              </div>

              <div className="invoice-parties">
                <div className="party-info">
                  <span className="party-label">Bill To</span>
                  <span className="party-name">{getClientName(invoice.client)}</span>
                  {getClientEmail(invoice.client) && (
                    <span className="party-email">{getClientEmail(invoice.client)}</span>
                  )}
                </div>
                <div className="party-info">
                  <span className="party-label">Project</span>
                  <span className="party-name">{getProjectName(invoice.project)}</span>
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="line-items-display">
              <table className="line-items-table-display">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th className="text-right">Qty</th>
                    <th className="text-right">Rate</th>
                    <th className="text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item, index) => (
                    <tr key={index}>
                      <td>{item.title}</td>
                      <td className="text-right">{item.quantity}</td>
                      <td className="text-right">{formatCurrency(item.rate)}</td>
                      <td className="text-right">{formatCurrency(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="invoice-totals-display">
              <div className="totals-row">
                <span className="totals-label">Subtotal</span>
                <span className="totals-value">{formatCurrency(invoice.subTotal)}</span>
              </div>
              <div className="totals-row">
                <span className="totals-label">Tax ({invoice.tax}%)</span>
                <span className="totals-value">
                  {formatCurrency(invoice.subTotal * (invoice.tax / 100))}
                </span>
              </div>
              <div className="totals-row grand-total">
                <span className="totals-label">Grand Total</span>
                <span className="totals-value">{formatCurrency(invoice.grandTotal)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Status Timeline Sidebar */}
        <div className="invoice-sidebar">
          <div className="timeline-card">
            <h3 className="timeline-title">Status History</h3>
            <div className="status-timeline">
              {invoice.history && invoice.history.length > 0 ? (
                invoice.history.map((historyItem, index) => (
                  <div key={index} className="timeline-item">
                    <div className="timeline-marker">
                      {getStatusIcon(historyItem.status)}
                    </div>
                    <div className="timeline-content">
                      <span className="timeline-status">
                        {historyItem.status.charAt(0).toUpperCase() + historyItem.status.slice(1)}
                      </span>
                      <span className="timeline-date">
                        {format(new Date(historyItem.changedAt), 'MMM d, yyyy h:mm a')}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="timeline-item">
                  <div className="timeline-marker">
                    {getStatusIcon(invoice.status)}
                  </div>
                  <div className="timeline-content">
                    <span className="timeline-status">
                      {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                    </span>
                    <span className="timeline-date">
                      {format(new Date(invoice.createdAt), 'MMM d, yyyy h:mm a')}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <InvoiceForm
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          onSuccess={handleInvoiceUpdated}
          invoice={invoice}
        />
      )}

      {/* Send Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showSendDialog}
        onClose={() => setShowSendDialog(false)}
        onConfirm={handleSendInvoice}
        title="Send Invoice"
        message={`Are you sure you want to send this invoice to ${getClientName(invoice.client)}? They will receive an email with the invoice details.`}
        variant="info"
        confirmText="Send Invoice"
        isLoading={isSending}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDeleteInvoice}
        title="Delete Invoice"
        message="Are you sure you want to delete this invoice? This action cannot be undone."
        variant="danger"
        confirmText="Delete"
      />

      {/* Cancel Confirmation Dialog */}
       <ConfirmDialog
        isOpen={showCancelDialog}
        onClose={() => setShowCancelDialog(false)}
        onConfirm={handleCancelInvoice}
        title="Cancel Invoice"
        message="Are you sure you want to cancel this invoice? It will be marked as cancelled."
        variant="danger"
        confirmText="Cancel Invoice"
      />
    </div>
  );
};

export default InvoiceDetailPage;
