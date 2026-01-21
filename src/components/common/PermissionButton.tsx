/**
 * PermissionButton Component
 * 
 * Wraps Button with permission check. Supports hide or disable fallback.
 * 
 * @validates Requirements 3.3
 */

import React from 'react';
import { usePermission } from '@/contexts/PermissionContext';
import Button, { ButtonProps } from './Button';

export type PermissionFallback = 'hide' | 'disable';

export interface PermissionButtonProps extends ButtonProps {
  /** Single permission key or array of permission keys (OR logic) */
  permission: string | string[];
  /** Behavior when permission is denied: 'hide' removes button, 'disable' shows disabled */
  fallback?: PermissionFallback;
  /** Tooltip to show when button is disabled due to permission */
  permissionDeniedTooltip?: string;
}

const PermissionButton: React.FC<PermissionButtonProps> = ({
  permission,
  fallback = 'hide',
  permissionDeniedTooltip = "You don't have permission to perform this action",
  disabled,
  disabledTooltip,
  ...buttonProps
}) => {
  const { hasPermission } = usePermission();
  
  const hasAccess = hasPermission(permission);

  // Hide button if no permission and fallback is 'hide'
  if (!hasAccess && fallback === 'hide') {
    return null;
  }

  // Disable button if no permission and fallback is 'disable'
  const isDisabled = disabled || (!hasAccess && fallback === 'disable');
  const tooltip = !hasAccess ? permissionDeniedTooltip : disabledTooltip;

  return (
    <Button
      {...buttonProps}
      disabled={isDisabled}
      disabledTooltip={tooltip}
    />
  );
};

export default PermissionButton;
