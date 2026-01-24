/**
 * MyProfilePage
 *
 * User's own profile page with:
 * - Edit own information
 * - Avatar upload
 *
 * @validates Requirements 9.8
 */

import React, { useState, useEffect, useRef } from 'react';
import { Camera, Save, X, Mail, Phone, User as UserIcon, Shield } from 'lucide-react';
import { Button, useToast, Breadcrumb } from '@/components/common';
import { Skeleton } from '@/components/common/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { userApi } from '@/api/user.api';
import { getAvatarImageUrl, getInitials } from '@/utils/avatar';
import type { User } from '@/types/api.types';

// ============ Types ============

interface FormData {
  name: string;
  email: string;
  phone: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
}

// ============ Component ============

export const MyProfilePage: React.FC = () => {
  const toast = useToast();
  const { user: authUser, updateUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  // Form state
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    phone: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [hasChanges, setHasChanges] = useState(false);

  /**
   * Fetch current user profile
   */
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setIsLoading(true);
        const response = await userApi.getMe();

        if (response.data.success) {
          const userData = response.data.data;
          setUser(userData);
          setFormData({
            name: userData.name || '',
            email: userData.email || '',
            phone: userData.phone || '',
          });
        }
      } catch (error) {
        console.error('Error fetching profile:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, []);

  /**
   * Check for changes
   */
  useEffect(() => {
    if (!user) return;

    const changed =
      formData.name !== user.name ||
      formData.email !== user.email ||
      formData.phone !== (user.phone || '');

    setHasChanges(changed);
  }, [formData, user]);

  /**
   * Validate email format
   */
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  /**
   * Validate form
   */
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Handle input change
   */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error when user types
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  /**
   * Handle form submit - saves profile data to backend
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setIsSaving(true);
      const response = await userApi.updateMe({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || undefined,
      });

      if (response.data.success) {
        const updatedUser = response.data.data;
        setUser(updatedUser);
        updateUser(updatedUser);
        toast.success('Profile updated successfully');
        setHasChanges(false);
      }
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to update profile';
      toast.error(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Handle avatar click
   */
  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  /**
   * Handle avatar upload - uploads image file to backend
   * Accepts: jpg, jpeg, png, webp (max 5MB)
   * Preview updates immediately, persisted to backend
   */
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Only JPG, PNG, and WebP images are allowed');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    // Optimistic UI: Create preview URL
    const previewUrl = URL.createObjectURL(file);
    setUser((prev) => (prev ? { ...prev, avatar: previewUrl } : null));
    if (authUser) {
      updateUser({ ...authUser, avatar: previewUrl });
    }

    try {
      setIsUploadingAvatar(true);
      const response = await userApi.uploadAvatar(file);

      if (response.data.success) {
        const avatarUrl = response.data.data.url;
        // Update with actual URL if different (usually same blob until refresh, but good practice)
        setUser((prev) => (prev ? { ...prev, avatar: avatarUrl } : null));
        if (authUser) {
          updateUser({ ...authUser, avatar: avatarUrl });
        }
        toast.success('Avatar updated successfully');
      }
    } catch (error: unknown) {
      // Revert on failure
      const errorMessage = error instanceof Error ? error.message : 'Failed to upload avatar';
      toast.error(errorMessage);
      console.error('Avatar upload error:', error);

      // Re-fetch profile to revert or use old state if we had it
      // For simplicity, we just refetch
      try {
        const res = await userApi.getMe();
        if (res.data.success) {
          setUser(res.data.data);
          updateUser(res.data.data);
        }
      } catch (e) {
        console.error('Failed to revert avatar', e);
      }
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  /**
   * Reset form
   */
  const handleReset = () => {
    if (!user) return;

    setFormData({
      name: user.name || '',
      email: user.email || '',
      phone: user.phone || '',
    });
    setErrors({});
    setHasChanges(false);
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="profile-page">
        <div className="profile-header">
          <Skeleton width={120} height={120} borderRadius="50%" />
          <div className="profile-info">
            <Skeleton width={200} height={32} />
            <Skeleton width={250} height={20} />
          </div>
        </div>
        <div className="profile-form">
          <Skeleton width="100%" height={300} />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="profile-page">
        <div className="not-found">
          <h2>Profile not found</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      {/* Aurora Background - Same as Dashboard */}
      <div className="aurora-canvas">
        <div className="aurora-blob blob-1"></div>
        <div className="aurora-blob blob-2"></div>
        <div className="aurora-blob blob-3"></div>
        <div className="aurora-blob blob-4"></div>
        <div className="noise-texture"></div>
      </div>

      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'My Profile' }
      ]} />

      {/* Profile Header */}
      <div className="profile-header">
        <div className="profile-avatar-section">
          {user.avatar ? (
            <img
              src={getAvatarImageUrl(user.avatar)}
              alt={user.name}
              className="profile-avatar-img"
            />
          ) : (
            <div className="profile-avatar-placeholder">
              {getInitials(user.name)}
            </div>
          )}
          <div className="profile-avatar-upload">
            <button
              type="button"
              className="btn-icon"
              onClick={handleAvatarClick}
              disabled={isUploadingAvatar}
              aria-label="Upload avatar"
            >
              <Camera size={18} />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              style={{ display: 'none' }}
            />
          </div>
          {isUploadingAvatar && (
            <div className="avatar-uploading-overlay">
              <span className="spinner-border spinner-border-sm" />
            </div>
          )}
        </div>

        <div className="profile-info">
          <h1 className="profile-name">{user.name}</h1>
          <p className="profile-email">{user.email}</p>
          {user.role && (
            <div className="profile-role-badge">
              <Shield size={14} />
              <span>{user.role.name || 'Member'}</span>
            </div>
          )}
        </div>
      </div>

      {/* Profile Form */}
      <form onSubmit={handleSubmit} className="profile-form">
        <h2 className="profile-form-title">Edit Profile</h2>

        <div className="profile-form-grid">
          {/* Name */}
          <div className="form-group">
            <label htmlFor="name" className="form-label">
              <UserIcon size={16} />
              Full Name
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter your name"
              className={`form-control ${errors.name ? 'is-invalid' : ''}`}
              disabled={isSaving}
            />
            {errors.name && (
              <div className="invalid-feedback">{errors.name}</div>
            )}
          </div>

          {/* Email */}
          <div className="form-group">
            <label htmlFor="email" className="form-label">
              <Mail size={16} />
              Email Address
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
              className={`form-control ${errors.email ? 'is-invalid' : ''}`}
              disabled={isSaving}
            />
            {errors.email && (
              <div className="invalid-feedback">{errors.email}</div>
            )}
          </div>

          {/* Phone */}
          <div className="form-group">
            <label htmlFor="phone" className="form-label">
              <Phone size={16} />
              Phone Number
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Enter your phone number"
              className="form-control"
              disabled={isSaving}
            />
            <small className="form-text text-muted">Optional</small>
          </div>
        </div>

        {/* Footer */}
        <div className="profile-form-footer">
          {hasChanges && (
            <Button
              type="button"
              variant="ghost"
              onClick={handleReset}
              disabled={isSaving}
              leftIcon={<X size={16} />}
            >
              Discard Changes
            </Button>
          )}
          <Button
            type="submit"
            isLoading={isSaving}
            disabled={!hasChanges}
            leftIcon={<Save size={16} />}
          >
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
};

export default MyProfilePage;
