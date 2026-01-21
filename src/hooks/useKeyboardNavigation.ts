/**
 * useKeyboardNavigation Hook
 * 
 * Provides keyboard navigation support for interactive elements.
 * Implements tab order, Enter/Space for buttons, and arrow keys for menus.
 * 
 * @validates Requirements 25.1
 */

import { useCallback, useRef, KeyboardEvent as ReactKeyboardEvent } from 'react';

export interface UseKeyboardNavigationOptions {
  /** Enable arrow key navigation */
  enableArrowKeys?: boolean;
  /** Enable Enter/Space activation */
  enableActivation?: boolean;
  /** Enable Escape to close */
  enableEscape?: boolean;
  /** Callback when Escape is pressed */
  onEscape?: () => void;
  /** Callback when Enter/Space is pressed on an item */
  onActivate?: (index: number) => void;
  /** Orientation for arrow key navigation */
  orientation?: 'horizontal' | 'vertical' | 'both';
  /** Whether navigation should wrap around */
  wrap?: boolean;
  /** Selector for focusable items within the container */
  itemSelector?: string;
}

export interface UseKeyboardNavigationReturn {
  /** Ref to attach to the container element */
  containerRef: React.RefObject<HTMLElement | null>;
  /** Current focused index */
  focusedIndex: number;
  /** Set focused index programmatically */
  setFocusedIndex: (index: number) => void;
  /** Handle keyboard events on the container */
  handleKeyDown: (event: ReactKeyboardEvent) => void;
  /** Focus a specific item by index */
  focusItem: (index: number) => void;
  /** Get props to spread on the container */
  getContainerProps: () => {
    ref: React.RefObject<HTMLElement | null>;
    onKeyDown: (event: ReactKeyboardEvent) => void;
    role: string;
    tabIndex: number;
  };
  /** Get props to spread on each item */
  getItemProps: (index: number) => {
    tabIndex: number;
    'aria-selected': boolean;
    onKeyDown: (event: ReactKeyboardEvent) => void;
    onClick: () => void;
  };
}

const DEFAULT_ITEM_SELECTOR = '[role="menuitem"], [role="option"], button, a, [tabindex]:not([tabindex="-1"])';

export function useKeyboardNavigation(
  options: UseKeyboardNavigationOptions = {}
): UseKeyboardNavigationReturn {
  const {
    enableArrowKeys = true,
    enableActivation = true,
    enableEscape = true,
    onEscape,
    onActivate,
    orientation = 'vertical',
    wrap = true,
    itemSelector = DEFAULT_ITEM_SELECTOR,
  } = options;

  const containerRef = useRef<HTMLElement>(null);
  const focusedIndexRef = useRef<number>(-1);

  /**
   * Get all focusable items within the container
   */
  const getItems = useCallback((): HTMLElement[] => {
    if (!containerRef.current) return [];
    return Array.from(containerRef.current.querySelectorAll(itemSelector));
  }, [itemSelector]);

  /**
   * Focus a specific item by index
   */
  const focusItem = useCallback((index: number) => {
    const items = getItems();
    if (items.length === 0) return;

    // Normalize index with wrapping
    let normalizedIndex = index;
    if (wrap) {
      normalizedIndex = ((index % items.length) + items.length) % items.length;
    } else {
      normalizedIndex = Math.max(0, Math.min(index, items.length - 1));
    }

    const item = items[normalizedIndex];
    if (item) {
      item.focus();
      focusedIndexRef.current = normalizedIndex;
    }
  }, [getItems, wrap]);

  /**
   * Set focused index programmatically
   */
  const setFocusedIndex = useCallback((index: number) => {
    focusedIndexRef.current = index;
    focusItem(index);
  }, [focusItem]);

  /**
   * Handle keyboard events
   */
  const handleKeyDown = useCallback((event: ReactKeyboardEvent) => {
    const items = getItems();
    if (items.length === 0) return;

    const currentIndex = focusedIndexRef.current;

    // Handle Escape
    if (enableEscape && event.key === 'Escape') {
      event.preventDefault();
      onEscape?.();
      return;
    }

    // Handle Enter/Space activation
    if (enableActivation && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      if (currentIndex >= 0) {
        onActivate?.(currentIndex);
        // Also trigger click on the focused element
        const item = items[currentIndex];
        if (item && 'click' in item) {
          (item as HTMLElement).click();
        }
      }
      return;
    }

    // Handle arrow key navigation
    if (enableArrowKeys) {
      let newIndex = currentIndex;
      const isVertical = orientation === 'vertical' || orientation === 'both';
      const isHorizontal = orientation === 'horizontal' || orientation === 'both';

      switch (event.key) {
        case 'ArrowDown':
          if (isVertical) {
            event.preventDefault();
            newIndex = currentIndex + 1;
          }
          break;
        case 'ArrowUp':
          if (isVertical) {
            event.preventDefault();
            newIndex = currentIndex - 1;
          }
          break;
        case 'ArrowRight':
          if (isHorizontal) {
            event.preventDefault();
            newIndex = currentIndex + 1;
          }
          break;
        case 'ArrowLeft':
          if (isHorizontal) {
            event.preventDefault();
            newIndex = currentIndex - 1;
          }
          break;
        case 'Home':
          event.preventDefault();
          newIndex = 0;
          break;
        case 'End':
          event.preventDefault();
          newIndex = items.length - 1;
          break;
        default:
          return;
      }

      if (newIndex !== currentIndex) {
        focusItem(newIndex);
      }
    }
  }, [enableArrowKeys, enableActivation, enableEscape, getItems, focusItem, onActivate, onEscape, orientation]);

  /**
   * Get props for the container element
   */
  const getContainerProps = useCallback(() => ({
    ref: containerRef,
    onKeyDown: handleKeyDown,
    role: 'menu',
    tabIndex: -1,
  }), [handleKeyDown]);

  /**
   * Get props for each item
   */
  const getItemProps = useCallback((index: number) => ({
    tabIndex: focusedIndexRef.current === index ? 0 : -1,
    'aria-selected': focusedIndexRef.current === index,
    onKeyDown: handleKeyDown,
    onClick: () => {
      focusedIndexRef.current = index;
      onActivate?.(index);
    },
  }), [handleKeyDown, onActivate]);

  return {
    containerRef,
    focusedIndex: focusedIndexRef.current,
    setFocusedIndex,
    handleKeyDown,
    focusItem,
    getContainerProps,
    getItemProps,
  };
}

/**
 * Hook for managing roving tabindex pattern
 * Used for groups of related elements where only one should be tabbable at a time
 */
export function useRovingTabIndex<T extends HTMLElement>(
  items: T[],
  options: {
    orientation?: 'horizontal' | 'vertical';
    wrap?: boolean;
    onSelect?: (index: number) => void;
  } = {}
) {
  const { orientation = 'vertical', wrap = true, onSelect } = options;
  const currentIndexRef = useRef(0);

  const handleKeyDown = useCallback((event: ReactKeyboardEvent, index: number) => {
    const isVertical = orientation === 'vertical';
    const prevKey = isVertical ? 'ArrowUp' : 'ArrowLeft';
    const nextKey = isVertical ? 'ArrowDown' : 'ArrowRight';

    let newIndex = index;

    switch (event.key) {
      case prevKey:
        event.preventDefault();
        newIndex = wrap
          ? (index - 1 + items.length) % items.length
          : Math.max(0, index - 1);
        break;
      case nextKey:
        event.preventDefault();
        newIndex = wrap
          ? (index + 1) % items.length
          : Math.min(items.length - 1, index + 1);
        break;
      case 'Home':
        event.preventDefault();
        newIndex = 0;
        break;
      case 'End':
        event.preventDefault();
        newIndex = items.length - 1;
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        onSelect?.(index);
        return;
      default:
        return;
    }

    if (newIndex !== index && items[newIndex]) {
      items[newIndex].focus();
      currentIndexRef.current = newIndex;
    }
  }, [items, orientation, wrap, onSelect]);

  const getTabIndex = useCallback((index: number) => {
    return currentIndexRef.current === index ? 0 : -1;
  }, []);

  return {
    handleKeyDown,
    getTabIndex,
    currentIndex: currentIndexRef.current,
    setCurrentIndex: (index: number) => {
      currentIndexRef.current = index;
    },
  };
}

export default useKeyboardNavigation;
