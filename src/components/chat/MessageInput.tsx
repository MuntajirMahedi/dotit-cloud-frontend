/**
 * MessageInput Component
 *
 * Message input with emoji picker and file attachment support.
 *
 * @validates Requirements 11.4, 11.8
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Send, Smile, Paperclip, X } from 'lucide-react';
import { fileApi } from '@/api/file.api';

interface MessageInputProps {
  onSend: (content: string, files?: string[]) => void;
  onTyping: () => void;
  disabled?: boolean;
  chatId: string;
}

// Common emojis for quick access
const COMMON_EMOJIS = [
  '😀', '😂', '😊', '🥰', '😍', '🤔', '😅', '😎',
  '👍', '👎', '❤️', '🔥', '✨', '🎉', '👏', '🙏',
  '😢', '😭', '😤', '😱', '🤯', '😴', '🤮', '💀',
  '🚀', '💡', '✅', '❌', '⭐', '💯', '🎯', '💪',
];

export const MessageInput: React.FC<MessageInputProps> = ({
  onSend,
  onTyping,
  disabled = false,
  chatId,
}) => {
  const [message, setMessage] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [attachments, setAttachments] = useState<{ file: File; id: string }[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);

  // Auto-resize textarea
  const adjustTextareaHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
    }
  }, []);

  useEffect(() => {
    adjustTextareaHeight();
  }, [message, adjustTextareaHeight]);

  // Close emoji picker on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        emojiPickerRef.current &&
        !emojiPickerRef.current.contains(event.target as Node)
      ) {
        setShowEmojiPicker(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle message change
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);
    onTyping();
  };

  // Handle key press
  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Handle send
  const handleSend = async () => {
    if ((!message.trim() && attachments.length === 0) || disabled || isUploading) {
      return;
    }

    try {
      let fileIds: string[] = [];

      // Upload attachments if any
      if (attachments.length > 0) {
        setIsUploading(true);
        const uploadPromises = attachments.map((att) =>
          fileApi.uploadFile(att.file, { module: 'chat', entityId: chatId })
        );
        const results = await Promise.all(uploadPromises);
        fileIds = results
          .filter((r) => r.data.success)
          .map((r) => r.data.data._id);
      }

      onSend(message.trim(), fileIds.length > 0 ? fileIds : undefined);
      setMessage('');
      setAttachments([]);
      setShowEmojiPicker(false);

      // Reset textarea height
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsUploading(false);
    }
  };

  // Handle emoji select
  const handleEmojiSelect = (emoji: string) => {
    setMessage((prev) => prev + emoji);
    textareaRef.current?.focus();
  };

  // Handle file select
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newAttachments = Array.from(files).map((file) => ({
      file,
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    }));

    setAttachments((prev) => [...prev, ...newAttachments]);

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Remove attachment
  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((att) => att.id !== id));
  };

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const canSend = (message.trim() || attachments.length > 0) && !disabled && !isUploading;

  return (
    <div className="message-input-container">
      {/* Attachments preview */}
      {attachments.length > 0 && (
        <div className="message-attachments">
          {attachments.map((att) => (
            <div key={att.id} className="message-attachment-item">
              <span>{att.file.name}</span>
              <span className="text-muted">({formatFileSize(att.file.size)})</span>
              <button
                className="message-attachment-remove"
                onClick={() => removeAttachment(att.id)}
                aria-label="Remove attachment"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="message-input-wrapper">
        {/* Emoji picker */}
        <div className="emoji-picker-container" ref={emojiPickerRef}>
          <button
            type="button"
            className="message-input-btn"
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            aria-label="Add emoji"
          >
            <Smile size={20} />
          </button>

          {showEmojiPicker && (
            <div className="emoji-picker-dropdown">
              <div className="emoji-picker-grid">
                {COMMON_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className="emoji-btn"
                    onClick={() => handleEmojiSelect(emoji)}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* File attachment */}
        <button
          type="button"
          className="message-input-btn"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Attach file"
        >
          <Paperclip size={20} />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileSelect}
          style={{ display: 'none' }}
          accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
        />

        {/* Text input */}
        <textarea
          ref={textareaRef}
          className="message-textarea"
          value={message}
          onChange={handleChange}
          onKeyDown={handleKeyPress}
          placeholder="Type a message..."
          disabled={disabled}
          rows={1}
        />

        {/* Send button */}
        <button
          type="button"
          className="message-send-btn"
          onClick={handleSend}
          disabled={!canSend}
          aria-label="Send message"
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
};

export default MessageInput;
