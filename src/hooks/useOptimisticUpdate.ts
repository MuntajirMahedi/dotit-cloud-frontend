/**
 * useOptimisticUpdate Hook
 *
 * Provides optimistic update functionality with rollback on failure.
 * Implements immediate UI updates with automatic rollback on API failure.
 *
 * @validates Requirements 5.8
 */

import { useState, useCallback, useRef } from 'react';
import { useToast } from '@/components/common';

// ============ Types ============

export interface OptimisticUpdateOptions<T> {
  /**
   * Function to apply the optimistic update to the current state
   */
  optimisticUpdate: (currentState: T) => T;
  
  /**
   * Async function that performs the actual API call
   */
  apiCall: () => Promise<T>;
  
  /**
   * Optional callback on success
   */
  onSuccess?: (result: T) => void;
  
  /**
   * Optional callback on error
   */
  onError?: (error: Error) => void;
  
  /**
   * Optional error message to display
   */
  errorMessage?: string;
  
  /**
   * Optional success message to display
   */
  successMessage?: string;
}

export interface UseOptimisticUpdateReturn<T> {
  /**
   * Current state value
   */
  state: T;
  
  /**
   * Set state directly (for initial load)
   */
  setState: React.Dispatch<React.SetStateAction<T>>;
  
  /**
   * Execute an optimistic update
   */
  execute: (options: OptimisticUpdateOptions<T>) => Promise<void>;
  
  /**
   * Whether an update is in progress
   */
  isUpdating: boolean;
  
  /**
   * Rollback to previous state
   */
  rollback: () => void;
}

// ============ Hook Implementation ============

export function useOptimisticUpdate<T>(initialState: T): UseOptimisticUpdateReturn<T> {
  const toast = useToast();
  const [state, setState] = useState<T>(initialState);
  const [isUpdating, setIsUpdating] = useState(false);
  const previousStateRef = useRef<T>(initialState);

  /**
   * Rollback to previous state
   */
  const rollback = useCallback(() => {
    setState(previousStateRef.current);
  }, []);

  /**
   * Execute an optimistic update
   */
  const execute = useCallback(
    async (options: OptimisticUpdateOptions<T>) => {
      const {
        optimisticUpdate,
        apiCall,
        onSuccess,
        onError,
        errorMessage = 'Operation failed. Changes have been reverted.',
        successMessage,
      } = options;

      // Store current state for potential rollback
      previousStateRef.current = state;

      // Apply optimistic update immediately
      const optimisticState = optimisticUpdate(state);
      setState(optimisticState);
      setIsUpdating(true);

      try {
        // Perform the actual API call
        const result = await apiCall();

        // Update with actual server response
        setState(result);

        // Show success message if provided
        if (successMessage) {
          toast.success(successMessage);
        }

        // Call success callback
        onSuccess?.(result);
      } catch (error) {
        // Rollback to previous state on failure
        setState(previousStateRef.current);

        // Show error message
        toast.error(errorMessage);

        // Call error callback
        onError?.(error instanceof Error ? error : new Error('Unknown error'));

        console.error('Optimistic update failed:', error);
      } finally {
        setIsUpdating(false);
      }
    },
    [state, toast]
  );

  return {
    state,
    setState,
    execute,
    isUpdating,
    rollback,
  };
}

// ============ List-Specific Hook ============

export interface OptimisticListUpdateOptions<T> {
  /**
   * Add item optimistically
   */
  add?: {
    item: T;
    apiCall: () => Promise<T>;
    position?: 'start' | 'end';
  };
  
  /**
   * Update item optimistically
   */
  update?: {
    id: string;
    updates: Partial<T>;
    apiCall: () => Promise<T>;
  };
  
  /**
   * Remove item optimistically
   */
  remove?: {
    id: string;
    apiCall: () => Promise<void>;
  };
  
  /**
   * Key extractor for items
   */
  keyExtractor: (item: T) => string;
  
  /**
   * Optional callbacks
   */
  onSuccess?: () => void;
  onError?: (error: Error) => void;
  errorMessage?: string;
  successMessage?: string;
}

export interface UseOptimisticListReturn<T> {
  items: T[];
  setItems: React.Dispatch<React.SetStateAction<T[]>>;
  addItem: (options: Omit<OptimisticListUpdateOptions<T>['add'], never> & { item: T; apiCall: () => Promise<T>; position?: 'start' | 'end' }, keyExtractor: (item: T) => string) => Promise<void>;
  updateItem: (options: { id: string; updates: Partial<T>; apiCall: () => Promise<T> }, keyExtractor: (item: T) => string) => Promise<void>;
  removeItem: (options: { id: string; apiCall: () => Promise<void> }, keyExtractor: (item: T) => string) => Promise<void>;
  isUpdating: boolean;
}

export function useOptimisticList<T>(initialItems: T[] = []): UseOptimisticListReturn<T> {
  const toast = useToast();
  const [items, setItems] = useState<T[]>(initialItems);
  const [isUpdating, setIsUpdating] = useState(false);
  const previousItemsRef = useRef<T[]>(initialItems);

  /**
   * Add item optimistically
   */
  const addItem = useCallback(
    async (
      options: { item: T; apiCall: () => Promise<T>; position?: 'start' | 'end' },
      keyExtractor: (item: T) => string
    ) => {
      const { item, apiCall, position = 'start' } = options;

      // Store current state
      previousItemsRef.current = items;

      // Apply optimistic update
      setItems((prev) =>
        position === 'start' ? [item, ...prev] : [...prev, item]
      );
      setIsUpdating(true);

      try {
        const result = await apiCall();

        // Replace optimistic item with server response
        setItems((prev) =>
          prev.map((i) => (keyExtractor(i) === keyExtractor(item) ? result : i))
        );

        toast.success('Item added successfully');
      } catch (error) {
        // Rollback
        setItems(previousItemsRef.current);
        toast.error('Failed to add item. Changes have been reverted.');
        console.error('Add item failed:', error);
      } finally {
        setIsUpdating(false);
      }
    },
    [items, toast]
  );

  /**
   * Update item optimistically
   */
  const updateItem = useCallback(
    async (
      options: { id: string; updates: Partial<T>; apiCall: () => Promise<T> },
      keyExtractor: (item: T) => string
    ) => {
      const { id, updates, apiCall } = options;

      // Store current state
      previousItemsRef.current = items;

      // Apply optimistic update
      setItems((prev) =>
        prev.map((item) =>
          keyExtractor(item) === id ? { ...item, ...updates } : item
        )
      );
      setIsUpdating(true);

      try {
        const result = await apiCall();

        // Replace with server response
        setItems((prev) =>
          prev.map((item) => (keyExtractor(item) === id ? result : item))
        );

        toast.success('Item updated successfully');
      } catch (error) {
        // Rollback
        setItems(previousItemsRef.current);
        toast.error('Failed to update item. Changes have been reverted.');
        console.error('Update item failed:', error);
      } finally {
        setIsUpdating(false);
      }
    },
    [items, toast]
  );

  /**
   * Remove item optimistically
   */
  const removeItem = useCallback(
    async (
      options: { id: string; apiCall: () => Promise<void> },
      keyExtractor: (item: T) => string
    ) => {
      const { id, apiCall } = options;

      // Store current state
      previousItemsRef.current = items;

      // Apply optimistic update
      setItems((prev) => prev.filter((item) => keyExtractor(item) !== id));
      setIsUpdating(true);

      try {
        await apiCall();
        toast.success('Item removed successfully');
      } catch (error) {
        // Rollback
        setItems(previousItemsRef.current);
        toast.error('Failed to remove item. Changes have been reverted.');
        console.error('Remove item failed:', error);
      } finally {
        setIsUpdating(false);
      }
    },
    [items, toast]
  );

  return {
    items,
    setItems,
    addItem,
    updateItem,
    removeItem,
    isUpdating,
  };
}

export default useOptimisticUpdate;
