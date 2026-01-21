/**
 * GlobalSearchModal - Global search modal accessible via Cmd+K / Ctrl+K
 *
 * Features:
 * - Keyboard shortcut activation (Cmd+K / Ctrl+K)
 * - Debounced search input
 * - Recent searches display when empty
 * - Results grouped by entity type
 *
 * @validates Requirements 19.1, 19.2
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Search, X, Clock, ArrowRight } from 'lucide-react';
import { searchApi } from '@/api/search.api';
import { storageService } from '@/services/storage.service';
import { SearchResults } from './SearchResults';
import type { SearchResult } from '@/types/api.types';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DEBOUNCE_DELAY = 300;

export function GlobalSearchModal({ isOpen, onClose }: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Load recent searches on mount
  useEffect(() => {
    if (isOpen) {
      setRecentSearches(storageService.getRecentSearches());
      // Focus input when modal opens
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults([]);
      setIsLoading(false);
    }
  }, [isOpen]);

  /**
   * Debounced search function
   * @validates Requirements 19.2
   */
  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const response = await searchApi.search({ query: searchQuery, limit: 20 });
      if (response.data.success) {
        setResults(response.data.data.results);
      }
    } catch (error) {
      console.error('Search failed:', error);
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Handle input change with debounce
   */
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);

    // Clear previous debounce
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Set new debounce
    debounceRef.current = setTimeout(() => {
      performSearch(value);
    }, DEBOUNCE_DELAY);
  };

  /**
   * Handle recent search click
   */
  const handleRecentSearchClick = (searchTerm: string) => {
    setQuery(searchTerm);
    performSearch(searchTerm);
  };

  /**
   * Handle result selection - save to recent searches
   */
  const handleResultSelect = (_result: SearchResult) => {
    if (query.trim()) {
      storageService.addRecentSearch(query.trim());
    }
    onClose();
  };

  /**
   * Handle keyboard events
   */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  /**
   * Handle backdrop click
   */
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  /**
   * Clear recent searches
   */
  const handleClearRecentSearches = () => {
    storageService.clearRecentSearches();
    setRecentSearches([]);
  };

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const showRecentSearches = !query.trim() && recentSearches.length > 0;
  const showResults = query.trim().length > 0;
  const showEmptyState = query.trim().length > 0 && !isLoading && results.length === 0;

  const modalContent = (
    <div
      className="global-search-backdrop"
      onClick={handleBackdropClick}
      role="presentation"
    >
      <div
        className="global-search-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Global search"
        onKeyDown={handleKeyDown}
      >
        {/* Search Input */}
        <div className="global-search-header">
          <div className="global-search-input-wrapper">
            <Search size={20} className="search-icon" />
            <input
              ref={inputRef}
              type="text"
              className="global-search-input"
              placeholder="Search projects, tasks, users..."
              value={query}
              onChange={handleInputChange}
              aria-label="Search"
              autoComplete="off"
            />
            {query && (
              <button
                className="search-clear-btn"
                onClick={() => {
                  setQuery('');
                  setResults([]);
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>
          <button
            className="global-search-close"
            onClick={onClose}
            aria-label="Close search"
          >
            <span className="close-shortcut">ESC</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="global-search-content">
          {/* Loading State */}
          {isLoading && (
            <div className="global-search-loading">
              <div className="spinner" />
              <span>Searching...</span>
            </div>
          )}

          {/* Recent Searches */}
          {showRecentSearches && !isLoading && (
            <div className="recent-searches">
              <div className="recent-searches-header">
                <span className="recent-searches-title">
                  <Clock size={14} />
                  Recent Searches
                </span>
                <button
                  className="clear-recent-btn"
                  onClick={handleClearRecentSearches}
                >
                  Clear
                </button>
              </div>
              <ul className="recent-searches-list">
                {recentSearches.map((search, index) => (
                  <li key={index}>
                    <button
                      className="recent-search-item"
                      onClick={() => handleRecentSearchClick(search)}
                    >
                      <Clock size={14} className="recent-icon" />
                      <span className="recent-text">{search}</span>
                      <ArrowRight size={14} className="recent-arrow" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Search Results */}
          {showResults && !isLoading && results.length > 0 && (
            <SearchResults
              results={results}
              onSelect={handleResultSelect}
            />
          )}

          {/* Empty State */}
          {showEmptyState && (
            <div className="global-search-empty">
              <Search size={40} className="empty-icon" />
              <p>No results found for "{query}"</p>
              <span>Try different keywords or check your spelling</span>
            </div>
          )}

          {/* Initial State */}
          {!query.trim() && !showRecentSearches && !isLoading && (
            <div className="global-search-hint">
              <p>Start typing to search across projects, tasks, users, and more</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="global-search-footer">
          <div className="search-shortcuts">
            <span className="shortcut-item">
              <kbd>↑</kbd><kbd>↓</kbd> Navigate
            </span>
            <span className="shortcut-item">
              <kbd>↵</kbd> Select
            </span>
            <span className="shortcut-item">
              <kbd>ESC</kbd> Close
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

export default GlobalSearchModal;
