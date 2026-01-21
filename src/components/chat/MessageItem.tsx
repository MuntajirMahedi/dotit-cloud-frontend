/**
 * MessageItem Component
 *
 * Individual message bubble with sender info, content, and actions.
 *
 * @validates Requirements 11.4, 11.9, 11.10
 */

import React, { useState } from 'react';
import { format } from 'date-fns';
import { Check, CheckCheck, Edit2, Trash2, FileText, Download } from 'lucide-react';
import { ConfirmDialog } from '@/components/common';
import type { Message, User } from '@/types/api.types';
import { getAvatarImageUrl, getInitials } from '@/utils/avatar';

interface MessageItemProps {
  message: Message;
  isOwn: boolean;
  currentUserId: string;
  onEdit: (messageId: string, content: string) => void;
  onDelete: (messageId: string) => void;
}

export const MessageItem: React.FC<MessageItemProps> = ({
  message,
  isOwn,
  currentUserId: _currentUserId,
  onEdit,
  onDelete,
}) => {
  // currentUserId available for future use (e.g., permission checks)
  void _currentUserId;
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Get sender info
  const getSender = (): User | null => {
    if (typeof message.sender === 'string') return null;
    return message.sender as User;
  };

  const sender = getSender();

  // Get initials from utility


  // Format time
  const formatTime = (date: string): string => {
    try {
      return format(new Date(date), 'h:mm a');
    } catch {
      return '';
    }
  };

  // Check if message is read by others
  const isRead = message.readBy && message.readBy.length > 1;

  // Handle edit submit
  const handleEditSubmit = () => {
    if (editContent.trim() && editContent !== message.content) {
      onEdit(message._id, editContent.trim());
    }
    setIsEditing(false);
  };

  // Handle edit cancel
  const handleEditCancel = () => {
    setEditContent(message.content);
    setIsEditing(false);
  };

  // Handle key press in edit mode
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleEditSubmit();
    } else if (e.key === 'Escape') {
      handleEditCancel();
    }
  };

  // Format file size (used for file attachments display)
  const _formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };
  // Available for future use when file size info is available
  void _formatFileSize;

  return (
    <>
      <div className={`message-item ${isOwn ? 'own' : 'other'}`}>
        {/* Avatar (only for other's messages) */}
        {!isOwn && (
          <div className="message-avatar">
            <div className="message-avatar-img">
              {sender?.avatar ? (
                <img src={getAvatarImageUrl(sender.avatar)} alt={sender.name} />
              ) : (
                getInitials(sender?.name || 'U')
              )}
            </div>
          </div>
        )}

        <div className="message-content">
          {/* Sender name (only for other's messages in groups) */}
          {!isOwn && sender && (
            <span className="message-sender">{sender.name}</span>
          )}

          {/* Message bubble */}
          <div className="message-bubble">
            {isEditing ? (
              <textarea
                className="message-edit-input"
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                onKeyDown={handleKeyPress}
                autoFocus
                rows={2}
              />
            ) : (
              <>
                {/* Text content */}
                {message.content && (
                  <p className="message-text">{message.content}</p>
                )}

                {/* File attachments */}
                {message.files && message.files.length > 0 && (
                  <div className="message-files">
                    {message.files.map((file, index) => (
                      <div key={index} className="message-file">
                        <FileText size={16} className="message-file-icon" />
                        <div className="message-file-info">
                          <span className="message-file-name">
                            {typeof file === 'string' ? 'Attachment' : file}
                          </span>
                        </div>
                        <button
                          className="message-file-download"
                          aria-label="Download file"
                        >
                          <Download size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Image preview */}
                {message.type === 'image' && message.fileUrl && (
                  <div className="message-image">
                    <img src={message.fileUrl} alt="Shared image" />
                  </div>
                )}
              </>
            )}

            {/* Edit/Delete actions */}
            {isOwn && !isEditing && (
              <div className="message-actions">
                <button
                  className="message-action-btn"
                  onClick={() => setIsEditing(true)}
                  aria-label="Edit message"
                >
                  <Edit2 size={14} />
                </button>
                <button
                  className="message-action-btn danger"
                  onClick={() => setShowDeleteConfirm(true)}
                  aria-label="Delete message"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )}
          </div>

          {/* Edit actions */}
          {isEditing && (
            <div className="message-edit-actions">
              <button
                className="message-edit-btn cancel"
                onClick={handleEditCancel}
              >
                Cancel
              </button>
              <button
                className="message-edit-btn save"
                onClick={handleEditSubmit}
              >
                Save
              </button>
            </div>
          )}

          {/* Meta info */}
          <div className="message-meta">
            <span className="message-time">{formatTime(message.createdAt)}</span>
            {isOwn && (
              <span className={`message-status ${isRead ? 'read' : ''}`}>
                {isRead ? <CheckCheck size={14} /> : <Check size={14} />}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Delete confirmation */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={() => {
          onDelete(message._id);
          setShowDeleteConfirm(false);
        }}
        title="Delete Message"
        message="Are you sure you want to delete this message? This action cannot be undone."
        confirmText="Delete"
        variant="danger"
      />
    </>
  );
};

export default MessageItem;
