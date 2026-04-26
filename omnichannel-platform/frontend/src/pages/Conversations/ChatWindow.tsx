import { useEffect, useRef, useState, KeyboardEvent } from 'react';
import {
  Send, Paperclip, MoreVertical, UserPlus,
  CheckCircle, XCircle, Phone, Video, Bot,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks';
import {
  fetchMessages,
  sendMessage,
  updateConversationStatus,
} from '../../store/slices/conversationSlice';
import { useConversationSocket } from '../../hooks/useWebSocket';
import Avatar from '../../components/common/Avatar';
import StatusBadge from '../../components/common/StatusBadge';
import ChannelIcon from '../../components/common/ChannelIcon';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatTime, formatDate } from '../../utils/format';
import { cn } from '../../utils/cn';
import { Message, SenderType, ChannelType } from '../../types';

export default function ChatWindow() {
  const dispatch = useAppDispatch();
  const { activeConversation, messages, messagesLoading } = useAppSelector(
    (s) => s.conversations
  );
  const currentUser = useAppSelector((s) => s.auth.user);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useConversationSocket(activeConversation?.id);

  useEffect(() => {
    if (activeConversation?.id) {
      dispatch(fetchMessages({ conversationId: activeConversation.id }));
    }
  }, [dispatch, activeConversation?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || !activeConversation?.id || sending) return;
    const content = input.trim();
    setInput('');
    setSending(true);
    await dispatch(sendMessage({ conversationId: activeConversation.id, content }));
    setSending(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleStatusChange = (status: string) => {
    if (activeConversation?.id) {
      dispatch(updateConversationStatus({ id: activeConversation.id, status }));
    }
  };

  if (!activeConversation) return null;

  const groupedMessages = groupMessagesByDate(messages);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-100 flex-shrink-0 shadow-sm">
        <Avatar name={activeConversation.customer?.fullName} size="md" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-900">
              {activeConversation.customer?.fullName || 'Unknown'}
            </span>
            <ChannelIcon
              type={activeConversation.channel?.type as ChannelType}
              size="sm"
              showLabel
            />
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={activeConversation.status} />
            {activeConversation.assignedAgent && (
              <span className="text-xs text-gray-400">
                → {activeConversation.assignedAgent.fullName}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <Phone className="w-4 h-4" />
          </button>
          <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <Video className="w-4 h-4" />
          </button>
          <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <UserPlus className="w-4 h-4" />
          </button>
          {activeConversation.status !== 'RESOLVED' && (
            <button
              onClick={() => handleStatusChange('RESOLVED')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white text-xs font-medium rounded-lg hover:bg-green-700 transition-colors"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              Resolve
            </button>
          )}
          {activeConversation.status !== 'CLOSED' && (
            <button
              onClick={() => handleStatusChange('CLOSED')}
              className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              title="Close"
            >
              <XCircle className="w-4 h-4" />
            </button>
          )}
          <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messagesLoading ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-sm">
            No messages yet. Start the conversation!
          </div>
        ) : (
          groupedMessages.map(({ date, messages: dayMsgs }) => (
            <div key={date}>
              <div className="flex items-center gap-3 my-4">
                <div className="flex-1 h-px bg-gray-100" />
                <span className="text-xs text-gray-400 font-medium">{date}</span>
                <div className="flex-1 h-px bg-gray-100" />
              </div>
              {dayMsgs.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isOwn={
                    msg.senderType === 'AGENT' &&
                    msg.senderId === currentUser?.id
                  }
                />
              ))}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 bg-white border-t border-gray-100 flex-shrink-0">
        <div className="flex items-end gap-3 bg-gray-50 rounded-xl p-2 border border-gray-200 focus-within:border-blue-400 focus-within:bg-white transition-colors">
          <button className="p-2 text-gray-400 hover:text-gray-600 flex-shrink-0 transition-colors">
            <Paperclip className="w-5 h-5" />
          </button>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message... (Enter to send, Shift+Enter for new line)"
            rows={1}
            className="flex-1 resize-none text-sm bg-transparent outline-none max-h-32 text-gray-800 placeholder-gray-400"
            style={{ minHeight: '36px' }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || sending}
            className={cn(
              'p-2 rounded-lg flex-shrink-0 transition-all',
              input.trim() && !sending
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            )}
          >
            {sending ? (
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin block" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-1.5 ml-2">
          Press Enter to send • Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}

function MessageBubble({ message, isOwn }: { message: Message; isOwn: boolean }) {
  const isSystem = message.senderType === 'SYSTEM' as SenderType;
  const isBot = message.senderType === 'BOT' as SenderType;

  if (isSystem) {
    return (
      <div className="flex justify-center my-2">
        <span className="text-xs text-gray-400 bg-gray-100 px-3 py-1 rounded-full">
          {message.content}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex items-end gap-2 mb-3',
        isOwn ? 'flex-row-reverse' : 'flex-row'
      )}
    >
      {!isOwn && (
        isBot
          ? (
            <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-purple-600" />
            </div>
          )
          : <Avatar name={message.senderName} src={message.senderAvatar} size="sm" />
      )}
      <div className={cn('max-w-[70%] space-y-1', isOwn && 'items-end flex flex-col')}>
        {!isOwn && (
          <div className="flex items-center gap-1.5 ml-1">
            <span className="text-xs text-gray-500">{message.senderName}</span>
            {isBot && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded text-[10px] font-semibold">
                <Bot className="w-2.5 h-2.5" /> AI
              </span>
            )}
          </div>
        )}
        <div
          className={cn(
            'px-4 py-2.5 rounded-2xl text-sm leading-relaxed',
            isOwn
              ? 'bg-blue-600 text-white rounded-br-sm'
              : isBot
                ? 'bg-purple-50 text-gray-800 border border-purple-100 rounded-bl-sm'
                : 'bg-white text-gray-800 shadow-sm border border-gray-100 rounded-bl-sm'
          )}
        >
          {message.messageType === 'IMAGE' && message.fileUrl ? (
            <img
              src={message.fileUrl}
              alt={message.fileName || 'image'}
              className="max-w-xs rounded-lg"
            />
          ) : (
            <p className="whitespace-pre-wrap">{message.content}</p>
          )}
        </div>
        <span className={cn('text-[11px] text-gray-400', isOwn ? 'text-right' : 'text-left')}>
          {formatTime(message.createdAt)}
        </span>
      </div>
    </div>
  );
}

function groupMessagesByDate(messages: Message[]) {
  const groups: { date: string; messages: Message[] }[] = [];
  messages.forEach((msg) => {
    const date = formatDate(msg.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.date === date) {
      last.messages.push(msg);
    } else {
      groups.push({ date, messages: [msg] });
    }
  });
  return groups;
}
