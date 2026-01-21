/**
 * SuccessAnimation Component
 * 
 * Displays subtle success animations for actions like save, create, update.
 * Provides visual feedback without being intrusive.
 * 
 * @validates Requirements 26.1
 */

import React from 'react';
import { CheckCircle } from 'lucide-react';

// ============ Types ============

export type AnimationType = 'checkmark' | 'pulse' | 'scale';

export interface SuccessAnimationProps {
  type?: AnimationType;
  size?: 'sm' | 'md' | 'lg';
  color?: string;
  className?: string;
}

// ============ Component ============

const SuccessAnimation: React.FC<SuccessAnimationProps> = ({
  type = 'checkmark',
  size = 'md',
  color,
  className = '',
}) => {
  const sizeMap = {
    sm: 24,
    md: 40,
    lg: 64,
  };

  const iconSize = sizeMap[size];

  return (
    <div 
      className={`success-animation success-animation-${type} success-animation-${size} ${className}`}
      style={{ color }}
      role="status"
      aria-label="Success"
    >
      {type === 'checkmark' && (
        <div className="checkmark-container">
          <CheckCircle size={iconSize} className="checkmark-icon" />
        </div>
      )}
      {type === 'pulse' && (
        <div className="pulse-container">
          <div className="pulse-ring" />
          <CheckCircle size={iconSize} className="pulse-icon" />
        </div>
      )}
      {type === 'scale' && (
        <div className="scale-container">
          <CheckCircle size={iconSize} className="scale-icon" />
        </div>
      )}
    </div>
  );
};

export default SuccessAnimation;
