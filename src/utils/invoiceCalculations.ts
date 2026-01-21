/**
 * Invoice Calculations Utility
 *
 * Real-time subtotal, tax, and grand total calculations.
 *
 * @validates Requirements 7.5
 */

export interface LineItem {
  quantity: number;
  rate: number;
  total: number;
}

export interface InvoiceTotals {
  subTotal: number;
  taxAmount: number;
  grandTotal: number;
}

/**
 * Calculate the total for a single line item
 * @param quantity - Number of units
 * @param rate - Price per unit
 * @returns The calculated total (quantity * rate)
 */
export function calculateItemTotal(quantity: number, rate: number): number {
  // Ensure we're working with valid numbers
  const validQuantity = Number.isFinite(quantity) ? quantity : 0;
  const validRate = Number.isFinite(rate) ? rate : 0;
  
  // Round to 2 decimal places to avoid floating point issues
  return Math.round(validQuantity * validRate * 100) / 100;
}

/**
 * Calculate the subtotal from an array of line items
 * @param items - Array of line items with totals
 * @returns The sum of all item totals
 */
export function calculateSubTotal(items: LineItem[]): number {
  if (!Array.isArray(items) || items.length === 0) {
    return 0;
  }

  const sum = items.reduce((acc, item) => {
    const itemTotal = Number.isFinite(item.total) ? item.total : 0;
    return acc + itemTotal;
  }, 0);

  // Round to 2 decimal places
  return Math.round(sum * 100) / 100;
}

/**
 * Calculate the tax amount based on subtotal and tax percentage
 * @param subTotal - The subtotal amount
 * @param taxPercent - The tax percentage (e.g., 10 for 10%)
 * @returns The calculated tax amount
 */
export function calculateTaxAmount(subTotal: number, taxPercent: number): number {
  // Ensure we're working with valid numbers
  const validSubTotal = Number.isFinite(subTotal) ? subTotal : 0;
  const validTaxPercent = Number.isFinite(taxPercent) ? taxPercent : 0;

  // Clamp tax percentage to valid range (0-100)
  const clampedTaxPercent = Math.max(0, Math.min(100, validTaxPercent));

  // Calculate tax amount and round to 2 decimal places
  return Math.round(validSubTotal * (clampedTaxPercent / 100) * 100) / 100;
}

/**
 * Calculate the grand total (subtotal + tax)
 * @param subTotal - The subtotal amount
 * @param taxAmount - The tax amount
 * @returns The grand total
 */
export function calculateGrandTotal(subTotal: number, taxAmount: number): number {
  const validSubTotal = Number.isFinite(subTotal) ? subTotal : 0;
  const validTaxAmount = Number.isFinite(taxAmount) ? taxAmount : 0;

  // Round to 2 decimal places
  return Math.round((validSubTotal + validTaxAmount) * 100) / 100;
}

/**
 * Calculate all invoice totals at once
 * @param items - Array of line items
 * @param taxPercent - The tax percentage
 * @returns Object containing subTotal, taxAmount, and grandTotal
 */
export function calculateInvoiceTotals(
  items: LineItem[],
  taxPercent: number
): InvoiceTotals {
  const subTotal = calculateSubTotal(items);
  const taxAmount = calculateTaxAmount(subTotal, taxPercent);
  const grandTotal = calculateGrandTotal(subTotal, taxAmount);

  return {
    subTotal,
    taxAmount,
    grandTotal,
  };
}

/**
 * Format a number as currency
 * @param amount - The amount to format
 * @param currency - The currency code (default: USD)
 * @param locale - The locale for formatting (default: en-US)
 * @returns Formatted currency string
 */
export function formatCurrency(
  amount: number,
  currency: string = 'USD',
  locale: string = 'en-US'
): string {
  const validAmount = Number.isFinite(amount) ? amount : 0;
  
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(validAmount);
}

export default {
  calculateItemTotal,
  calculateSubTotal,
  calculateTaxAmount,
  calculateGrandTotal,
  calculateInvoiceTotals,
  formatCurrency,
};
