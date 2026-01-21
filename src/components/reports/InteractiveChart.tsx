/**
 * InteractiveChart Components
 *
 * Reusable chart components with:
 * - Hover tooltips
 * - Click to drill down
 * - Consistent styling
 *
 * @validates Requirements 14.7, 14.8
 */

import React from 'react';
import { ResponsiveContainer } from 'recharts';

// ============ Types ============

export interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    color: string;
    dataKey: string;
    payload: Record<string, unknown>;
  }>;
  label?: string;
  formatter?: (value: number, name: string) => [string, string];
  labelFormatter?: (label: string) => string;
}

export interface InteractiveChartProps {
  children: React.ReactNode;
  height?: number;
  width?: number | `${number}%`;
  className?: string;
}

// ============ Tooltip Styles ============

export const tooltipStyle = {
  contentStyle: {
    backgroundColor: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
    padding: '12px',
  },
  labelStyle: {
    color: '#374151',
    fontWeight: 600,
    marginBottom: '4px',
  },
  itemStyle: {
    color: '#6b7280',
    fontSize: '13px',
  },
};

// ============ Custom Tooltip Component ============

export const ChartTooltip: React.FC<ChartTooltipProps> = ({
  active,
  payload,
  label,
  formatter,
  labelFormatter,
}) => {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const formattedLabel = labelFormatter ? labelFormatter(label || '') : label;

  return (
    <div className="chart-tooltip">
      {formattedLabel && (
        <p className="chart-tooltip-label">{formattedLabel}</p>
      )}
      {payload.map((entry, index) => {
        const [formattedValue, formattedName] = formatter
          ? formatter(entry.value, entry.name)
          : [String(entry.value), entry.name];

        return (
          <div key={index} className="chart-tooltip-item">
            <span
              className="chart-tooltip-dot"
              style={{ backgroundColor: entry.color }}
            />
            <span className="chart-tooltip-name">{formattedName}:</span>
            <span className="chart-tooltip-value">{formattedValue}</span>
          </div>
        );
      })}
    </div>
  );
};

// ============ Interactive Chart Wrapper ============

export const InteractiveChart: React.FC<InteractiveChartProps> = ({
  children,
  height = 300,
  width = '100%' as const,
  className = '',
}) => {
  return (
    <div className={`interactive-chart ${className}`}>
      <ResponsiveContainer width={width} height={height}>
        {children as React.ReactElement}
      </ResponsiveContainer>
    </div>
  );
};

// ============ Chart Click Handler Types ============

export interface ChartClickData {
  name?: string;
  value?: number;
  payload?: Record<string, unknown>;
  dataKey?: string;
}

export type ChartClickHandler = (data: ChartClickData, index: number) => void;

// ============ Helper Functions ============

/**
 * Create a click handler for chart elements that navigates to a filtered view
 */
export const createDrillDownHandler = (
  navigate: (path: string) => void,
  basePath: string,
  filterKey: string
): ChartClickHandler => {
  return (data) => {
    if (data.payload && data.payload[filterKey]) {
      const filterValue = data.payload[filterKey];
      navigate(`${basePath}?${filterKey}=${filterValue}`);
    }
  };
};

/**
 * Format number with appropriate suffix (K, M, etc.)
 */
export const formatNumber = (value: number): string => {
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}K`;
  }
  return String(value);
};

/**
 * Format duration in minutes to human-readable string
 */
export const formatDuration = (minutes: number): string => {
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${mins}m`;
};

/**
 * Format percentage
 */
export const formatPercentage = (value: number, total: number): string => {
  if (total === 0) return '0%';
  return `${Math.round((value / total) * 100)}%`;
};

export default {
  InteractiveChart,
  ChartTooltip,
  tooltipStyle,
  createDrillDownHandler,
  formatNumber,
  formatDuration,
  formatPercentage,
};
