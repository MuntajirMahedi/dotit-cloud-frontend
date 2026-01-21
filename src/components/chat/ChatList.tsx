/**
 * ChatList Component
 *
 * Displays list of chat conversations with last message preview and unread counts.
 *
 * @validates Requirements 11.2
 */

import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Users } from 'lucide-react';
import type { Chat, User, Message } from '@/types/api.types';
import { Avatar } from '@/components/common/Avatar';

interface ChatListProps {
  chats: Chat[];
  selectedChatId?: string;
  currentUserId: string;
  onSelectChat: (chat: Chat) => void;
}

export const ChatList: React.FC<ChatListProps> = ({
  chats,
  selectedChatId,
  currentUserId,
  onSelectChat,
}) => {
  // Get chat display name
  const getChatName = (chat: Chat): string => {
    if (chat.name) return chat.name;

    if (chat.type === 'direct') {
      const otherParticipant = chat.participants.find((p) => {
        const participantId = typeof p === 'string' ? p : p._id;
        return participantId !== currentUserId;
      });

      if (otherParticipant && typeof otherParticipant !== 'string') {
        return otherParticipant.name;
      }
    }

    return 'Chat';
  };

  // Get chat image source
  const getChatImage = (chat: Chat): string | undefined => {
    if (chat.type === 'direct') {
      const otherParticipant = chat.participants.find((p) => {
        const participantId = typeof p === 'string' ? p : p._id;
        return participantId !== currentUserId;
      }) as User | undefined;

      if (otherParticipant && typeof otherParticipant !== 'string') {
        return otherParticipant.avatar;
      }
    }
    return undefined;
  };

  // Get last message preview
  const getLastMessagePreview = (chat: Chat): string => {
    if (!chat.lastMessage) return 'No messages yet';

    const message =
      typeof chat.lastMessage === 'string'
        ? null
        : (chat.lastMessage as Message);

    if (!message) return 'No messages yet';

    const senderName =
      typeof message.sender === 'string'
        ? ''
        : message.sender._id === currentUserId
          ? 'You'
          : message.sender.name.split(' ')[0];

    const prefix = senderName ? `${senderName}: ` : '';

    if (message.type === 'image') return `${prefix}📷 Image`;
    if (message.type === 'file') return `${prefix}📎 File`;

    return `${prefix}${message.content}`;
  };

  // Get last message time
  const getLastMessageTime = (chat: Chat): string => {
    const message =
      typeof chat.lastMessage === 'string'
        ? null
        : (chat.lastMessage as Message);

    if (!message) return '';

    return formatDistanceToNow(new Date(message.createdAt), { addSuffix: false });
  };

  // Calculate unread count
  const getUnreadCount = (chat: Chat): number => {
    const message =
      typeof chat.lastMessage === 'string'
        ? null
        : (chat.lastMessage as Message);

    if (!message) return 0;

    const hasRead = message.readBy?.includes(currentUserId);
    const isOwnMessage =
      typeof message.sender === 'string'
        ? message.sender === currentUserId
          : message.sender._id === currentUserId;

    return !hasRead && !isOwnMessage ? 1 : 0;
  };

  return (
    <div className="chat-list">
      {chats.map((chat) => {
        const name = getChatName(chat);
        const image = getChatImage(chat);
        const unreadCount = getUnreadCount(chat);
        const isActive = selectedChatId === chat._id;
        const lastMessage = getLastMessagePreview(chat);
        const time = getLastMessageTime(chat);

        return (
          <div
            key={chat._id}
            className={`chat-item ${isActive ? 'active' : ''}`}
            onClick={() => onSelectChat(chat)}
          >
            <div className="chat-item-avatar">
                {chat.type === 'group' && !image ? (
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                        <Users size={20} />
                    </div>
                ) : (
                    <Avatar 
                        name={name} 
                        src={image} 
                        size="md" 
                    />
                )}
                {/* Online status indicator logic could go here */}
            </div>

            <div className="chat-item-info">
              <div className="name-row">
                <h4>{name}</h4>
                <span className="time">{time}</span>
              </div>

              <div className="flex justify-between items-center gap-2">
                <div className={`message-preview ${unreadCount > 0 ? 'unread' : ''}`}>
                    {lastMessage}
                </div>
                {unreadCount > 0 && (
                    <span className="unread-badge">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ChatList;
