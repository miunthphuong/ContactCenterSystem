import { useEffect, useRef, useState, KeyboardEvent, ChangeEvent } from 'react';
import {
  Send, Paperclip, MoreVertical, UserPlus,
  CheckCircle, XCircle, Phone, Video, Bot, User as UserIcon, FileText, Image as ImageIcon, FileSpreadsheet, Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppDispatch, useAppSelector } from '../../hooks';
import {
  fetchMessages,
  fetchConversationById,
  sendMessage,
  deleteConversation,
  updateConversationStatus,
} from '../../store/slices/conversationSlice';
import { useConversationSocket } from '../../hooks/useWebSocket';
import { attachmentSettingsApi, authApi, conversationApi, routingApi } from '../../services/api';
import Avatar from '../../components/common/Avatar';
import StatusBadge from '../../components/common/StatusBadge';
import ChannelIcon from '../../components/common/ChannelIcon';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import { formatTime, formatDate, formatFileSize } from '../../utils/format';
import { cn } from '../../utils/cn';
import { Message, SenderType, ChannelType, User } from '../../types';

const DEFAULT_MAX_ATTACHMENT_SIZE_MB = 100;
const DEFAULT_MAX_FILES_PER_UPLOAD = 10;

interface PendingAttachment {
  name: string;
  size: number;
  type: string;
  file: File;
}

export default function ChatWindow() {
  const dispatch = useAppDispatch();
  const { activeConversation, messages, messagesLoading } = useAppSelector(
    (s) => s.conversations
  );
  const currentUser = useAppSelector((s) => s.auth.user);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [maxFileSizeMb, setMaxFileSizeMb] = useState(DEFAULT_MAX_ATTACHMENT_SIZE_MB);
  const [maxFilesPerUpload, setMaxFilesPerUpload] = useState(DEFAULT_MAX_FILES_PER_UPLOAD);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number; activeIndex: number | null } | null>(null);
  const [fileProgress, setFileProgress] = useState<number[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [agents, setAgents] = useState<User[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [loadingAgents, setLoadingAgents] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const quickActionsRef = useRef<HTMLDivElement>(null);
  const isClosedConversation = activeConversation?.status === 'CLOSED';

  useConversationSocket(activeConversation?.id);

  useEffect(() => {
    if (activeConversation?.id) {
      dispatch(fetchMessages({ conversationId: activeConversation.id }));
    }
  }, [dispatch, activeConversation?.id]);

  useEffect(() => {
    // Always scroll to the last message when conversation loads
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView();
    }, 0);
  }, [messages]);

  useEffect(() => {
    attachmentSettingsApi.getSettings()
      .then((response) => {
        const settings = response.data?.data;
        if (!settings) return;
        setMaxFileSizeMb(settings.maxFileSizeMb || DEFAULT_MAX_ATTACHMENT_SIZE_MB);
        setMaxFilesPerUpload(settings.maxFilesPerUpload || DEFAULT_MAX_FILES_PER_UPLOAD);
      })
      .catch(() => {
        setMaxFileSizeMb(DEFAULT_MAX_ATTACHMENT_SIZE_MB);
        setMaxFilesPerUpload(DEFAULT_MAX_FILES_PER_UPLOAD);
      });
  }, []);

  useEffect(() => {
    setAttachments([]);
    setInput('');
    setUploadProgress(null);
    setFileProgress([]);
    setShowQuickActions(false);
  }, [activeConversation?.id]);

  useEffect(() => {
    if (!showQuickActions) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (quickActionsRef.current && !quickActionsRef.current.contains(event.target as Node)) {
        setShowQuickActions(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showQuickActions]);

  useEffect(() => {
    if (!isClosedConversation) return;
    setShowQuickActions(false);
    setShowAssignModal(false);
    setAttachments([]);
    setUploadProgress(null);
    setFileProgress([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [isClosedConversation]);

  const handleSend = async () => {
    if (isClosedConversation) {
      toast.error('Closed conversation is view-only');
      return;
    }
    if ((!input.trim() && attachments.length === 0) || !activeConversation?.id || sending) return;

    setSending(true);

    const textContent = input.trim();

    if (attachments.length > 0) {
      try {
        const total = attachments.length;
        setUploadProgress({ done: 0, total, activeIndex: 0 });
        setFileProgress(new Array(total).fill(0));

        for (const [index, selected] of attachments.entries()) {
          setUploadProgress({ done: index, total, activeIndex: index });
          const uploadResponse = await conversationApi.uploadAttachment([selected.file], (percent) => {
            setFileProgress((current) =>
              current.map((value, i) => (i === index ? percent : value))
            );
          });
          const uploaded = uploadResponse.data?.data?.[0];
          if (!uploaded) {
            throw new Error('Failed to upload attachment');
          }

          setFileProgress((current) =>
            current.map((value, i) => (i === index ? 100 : value))
          );

          const result = await dispatch(sendMessage({
            conversationId: activeConversation.id,
            content: index === 0 && textContent ? textContent : (uploaded.fileName || selected?.name || 'Attachment'),
            messageType: selected?.type?.startsWith('image/') ? 'IMAGE' : 'FILE',
            fileUrl: uploaded.fileUrl,
            fileName: uploaded.fileName,
            fileSize: uploaded.fileSize,
          }));

          if (!sendMessage.fulfilled.match(result)) {
            throw new Error(typeof result.payload === 'string' ? result.payload : 'Failed to send attachment');
          }

          setUploadProgress({ done: index + 1, total, activeIndex: index + 1 < total ? index + 1 : null });
        }
      } catch (error) {
        setSending(false);
        setUploadProgress(null);
        setFileProgress([]);
        const message = typeof (error as { response?: { data?: { message?: string } } })?.response?.data?.message === 'string'
          ? (error as { response?: { data?: { message?: string } } }).response?.data?.message
          : (error instanceof Error ? error.message : 'Failed to upload attachment');
        toast.error(message || 'Failed to upload attachment');
        return;
      }

      setSending(false);
      setUploadProgress(null);
      setFileProgress([]);
      setInput('');
      setAttachments([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      inputRef.current?.focus();
      return;
    }

    const result = await dispatch(sendMessage({
      conversationId: activeConversation.id,
      content: textContent,
    }));
    setSending(false);
    setUploadProgress(null);
    setFileProgress([]);

    if (sendMessage.fulfilled.match(result)) {
      setInput('');
      setAttachments([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      inputRef.current?.focus();
    } else {
      toast.error(typeof result.payload === 'string' ? result.payload : 'Failed to send message');
    }
  };

  const handleAttachmentClick = () => {
    if (isClosedConversation) return;
    if (sending) return;
    fileInputRef.current?.click();
  };

  const applySelectedFiles = (files: File[]) => {
    if (isClosedConversation) return;
    if (files.length === 0) return;

    if (files.length > maxFilesPerUpload) {
      toast.error(`You can upload at most ${maxFilesPerUpload} files at once`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const maxFileSizeBytes = maxFileSizeMb * 1024 * 1024;
    const oversized = files.find((file) => file.size > maxFileSizeBytes);
    if (oversized) {
      toast.error(`Each file must be ${maxFileSizeMb} MB or smaller`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const next = files.map((file) => ({
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
      file,
    }));

    setAttachments(next);
    setFileProgress(new Array(next.length).fill(0));
  };

  const handleAttachmentChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (isClosedConversation) return;
    applySelectedFiles(Array.from(event.target.files || []));
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (isClosedConversation) return;
    if (sending) return;
    setIsDragOver(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node)) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    if (isClosedConversation) return;
    if (sending) return;
    applySelectedFiles(Array.from(event.dataTransfer.files || []));
  };

  const clearAttachment = (index?: number) => {
    setAttachments((current) => {
      const next = typeof index === 'number' ? current.filter((_, i) => i !== index) : [];
      if (next.length === 0 && fileInputRef.current) fileInputRef.current.value = '';
      return next;
    });
    setFileProgress((current) => {
      const next = typeof index === 'number' ? current.filter((_, i) => i !== index) : [];
      return next;
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (isClosedConversation) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleStatusChange = (status: string) => {
    if (isClosedConversation) return;
    if (!activeConversation?.id || updatingStatus) return;

    setUpdatingStatus(true);
    dispatch(updateConversationStatus({ id: activeConversation.id, status }))
      .then((result) => {
        if (updateConversationStatus.rejected.match(result)) {
          toast.error(typeof result.payload === 'string' ? result.payload : 'Failed to update status');
          return;
        }
        toast.success(`Conversation marked as ${status}`);
      })
      .finally(() => setUpdatingStatus(false));
  };

  const handlePhoneClick = () => {
    if (isClosedConversation) return;
    setShowQuickActions(false);
    const phone = activeConversation?.customer?.phone?.trim();
    if (!phone) {
      toast.error('Customer phone number is missing');
      return;
    }

    const telNumber = phone.replace(/\s+/g, '');
    window.location.href = `tel:${telNumber}`;
  };

  const handleVideoClick = () => {
    if (isClosedConversation) return;
    setShowQuickActions(false);
    if (!activeConversation?.id) return;
    const roomUrl = `https://meet.jit.si/omnichannel-${activeConversation.id}`;
    window.open(roomUrl, '_blank', 'noopener,noreferrer');
    toast.success('Video room opened in a new tab');
  };

  const handleOpenAssignModal = async () => {
    if (isClosedConversation) return;
    setShowQuickActions(false);
    setShowAssignModal(true);
    setLoadingAgents(true);

    try {
      const response = await authApi.getUsers(0, 100, 'AGENT');
      const users = response.data?.data?.content || [];
      const assignable = users.filter((user: User) => user.status === 'ACTIVE');
      setAgents(assignable);
      if (activeConversation?.assignedAgent?.id) {
        setSelectedAgentId(activeConversation.assignedAgent.id);
      } else if (assignable.length > 0) {
        setSelectedAgentId(assignable[0].id);
      }
    } catch {
      toast.error('Failed to load agents');
    } finally {
      setLoadingAgents(false);
    }
  };

  const isManager = currentUser?.role === 'AGENT_MANAGER' || currentUser?.role === 'SYSTEM_ADMIN';
  const isAdmin = currentUser?.role === 'SYSTEM_ADMIN' || currentUser?.role === 'ADMIN';

  const handleDeleteConversation = async () => {
    if (!activeConversation?.id || !isAdmin) return;

    const confirmed = window.confirm('Delete this closed conversation? This action cannot be undone.');
    if (!confirmed) return;

    try {
      const result = await dispatch(deleteConversation(activeConversation.id));
      if (deleteConversation.fulfilled.match(result)) {
        setShowQuickActions(false);
        toast.success('Conversation deleted');
      } else {
        toast.error(typeof result.payload === 'string' ? result.payload : 'Failed to delete conversation');
      }
    } catch {
      toast.error('Failed to delete conversation');
    }
  };

  const handleAssignAgent = async () => {
    if (isClosedConversation) return;
    if (!activeConversation?.id || !selectedAgentId) return;
    setAssigning(true);
    try {
      await conversationApi.assign(activeConversation.id, selectedAgentId);
      await dispatch(fetchConversationById(activeConversation.id));
      toast.success('Agent assigned successfully');
      setShowAssignModal(false);
    } catch {
      toast.error('Failed to assign agent');
    } finally {
      setAssigning(false);
    }
  };

  if (!activeConversation) return null;

  const groupedMessages = groupMessagesByDate(messages);
  const hasBotExecution = !!activeConversation.hasBotMessage;
  const hasAgentExecution = !!activeConversation.hasAgentMessage || !!activeConversation.assignedAgent;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-100 flex-shrink-0 shadow-sm">
        <Avatar name={activeConversation.customer?.fullName} size="md" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-900">
              {activeConversation.customer?.fullName || 'Unknown'}
              {activeConversation.customer?.phone ? ` (${activeConversation.customer.phone})` : ''}
            </span>
            <ChannelIcon
              type={activeConversation.channel?.type as ChannelType}
              size="sm"
              showLabel
            />
            {hasBotExecution && (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
                <Bot className="h-3 w-3" /> Bot
              </span>
            )}
            {hasAgentExecution && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
                <UserIcon className="h-3 w-3" /> Agent
              </span>
            )}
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
        {isClosedConversation ? (
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-500">
              Read-only
            </span>
            {isAdmin && (
              <button
                onClick={handleDeleteConversation}
                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Delete conversation"
                type="button"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1">
            <button
              onClick={handlePhoneClick}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              title="Call customer"
              type="button"
            >
              <Phone className="w-4 h-4" />
            </button>
            <button
              onClick={handleVideoClick}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              title="Start video call"
              type="button"
            >
              <Video className="w-4 h-4" />
            </button>
            <button
              onClick={handleOpenAssignModal}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              title={isManager ? 'Reassign agent' : 'Assign agent'}
              type="button"
            >
              <UserPlus className="w-4 h-4" />
            </button>
            {activeConversation.status !== 'RESOLVED' && (
              <button
                onClick={() => handleStatusChange('RESOLVED')}
                disabled={updatingStatus}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white text-xs font-medium rounded-lg hover:bg-green-700 transition-colors"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                Resolve
              </button>
            )}
            {activeConversation.status !== 'CLOSED' && (
              <button
                onClick={() => handleStatusChange('CLOSED')}
                disabled={updatingStatus}
                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                title="Close"
              >
                <XCircle className="w-4 h-4" />
              </button>
            )}
            <div className="relative" ref={quickActionsRef}>
              <button
                onClick={() => setShowQuickActions((prev) => !prev)}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                title="More actions"
                type="button"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
              {showQuickActions && (
                <div className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-gray-200 bg-white shadow-lg z-30 p-1">
                  <button
                    onClick={handleOpenAssignModal}
                    className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg"
                    type="button"
                  >
                    Assign Agent
                  </button>
                  <button
                    onClick={handlePhoneClick}
                    className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg"
                    type="button"
                  >
                    Call Customer
                  </button>
                  <button
                    onClick={handleVideoClick}
                    className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg"
                    type="button"
                  >
                    Start Video Call
                  </button>
                  {activeConversation.status !== 'RESOLVED' && (
                    <button
                      onClick={() => {
                        setShowQuickActions(false);
                        handleStatusChange('RESOLVED');
                      }}
                      className="w-full text-left px-3 py-2 text-sm text-green-700 hover:bg-green-50 rounded-lg"
                      type="button"
                      disabled={updatingStatus}
                    >
                      Mark as Resolved
                    </button>
                  )}
                  {activeConversation.status !== 'CLOSED' && (
                    <button
                      onClick={() => {
                        setShowQuickActions(false);
                        handleStatusChange('CLOSED');
                      }}
                      className="w-full text-left px-3 py-2 text-sm text-red-700 hover:bg-red-50 rounded-lg"
                      type="button"
                      disabled={updatingStatus}
                    >
                      Close Conversation
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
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
          groupedMessages.map(({ date, messages: dayMsgs }) => {
            return (
              <div key={date}>
                <div className="flex items-center gap-3 my-4">
                  <div className="flex-1 h-px bg-gray-100" />
                  <span className="text-xs text-gray-400 font-medium">{date}</span>
                  <div className="flex-1 h-px bg-gray-100" />
                </div>
                {dayMsgs.map((msg) => (
                  <div key={msg.id}>
                    <MessageBubble
                      message={msg}
                      isOwn={
                        msg.senderType === 'BOT' || msg.senderType === 'AGENT'
                      }
                    />
                  </div>
                ))}
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 bg-white border-t border-gray-100 flex-shrink-0">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleAttachmentChange}
        />
        {attachments.length > 0 && (
          <div className="mb-2 space-y-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-blue-900">
                {attachments.length} file(s) selected
              </p>
              <p className="text-xs text-blue-700">
                {uploadProgress
                  ? `Uploading ${Math.min(uploadProgress.done + 1, uploadProgress.total)}/${uploadProgress.total}`
                  : `Max ${maxFilesPerUpload} files • ${maxFileSizeMb} MB each`}
              </p>
            </div>
            {attachments.map((attachment, index) => (
              <div key={`${attachment.name}-${attachment.size}`} className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-blue-900">{attachment.name}</p>
                  <div className="flex items-center justify-between text-xs text-blue-700">
                    <span>{formatFileSize(attachment.size)}</span>
                    {uploadProgress && (
                      <span>{fileProgress[index] ?? 0}%</span>
                    )}
                  </div>
                  {uploadProgress && (
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-blue-100">
                      <div
                        className={cn(
                          'h-full transition-all',
                          uploadProgress.activeIndex === index ? 'bg-blue-500' : 'bg-blue-300'
                        )}
                        style={{ width: `${Math.max(2, fileProgress[index] ?? 0)}%` }}
                      />
                    </div>
                  )}
                </div>
                <button
                  onClick={() => clearAttachment(index)}
                  className="rounded-lg p-1 text-blue-700 hover:bg-blue-100 transition-colors"
                  title="Remove attachment"
                  type="button"
                  disabled={!!uploadProgress || isClosedConversation}
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
        {uploadProgress && (
          <div className="mb-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2">
            <div className="flex items-center justify-between text-xs text-blue-700">
              <span>Uploading attachments</span>
              <span>{uploadProgress.done}/{uploadProgress.total}</span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-blue-100">
              <div
                className="h-full bg-blue-500 transition-all"
                style={{ width: `${Math.max(5, Math.round((uploadProgress.done / uploadProgress.total) * 100))}%` }}
              />
            </div>
          </div>
        )}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            'flex items-end gap-3 rounded-xl p-2 border transition-colors',
            isDragOver
              ? 'bg-blue-50 border-blue-400'
              : 'bg-gray-50 border-gray-200 focus-within:border-blue-400 focus-within:bg-white'
          )}
        >
          <button
            onClick={handleAttachmentClick}
            className={cn(
              'p-2 flex-shrink-0 transition-colors',
              isClosedConversation
                ? 'text-gray-300 cursor-not-allowed'
                : 'text-gray-400 hover:text-gray-600'
            )}
            title="Attach file"
            type="button"
            disabled={isClosedConversation}
          >
            <Paperclip className="w-5 h-5" />
          </button>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isClosedConversation ? 'Conversation closed - view only' : 'Type a message... (Enter to send, Shift+Enter for new line)'}
            rows={1}
            className="flex-1 resize-none text-sm bg-transparent outline-none max-h-32 text-gray-800 placeholder-gray-400"
            style={{ minHeight: '36px' }}
            disabled={isClosedConversation}
          />
          <button
            onClick={handleSend}
            disabled={isClosedConversation || (!input.trim() && attachments.length === 0) || sending}
            className={cn(
              'p-2 rounded-lg flex-shrink-0 transition-all',
              (input.trim() || attachments.length > 0) && !sending && !isClosedConversation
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
          {isClosedConversation
            ? 'This conversation is closed. You can only view messages.'
            : `Press Enter to send • Shift+Enter for new line • Drag & drop supported • Max ${maxFilesPerUpload} files, ${maxFileSizeMb} MB each`}
        </p>
      </div>

      <Modal
        open={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        title={isManager && activeConversation?.assignedAgent ? 'Reassign Conversation' : 'Assign Conversation'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowAssignModal(false)}
              className="btn-secondary"
              disabled={assigning}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAssignAgent}
              className="btn-primary"
              disabled={assigning || !selectedAgentId}
            >
              {assigning ? 'Assigning...' : isManager && activeConversation?.assignedAgent ? 'Reassign' : 'Assign'}
            </button>
          </>
        }
      >
        {loadingAgents ? (
          <div className="py-4 flex justify-center">
            <LoadingSpinner />
          </div>
        ) : agents.length === 0 ? (
          <p className="text-sm text-gray-500">No active agents available.</p>
        ) : (
          <div className="space-y-2">
            {isManager && activeConversation?.assignedAgent && (
              <p className="text-xs text-gray-500 mb-2">
                Currently assigned to <strong>{activeConversation.assignedAgent.fullName}</strong>
              </p>
            )}
            <label className="block text-sm font-medium text-gray-700">Select agent</label>
            <select
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              className="input-field"
            >
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.fullName}
                </option>
              ))}
            </select>
          </div>
        )}
      </Modal>
    </div>
  );
}

function MessageBubble({ message, isOwn }: { message: Message; isOwn: boolean }) {
  const isSystem = message.senderType === 'SYSTEM' as SenderType;
  const isBot = message.senderType === 'BOT' as SenderType;
  const fileMeta = getMessageFileMeta(message);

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
            isBot
              ? 'bg-purple-50 text-gray-800 border border-purple-100 rounded-bl-sm'
              : isOwn
                ? 'bg-blue-600 text-white rounded-br-sm'
                : 'bg-white text-gray-800 shadow-sm border border-gray-100 rounded-bl-sm'
          )}
        >
          {message.messageType === 'IMAGE' && message.fileUrl ? (
            <div className="space-y-2">
              <img
                src={message.fileUrl}
                alt={message.fileName || 'image'}
                className="max-w-xs rounded-lg"
              />
              {message.content && message.content !== message.fileName && (
                <p className="whitespace-pre-wrap">{message.content}</p>
              )}
            </div>
          ) : message.messageType === 'FILE' && message.fileUrl ? (
            <a
              href={message.fileUrl}
              download={message.fileName || 'attachment'}
              target="_blank"
              rel="noreferrer"
              className={cn(
                'flex items-center gap-3 rounded-xl border px-3 py-2 transition-colors',
                isOwn ? 'border-white/20 bg-white/10 hover:bg-white/15' : 'border-gray-200 bg-gray-50 hover:bg-gray-100'
              )}
            >
              <div
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-lg flex-shrink-0',
                  isOwn ? 'bg-white/15 text-white' : fileMeta.tintClass
                )}
              >
                <fileMeta.icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium">{message.fileName || 'Attachment'}</p>
                <p className={cn('text-xs', isOwn ? 'text-blue-100' : 'text-gray-500')}>
                  {fileMeta.label}
                  {typeof message.fileSize === 'number' ? ` • ${formatFileSize(message.fileSize)}` : ''}
                </p>
              </div>
            </a>
          ) : message.messageType === 'FILE' ? (
            <div
              className={cn(
                'flex items-center gap-3 rounded-xl border px-3 py-2',
                isOwn ? 'border-white/20 bg-white/10' : 'border-gray-200 bg-gray-50'
              )}
            >
              <div
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-lg flex-shrink-0',
                  isOwn ? 'bg-white/15 text-white' : fileMeta.tintClass
                )}
              >
                <fileMeta.icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium">{message.fileName || message.content || 'Attachment'}</p>
                {typeof message.fileSize === 'number' && (
                  <p className={cn('text-xs', isOwn ? 'text-blue-100' : 'text-gray-500')}>
                    {formatFileSize(message.fileSize)}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className={cn((isBot || message.senderType === 'AGENT') && 'flex flex-col gap-1')}>
              <p className="whitespace-pre-wrap">{message.content}</p>
              {isBot && <Bot className="w-4 h-4 text-purple-600 flex-shrink-0 self-end" />}
              {message.senderType === 'AGENT' && (
                <span className="text-[10px] text-blue-400 self-end font-medium">{message.senderName}</span>
              )}
            </div>
          )}
        </div>
        <span className={cn('text-[11px] text-gray-400', isOwn ? 'text-right' : 'text-left')}>
          {formatTime(message.createdAt)}
        </span>
      </div>
    </div>
  );
}

function getMessageFileMeta(message: Message) {
  const fileName = (message.fileName || '').toLowerCase();
  const fileUrl = (message.fileUrl || '').toLowerCase();
  const probe = `${fileName} ${fileUrl}`;

  if (message.messageType === 'IMAGE') {
    return { icon: ImageIcon, label: 'Image', tintClass: 'bg-emerald-100 text-emerald-700' };
  }
  if (probe.includes('.pdf')) {
    return { icon: FileText, label: 'PDF document', tintClass: 'bg-rose-100 text-rose-700' };
  }
  if (probe.includes('.doc') || probe.includes('.docx')) {
    return { icon: FileText, label: 'Word document', tintClass: 'bg-blue-100 text-blue-700' };
  }
  if (probe.includes('.xls') || probe.includes('.xlsx') || probe.includes('.csv')) {
    return { icon: FileSpreadsheet, label: 'Spreadsheet', tintClass: 'bg-emerald-100 text-emerald-700' };
  }
  if (probe.includes('.txt')) {
    return { icon: FileText, label: 'Text file', tintClass: 'bg-slate-100 text-slate-700' };
  }
  return { icon: Paperclip, label: 'Attachment', tintClass: 'bg-violet-100 text-violet-700' };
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
