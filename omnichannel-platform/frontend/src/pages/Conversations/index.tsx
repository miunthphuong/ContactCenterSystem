import { useEffect, useRef, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { ArrowUpDown, Bot, ChevronDown, Filter, Plus, RefreshCw, User, X, Pin } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { fetchConversationById, fetchConversations, markConversationAsRead, toggleConversationPin, setActiveConversation } from '../../store/slices/conversationSlice';
import { getMaxPinnedConversations } from '../../utils/adminSettings';
import { Conversation, ConversationStatus, Channel, ChannelType, Customer, User as UserType } from '../../types';
import Avatar from '../../components/common/Avatar';
import StatusBadge from '../../components/common/StatusBadge';
import ChannelIcon from '../../components/common/ChannelIcon';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import SearchInput from '../../components/common/SearchInput';
import ChatWindow from './ChatWindow';
import { channelApi, conversationApi, customerApi, authApi } from '../../services/api';
import { formatRelativeTime, truncate } from '../../utils/format';
import { cn } from '../../utils/cn';
import { matchesIgnoringDiacritics } from '../../utils/stringNormalization';

const STATUS_FILTERS: { label: string; value: string }[] = [
  { label: 'All', value: '' },
  { label: 'Open', value: 'OPEN' },
  { label: 'Assigned', value: 'ASSIGNED' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Resolved', value: 'RESOLVED' },
  { label: 'Closed', value: 'CLOSED' },
];

const CHANNEL_OPTIONS: { label: string; value: string }[] = [
  { label: 'All channels', value: '' },
  { label: 'Facebook Messenger', value: 'FACEBOOK_MESSENGER' },
  { label: 'Zalo OA', value: 'ZALO_OA' },
  { label: 'WhatsApp', value: 'WHATSAPP' },
  { label: 'Instagram', value: 'INSTAGRAM' },
  { label: 'Telegram', value: 'TELEGRAM' },
  { label: 'Email', value: 'EMAIL' },
  { label: 'Webchat', value: 'WEBCHAT' },
  { label: 'SMS', value: 'SMS' },
  { label: 'Shopee', value: 'SHOPEE' },
  { label: 'Lazada', value: 'LAZADA' },
];

const CONVERSATION_TYPE_OPTIONS: { label: string; value: string }[] = [
  { label: 'All conversations', value: '' },
  { label: 'Chatbot', value: 'CHATBOT' },
  { label: 'Agent', value: 'AGENT' },
];

const SORT_OPTIONS: { label: string; value: string }[] = [
  { label: 'Newest first', value: 'newest' },
  { label: 'Oldest first', value: 'oldest' },
  { label: 'Unread first', value: 'unread' },
  { label: 'By agent', value: 'agent' },
];

export default function Conversations() {
  const dispatch = useAppDispatch();
  const { conversations, activeConversation, loading } = useAppSelector(
    (s) => s.conversations
  );
  const currentUser = useAppSelector((s) => s.auth.user);
  const isAgent = currentUser?.role === 'AGENT';
  const [agentFilter, setAgentFilter] = useState('');
  const [agentList, setAgentList] = useState<UserType[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [conversationTypeFilter, setConversationTypeFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [showSortPanel, setShowSortPanel] = useState(false);
  const [markedAsReadConvId, setMarkedAsReadConvId] = useState<string | null>(null);
  const frozenSortedListRef = useRef<Conversation[] | null>(null);
  const sortRef = useRef<HTMLDivElement>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const CONV_PAGE_SIZE = 20;
  const [visibleCount, setVisibleCount] = useState(CONV_PAGE_SIZE);
  const listRef = useRef<HTMLDivElement>(null);
  const convObserverRef = useRef<IntersectionObserver | null>(null);
  const visibleCountRef = useRef(CONV_PAGE_SIZE);
  const sortedLengthRef = useRef(0);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loadingCreateOptions, setLoadingCreateOptions] = useState(false);
  const [creatingConversation, setCreatingConversation] = useState(false);
  const [newCustomerId, setNewCustomerId] = useState('');
  const [newChannelId, setNewChannelId] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dispatch(fetchConversations({
      status: statusFilter || undefined,
      channelType: channelFilter || undefined,
    }));
    setVisibleCount(CONV_PAGE_SIZE);
  }, [dispatch, statusFilter, channelFilter]);

  // Reset visible count when client-side filters/sort change
  useEffect(() => {
    setVisibleCount(CONV_PAGE_SIZE);
  }, [searchQuery, sortBy, agentFilter, conversationTypeFilter]);

  // Load agents for filter dropdown (managers/admins only)
  useEffect(() => {
    if (isAgent) return;
    authApi.getUsers(0, 100, 'AGENT')
      .then((res) => {
        const users: UserType[] = res.data?.data?.content || [];
        setAgentList(users.filter((u) => u.status === 'ACTIVE'));
      })
      .catch(() => {});
  }, [isAgent]);

  // Close filter panel on outside click
  useEffect(() => {
    if (!showFilterPanel) return;
    const handler = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setShowFilterPanel(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showFilterPanel]);

  // Close sort panel on outside click
  useEffect(() => {
    if (!showSortPanel) return;
    const handler = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setShowSortPanel(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showSortPanel]);

  const filtered = conversations.filter((c) => {
    // Agent filter (client-side by assignedAgent)
    if (agentFilter && c.assignedAgent?.id !== agentFilter) return false;

    const matchesConversationType = (() => {
      if (!conversationTypeFilter) return true;

      const hasBotMessage = !!c.hasBotMessage;
      const hasAgentMessage = !!c.hasAgentMessage || !!c.assignedAgent;

      if (conversationTypeFilter === 'CHATBOT') {
        return hasBotMessage;
      }

      if (conversationTypeFilter === 'AGENT') {
        return hasAgentMessage;
      }

      return true;
    })();

    if (!matchesConversationType) return false;

    if (!searchQuery) return true;
    return (
      matchesIgnoringDiacritics(c.customer?.fullName, searchQuery) ||
      matchesIgnoringDiacritics(c.customer?.phone, searchQuery) ||
      matchesIgnoringDiacritics(c.lastMessageContent, searchQuery)
    );
  });

  const sorted = [...filtered].sort((a, b) => {
    // Pinned conversations first
    if (a.isPinned !== b.isPinned) {
      return a.isPinned ? -1 : 1;
    }
    
    // While marking conversation as read, maintain order from frozen snapshot
    if (markedAsReadConvId) {
      return filtered.indexOf(a) - filtered.indexOf(b);
    }
    
    // Sort by mode
    if (sortBy === 'unread') {
      const diff = (b.unreadCount || 0) - (a.unreadCount || 0);
      if (diff !== 0) return diff;
      // Tiebreaker: maintain order by original index
      return filtered.indexOf(a) - filtered.indexOf(b);
    }
    if (sortBy === 'agent') {
      const aAgent = a.assignedAgent?.fullName || '';
      const bAgent = b.assignedAgent?.fullName || '';
      const cmp = aAgent.localeCompare(bAgent, 'vi');
      if (cmp !== 0) return cmp;
    }
    if (sortBy === 'oldest') {
      return new Date(a.lastMessageAt || a.createdAt).getTime() - new Date(b.lastMessageAt || b.createdAt).getTime();
    }
    // newest (default)
    return new Date(b.lastMessageAt || b.createdAt).getTime() - new Date(a.lastMessageAt || a.createdAt).getTime();
  });

  // Keep refs in sync for the IntersectionObserver callback
  sortedLengthRef.current = sorted.length;
  visibleCountRef.current = visibleCount;

  const visibleList = sorted.slice(0, visibleCount);

  // Callback ref: observer is created/destroyed exactly when sentinel enters/leaves the DOM
  const sentinelCallbackRef = useCallback((node: HTMLDivElement | null) => {
    if (convObserverRef.current) {
      convObserverRef.current.disconnect();
      convObserverRef.current = null;
    }
    if (!node) return;
    convObserverRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && visibleCountRef.current < sortedLengthRef.current) {
          setVisibleCount((v) => Math.min(v + CONV_PAGE_SIZE, sortedLengthRef.current));
        }
      },
      { threshold: 0.1 }
    );
    convObserverRef.current.observe(node);
  }, []); // stable — reads live state via refs

  const botConversationsCount = filtered.filter((c) => !!c.hasBotMessage).length;
  const agentConversationsCount = filtered.filter(
    (c) => !!c.hasAgentMessage || !!c.assignedAgent
  ).length;

  const hasActiveFilters = !!channelFilter || !!statusFilter || !!conversationTypeFilter || !!agentFilter || !!searchQuery.trim();
  const activeSortLabel = SORT_OPTIONS.find((o) => o.value === sortBy)?.label;
  const activeChannelLabel = CHANNEL_OPTIONS.find((opt) => opt.value === channelFilter)?.label;
  const activeStatusLabel = STATUS_FILTERS.find((opt) => opt.value === statusFilter)?.label;
  const activeConversationTypeLabel = CONVERSATION_TYPE_OPTIONS.find((opt) => opt.value === conversationTypeFilter)?.label;
  const canCreateConversation = !!newCustomerId && !!newChannelId && !creatingConversation && !loadingCreateOptions;

  const handleSelect = (conv: Conversation) => {
    dispatch(setActiveConversation(conv));
    if (conv.unreadCount > 0) {
      // Freeze current sorted list to prevent jumping when marking as read
      frozenSortedListRef.current = sorted;
      setMarkedAsReadConvId(conv.id);
      dispatch(markConversationAsRead(conv.id)).finally(() => {
        setMarkedAsReadConvId(null);
        frozenSortedListRef.current = null;
      });
    }
  };

  const handleTogglePin = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const conv = conversations.find((c) => c.id === id);
    if (!conv?.isPinned) {
      const currentPinnedCount = conversations.filter((c) => c.isPinned).length;
      const maxPinned = getMaxPinnedConversations();
      if (currentPinnedCount >= maxPinned) {
        toast.error(`Tối đa ${maxPinned} conversation được ghim. Bỏ ghim một conversation trước.`);
        return;
      }
    }
    dispatch(toggleConversationPin(id));
  };

  const handleRefresh = () => {
    dispatch(fetchConversations({
      status: statusFilter || undefined,
      channelType: channelFilter || undefined,
    }));
  };

  const handleClearFilters = () => {
    setStatusFilter('');
    setChannelFilter('');
    setConversationTypeFilter('');
    setAgentFilter('');
    setSearchQuery('');
    setShowFilterPanel(false);
    setShowSortPanel(false);
  };

  const handleOpenCreateModal = async () => {
    setShowCreateModal(true);
    setNewCustomerId('');
    setNewChannelId('');
    setNewSubject('');
    if (customers.length > 0 && channels.length > 0) return;

    try {
      setLoadingCreateOptions(true);
      const [customerRes, channelRes] = await Promise.all([
        customerApi.getAll(0, 100),
        channelApi.getAll(),
      ]);
      setCustomers(customerRes.data.data?.content || []);
      setChannels((channelRes.data.data || []).filter((channel: Channel) => channel.active));
    } catch {
      toast.error('Failed to load customers or channels');
    } finally {
      setLoadingCreateOptions(false);
    }
  };

  const handleCreateConversation = async () => {
    if (!canCreateConversation) {
      return;
    }

    try {
      setCreatingConversation(true);
      const res = await conversationApi.create({
        customerId: newCustomerId,
        channelId: newChannelId,
        subject: newSubject.trim() || undefined,
        priority: 'MEDIUM',
      });
      const createdId = res.data.data?.id as string | undefined;
      await dispatch(fetchConversations({ status: statusFilter || undefined, channelType: channelFilter || undefined }));
      if (createdId) {
        await dispatch(fetchConversationById(createdId));
      }
      setShowCreateModal(false);
      setNewCustomerId('');
      setNewChannelId('');
      setNewSubject('');
      toast.success('Conversation created');
    } catch {
      toast.error('Failed to create conversation');
    } finally {
      setCreatingConversation(false);
    }
  };

  return (
    <div className="flex h-full">
      {/* Left: Conversation List */}
      <div className="w-80 xl:w-96 flex-shrink-0 border-r border-gray-100 bg-white flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="font-semibold text-gray-900">Conversations</h1>
              {isAgent && (
                <p className="text-xs text-blue-600 mt-0.5">My assigned conversations</p>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={handleRefresh}
                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <div className="relative" ref={filterRef}>
                <button
                  onClick={() => setShowFilterPanel((v) => !v)}
                  className={cn(
                    'p-1.5 rounded-lg transition-colors',
                    hasActiveFilters
                      ? 'text-blue-600 bg-blue-50 hover:bg-blue-100'
                      : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                  )}
                  title="Filter conversations"
                >
                  <Filter className="w-4 h-4" />
                  {hasActiveFilters && (
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-blue-600 rounded-full" />
                  )}
                </button>

                {/* Filter Dropdown Panel */}
                {showFilterPanel && (
                  <div className="absolute right-0 top-full mt-1 w-56 bg-white border border-gray-200 rounded-xl shadow-lg z-50 p-3 max-h-[70vh] overflow-y-auto">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-gray-700">Filters</span>
                      {hasActiveFilters && (
                        <button
                          onClick={handleClearFilters}
                          className="text-xs text-blue-600 hover:underline flex items-center gap-0.5"
                        >
                          <X className="w-3 h-3" /> Clear
                        </button>
                      )}
                    </div>
                    <FilterSection
                      label="Conversation type"
                      active={!!conversationTypeFilter}
                      defaultOpen={false}
                    >
                      {CONVERSATION_TYPE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => {
                            setConversationTypeFilter(opt.value);
                            setShowFilterPanel(false);
                          }}
                          className={cn(
                            'w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors',
                            conversationTypeFilter === opt.value
                              ? 'bg-violet-50 text-violet-700 font-medium'
                              : 'text-gray-600 hover:bg-gray-50'
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </FilterSection>

                    <FilterSection
                      label="Channel"
                      active={!!channelFilter}
                      defaultOpen={false}
                    >
                      {CHANNEL_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => {
                            setChannelFilter(opt.value);
                            setShowFilterPanel(false);
                          }}
                          className={cn(
                            'w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors',
                            channelFilter === opt.value
                              ? 'bg-blue-50 text-blue-700 font-medium'
                              : 'text-gray-600 hover:bg-gray-50'
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </FilterSection>

                    {!isAgent && agentList.length > 0 && (
                      <FilterSection
                        label="Agent"
                        active={!!agentFilter}
                        defaultOpen={false}
                      >
                        <button
                          onClick={() => { setAgentFilter(''); setShowFilterPanel(false); }}
                          className={cn(
                            'w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors',
                            !agentFilter ? 'bg-green-50 text-green-700 font-medium' : 'text-gray-600 hover:bg-gray-50'
                          )}
                        >
                          All agents
                        </button>
                        {agentList.map((agent) => (
                          <button
                            key={agent.id}
                            onClick={() => { setAgentFilter(agent.id); setShowFilterPanel(false); }}
                            className={cn(
                              'w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors',
                              agentFilter === agent.id
                                ? 'bg-green-50 text-green-700 font-medium'
                                : 'text-gray-600 hover:bg-gray-50'
                            )}
                          >
                            {agent.fullName}
                          </button>
                        ))}
                      </FilterSection>
                    )}
                  </div>
                )}
              </div>
              {/* Sort Dropdown */}
              <div className="relative" ref={sortRef}>
                <button
                  onClick={() => { setShowSortPanel((v) => !v); setShowFilterPanel(false); }}
                  className={cn(
                    'p-1.5 rounded-lg transition-colors',
                    sortBy !== 'newest'
                      ? 'text-orange-600 bg-orange-50 hover:bg-orange-100'
                      : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                  )}
                  title="Sort conversations"
                >
                  <ArrowUpDown className="w-4 h-4" />
                  {sortBy !== 'newest' && (
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-orange-500 rounded-full" />
                  )}
                </button>
                {showSortPanel && (
                  <div className="absolute right-0 top-full mt-1 w-44 bg-white border border-gray-200 rounded-xl shadow-lg z-50 p-2">
                    <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-1 px-1">Sort by</p>
                    <div className="space-y-0.5">
                      {SORT_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => { setSortBy(opt.value); setShowSortPanel(false); }}
                          className={cn(
                            'w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors',
                            sortBy === opt.value
                              ? 'bg-orange-50 text-orange-700 font-medium'
                              : 'text-gray-600 hover:bg-gray-50'
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <button
                onClick={handleOpenCreateModal}
                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                title="Create a new conversation"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                Active filters
              </span>
              {statusFilter && (
                <span className="px-2 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-medium">
                  Status: {activeStatusLabel}
                </span>
              )}
              {channelFilter && (
                <span className="px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">
                  Channel: {activeChannelLabel}
                </span>
              )}
              {conversationTypeFilter && (
                <span className="px-2 py-1 rounded-full bg-violet-50 text-violet-700 text-xs font-medium">
                  Type: {activeConversationTypeLabel}
                </span>
              )}
              {searchQuery.trim() && (
                <span className="px-2 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-medium">
                  Search: {searchQuery.trim()}
                </span>
              )}
              {sortBy !== 'newest' && (
                <span className="px-2 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-medium">
                  Sort: {activeSortLabel}
                </span>
              )}
              <span className="text-xs text-gray-400">{filtered.length} result(s)</span>
            </div>
          )}
          <SearchInput
            placeholder="Search conversations..."
            onChange={(v) => { setSearchQuery(v); setVisibleCount(CONV_PAGE_SIZE); }}
            className="mb-3"
          />
          
          {/* Bot vs Agent Statistics */}
          <div className="grid grid-cols-3 gap-2 mb-3 text-center bg-gradient-to-r from-purple-50 to-blue-50 p-2 rounded-lg">
            <div>
              <p className="text-xs font-semibold text-gray-600">Total</p>
              <p className="text-lg font-bold text-gray-900">{filtered.length}</p>
            </div>
            <div className="border-l border-r border-gray-200">
              <p className="text-xs font-semibold flex items-center justify-center gap-1 text-purple-700">
                <Bot className="w-3 h-3" /> Bot
              </p>
              <p className="text-lg font-bold text-purple-700">{botConversationsCount}</p>
            </div>
            <div>
              <p className="text-xs font-semibold flex items-center justify-center gap-1 text-blue-700">
                <User className="w-3 h-3" /> Agent
              </p>
              <p className="text-lg font-bold text-blue-700">{agentConversationsCount}</p>
            </div>
          </div>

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
        <div className="flex-1 overflow-y-auto divide-y divide-gray-50" ref={listRef}>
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
            <>
              {(markedAsReadConvId ? (frozenSortedListRef.current || visibleList) : visibleList)?.map((conv) => (
                <ConversationItem
                  key={conv.id}
                  conversation={conv}
                  active={activeConversation?.id === conv.id}
                  onClick={() => handleSelect(conv)}
                  onTogglePin={handleTogglePin}
                />
              ))}
              {/* Sentinel for infinite scroll */}
              <div ref={sentinelCallbackRef} className="h-4" />
              {visibleCount < sorted.length ? (
                <div className="flex justify-center py-2">
                  <LoadingSpinner />
                </div>
              ) : (
                <p className="text-center text-xs text-gray-400 py-3">Đã hiển thị tất cả conversation</p>
              )}
            </>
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

      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create Conversation"
        size="md"
        footer={(
          <>
            <button
              onClick={() => setShowCreateModal(false)}
              className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleCreateConversation}
              disabled={!canCreateConversation}
              className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {creatingConversation ? 'Creating...' : 'Create'}
            </button>
          </>
        )}
      >
        {loadingCreateOptions ? (
          <div className="flex justify-center py-10">
            <LoadingSpinner />
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Customer</label>
              <select
                value={newCustomerId}
                onChange={(e) => setNewCustomerId(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-400"
              >
                <option value="">Select customer</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.fullName}{customer.phone ? ` • ${customer.phone}` : ''}
                  </option>
                ))}
              </select>
              {!newCustomerId && (
                <p className="mt-1.5 text-xs text-amber-600">Please choose a customer.</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Channel</label>
              <select
                value={newChannelId}
                onChange={(e) => setNewChannelId(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-400"
              >
                <option value="">Select channel</option>
                {channels.map((channel) => (
                  <option key={channel.id} value={channel.id}>
                    {channel.name} • {channel.type}
                  </option>
                ))}
              </select>
              {!newChannelId && (
                <p className="mt-1.5 text-xs text-amber-600">Please choose a channel.</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Subject</label>
              <input
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Optional conversation subject"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-400"
              />
            </div>
            <p className="text-xs text-gray-400">
              The + button now creates a new conversation manually with a selected customer and channel.
            </p>
            {!canCreateConversation && (
              <p className="text-xs text-gray-500">
                Select both required fields to enable the Create button.
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

function ConversationItem({
  conversation: conv,
  active,
  onClick,
  onTogglePin,
}: {
  conversation: Conversation;
  active: boolean;
  onClick: () => void;
  onTogglePin: (id: string, e: React.MouseEvent) => void;
}) {
  const hasBotExecution = !!conv.hasBotMessage;
  const hasAgentExecution = !!conv.hasAgentMessage || !!conv.assignedAgent;
  const isUnread = conv.unreadCount > 0;

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors',
        active && 'bg-blue-100 border-r-4 border-blue-600',
        isUnread && !active && 'bg-blue-50/40'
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
          <span className={cn(
            'text-sm truncate',
            isUnread ? 'font-bold text-gray-900' : 'font-medium text-gray-900'
          )}>
            {conv.customer?.fullName || 'Unknown'}
            {conv.customer?.phone ? ` (${conv.customer.phone})` : ''}
          </span>
          <div className="flex items-center gap-2 ml-1 flex-shrink-0">
            <button
              onClick={(e) => onTogglePin(conv.id, e)}
              className="p-1 hover:bg-gray-200 rounded transition-colors"
              title={conv.isPinned ? 'Unpin' : 'Pin'}
            >
              <Pin
                className={cn(
                  'h-4 w-4',
                  conv.isPinned ? 'fill-amber-500 text-amber-500' : 'text-gray-400'
                )}
              />
            </button>
            <span className="text-xs text-gray-400">
              {formatRelativeTime(conv.lastMessageAt || conv.createdAt)}
            </span>
          </div>
        </div>
        <p className="text-xs text-gray-500 truncate mt-0.5">
          {truncate(conv.lastMessageContent || 'No messages yet', 50)}
        </p>
        <div className="flex items-center gap-1.5 mt-1">
          <StatusBadge status={conv.status as ConversationStatus} />
          {hasBotExecution && (
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700">
              <Bot className="h-3 w-3" /> Bot
            </span>
          )}
          {hasAgentExecution && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
              <User className="h-3 w-3" /> Agent
            </span>
          )}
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

function FilterSection({
  label, active, defaultOpen = false, children,
}: {
  label: string;
  active: boolean;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen || active);
  return (
    <div className="mt-2">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center justify-between w-full mb-1 group"
      >
        <span className={cn(
          'text-[11px] uppercase tracking-wide font-semibold',
          active ? 'text-blue-600' : 'text-gray-400'
        )}>
          {label}{active && ' ●'}
        </span>
        <ChevronDown className={cn(
          'w-3 h-3 text-gray-400 transition-transform',
          open ? 'rotate-180' : ''
        )} />
      </button>
      {open && <div className="space-y-0.5">{children}</div>}
    </div>
  );
}
