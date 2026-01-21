/**
 * ChatPage - Main chat interface with sidebar and message thread
 *
 * Features:
 * - Chat list sidebar
 * - Message thread main area
 * - Real-time messaging via Socket.IO
 *
 * @validates Requirements 11.1, 11.2
 */

import React, { useState, useEffect, useCallback } from 'react';
import { MessageSquare, Plus, Search } from 'lucide-react';
import { useSocket } from '@/contexts/SocketContext';
import { useAuth } from '@/contexts/AuthContext';
import { chatApi } from '@/api/chat.api';
import { ChatList } from '@/components/chat/ChatList';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { NewChatModal } from '@/components/chat/NewChatModal';
import { EmptyState, Button, Skeleton, Breadcrumb, useToast } from '@/components/common';
import type { Chat } from '@/types/api.types';
import '@/styles/chat.scss';

const ChatPage: React.FC = () => {
  const { user } = useAuth();
  const { connect, isConnected, connectionStatus } = useSocket();

  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);

  // Connect to socket on mount
  useEffect(() => {
    if (!isConnected && connectionStatus === 'disconnected') {
      connect();
    }
  }, [connect, isConnected, connectionStatus]);

  // Fetch chats
  const fetchChats = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await chatApi.getChats({ isArchived: false });
      if (response.data.success) {
        setChats(response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch chats:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  const toast = useToast();

  // Handle new chat creation
  const handleCreateChat = useCallback(async (type: 'direct' | 'group', userIds: string[], groupName?: string) => {
    try {
      setIsLoading(true);
      const response = await chatApi.createChat({
        type,
        participants: userIds,
        name: groupName
      });

      if (response.data.success) {
        setChats((prev) => [response.data.data, ...prev]);
        setSelectedChat(response.data.data);
        setIsNewChatModalOpen(false);
        toast.success(type === 'group' ? 'Group created' : 'Chat started');
      }
    } catch (error) {
       console.error('Failed to create chat:', error);
       toast.error('Failed to create chat');
    } finally {
        setIsLoading(false);
    }
  }, [toast]);

  // Update chat in list (e.g., when new message arrives)
  const handleChatUpdate = useCallback((updatedChat: Chat) => {
    setChats((prev) =>
      prev.map((chat) => (chat._id === updatedChat._id ? updatedChat : chat))
    );
    if (selectedChat?._id === updatedChat._id) {
      setSelectedChat(updatedChat);
    }
  }, [selectedChat]);

  return (
    <div className="chat-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Chat' }
      ]} />

      {/* Chat Container */}
      <div className="chat-container">
        {/* Chat Sidebar */}
        <aside className={`chat-sidebar ${selectedChat ? 'mobile-hidden' : ''}`}>
          <div className="chat-sidebar-header">
            <div className="chat-header-top">
                <h2>Messages</h2>
                <Button
                    variant="primary"
                    size="sm"
                    className="rounded-full shadow-lg shadow-primary/20 h-9 px-4"
                    leftIcon={<Plus size={16} />}
                    onClick={() => setIsNewChatModalOpen(true)}
                >
                    New Chat
                </Button>
            </div>
            
            {/* Search Bar */}
            <div className="chat-search mt-4">
                <Search size={18} />
                <input 
                    type="text" 
                    placeholder="Search conversations..." 
                />
            </div>
          </div>

          {isLoading ? (
            <div className="chat-list custom-scrollbar p-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex gap-3 mb-4">
                  <Skeleton width={48} height={48} borderRadius="16px" />
                  <div className="flex-1">
                    <Skeleton width="60%" height={16} className="mb-2" />
                    <Skeleton width="40%" height={14} />
                  </div>
                </div>
              ))}
            </div>
          ) : chats.length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-6 text-center">
                <EmptyState
                    icon={MessageSquare}
                    title="No conversations yet"
                    description="Start a new chat to begin messaging"
                    action={{
                    label: 'New Chat',
                    onClick: () => setIsNewChatModalOpen(true),
                    }}
                    size="sm"
                />
            </div>
          ) : (
            <div className="chat-list custom-scrollbar">
                <ChatList
                    chats={chats}
                    selectedChatId={selectedChat?._id}
                    currentUserId={user?._id || ''}
                    onSelectChat={(chat) => {
                        setSelectedChat(chat);
                    }}
                />
            </div>
          )}
        </aside>

        {/* Chat Main Area */}
        <main className={`chat-window ${selectedChat ? 'open' : ''} ${!selectedChat ? 'bg-glass-subtle' : ''}`}>
          {selectedChat ? (
            <ChatWindow
              chat={selectedChat}
              currentUserId={user?._id || ''}
              onBack={() => {
                  setSelectedChat(null);
              }}
              onChatUpdate={handleChatUpdate}
            />
          ) : (
            <div className="chat-empty-state">
              <div className="empty-icon">
                <MessageSquare size={32} />
              </div>
              <h3>Select a conversation</h3>
              <p>Choose a chat from the sidebar or start a new conversation</p>
              <Button
                variant="primary"
                onClick={() => setIsNewChatModalOpen(true)}
                className="mt-6"
              >
                Start New Chat
              </Button>
            </div>
          )}
        </main>
      </div>

      {/* New Chat Modal */}
      <NewChatModal
        isOpen={isNewChatModalOpen}
        onClose={() => setIsNewChatModalOpen(false)}
        onCreateChat={handleCreateChat}
      />
    </div>
  );
};

export default ChatPage;
