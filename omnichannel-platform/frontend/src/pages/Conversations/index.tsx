import { useEffect, useState } from 'react';
import { Filter, Plus, RefreshCw } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { fetchConversations, setActiveConversation } from '../../store/slices/conversationSlice';
import { Conversation, ConversationStatus, ChannelType } from '../../types';
import Avatar from '../../components/common/Avatar';
import StatusBadge from '../../components/common/StatusBadge';
import ChannelIcon from '../../components/common/ChannelIcon';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import SearchInput from '../../components/common/SearchInput';
import ChatWindow from './ChatWindow';
import { formatRelativeTime, truncate } from '../../utils/format';
import { cn } from '../../utils/cn';

const STATUS_FILTERS: { label: string; value: string }[] = [
  { label: 'All', value: '' },
  { label: 'Open', value: 'OPEN' },
  { label: 'Assigned', value: 'ASSIGNED' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Resolved', value: 'RESOLVED' },
];

export default function Conversations() {
  const dispatch = useAppDispatch();
  const { conversations, activeConversation, loading } = useAppSelector(
    (s) => s.conversations
  );
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    dispatch(fetchConversations({ status: statusFilter || undefined }));
  }, [dispatch, statusFilter]);

  const filtered = conversations.filter((c) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.customer?.fullName?.toLowerCase().includes(q) ||
      c.customer?.phone?.toLowerCase().includes(q) ||
      c.lastMessageContent?.toLowerCase().includes(q)
    );
  });

  const handleSelect = (conv: Conversation) => {
    dispatch(setActiveConversation(conv));
  };

  const handleRefresh = () => {
    dispatch(fetchConversations({ status: statusFilter || undefined }));
  };

  return (
    <div className="flex h-full">
      {/* Left: Conversation List */}
      <div className="w-80 xl:w-96 flex-shrink-0 border-r border-gray-100 bg-white flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <h1 className="font-semibold text-gray-900">Conversations</h1>
            <div className="flex items-center gap-1">
              <button
                onClick={handleRefresh}
                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                <Filter className="w-4 h-4" />
              </button>
              <button className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
          <SearchInput
            placeholder="Search conversations..."
            onChange={setSearchQuery}
            className="mb-3"
          />
          {/* Status Filter Tabs */}
          <div className="flex gap-1 overflow-x-auto pb-1">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setStatusFilter(f.value)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors',
                  statusFilter === f.value
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-500 hover:bg-gray-100'
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
          {loading ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No conversations"
              description="No conversations match your filters"
              className="py-12"
            />
          ) : (
            filtered.map((conv) => (
              <ConversationItem
                key={conv.id}
                conversation={conv}
                active={activeConversation?.id === conv.id}
                onClick={() => handleSelect(conv)}
              />
            ))
          )}
        </div>
      </div>

      {/* Right: Chat Window or Empty State */}
      <div className="flex-1 flex flex-col bg-gray-50 overflow-hidden">
        {activeConversation ? (
          <ChatWindow />
        ) : (
          <EmptyState
            icon={<span className="text-3xl">💬</span>}
            title="Select a conversation"
            description="Choose a conversation from the list to start chatting"
            className="flex-1"
          />
        )}
      </div>
    </div>
  );
}

function ConversationItem({
  conversation: conv,
  active,
  onClick,
}: {
  conversation: Conversation;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors',
        active && 'bg-blue-50 border-r-2 border-blue-600'
      )}
    >
      <div className="relative">
        <Avatar name={conv.customer?.fullName} size="md" />
        <div className="absolute -bottom-0.5 -right-0.5">
          <ChannelIcon type={conv.channel?.type as ChannelType} size="sm" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-900 truncate">
            {conv.customer?.fullName || 'Unknown'}
          </span>
          <span className="text-xs text-gray-400 ml-1 flex-shrink-0">
            {formatRelativeTime(conv.lastMessageAt || conv.createdAt)}
          </span>
        </div>
        <p className="text-xs text-gray-500 truncate mt-0.5">
          {truncate(conv.lastMessageContent || 'No messages yet', 50)}
        </p>
        <div className="flex items-center gap-1.5 mt-1">
          <StatusBadge status={conv.status as ConversationStatus} />
          {conv.unreadCount > 0 && (
            <span className="px-1.5 py-0.5 bg-blue-600 text-white text-[10px] font-bold rounded-full">
              {conv.unreadCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
