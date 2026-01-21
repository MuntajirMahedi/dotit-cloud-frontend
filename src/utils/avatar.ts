/**
 * Avatar utility functions
 * 
 * Handles:
 * - URL resolution for avatar images
 * - Absolute/relative path conversion
 * - API base URL configuration
 */

/**
 * Get fully resolved avatar image URL
 * 
 * Converts relative paths like "/uploads/avatars/..." to absolute URLs
 * using the configured API base URL
 * 
 * @param avatar - Avatar string (URL or relative path)
 * @returns Fully resolved URL or undefined
 */
export const getAvatarImageUrl = (avatar: string | undefined): string | undefined => {
  if (!avatar) return undefined;

  // If already absolute URL, return as is
  if (avatar.startsWith('http://') || avatar.startsWith('https://')) {
    return avatar;
  }

  // If relative path, prepend base URL (remove /api suffix from VITE_API_BASE_URL)
  if (avatar.startsWith('/uploads')) {
    const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
    const baseUrl = apiUrl.replace('/api', '');
    return `${baseUrl}${avatar}`;
  }

  return avatar;
};

/**
 * Get user initials from name
 * 
 * Extracts first letter of each word in the name
 * Limited to 2 characters maximum
 * 
 * @param name - User's full name
 * @returns User initials in uppercase (e.g., "JD" for "John Doe")
 */
export const getInitials = (name: string): string => {
  return name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};
