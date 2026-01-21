/**
 * NotificationPreferencesModal Component
 *
 * Modal for managing notification preferences:
 * - Email notification toggle
 * - In-app notification toggle
 * - Desktop notification toggle
 * - Category-specific toggles
 *
 * @validates Requirements 13.8
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Mail,
  Bell,
  Monitor,
  ClipboardList,
  CheckSquare,
  Briefcase,
  DollarSign,
  MessageSquare,
} from 'lucide-react';
import { Modal, Button, useToast } from '@/components/common';
import { LoadingSpinner } from '@/components/common/Skeleton';
import { notificationApi, type NotificationPreferences } from '@/api/notification.api';

// ============ Types ============

export interface NotificationPreferencesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ToggleItemProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

// ============ Default Preferences ============

const DEFAULT_PREFERENCES: NotificationPreferences = {
  email: true,
  inApp: true,
  desktop: false,
  taskAssigned: true,
  taskCompleted: true,
  projectUpdated: true,
  invoiceSent: true,
  chatMessage: true,
};

// ============ Toggle Item Component ============

const ToggleItem: React.FC<ToggleItemProps> = ({
  icon,
  label,
  description,
  checked,
  onChange,
  disabled = false,
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.checked);
  };

  return (
    <div className={`preference-toggle-item ${disabled ? 'disabled' : ''}`}>
      <div className="preference-toggle-icon">{icon}</div>
      <div className="preference-toggle-content">
        <div className="preference-toggle-label">{label}</div>
        <div className="preference-toggle-description">{description}</div>
      </div>
      <label className="toggle-switch">
        <input
          type="checkbox"
          checked={checked}
          onChange={handleChange}
          disabled={disabled}
        />
        <span className="toggle-slider" />
      </label>
    </div>
  );
};

// ============ Component ============

export const NotificationPreferencesModal: React.FC<NotificationPreferencesModalProps> = ({
  isOpen,
  onClose,
}) => {
  const toast = useToast();

  // State
  const [preferences, setPreferences] = useState<NotificationPreferences>(DEFAULT_PREFERENCES);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [originalPreferences, setOriginalPreferences] = useState<NotificationPreferences>(DEFAULT_PREFERENCES);

  /**
   * Fetch current preferences
   */
  const fetchPreferences = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await notificationApi.getPreferences();
      if (response.data.success && response.data.data) {
        const prefs = { ...DEFAULT_PREFERENCES, ...response.data.data };
        setPreferences(prefs);
        setOriginalPreferences(prefs);
      }
    } catch (error) {
      console.error('Failed to fetch preferences:', error);
      // Use defaults on error
      setPreferences(DEFAULT_PREFERENCES);
      setOriginalPreferences(DEFAULT_PREFERENCES);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Fetch preferences when modal opens
   */
  useEffect(() => {
    if (isOpen) {
      fetchPreferences();
      setHasChanges(false);
    }
  }, [isOpen, fetchPreferences]);

  /**
   * Handle preference change
   */
  const handlePreferenceChange = (key: keyof NotificationPreferences, value: boolean) => {
    setPreferences((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  /**
   * Handle save preferences
   */
  const handleSave = async () => {
    try {
      setIsSaving(true);
      await notificationApi.updatePreferences(preferences);
      setOriginalPreferences(preferences);
      setHasChanges(false);
      toast.success('Notification preferences saved');
      onClose();
    } catch (error) {
      toast.error('Failed to save preferences');
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Handle cancel
   */
  const handleCancel = () => {
    setPreferences(originalPreferences);
    setHasChanges(false);
    onClose();
  };

  /**
   * Request desktop notification permission
   */
  const requestDesktopPermission = async () => {
    if (!('Notification' in window)) {
      toast.error('Desktop notifications are not supported in this browser');
      return;
    }

    if (Notification.permission === 'granted') {
      handlePreferenceChange('desktop', true);
      return;
    }

    if (Notification.permission === 'denied') {
      toast.error('Desktop notifications are blocked. Please enable them in your browser settings.');
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        handlePreferenceChange('desktop', true);
        toast.success('Desktop notifications enabled');
      } else {
        toast.warning('Desktop notification permission denied');
      }
    } catch (error) {
      toast.error('Failed to request notification permission');
    }
  };

  /**
   * Handle desktop toggle
   */
  const handleDesktopToggle = (checked: boolean) => {
    if (checked) {
      requestDesktopPermission();
    } else {
      handlePreferenceChange('desktop', false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleCancel}
      title="Notification Preferences"
      size="md"
    >
      {isLoading ? (
        <div className="preferences-loading">
          <LoadingSpinner />
          <p>Loading preferences...</p>
        </div>
      ) : (
        <div className="notification-preferences">
          {/* Delivery Methods Section */}
          <div className="preferences-section">
            <h3 className="preferences-section-title">Delivery Methods</h3>
            <p className="preferences-section-description">
              Choose how you want to receive notifications.
            </p>
            <div className="preferences-list">
              <ToggleItem
                icon={<Mail size={20} />}
                label="Email Notifications"
                description="Receive notifications via email"
                checked={preferences.email}
                onChange={(checked) => handlePreferenceChange('email', checked)}
              />
              <ToggleItem
                icon={<Bell size={20} />}
                label="In-App Notifications"
                description="Show notifications in the app"
                checked={preferences.inApp}
                onChange={(checked) => handlePreferenceChange('inApp', checked)}
              />
              <ToggleItem
                icon={<Monitor size={20} />}
                label="Desktop Notifications"
                description="Show browser push notifications"
                checked={preferences.desktop}
                onChange={handleDesktopToggle}
              />
            </div>
          </div>

          {/* Notification Categories Section */}
          <div className="preferences-section">
            <h3 className="preferences-section-title">Notification Categories</h3>
            <p className="preferences-section-description">
              Choose which types of notifications you want to receive.
            </p>
            <div className="preferences-list">
              <ToggleItem
                icon={<ClipboardList size={20} />}
                label="Task Assigned"
                description="When a task is assigned to you"
                checked={preferences.taskAssigned}
                onChange={(checked) => handlePreferenceChange('taskAssigned', checked)}
              />
              <ToggleItem
                icon={<CheckSquare size={20} />}
                label="Task Completed"
                description="When a task you're involved in is completed"
                checked={preferences.taskCompleted}
                onChange={(checked) => handlePreferenceChange('taskCompleted', checked)}
              />
              <ToggleItem
                icon={<Briefcase size={20} />}
                label="Project Updates"
                description="When projects you're part of are updated"
                checked={preferences.projectUpdated}
                onChange={(checked) => handlePreferenceChange('projectUpdated', checked)}
              />
              <ToggleItem
                icon={<DollarSign size={20} />}
                label="Invoice Notifications"
                description="When invoices are sent or paid"
                checked={preferences.invoiceSent}
                onChange={(checked) => handlePreferenceChange('invoiceSent', checked)}
              />
              <ToggleItem
                icon={<MessageSquare size={20} />}
                label="Chat Messages"
                description="When you receive new chat messages"
                checked={preferences.chatMessage}
                onChange={(checked) => handlePreferenceChange('chatMessage', checked)}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="preferences-actions">
            <Button variant="ghost" onClick={handleCancel}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={!hasChanges || isSaving}
              isLoading={isSaving}
            >
              Save Preferences
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default NotificationPreferencesModal;
