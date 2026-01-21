/**
 * StatsCard Component
 *
 * Displays a KPI card with icon, value, label, and optional trend indicator.
 *
 * @validates Requirements 4.2
 */

import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react';

export interface StatsCardProps {
  /** Icon component from lucide-react */
  icon: LucideIcon;
  /** The main value to display */
  value: number | string;
  /** Label describing the stat */
  label: string;
  /** Optional trend percentage (positive = up, negative = down) */
  trend?: number;
  /** Optional trend label (e.g., "vs last week") */
  trendLabel?: string;
  /** Icon background color variant */
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info';
  /** Loading state */
  isLoading?: boolean;
  /** Additional CSS class */
  className?: string;
  /** Click handler for navigation */
  onClick?: () => void;
}

export const StatsCard: React.FC<StatsCardProps> = ({
  icon: Icon,
  value,
  label,
  trend,
  trendLabel,
  variant = 'primary',
  isLoading = false,
  className = '',
  onClick,
}) => {
  const getTrendIcon = () => {
    if (trend === undefined || trend === 0) return Minus;
    return trend > 0 ? TrendingUp : TrendingDown;
  };

  const getTrendClass = () => {
    if (trend === undefined || trend === 0) return 'neutral';
    return trend > 0 ? 'positive' : 'negative';
  };

  const TrendIcon = getTrendIcon();

  const cardClasses = [
    'stats-card',
    onClick ? 'stats-card-clickable' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (isLoading) {
    return (
      <div className={cardClasses}>
        <div className="stats-card-content">
          <div className={`stats-card-icon stats-card-icon-${variant}`}>
            <div className="skeleton skeleton-icon" />
          </div>
          <div className="stats-card-info">
            <div className="skeleton skeleton-value" />
            <div className="skeleton skeleton-label" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cardClasses}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={`${label}: ${value}`}
    >
      <div className="stats-card-content">
        <div className={`stats-card-icon stats-card-icon-${variant}`}>
          <Icon size={24} aria-hidden="true" />
        </div>
        <div className="stats-card-info">
          <span className="stats-card-value">{value}</span>
          <span className="stats-card-label">{label}</span>
        </div>
      </div>

      {trend !== undefined && (
        <div className={`stats-card-trend stats-card-trend-${getTrendClass()}`}>
          <TrendIcon size={14} aria-hidden="true" />
          <span className="stats-card-trend-value">
            {trend > 0 ? '+' : ''}
            {trend}%
          </span>
          {trendLabel && (
            <span className="stats-card-trend-label">{trendLabel}</span>
          )}
        </div>
      )}
    </div>
  );
};

export default StatsCard;
