import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Send, CheckCircle2, XCircle,
  Clock, User, Tag, MessageSquare, Link2,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { fetchTicketById, updateTicketStatus, addTicketComment, setSelectedTicket } from '../../store/slices/ticketSlice';
import { TicketStatus, Conversation } from '../../types';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatDateTime, formatRelativeTime } from '../../utils/format';
import { cn } from '../../utils/cn';
import { ticketApi, conversationApi } from '../../services/api';
import toast from 'react-hot-toast';

const PRIORITY_COLORS: Record<string, 'danger' | 'warning' | 'info' | 'gray'> = {
  URGENT: 'danger',
  HIGH: 'danger',
  MEDIUM: 'warning',
  LOW: 'info',
};

function PriorityBadge({ priority, className }: { priority: string; className?: string }) {
  if (priority === 'URGENT') {
    return (
      <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-700 text-white', className)}>
        {priority}
      </span>
    );
  }
  const variant = PRIORITY_COLORS[priority] || 'gray';
  return <Badge variant={variant} className={className}>{priority}</Badge>;
}

const STATUS_ACTIONS: { label: string; status: string; variant: string; icon: React.ReactNode }[] = [
  { label: 'In Progress', status: 'IN_PROGRESS', variant: 'btn-primary', icon: <Clock className="w-4 h-4" /> },
  { label: 'Resolve', status: 'RESOLVED', variant: 'bg-green-600 text-white hover:bg-green-700 btn-base', icon: <CheckCircle2 className="w-4 h-4" /> },
  { label: 'Close', status: 'CLOSED', variant: 'btn-danger', icon: <XCircle className="w-4 h-4" /> },
];

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { selectedTicket: ticket, loading } = useAppSelector((s) => s.tickets);
  const currentUser = useAppSelector((s) => s.auth.user);
  const [commentInput, setCommentInput] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Linked conversations state
  const [customerConversations, setCustomerConversations] = useState<Conversation[]>([]);
  const [linkLoading, setLinkLoading] = useState(false);

  useEffect(() => {
    if (id) dispatch(fetchTicketById(id));
  }, [dispatch, id]);

  // Fetch all conversations for the same customer to offer linkable options
  useEffect(() => {
    const customerId = ticket?.customerId;
    if (!customerId) return;
    conversationApi.getByCustomer(customerId, 0, 50)
      .then((r) => {
        const list: Conversation[] = r.data?.data?.content ?? r.data?.content ?? [];
        setCustomerConversations(list);
      })
      .catch(() => {});
  }, [ticket?.customerId]);

  const handleLink = async (conversationId: string) => {
    if (!id || !ticket) return;
    if (ticket.conversationIds?.includes(conversationId)) return;

    const previousTicket = ticket;
    const optimisticConversationIds = [...(ticket.conversationIds || []), conversationId];
    dispatch(setSelectedTicket({ ...ticket, conversationIds: optimisticConversationIds }));

    setLinkLoading(true);
    try {
      const response = await ticketApi.linkConversation(id, conversationId);
      const updatedTicket = response?.data?.data;
      if (updatedTicket) {
        dispatch(setSelectedTicket(updatedTicket));
      }
      toast.success('Conversation linked');
    } catch (e: unknown) {
      const error = e as any;
      dispatch(setSelectedTicket(previousTicket));
      const msg = error?.response?.data?.message || error?.message || 'Failed to link conversation';
      toast.error(msg);
    } finally {
      setLinkLoading(false);
    }
  };

  const handleUnlink = async (conversationId: string) => {
    if (!id || !ticket) return;
    if (!ticket.conversationIds?.includes(conversationId)) return;

    const previousTicket = ticket;
    const optimisticConversationIds = (ticket.conversationIds || []).filter((cid) => cid !== conversationId);
    dispatch(setSelectedTicket({ ...ticket, conversationIds: optimisticConversationIds }));

    setLinkLoading(true);
    try {
      const response = await ticketApi.unlinkConversation(id, conversationId);
      const updatedTicket = response?.data?.data;
      if (updatedTicket) {
        dispatch(setSelectedTicket(updatedTicket));
      }
      toast.success('Conversation unlinked');
    } catch (e: unknown) {
      const error = e as any;
      dispatch(setSelectedTicket(previousTicket));
      const msg = error?.response?.data?.message || error?.message || 'Failed to unlink conversation';
      toast.error(msg);
    } finally {
      setLinkLoading(false);
    }
  };

  const handleStatusChange = (status: string) => {
    if (!id) return;
    dispatch(updateTicketStatus({ id, status })).then((result) => {
      if (updateTicketStatus.fulfilled.match(result)) {
        toast.success(`Ticket ${status.toLowerCase()}`);
      }
    });
  };

  const handleAddComment = async () => {
    if (!commentInput.trim() || !id) return;
    setSubmitting(true);
    const result = await dispatch(addTicketComment({ ticketId: id, content: commentInput.trim(), isInternal: isInternal }));
    if (addTicketComment.fulfilled.match(result)) {
      setCommentInput('');
      toast.success('Comment added');
    } else {
      toast.error('Failed to add comment');
    }
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!ticket) return null;

  // priority badge is rendered via PriorityBadge component
  const availableActions = STATUS_ACTIONS.filter((a) => a.status !== ticket.status);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <button
          onClick={() => navigate('/tickets')}
          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors mt-0.5"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-mono text-gray-400">#{ticket.ticketNumber}</span>
                <PriorityBadge priority={ticket.priority} />                <StatusBadge status={ticket.status as TicketStatus} />
              </div>
              <h1 className="text-xl font-bold text-gray-900">{ticket.title}</h1>
              <p className="text-sm text-gray-500 mt-0.5">
                Created {formatRelativeTime(ticket.createdAt)}
              </p>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              {availableActions.slice(0, 2).map((action) => (
                <button
                  key={action.status}
                  onClick={() => handleStatusChange(action.status)}
                  className={cn('flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors', action.variant)}
                >
                  {action.icon}
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-3">Description</h2>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">
              {ticket.description || 'No description provided.'}
            </p>
          </div>

          {/* Comments */}
          <div className="card">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="w-4 h-4 text-gray-500" />
              <h2 className="font-semibold text-gray-900">
                Comments ({ticket.comments?.length ?? 0})
              </h2>
            </div>

            <div className="space-y-4 mb-6">
              {ticket.comments?.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">No comments yet</p>
              ) : (
                ticket.comments?.map((comment) => (
                  <div key={comment.id} className={cn(
                    'flex gap-3',
                    (comment.isInternal || comment.internal) && 'opacity-75'
                  )}>
                    <Avatar name={comment.authorName || comment.author?.fullName} size="sm" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium text-gray-900">{comment.authorName || comment.author?.fullName}</span>
                        {(comment.isInternal || comment.internal) && (
                          <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded font-medium">
                            Internal
                          </span>
                        )}
                        <span className="text-xs text-gray-400">{formatRelativeTime(comment.createdAt)}</span>
                      </div>
                      <div className={cn(
                        'text-sm text-gray-700 bg-gray-50 rounded-xl px-4 py-3',
                        (comment.isInternal || comment.internal) && 'bg-yellow-50'
                      )}>
                        <p className="whitespace-pre-wrap">{comment.content}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Add Comment */}
            <div className="border-t border-gray-100 pt-4">
              <div className="flex items-center gap-2 mb-3">
                <button
                  onClick={() => setIsInternal(false)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                    !isInternal ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:bg-gray-100'
                  )}
                >
                  Reply to Customer
                </button>
                <button
                  onClick={() => setIsInternal(true)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                    isInternal ? 'bg-yellow-100 text-yellow-700' : 'text-gray-500 hover:bg-gray-100'
                  )}
                >
                  Internal Note
                </button>
              </div>
              <div className={cn(
                'flex gap-3 p-3 rounded-xl border',
                isInternal ? 'bg-yellow-50 border-yellow-200' : 'bg-gray-50 border-gray-200'
              )}>
                <Avatar name={currentUser?.fullName} size="sm" />
                <textarea
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder={isInternal ? 'Add an internal note...' : 'Write a reply...'}
                  rows={3}
                  className="flex-1 bg-transparent text-sm outline-none resize-none text-gray-800 placeholder-gray-400"
                />
                <button
                  onClick={handleAddComment}
                  disabled={!commentInput.trim() || submitting}
                  className={cn(
                    'p-2 rounded-lg self-end transition-all flex-shrink-0',
                    commentInput.trim() && !submitting
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  )}
                >
                  {submitting ? (
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin block" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Customer */}
          {(ticket.customer || ticket.customerName) && (
            <div className="card">
              <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                <User className="w-4 h-4 text-gray-400" /> Customer
              </h3>
              <div className="flex items-center gap-3">
                <Avatar name={ticket.customer?.fullName || ticket.customerName} size="md" />
                <div>
                  <p className="text-sm font-medium text-gray-900">{ticket.customer?.fullName || ticket.customerName}</p>
                  <p className="text-xs text-gray-400">
                    {ticket.customer?.email || ticket.customer?.phone || ticket.customerPhone || ''}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Ticket Details */}
          <div className="card space-y-3">
            <h3 className="font-medium text-gray-900">Details</h3>
            <DetailRow label="Status" value={<StatusBadge status={ticket.status as TicketStatus} />} />
            <DetailRow
              label="Priority"
              value={<PriorityBadge priority={ticket.priority} />}
            />
            {ticket.category && <DetailRow label="Category" value={ticket.category} />}
            {(ticket.assignedAgent || ticket.agentName) && (
              <DetailRow
                label="Assigned To"
                value={
                  <div className="flex items-center gap-1.5">
                    <Avatar name={ticket.assignedAgent?.fullName || ticket.agentName} size="sm" />
                    <span className="text-sm text-gray-700">{ticket.assignedAgent?.fullName || ticket.agentName}</span>
                  </div>
                }
              />
            )}
            <DetailRow
              label="Created"
              value={<span className="text-sm text-gray-600">{formatDateTime(ticket.createdAt)}</span>}
            />
            {ticket.resolvedAt && (
              <DetailRow
                label="Resolved"
                value={<span className="text-sm text-gray-600">{formatDateTime(ticket.resolvedAt)}</span>}
              />
            )}
          </div>

          {/* SLA Status */}
          <div className="card">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-gray-400" />
              <h3 className="font-medium text-gray-900">SLA Status</h3>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Response SLA</span>
                <Badge variant="success">On Time</Badge>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-1.5">
                <div className="bg-green-500 h-1.5 rounded-full" style={{ width: '65%' }} />
              </div>
              <p className="text-xs text-gray-400">65% time elapsed</p>
            </div>
          </div>

          {/* Tags */}
          {ticket.tags && ticket.tags.length > 0 && (
            <div className="card">
              <div className="flex items-center gap-2 mb-3">
                <Tag className="w-4 h-4 text-gray-400" />
                <h3 className="font-medium text-gray-900">Tags</h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ticket.tags.map((tag, i) => (
                  <span key={i} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Linked Conversations */}
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-gray-400" />
                <h3 className="font-medium text-gray-900">Linked Conversations</h3>
                {ticket.conversationIds && ticket.conversationIds.length > 0 && (
                  <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full font-medium">
                    {ticket.conversationIds.length}
                  </span>
                )}
              </div>
            </div>

            {/* Checkbox list of all customer conversations */}
            {customerConversations.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-3">No conversations for this customer</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {customerConversations.map((conv) => {
                  const isLinked = ticket.conversationIds?.includes(conv.id) ?? false;
                  const handleToggle = () => {
                    if (isLinked) {
                      handleUnlink(conv.id);
                    } else {
                      handleLink(conv.id);
                    }
                  };
                  return (
                    <label
                      key={conv.id}
                      className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={isLinked}
                        onChange={handleToggle}
                        disabled={linkLoading}
                        className="mt-1 w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer disabled:opacity-50"
                      />
                      <div className="flex-1 min-w-0">
                        <p className={cn('text-sm font-medium truncate', isLinked ? 'text-blue-600' : 'text-gray-800')}>
                          {conv.subject || `Conversation ${conv.id.slice(0, 8)}…`}
                        </p>
                        <p className="text-xs text-gray-400">{conv.status} · {conv.channelName || conv.channelType}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-gray-500">{label}</span>
      <span>{typeof value === 'string' ? <span className="text-sm text-gray-700">{value}</span> : value}</span>
    </div>
  );
}
