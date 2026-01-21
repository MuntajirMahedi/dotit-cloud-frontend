/**
 * SearchResults - Displays search results grouped by entity type
 *
 * Features:
 * - Results grouped by type (projects, tasks, users, etc.)
 * - Click to navigate to entity detail page
 * - Keyboard navigation support
 *
 * @validates Requirements 19.3, 19.5
 */

import { useCallback, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  CheckSquare,
  Users,
  FileText,
  UserPlus,
  File,
} from 'lucide-react';
import type { SearchResult } from '@/types/api.types';

interface SearchResultsProps {
  results: SearchResult[];
  onSelect: (result: SearchResult) => void;
}

type EntityType = 'project' | 'task' | 'user' | 'invoice' | 'lead' | 'file';

interface GroupedResults {
  type: EntityType;
  label: string;
  icon: React.ReactNode;
  items: SearchResult[];
}

const TYPE_CONFIG: Record<EntityType, { label: string; icon: React.ReactNode; route: string }> = {
  project: {
    label: 'Projects',
    icon: <FolderKanban size={16} />,
    route: '/projects',
  },
  task: {
    label: 'Tasks',
    icon: <CheckSquare size={16} />,
    route: '/tasks',
  },
  user: {
    label: 'Users',
    icon: <Users size={16} />,
    route: '/team',
  },
  invoice: {
    label: 'Invoices',
    icon: <FileText size={16} />,
    route: '/invoices',
  },
  lead: {
    label: 'Leads',
    icon: <UserPlus size={16} />,
    route: '/leads',
  },
  file: {
    label: 'Files',
    icon: <File size={16} />,
    route: '/files',
  },
};

export function SearchResults({ results, onSelect }: SearchResultsProps) {
  const navigate = useNavigate();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const resultsRef = useRef<HTMLDivElement>(null);

  /**
   * Group results by entity type
   * @validates Requirements 19.3
   */
  const groupedResults: GroupedResults[] = Object.entries(TYPE_CONFIG)
    .map(([type, config]) => ({
      type: type as EntityType,
      label: config.label,
      icon: config.icon,
      items: results.filter((r) => r.type === type),
    }))
    .filter((group) => group.items.length > 0);

  /**
   * Get flat list of all results for keyboard navigation
   */
  const flatResults = groupedResults.flatMap((group) => group.items);

  /**
   * Handle result click - navigate to entity detail page
   * @validates Requirements 19.5
   */
  const handleResultClick = useCallback(
    (result: SearchResult) => {
      const config = TYPE_CONFIG[result.type];
      if (config) {
        // Navigate to the entity detail page
        navigate(`${config.route}/${result.id}`);
        onSelect(result);
      }
    },
    [navigate, onSelect]
  );

  /**
   * Handle keyboard navigation
   */
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (flatResults.length === 0) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev < flatResults.length - 1 ? prev + 1 : 0
          );
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev > 0 ? prev - 1 : flatResults.length - 1
          );
          break;
        case 'Enter':
          e.preventDefault();
          if (flatResults[selectedIndex]) {
            handleResultClick(flatResults[selectedIndex]);
          }
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [flatResults, selectedIndex, handleResultClick]);

  /**
   * Scroll selected item into view
   */
  useEffect(() => {
    const selectedElement = resultsRef.current?.querySelector(
      `[data-index="${selectedIndex}"]`
    );
    selectedElement?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  /**
   * Reset selection when results change
   */
  useEffect(() => {
    setSelectedIndex(0);
  }, [results]);

  /**
   * Get the flat index for a result
   */
  const getFlatIndex = (result: SearchResult): number => {
    return flatResults.findIndex(
      (r) => r.id === result.id && r.type === result.type
    );
  };

  return (
    <div className="search-results" ref={resultsRef}>
      {groupedResults.map((group) => (
        <div key={group.type} className="search-results-group">
          <div className="search-results-group-header">
            {group.icon}
            <span>{group.label}</span>
            <span className="search-results-count">{group.items.length}</span>
          </div>
          <ul className="search-results-list">
            {group.items.map((result) => {
              const flatIndex = getFlatIndex(result);
              const isSelected = flatIndex === selectedIndex;

              return (
                <li key={`${result.type}-${result.id}`}>
                  <button
                    className={`search-result-item ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleResultClick(result)}
                    data-index={flatIndex}
                    onMouseEnter={() => setSelectedIndex(flatIndex)}
                  >
                    <div className="search-result-icon">
                      {TYPE_CONFIG[result.type].icon}
                    </div>
                    <div className="search-result-content">
                      <span className="search-result-title">{result.title}</span>
                      {result.description && (
                        <span className="search-result-description">
                          {result.description}
                        </span>
                      )}
                    </div>
                    <span className="search-result-type">
                      {TYPE_CONFIG[result.type].label.slice(0, -1)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default SearchResults;
