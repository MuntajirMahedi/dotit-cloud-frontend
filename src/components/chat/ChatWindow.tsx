/**
 * ChatWindow Component
 *
 * Main chat window with message list and input.
 *
 * @validates Requirements 11.4
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowLeft, MoreVertical, Users } from 'lucide-react';
import { useSocket } from '@/contexts/SocketContext';
import { messageApi } from '@/api/message.api';
import { chatApi } from '@/api/chat.api';
import { MessageItem } from './MessageItem';
import { MessageInput } from './MessageInput';
import { Button, Skeleton } from '@/components/common';
import { Avatar } from '@/components/common/Avatar';
import type { Chat, Message, User } from '@/types/api.types';
import { format, isToday, isYesterday, isSameDay } from 'date-fns';

interface ChatWindowProps {
  chat: Chat;
  currentUserId: string;
  onBack: () => void;
  onChatUpdate: (chat: Chat) => void;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
  chat,
  currentUserId,
  onBack,
  onChatUpdate,
}) => {
  const { emit, on, off, joinRoom, leaveRoom, isConnected } = useSocket();

  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [isSending, setIsSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Get chat name
  const getChatName = (): string => {
    if (chat.name) return chat.name;
    if (chat.type === 'direct') {
      const otherParticipant = chat.participants.find((p) => {
        const participantId = typeof p === 'string' ? p : p._id;
        return participantId !== currentUserId;
      });
      if (otherParticipant && typeof otherParticipant !== 'string') {
        return (otherParticipant as User).name;
      }
    }
    return 'Chat';
  };

  // Get chat image source
  const getChatImage = (): string | undefined => {
    if (chat.type === 'direct') {
      const otherParticipant = chat.participants.find((p) => {
        const participantId = typeof p === 'string' ? p : p._id;
        return participantId !== currentUserId;
      }) as User | undefined;
      return otherParticipant && typeof otherParticipant !== 'string' ? otherParticipant.avatar : undefined;
    }
    return undefined;
  };

  // Scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Fetch messages
  const fetchMessages = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await messageApi.getMessages({
        chatId: chat._id,
        limit: 50,
      });
      if (response.data.success) {
        setMessages(response.data.data.reverse());
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    } finally {
      setIsLoading(false);
    }
  }, [chat._id]);

  // Join chat room and fetch messages
  useEffect(() => {
    fetchMessages();

    if (isConnected) {
      joinRoom(chat._id);
    }

    return () => {
      if (isConnected) {
        leaveRoom(chat._id);
      }
    };
  }, [chat._id, fetchMessages, joinRoom, leaveRoom, isConnected]);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Socket event handlers
  useEffect(() => {
    if (!isConnected) return;

    // Handle new message
    const handleNewMessage = (message: Message) => {
      if (message.chatId === chat._id) {
        setMessages((prev) => [...prev, message]);

        // Mark as read
        chatApi.markAsRead(chat._id).catch(console.error);
      }
    };

    // Handle typing indicator
    const handleTyping = (data: { chatId: string; userId: string; userName: string }) => {
      if (data.chatId === chat._id && data.userId !== currentUserId) {
        setTypingUsers((prev) => {
          if (!prev.includes(data.userName)) {
            return [...prev, data.userName];
          }
          return prev;
        });

        // Clear typing after 3 seconds
        setTimeout(() => {
          setTypingUsers((prev) => prev.filter((name) => name !== data.userName));
        }, 3000);
      }
    };

    // Handle stop typing
    const handleStopTyping = (data: { chatId: string; userId: string; userName: string }) => {
      if (data.chatId === chat._id) {
        setTypingUsers((prev) => prev.filter((name) => name !== data.userName));
      }
    };

    // Handle message update
    const handleMessageUpdate = (message: Message) => {
      if (message.chatId === chat._id) {
        setMessages((prev) =>
          prev.map((m) => (m._id === message._id ? message : m))
        );
      }
    };

    // Handle message delete
    const handleMessageDelete = (data: { messageId: string; chatId: string }) => {
      if (data.chatId === chat._id) {
        setMessages((prev) => prev.filter((m) => m._id !== data.messageId));
      }
    };

    on('new_message', handleNewMessage);
    on('typing', handleTyping);
    on('stop_typing', handleStopTyping);
    on('message_updated', handleMessageUpdate);
    on('message_deleted', handleMessageDelete);

    return () => {
      off('new_message', handleNewMessage as (...args: unknown[]) => void);
      off('typing', handleTyping as (...args: unknown[]) => void);
      off('stop_typing', handleStopTyping as (...args: unknown[]) => void);
      off('message_updated', handleMessageUpdate as (...args: unknown[]) => void);
      off('message_deleted', handleMessageDelete as (...args: unknown[]) => void);
    };
  }, [chat._id, currentUserId, isConnected, on, off]);

  // Send message
  const handleSendMessage = async (content: string, files?: string[]) => {
    if (!content.trim() && (!files || files.length === 0)) return;

    try {
      setIsSending(true);

      // Emit via socket for real-time
      emit('send_message', {
        chatId: chat._id,
        content: content.trim(),
        type: files && files.length > 0 ? 'file' : 'text',
        files,
      });

      // Also call API for persistence
      const response = await messageApi.createMessage({
        chatId: chat._id,
        content: content.trim(),
        type: files && files.length > 0 ? 'file' : 'text',
        files,
      });

      if (response.data.success) {
        // Message will be added via socket event
        // Update chat's last message
        onChatUpdate({
          ...chat,
          lastMessage: response.data.data,
        });
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsSending(false);
    }
  };

  // Handle typing
  const handleTyping = () => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    emit('typing', { chatId: chat._id });

    typingTimeoutRef.current = setTimeout(() => {
      emit('stop_typing', { chatId: chat._id });
    }, 2000);
  };

  // Handle message edit
  const handleEditMessage = async (messageId: string, content: string) => {
    try {
      const response = await messageApi.updateMessage(messageId, { content });
      if (response.data.success) {
        setMessages((prev) =>
          prev.map((m) => (m._id === messageId ? response.data.data : m))
        );
      }
    } catch (error) {
      console.error('Failed to edit message:', error);
    }
  };

  // Handle message delete
  const handleDeleteMessage = async (messageId: string) => {
    try {
      await messageApi.deleteMessage(messageId);
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
    } catch (error) {
      console.error('Failed to delete message:', error);
    }
  };

  // Format date divider
  const formatDateDivider = (date: Date): string => {
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'MMMM d, yyyy');
  };

  // Group messages by date
  const renderMessages = () => {
    const elements: React.ReactNode[] = [];
    let lastDate: Date | null = null;

    messages.forEach((message) => {
      const messageDate = new Date(message.createdAt);

      // Add date divider if needed
      if (!lastDate || !isSameDay(lastDate, messageDate)) {
        elements.push(
          <div key={`date-${message._id}`} className="flex justify-center my-4">
            <span className="text-xs font-medium text-muted bg-glass-subtle px-3 py-1 rounded-full border border-glass">
                {formatDateDivider(messageDate)}
            </span>
          </div>
        );
        lastDate = messageDate;
      }

      const isOwn =
        typeof message.sender === 'string'
          ? message.sender === currentUserId
          : message.sender._id === currentUserId;

      elements.push(
        <MessageItem
          key={message._id}
          message={message}
          isOwn={isOwn}
          currentUserId={currentUserId}
          onEdit={handleEditMessage}
          onDelete={handleDeleteMessage}
        />
      );
    });

    return elements;
  };

  const name = getChatName();
  const image = getChatImage();

  return (
    <div className="chat-window">
      {/* Header */}
      <div className="chat-window-header">
        <div className="flex items-center gap-3">
            <Button
                variant="ghost"
                size="sm"
                className="md:hidden mr-1"
                onClick={onBack}
                aria-label="Back to chat list"
            >
                <ArrowLeft size={20} />
            </Button>

            {chat.type === 'group' && !image ? (
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                    <Users size={20} />
                </div>
            ) : (
                <Avatar name={name} src={image} size="md" className="rounded-lg" />
            )}

            <div className="header-user-info flex flex-col">
                <h3>{name}</h3>
                <span className={typingUsers.length > 0 ? 'text-primary font-medium' : ''}>
                {typingUsers.length > 0
                    ? `${typingUsers.join(', ')} typing...`
                    : chat.type === 'group'
                    ? `${chat.participants.length} members`
                    : 'Online'}
                </span>
            </div>
        </div>

        <div className="chat-window-actions">
          <Button variant="ghost" size="sm" aria-label="More options">
            <MoreVertical size={20} />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <div className="messages-area custom-scrollbar">
        {isLoading ? (
          <div className="flex-1 flex flex-col justify-end p-6 space-y-4">
            <Skeleton width="40%" height={40} className="self-start rounded-r-xl rounded-tl-xl" />
            <Skeleton width="60%" height={60} className="self-end rounded-l-xl rounded-tr-xl" />
            <Skeleton width="30%" height={30} className="self-start rounded-r-xl rounded-tl-xl" />
          </div>
        ) : (
          <>
            {renderMessages()}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Typing indicator */}
      {typingUsers.length > 0 && (
        <div className="px-6 pb-2 text-xs text-muted flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-primary/50 rounded-full animate-bounce" />
            <span className="w-1.5 h-1.5 bg-primary/50 rounded-full animate-bounce delay-75" />
            <span className="w-1.5 h-1.5 bg-primary/50 rounded-full animate-bounce delay-150" />
        </div>
      )}

      {/* Message Input */}
      <MessageInput
        onSend={handleSendMessage}
        onTyping={handleTyping}
        disabled={isSending}
        chatId={chat._id}
      />
    </div>
  );
};

export default ChatWindow;
