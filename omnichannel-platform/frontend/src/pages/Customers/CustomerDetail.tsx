import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Edit2, Phone, Mail, MapPin, Calendar, Tag,
  MessageSquare, Ticket, Gift, Activity, Save, X,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { fetchCustomerById, updateCustomer } from '../../store/slices/customerSlice';
import { conversationApi, ticketApi, loyaltyApi } from '../../services/api';
import { Conversation, Ticket as TicketType, CustomerLoyalty, ChannelType, ConversationStatus, TicketStatus } from '../../types';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import StatusBadge from '../../components/common/StatusBadge';
import ChannelIcon from '../../components/common/ChannelIcon';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, formatRelativeTime, formatDate, formatNumber } from '../../utils/format';
import { cn } from '../../utils/cn';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

const TABS = ['Overview', 'Conversations', 'Tickets', 'Loyalty', 'Activity'] as const;
type Tab = typeof TABS[number];

const rankColors: Record<string, { variant: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'gray'; label: string }> = {
  NONE: { variant: 'gray', label: 'None' },
  BRONZE: { variant: 'warning', label: '🥉 Bronze' },
  SILVER: { variant: 'default', label: '🥈 Silver' },
  GOLD: { variant: 'warning', label: '🥇 Gold' },
  PLATINUM: { variant: 'info', label: '💎 Platinum' },
  DIAMOND: { variant: 'primary', label: '💠 Diamond' },
};

export default function CustomerDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { selectedCustomer: customer, loading } = useAppSelector((s) => s.customers);
  const [activeTab, setActiveTab] = useState<Tab>('Overview');
  const [editing, setEditing] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [loyalty, setLoyalty] = useState<CustomerLoyalty | null>(null);
  const [loadingExtra, setLoadingExtra] = useState(false);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  useEffect(() => {
    if (id) dispatch(fetchCustomerById(id));
  }, [dispatch, id]);

  useEffect(() => {
    if (customer) reset(customer);
  }, [customer, reset]);

  useEffect(() => {
    if (!id) return;
    setLoadingExtra(true);
    Promise.all([
      conversationApi.getByCustomer(id, 0, 10).catch(() => ({ data: { data: { content: [] } } })),
      ticketApi.getByCustomer(id, 0, 10).catch(() => ({ data: { data: { content: [] } } })),
      loyaltyApi.getCustomerLoyalty(id).catch(() => ({ data: { data: null } })),
    ]).then(([convRes, tickRes, loyRes]) => {
      setConversations(convRes.data.data?.content || []);
      setTickets(tickRes.data.data?.content || []);
      setLoyalty(loyRes.data.data);
    }).finally(() => setLoadingExtra(false));
  }, [id]);

  const onSubmit = async (data: Record<string, unknown>) => {
    if (!id) return;
    const result = await dispatch(updateCustomer({ id, data }));
    if (updateCustomer.fulfilled.match(result)) {
      toast.success('Customer updated');
      setEditing(false);
    } else {
      toast.error('Failed to update customer');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!customer) return null;

  const rankInfo = rankColors[customer.memberRank] || rankColors.NONE;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Back + Header */}
      <div className="flex items-start gap-4">
        <button
          onClick={() => navigate('/customers')}
          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors mt-0.5"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Avatar name={customer.fullName} size="xl" />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold text-gray-900">{customer.fullName}</h1>
                  <Badge variant={rankInfo.variant}>{rankInfo.label}</Badge>
                  <StatusBadge status={customer.stage} />
                </div>
                <p className="text-sm text-gray-500 mt-0.5">
                  Customer since {formatDate(customer.createdAt)}
                </p>
              </div>
            </div>
            {!editing ? (
              <button
                onClick={() => setEditing(true)}
                className="btn-secondary flex items-center gap-2"
              >
                <Edit2 className="w-4 h-4" /> Edit
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => { setEditing(false); reset(customer); }}
                  className="btn-secondary flex items-center gap-2"
                >
                  <X className="w-4 h-4" /> Cancel
                </button>
                <button
                  form="edit-customer-form"
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary flex items-center gap-2"
                >
                  <Save className="w-4 h-4" /> {isSubmitting ? 'Saving...' : 'Save'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card text-center">
          <p className="text-2xl font-bold text-blue-600">{formatCurrency(customer.lifetimeValue)}</p>
          <p className="text-xs text-gray-500 mt-1">Lifetime Value</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-green-600">{customer.totalOrders ?? 0}</p>

          <p className="text-xs text-gray-500 mt-1">Total Orders</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-purple-600">{loyalty?.currentPoints ?? 0}</p>
          <p className="text-xs text-gray-500 mt-1">Loyalty Points</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-orange-600">{conversations.length}</p>
          <p className="text-xs text-gray-500 mt-1">Conversations</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex gap-0">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
                activeTab === tab
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'Overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Info Panel */}
          <div className="lg:col-span-2 card">
            <h2 className="font-semibold text-gray-900 mb-4">Customer Information</h2>
            {editing ? (
              <form id="edit-customer-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input {...register('fullName', { required: true })} className="input-field" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input {...register('phone')} className="input-field" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input {...register('email')} type="email" className="input-field" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                  <select {...register('gender')} className="input-field">
                    <option value="UNKNOWN">Unknown</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                  <input {...register('dateOfBirth')} type="date" className="input-field" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Stage</label>
                  <select {...register('stage')} className="input-field">
                    <option value="LEAD">Lead</option>
                    <option value="PROSPECT">Prospect</option>
                    <option value="ACTIVE">Active</option>
                    <option value="VIP">VIP</option>
                    <option value="CHURNED">Churned</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Source</label>
                  <select {...register('source')} className="input-field">
                    <option value="">Select source</option>
                    <option value="FACEBOOK">Facebook</option>
                    <option value="ZALO">Zalo</option>
                    <option value="WEBSITE">Website</option>
                    <option value="WALK_IN">Walk-in</option>
                    <option value="REFERRAL">Referral</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                  <input {...register('address')} className="input-field" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                  <textarea {...register('notes')} className="input-field" rows={3} />
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <InfoRow icon={<Phone className="w-4 h-4" />} label="Phone" value={customer.phone || '—'} />
                <InfoRow icon={<Mail className="w-4 h-4" />} label="Email" value={customer.email || '—'} />
                <InfoRow
                  icon={<Calendar className="w-4 h-4" />}
                  label="Date of Birth"
                  value={customer.dateOfBirth || customer.birthday ? formatDate((customer.dateOfBirth || customer.birthday)!) : '—'}
                />
                <InfoRow
                  icon={<MapPin className="w-4 h-4" />}
                  label="Address"
                  value={customer.address || '—'}
                />
                <InfoRow
                  icon={<Activity className="w-4 h-4" />}
                  label="Source"
                  value={customer.source || '—'}
                />
                <InfoRow
                  icon={<Activity className="w-4 h-4" />}
                  label="Gender"
                  value={customer.gender || '—'}
                />
                {customer.notes && (
                  <div className="pt-2 border-t border-gray-100">
                    <p className="text-xs text-gray-500 mb-1">Notes</p>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{customer.notes}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Tags & Side Info */}
          <div className="space-y-4">
            <div className="card">
              <div className="flex items-center gap-2 mb-3">
                <Tag className="w-4 h-4 text-gray-500" />
                <h3 className="font-medium text-gray-900">Tags</h3>
              </div>
              {customer.tags?.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {customer.tags.map((tag, i) => (
                    <span key={i} className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-full">
                      {tag}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-400">No tags</p>
              )}
            </div>

            <div className="card">
              <h3 className="font-medium text-gray-900 mb-3">Membership</h3>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Rank</span>
                  <Badge variant={rankInfo.variant}>{rankInfo.label}</Badge>
                </div>
                {loyalty && (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Points</span>
                      <span className="text-sm font-medium">{formatNumber(loyalty.currentPoints)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Total Earned</span>
                      <span className="text-sm font-medium">{formatNumber(loyalty.totalPointsEarned ?? loyalty.totalEarnedPoints ?? 0)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Total Spent</span>
                      <span className="text-sm font-medium">{formatNumber(loyalty.totalPointsSpent ?? loyalty.totalRedeemedPoints ?? 0)}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'Conversations' && (
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Conversation History</h2>
          {loadingExtra ? (
            <div className="flex justify-center py-8"><LoadingSpinner /></div>
          ) : conversations.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">No conversations found</p>
          ) : (
            <div className="space-y-2">
              {conversations.map((conv) => (
                <div
                  key={conv.id}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
                  onClick={() => navigate('/conversations')}
                >
                  <ChannelIcon type={conv.channel?.type as ChannelType} size="md" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {conv.lastMessageContent || 'No messages'}
                    </p>
                    <p className="text-xs text-gray-400">{formatRelativeTime(conv.lastMessageAt || conv.createdAt)}</p>
                  </div>
                  <StatusBadge status={conv.status as ConversationStatus} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'Tickets' && (
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Support Tickets</h2>
          {loadingExtra ? (
            <div className="flex justify-center py-8"><LoadingSpinner /></div>
          ) : tickets.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">No tickets found</p>
          ) : (
            <div className="space-y-2">
              {tickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
                  onClick={() => navigate(`/tickets/${ticket.id}`)}
                >
                  <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Ticket className="w-4 h-4 text-orange-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{ticket.title}</p>
                    <p className="text-xs text-gray-400">#{ticket.ticketNumber} · {formatRelativeTime(ticket.createdAt)}</p>
                  </div>
                  <StatusBadge status={ticket.status as TicketStatus} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'Loyalty' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card">
            <div className="flex items-center gap-2 mb-4">
              <Gift className="w-5 h-5 text-purple-600" />
              <h2 className="font-semibold text-gray-900">Loyalty Summary</h2>
            </div>
            {loyalty ? (
              <div className="space-y-4">
                <div className="bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl p-4 text-white">
                  <p className="text-sm opacity-80">Available Points</p>
                  <p className="text-3xl font-bold">{formatNumber(loyalty.currentPoints)}</p>
                  <p className="text-sm opacity-80 mt-1">Tier: {loyalty.currentTier?.name || 'Standard'}</p>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Total Earned</span>
                    <span className="font-medium">{formatNumber(loyalty.totalPointsEarned)} pts</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Total Redeemed</span>
                    <span className="font-medium">{formatNumber(loyalty.totalPointsSpent)} pts</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-400 text-center py-8">Not enrolled in loyalty program</p>
            )}
          </div>
          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-4">Recent Transactions</h2>
            <p className="text-sm text-gray-400 text-center py-8">No recent transactions</p>
          </div>
        </div>
      )}

      {activeTab === 'Activity' && (
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Activity Timeline</h2>
          <div className="space-y-4">
            <ActivityItem
              icon={<MessageSquare className="w-4 h-4 text-blue-600" />}
              bgColor="bg-blue-100"
              title="Customer created"
              time={formatRelativeTime(customer.createdAt)}
            />
            {conversations.slice(0, 5).map((conv) => (
              <ActivityItem
                key={conv.id}
                icon={<MessageSquare className="w-4 h-4 text-green-600" />}
                bgColor="bg-green-100"
                title={`Conversation via ${conv.channel?.type || 'channel'}`}
                time={formatRelativeTime(conv.createdAt)}
              />
            ))}
            {tickets.slice(0, 3).map((ticket) => (
              <ActivityItem
                key={ticket.id}
                icon={<Ticket className="w-4 h-4 text-orange-600" />}
                bgColor="bg-orange-100"
                title={`Ticket: ${ticket.title}`}
                time={formatRelativeTime(ticket.createdAt)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-gray-400 flex-shrink-0">{icon}</span>
      <span className="text-sm text-gray-500 w-28 flex-shrink-0">{label}</span>
      <span className="text-sm text-gray-900">{value}</span>
    </div>
  );
}

function ActivityItem({ icon, bgColor, title, time }: {
  icon: React.ReactNode; bgColor: string; title: string; time: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className={cn('w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0', bgColor)}>
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-sm text-gray-900">{title}</p>
        <p className="text-xs text-gray-400">{time}</p>
      </div>
    </div>
  );
}
