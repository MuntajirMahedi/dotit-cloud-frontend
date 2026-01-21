/**
 * SettingsPage - Modern SaaS Settings Dashboard
 *
 * Modern, responsive settings page with:
 * - Workspace info (name editing)
 * - Branding settings (logo, color, company name)
 * - Notification preferences
 * - Professional card-based layout
 * - Full responsive design
 * - Light/Dark mode support
 *
 * @validates Requirements 20.1-20.5
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Settings,
  Palette,
  Bell,
  Upload,
  Save,
  RotateCcw,
  Image,
  X,
  Building2,
} from 'lucide-react';
import {
  Button,
  EmptyState,
  useToast,
  ConfirmDialog,
} from '@/components/common';
import { usePermission } from '@/contexts/PermissionContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { settingsApi } from '@/api/settings.api';
import { workspaceApi } from '@/api/workspace.api';
import type { Settings as _SettingsType } from '@/types/api.types';
import '@/styles/settings.scss';

// ============ Types ============
 
interface SettingsFormData {
  workspace: {
    name: string;
  };
  branding: {
    logo: string;
    primaryColor: string;
    companyName: string;
  };
  notifications: {
    email: boolean;
    inApp: boolean;
  };
}

const DEFAULT_SETTINGS: SettingsFormData = {
  workspace: {
    name: '',
  },
  branding: {
    logo: '',
    primaryColor: '#3b82f6',
    companyName: '',
  },
  notifications: {
    email: true,
    inApp: true,
  },
};

// ============ Component ============

// ============ Component ============

export const SettingsPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = usePermission();
  const { activeWorkspace } = useWorkspace();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Permission checks
  const canView = hasPermission('settings.view');
  const canUpdate = hasPermission('settings.update');
  const canReset = hasPermission('settings.reset');

  // State
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Form data
  const [formData, setFormData] = useState<SettingsFormData>(DEFAULT_SETTINGS);
  const [originalData, setOriginalData] = useState<SettingsFormData>(DEFAULT_SETTINGS);

  /**
   * Fetch settings from API
   */
  const fetchSettings = useCallback(async () => {
    if (!canView) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const response = await settingsApi.getSettings();

      if (response.data.success && response.data.data) {
        const settings = response.data.data;
        const loadedData: SettingsFormData = {
          workspace: {
            name: activeWorkspace?.name || '',
          },
          branding: {
            logo: settings.branding?.logo || '',
            primaryColor: settings.branding?.primaryColor || '#3b82f6',
            companyName: settings.branding?.companyName || '',
          },
          notifications: {
            email: settings.notifications?.email ?? true,
            inApp: settings.notifications?.inApp ?? true,
          },
        };
        setFormData(loadedData);
        setOriginalData(loadedData);
      } else {
        // If no settings exist, still initialize with workspace name
        const initialData: SettingsFormData = {
          ...DEFAULT_SETTINGS,
          workspace: {
            name: activeWorkspace?.name || '',
          },
        };
        setFormData(initialData);
        setOriginalData(initialData);
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
      // Initialize with workspace name even on error
      const initialData: SettingsFormData = {
        ...DEFAULT_SETTINGS,
        workspace: {
          name: activeWorkspace?.name || '',
        },
      };
      setFormData(initialData);
      setOriginalData(initialData);
    } finally {
      setIsLoading(false);
    }
  }, [canView, activeWorkspace]);

  /**
   * Fetch settings on mount
   */
  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  /**
   * Track changes
   */
  useEffect(() => {
    const changed = JSON.stringify(formData) !== JSON.stringify(originalData);
    setHasChanges(changed);
  }, [formData, originalData]);

  /**
   * Handle branding field change
   */
  const handleBrandingChange = (field: keyof SettingsFormData['branding'], value: string) => {
    setFormData((prev) => ({
      ...prev,
      branding: {
        ...prev.branding,
        [field]: value,
      },
    }));
  };

  /**
   * Handle workspace field change
   */
  const handleWorkspaceChange = (field: keyof SettingsFormData['workspace'], value: string) => {
    setFormData((prev) => ({
      ...prev,
      workspace: {
        ...prev.workspace,
        [field]: value,
      },
    }));
  };

  /**
   * Handle notification toggle
   */
  const handleNotificationChange = (field: keyof SettingsFormData['notifications']) => {
    setFormData((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [field]: !prev.notifications[field],
      },
    }));
  };

  /**
   * Handle logo upload
   */
  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image size must be less than 2MB');
      return;
    }

    try {
      setIsUploading(true);
      const response = await settingsApi.uploadLogo(file);

      if (response.data.success) {
        handleBrandingChange('logo', response.data.data.url);
        toast.success('Logo uploaded successfully');
      }
    } catch (error) {
      toast.error('Failed to upload logo');
      console.error('Error uploading logo:', error);
    } finally {
      setIsUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  /**
   * Remove logo
   */
  const handleRemoveLogo = () => {
    handleBrandingChange('logo', '');
  };

  /**
   * Save settings
   */
  const handleSave = async () => {
    setShowSaveConfirm(false);

    try {
      setIsSaving(true);

      // Update workspace name if changed
      if (activeWorkspace && formData.workspace.name !== originalData.workspace.name) {
        await workspaceApi.updateWorkspace(activeWorkspace._id, {
          name: formData.workspace.name,
        });
      }

      // Update other settings
      const response = await settingsApi.updateSettings({
        branding: formData.branding,
        notifications: formData.notifications,
      });

      if (response.data.success) {
        setOriginalData(formData);
        toast.success('Settings saved successfully');

        // Reload page if workspace name changed to update navbar
        if (formData.workspace.name !== originalData.workspace.name) {
          window.location.reload();
        }
      }
    } catch (error) {
      toast.error('Failed to save settings');
      console.error('Error saving settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Reset settings to defaults
   */
  const handleReset = async () => {
    setShowResetConfirm(false);

    try {
      setIsResetting(true);
      const response = await settingsApi.resetSettings();

      if (response.data.success) {
        setFormData(DEFAULT_SETTINGS);
        setOriginalData(DEFAULT_SETTINGS);
        toast.success('Settings reset to defaults');
      }
    } catch (error) {
      toast.error('Failed to reset settings');
      console.error('Error resetting settings:', error);
    } finally {
      setIsResetting(false);
    }
  };



  // Access denied state
  if (!canView) {
    return (
      <div className="settings-page">
        <EmptyState
          icon={Settings}
          title="Access Denied"
          description="You don't have permission to view settings."
        />
      </div>
    );
  }

  return (
    <div className="settings-page">
      {/* Header */}
      <div className="page-header">
        <div className="header-content">
          <h1>Settings</h1>
          <p>Manage your workspace, branding, and preferences</p>
        </div>
        
        <div className="header-actions">
          {canReset && (
            <Button
              variant="secondary"
              onClick={() => setShowResetConfirm(true)}
              leftIcon={<RotateCcw size={18} />}
              disabled={isLoading || isSaving || isResetting}
              isLoading={isResetting}
            >
              Reset
            </Button>
          )}
          {canUpdate && (
            <Button
              onClick={() => setShowSaveConfirm(true)}
              leftIcon={<Save size={18} />}
              disabled={isLoading || !hasChanges || isSaving || isResetting}
              isLoading={isSaving}
            >
              Save Changes
            </Button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="settings-content">
        {isLoading ? (
          <>
            <div className="skeleton-loader" />
            <div className="skeleton-loader" />
          </>
        ) : (
          <>
            {/* Workspace Section */}
            <section className="settings-card">
              <div className="card-header">
                <div className="header-icon icon-workspace">
                  <Building2 size={24} />
                </div>
                <div className="header-text">
                  <h2>Workspace</h2>
                  <p>Manage your workspace name and general settings</p>
                </div>
              </div>

              <div className="card-content">
                <div className="form-group">
                  <label htmlFor="workspaceName">Workspace Name</label>
                  <input
                    type="text"
                    id="workspaceName"
                    className="form-input"
                    value={formData.workspace.name}
                    onChange={(e) => handleWorkspaceChange('name', e.target.value)}
                    placeholder="Enter workspace name"
                    disabled={!canUpdate}
                  />
                  <p className="helper-text">
                    This will appear in your workspace switcher and navigation
                  </p>
                </div>
              </div>
            </section>

            {/* Branding Section */}
            <section className="settings-card">
              <div className="card-header">
                <div className="header-icon icon-branding">
                  <Palette size={24} />
                </div>
                <div className="header-text">
                  <h2>Branding</h2>
                  <p>Customize your workspace appearance and identity</p>
                </div>
              </div>

              <div className="card-content">
                {/* Company Name */}
                <div className="form-group">
                  <label htmlFor="companyName">Company Name</label>
                  <input
                    type="text"
                    id="companyName"
                    className="form-input"
                    value={formData.branding.companyName}
                    onChange={(e) => handleBrandingChange('companyName', e.target.value)}
                    placeholder="Your company name"
                    disabled={!canUpdate}
                  />
                </div>

                {/* Primary Color */}
                <div className="form-group">
                  <label>Primary Color</label>
                  <div className="color-picker-wrapper">
                    <div className="color-preview" style={{ backgroundColor: formData.branding.primaryColor }}>
                      <input
                        type="color"
                        value={formData.branding.primaryColor}
                        onChange={(e) => handleBrandingChange('primaryColor', e.target.value)}
                        disabled={!canUpdate}
                        title="Choose color"
                      />
                    </div>
                    <input
                      type="text"
                      className="form-input color-hex"
                      value={formData.branding.primaryColor}
                      onChange={(e) => handleBrandingChange('primaryColor', e.target.value)}
                      placeholder="#3b82f6"
                      disabled={!canUpdate}
                    />
                  </div>
                </div>

                {/* Logo Upload */}
                <div className="form-group">
                  <label>Company Logo</label>
                  <div className="logo-uploader">
                    <div className="logo-preview-box">
                      {formData.branding.logo ? (
                        <img src={formData.branding.logo} alt="Company logo" />
                      ) : (
                        <Image size={32} className="placeholder-icon" />
                      )}
                    </div>
                    
                    <div className="uploader-content">
                      <h4>{formData.branding.logo ? 'Logo uploaded' : 'No logo uploaded'}</h4>
                      <p>Supported formats: PNG, JPG. Max size: 2MB</p>
                      
                      {canUpdate && (
                        <div className="uploader-actions">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleLogoUpload}
                            style={{ display: 'none' }}
                          />
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => fileInputRef.current?.click()}
                            leftIcon={<Upload size={16} />}
                            isLoading={isUploading}
                            disabled={isUploading}
                          >
                            {formData.branding.logo ? 'Change Logo' : 'Upload Logo'}
                          </Button>
                          {formData.branding.logo && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={handleRemoveLogo}
                              leftIcon={<X size={16} />}
                              disabled={isUploading}
                            >
                              Remove
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Notifications Section */}
            <section className="settings-card">
              <div className="card-header">
                <div className="header-icon icon-notifications">
                  <Bell size={24} />
                </div>
                <div className="header-text">
                  <h2>Notifications</h2>
                  <p>Configure how you receive updates and alerts</p>
                </div>
              </div>

              <div className="card-content">
                {/* Email Notifications */}
                <div className="toggle-row">
                  <div className="toggle-info">
                    <h4>Email Notifications</h4>
                    <p>Receive email alerts for important workspace updates</p>
                  </div>
                  <label className="toggle-switch">
                    <input
                      type="checkbox"
                      checked={formData.notifications.email}
                      onChange={() => handleNotificationChange('email')}
                      disabled={!canUpdate}
                    />
                    <span className="slider"></span>
                  </label>
                </div>

                {/* In-App Notifications */}
                <div className="toggle-row">
                  <div className="toggle-info">
                    <h4>In-App Notifications</h4>
                    <p>Show notifications within the application interface</p>
                  </div>
                  <label className="toggle-switch">
                    <input
                      type="checkbox"
                      checked={formData.notifications.inApp}
                      onChange={() => handleNotificationChange('inApp')}
                      disabled={!canUpdate}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
              </div>
            </section>
          </>
        )}
      </div>

      {/* Dialogs */}
      <ConfirmDialog
        isOpen={showSaveConfirm}
        onClose={() => setShowSaveConfirm(false)}
        onConfirm={handleSave}
        title="Save Changes"
        message="Update your workspace settings. These changes will be applied immediately."
        variant="info"
        confirmText="Save Settings"
        isLoading={isSaving}
      />

      <ConfirmDialog
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        onConfirm={handleReset}
        title="Reset to Defaults"
        message="This will restore all settings to their default values. This action cannot be undone."
        variant="danger"
        confirmText="Reset Settings"
        isLoading={isResetting}
      />
    </div>
  );
};

export default SettingsPage;
