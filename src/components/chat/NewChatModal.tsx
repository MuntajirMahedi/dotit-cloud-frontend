
import React, { useState, useEffect } from 'react';
import { 
  X, 
  Search, 
  Users, 
  Check,
  ArrowRight,
  Loader2
} from 'lucide-react';
import {
  Modal,
  Button,
  useToast,
  Avatar
} from '@/components/common';
import { userApi } from '@/api/user.api';
import { User } from '@/types/api.types';
import '@/styles/chat.scss';

interface NewChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateChat: (type: 'direct' | 'group', userIds: string[], groupName?: string) => void;
}

export const NewChatModal: React.FC<NewChatModalProps> = ({ 
  isOpen, 
  onClose, 
  onCreateChat 
}) => {
  const [activeTab, setActiveTab] = useState<'direct' | 'group'>('direct');
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (isOpen) {
      fetchUsers();
      // Reset state
      setSearchQuery('');
      setSelectedUsers([]);
      setGroupName('');
      setActiveTab('direct');
    }
  }, [isOpen]);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const response = await userApi.getUsers({ limit: 50 });
      if (response.data.success) {
        setUsers(response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch users', error);
      toast.error('Failed to load users');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredUsers = users.filter(user => 
    user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleUserSelection = (userId: string) => {
    if (activeTab === 'direct') {
      // For direct chat, selecting is immediate action
      onCreateChat('direct', [userId]);
      onClose();
    } else {
      // For group chat, toggle selection
      setSelectedUsers(prev => 
        prev.includes(userId)
          ? prev.filter(id => id !== userId)
          : [...prev, userId]
      );
    }
  };

  const handleCreateGroup = () => {
    if (selectedUsers.length === 0) {
      toast.error('Please select at least one participant');
      return;
    }
    onCreateChat('group', selectedUsers, groupName);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="New Message"
      size="md"
      className="new-chat-modal"
    >
      {/* Tabs - Segmented Pill Control */}
      <div className="new-chat-tabs">
        <button
          className={`tab-btn ${activeTab === 'direct' ? 'active' : ''}`}
          onClick={() => setActiveTab('direct')}
        >
          Direct Message
        </button>
        <button
          className={`tab-btn ${activeTab === 'group' ? 'active' : ''}`}
          onClick={() => setActiveTab('group')}
        >
          Group Chat
        </button>
      </div>

      {/* Group Chat Flow */}
      {activeTab === 'group' && (
        <div className="group-setup-section">
          <label className="text-sm font-semibold mb-2 block text-muted">Group Name (Optional)</label>
          <div className="glass-input-wrapper mb-4">
            <input
              type="text"
              placeholder="e.g. Marketing Team"
              className="w-full bg-transparent border-none p-2 text-sm focus:outline-none"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
            />
          </div>
          
          {selectedUsers.length > 0 && (
            <div className="chip-input mb-4">
                {selectedUsers.map(id => {
                    const user = users.find(u => u._id === id);
                    if (!user) return null;
                    return (
                    <div key={id} className="user-chip">
                        <Avatar 
                        name={user.name} 
                        src={user.avatar} 
                        size="xs" 
                        className="chip-avatar"
                        />
                        <span>{user.name}</span>
                        <button 
                        onClick={() => toggleUserSelection(id)}
                        className="remove-btn"
                        >
                        <X size={14} />
                        </button>
                    </div>
                    );
                })}
            </div>
          )}
        </div>
      )}

      {/* User Search */}
      <div className="chat-search mb-4">
        <Search size={18} />
        <input
          type="text"
          placeholder={activeTab === 'group' ? "Search users to add..." : "Search users..."}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          autoFocus
        />
      </div>

      {/* User List */}
      <div className="user-selection-list custom-scrollbar">
        {isLoading ? (
            <div className="flex items-center justify-center py-8">
                <Loader2 className="animate-spin text-primary" size={24} />
            </div>
        ) : filteredUsers.length > 0 ? (
          filteredUsers.map(user => {
            const isSelected = selectedUsers.includes(user._id);
            return (
              <div 
                key={user._id}
                className={`user-select-item ${isSelected ? 'selected' : ''}`}
                onClick={() => toggleUserSelection(user._id)}
              >
                <div className="relative">
                  <Avatar name={user.name} src={user.avatar} size="sm" />
                  {isSelected && activeTab === 'group' && (
                    <div className="absolute -bottom-1 -right-1 bg-primary text-white rounded-full p-0.5">
                      <Check size={10} />
                    </div>
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-sm text-primary truncate">{user.name}</h4>
                  <p className="text-xs text-muted truncate">{user.email}</p>
                </div>

                {activeTab === 'direct' && (
                  <ArrowRight size={16} className="text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
              </div>
            );
          })
        ) : (
          <div className="user-empty-state">
            <div className="empty-icon-wrapper">
                <Users size={24} />
            </div>
            <h4>No users found</h4>
            <p>No other users in this workspace</p>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="new-chat-actions">
        <Button variant="ghost" onClick={onClose} className="w-full sm:w-auto">Cancel</Button>
        {activeTab === 'group' ? (
            <Button 
                variant="primary" 
                onClick={handleCreateGroup}
                disabled={selectedUsers.length < 2}
                className="w-full sm:w-auto"
            >
                Create Group ({selectedUsers.length})
            </Button>
        ) : (
             <Button 
                variant="primary" 
                disabled={filteredUsers.length === 0} // Optional: disable if no users
                className="w-full sm:w-auto opacity-0 pointer-events-none absolute" // Hidden for direct chat as click handles it, but kept for layout if needed
            >
                Start Chat
            </Button>
        )}
      </div>
    </Modal>
  );
};
