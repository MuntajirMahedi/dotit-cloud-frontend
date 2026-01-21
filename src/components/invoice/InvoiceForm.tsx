/**
 * InvoiceForm Component
 *
 * Modal form for creating/editing invoices with:
 * - Add/remove line items
 * - Auto-calculate item totals
 * - Client and project selectors
 * - Tax input and calculations
 *
 * @validates Requirements 7.3-7.6
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Calculator } from 'lucide-react';
import { Modal, Button, useToast } from '@/components/common';
import { invoiceApi, type CreateInvoiceRequest } from '@/api/invoice.api';
import { projectApi } from '@/api/project.api';
import { userApi } from '@/api/user.api';
import type { Invoice, InvoiceItem, Project, User } from '@/types/api.types';
import { calculateInvoiceTotals } from '@/utils/invoiceCalculations';

// ============ Types ============

export interface InvoiceFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (invoice: Invoice) => void;
  invoice?: Invoice;
}

interface LineItem {
  id: string;
  title: string;
  quantity: number;
  rate: number;
  total: number;
}

interface FormState {
  client: string;
  project: string;
  dueDate: string;
  tax: number;
  items: LineItem[];
}

interface FormErrors {
  client?: string;
  dueDate?: string;
  items?: string;
  general?: string;
}

// ============ Constants ============

const DEFAULT_LINE_ITEM: Omit<LineItem, 'id'> = {
  title: '',
  quantity: 1,
  rate: 0,
  total: 0,
};

const generateId = () => `item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// ============ Component ============

export const InvoiceForm: React.FC<InvoiceFormProps> = ({
  isOpen,
  onClose,
  onSuccess,
  invoice,
}) => {
  const toast = useToast();
  const isEditing = !!invoice;

  // Data state
  const [clients, setClients] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [formState, setFormState] = useState<FormState>({
    client: '',
    project: '',
    dueDate: '',
    tax: 0,
    items: [{ ...DEFAULT_LINE_ITEM, id: generateId() }],
  });

  const [errors, setErrors] = useState<FormErrors>({});

  // Calculated totals
  const { subTotal, taxAmount, grandTotal } = calculateInvoiceTotals(
    formState.items,
    formState.tax
  );

  /**
   * Fetch clients and projects
   */
  const fetchData = useCallback(async () => {
    try {
      setIsLoadingData(true);
      const [clientsRes, projectsRes] = await Promise.all([
        userApi.getUsers({ isActive: true, limit: 100 }),
        projectApi.getProjects({ limit: 100 }),
      ]);

      if (clientsRes.data.success) {
        setClients(clientsRes.data.data);
      }
      if (projectsRes.data.success) {
        setProjects(projectsRes.data.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  /**
   * Initialize form with invoice data if editing
   */
  useEffect(() => {
    if (invoice) {
      const clientId = typeof invoice.client === 'string' ? invoice.client : invoice.client?._id || '';
      const projectId = typeof invoice.project === 'string' ? invoice.project : invoice.project?._id || '';

      setFormState({
        client: clientId,
        project: projectId,
        dueDate: invoice.dueDate ? invoice.dueDate.split('T')[0] : '',
        tax: invoice.tax || 0,
        items: invoice.items.map((item) => ({
          id: generateId(),
          ...item,
        })),
      });
    }
  }, [invoice]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /**
   * Handle field change
   */
  const handleFieldChange = (field: keyof FormState, value: string | number) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  /**
   * Handle line item change
   */
  const handleItemChange = (
    itemId: string,
    field: keyof Omit<LineItem, 'id' | 'total'>,
    value: string | number
  ) => {
    setFormState((prev) => ({
      ...prev,
      items: prev.items.map((item) => {
        if (item.id !== itemId) return item;

        const updatedItem = { ...item, [field]: value };
        // Auto-calculate total
        updatedItem.total = updatedItem.quantity * updatedItem.rate;
        return updatedItem;
      }),
    }));
    setErrors((prev) => ({ ...prev, items: undefined }));
  };

  /**
   * Add new line item
   */
  const handleAddItem = () => {
    setFormState((prev) => ({
      ...prev,
      items: [...prev.items, { ...DEFAULT_LINE_ITEM, id: generateId() }],
    }));
  };

  /**
   * Remove line item
   */
  const handleRemoveItem = (itemId: string) => {
    if (formState.items.length <= 1) {
      toast.warning('Invoice must have at least one line item');
      return;
    }
    setFormState((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== itemId),
    }));
  };

  /**
   * Validate form
   */
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Validate items
    const hasValidItems = formState.items.some(
      (item) => item.title.trim() && item.quantity > 0 && item.rate > 0
    );
    if (!hasValidItems) {
      newErrors.items = 'At least one line item with title, quantity, and rate is required';
    }

    // Validate each item
    const invalidItems = formState.items.filter(
      (item) => item.title.trim() && (item.quantity <= 0 || item.rate < 0)
    );
    if (invalidItems.length > 0) {
      newErrors.items = 'All items must have valid quantity and rate';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Handle form submit
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setIsSubmitting(true);

      // Filter out empty items and map to API format
      const validItems: InvoiceItem[] = formState.items
        .filter((item) => item.title.trim())
        .map((item) => ({
          title: item.title,
          quantity: item.quantity,
          rate: item.rate,
          total: item.total,
        }));

      const requestData: CreateInvoiceRequest = {
        items: validItems,
        tax: formState.tax,
      };

      if (formState.client) requestData.client = formState.client;
      if (formState.project) requestData.project = formState.project;
      if (formState.dueDate) requestData.dueDate = formState.dueDate;

      let response;
      if (isEditing && invoice) {
        response = await invoiceApi.updateInvoice(invoice._id, requestData);
      } else {
        response = await invoiceApi.createInvoice(requestData);
      }

      if (response.data.success) {
        onSuccess(response.data.data);
      }
    } catch (error) {
      console.error('Error saving invoice:', error);
      toast.error(isEditing ? 'Failed to update invoice' : 'Failed to create invoice');
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Format currency for display
   */
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Invoice' : 'Create Invoice'}
      size="lg"
      footer={
        <div className="modal-footer-actions">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            isLoading={isSubmitting}
          >
            {isEditing ? 'Update Invoice' : 'Create Invoice'}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="invoice-form">
        {/* Client and Project Selectors */}
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="client" className="form-label">
              Client
            </label>
            <select
              id="client"
              value={formState.client}
              onChange={(e) => handleFieldChange('client', e.target.value)}
              className={`form-select ${errors.client ? 'error' : ''}`}
              disabled={isLoadingData}
            >
              <option value="">Select a client</option>
              {clients.map((client) => (
                <option key={client._id} value={client._id}>
                  {client.name}
                </option>
              ))}
            </select>
            {errors.client && <span className="form-error">{errors.client}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="project" className="form-label">
              Project
            </label>
            <select
              id="project"
              value={formState.project}
              onChange={(e) => handleFieldChange('project', e.target.value)}
              className="form-select"
              disabled={isLoadingData}
            >
              <option value="">Select a project</option>
              {projects.map((project) => (
                <option key={project._id} value={project._id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Due Date and Tax */}
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="dueDate" className="form-label">
              Due Date
            </label>
            <input
              type="date"
              id="dueDate"
              value={formState.dueDate}
              onChange={(e) => handleFieldChange('dueDate', e.target.value)}
              className={`form-input ${errors.dueDate ? 'error' : ''}`}
            />
            {errors.dueDate && <span className="form-error">{errors.dueDate}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="tax" className="form-label">
              Tax (%)
            </label>
            <input
              type="number"
              id="tax"
              value={formState.tax}
              onChange={(e) => handleFieldChange('tax', parseFloat(e.target.value) || 0)}
              className="form-input"
              min="0"
              max="100"
              step="0.01"
            />
          </div>
        </div>

        {/* Line Items */}
        <div className="line-items-section">
          <div className="line-items-header">
            <h3 className="line-items-title">Line Items</h3>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleAddItem}
              leftIcon={<Plus size={16} />}
            >
              Add Item
            </Button>
          </div>

          {errors.items && (
            <div className="line-items-error">{errors.items}</div>
          )}

          <div className="line-items-table">
            <div className="line-items-header-row">
              <span className="col-title">Description</span>
              <span className="col-quantity">Qty</span>
              <span className="col-rate">Rate</span>
              <span className="col-total">Total</span>
              <span className="col-actions"></span>
            </div>

            {formState.items.map((item, index) => (
              <div key={item.id} className="line-item-row">
                <div className="col-title">
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => handleItemChange(item.id, 'title', e.target.value)}
                    placeholder="Item description"
                    className="form-input"
                    aria-label={`Item ${index + 1} description`}
                  />
                </div>
                <div className="col-quantity">
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={(e) =>
                      handleItemChange(item.id, 'quantity', parseInt(e.target.value) || 0)
                    }
                    min="1"
                    className="form-input"
                    aria-label={`Item ${index + 1} quantity`}
                  />
                </div>
                <div className="col-rate">
                  <input
                    type="number"
                    value={item.rate}
                    onChange={(e) =>
                      handleItemChange(item.id, 'rate', parseFloat(e.target.value) || 0)
                    }
                    min="0"
                    step="0.01"
                    className="form-input"
                    aria-label={`Item ${index + 1} rate`}
                  />
                </div>
                <div className="col-total">
                  <span className="item-total">{formatCurrency(item.total)}</span>
                </div>
                <div className="col-actions">
                  <button
                    type="button"
                    className="btn-icon-danger"
                    onClick={() => handleRemoveItem(item.id)}
                    aria-label={`Remove item ${index + 1}`}
                    disabled={formState.items.length <= 1}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Totals */}
        <div className="invoice-totals">
          <div className="totals-row">
            <span className="totals-label">Subtotal</span>
            <span className="totals-value">{formatCurrency(subTotal)}</span>
          </div>
          <div className="totals-row">
            <span className="totals-label">Tax ({formState.tax}%)</span>
            <span className="totals-value">{formatCurrency(taxAmount)}</span>
          </div>
          <div className="totals-row grand-total">
            <span className="totals-label">
              <Calculator size={16} />
              Grand Total
            </span>
            <span className="totals-value">{formatCurrency(grandTotal)}</span>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default InvoiceForm;
