import { useEffect, useState } from 'react';
import {
  Plus, Megaphone, Mail, MessageSquare, Send,
  Play, Pause, Eye, BarChart2, Users, Calendar,
} from 'lucide-react';
import { campaignApi, segmentApi } from '../../services/api';
import { Campaign, Segment } from '../../types';
import Badge from '../../components/common/Badge';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatDateTime, formatRelativeTime, formatNumber } from '../../utils/format';
import { cn } from '../../utils/cn';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

const TYPE_TABS = ['All', 'EMAIL', 'SMS', 'ZALO', 'PUSH'] as const;
type TypeFilter = typeof TYPE_TABS[number];

const TYPE_ICONS: Record<string, React.ReactNode> = {
  EMAIL: <Mail className="w-4 h-4" />,
  SMS: <MessageSquare className="w-4 h-4" />,
  ZALO: <Send className="w-4 h-4" />,
  PUSH: <Megaphone className="w-4 h-4" />,
};

const STATUS_COLORS: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'gray'> = {
  DRAFT: 'gray',
  SCHEDULED: 'info',
  RUNNING: 'success',
  PAUSED: 'warning',
  COMPLETED: 'default',
  CANCELLED: 'danger',
};

export default function Campaigns() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('All');
  const [showCreate, setShowCreate] = useState(false);
  const [activeTab, setActiveTab] = useState<'Campaigns' | 'Segments'>('Campaigns');

  const load = async () => {
    setLoading(true);
    try {
      const [campRes, segRes] = await Promise.all([
        campaignApi.getAll(0, 50).catch(() => ({ data: { data: { content: [] } } })),
        segmentApi.getAll(0, 50).catch(() => ({ data: { data: { content: [] } } })),
      ]);
      setCampaigns(campRes.data.data?.content || []);
      setSegments(segRes.data.data?.content || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleLaunch = async (id: string) => {
    try {
      await campaignApi.launch(id);
      toast.success('Campaign launched');
      load();
    } catch {
      toast.error('Failed to launch campaign');
    }
  };

  const filtered = campaigns.filter((c) =>
    typeFilter === 'All' || c.type === typeFilter
  );

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Campaigns</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage marketing campaigns & audience segments</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Campaign
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total', value: campaigns.length, color: 'text-gray-900' },
          { label: 'Running', value: campaigns.filter((c) => c.status === 'RUNNING').length, color: 'text-green-600' },
          { label: 'Scheduled', value: campaigns.filter((c) => c.status === 'SCHEDULED').length, color: 'text-blue-600' },
          { label: 'Completed', value: campaigns.filter((c) => c.status === 'COMPLETED').length, color: 'text-gray-500' },
        ].map((stat) => (
          <div key={stat.label} className="card text-center">
            <p className={cn('text-2xl font-bold', stat.color)}>{stat.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Main Tab Nav */}
      <div className="flex gap-0 border-b border-gray-200">
        {(['Campaigns', 'Segments'] as const).map((tab) => (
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

      {activeTab === 'Campaigns' && (
        <>
          {/* Type Filter */}
          <div className="flex gap-1">
            {TYPE_TABS.map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                  typeFilter === t
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-500 hover:bg-gray-100'
                )}
              >
                {t !== 'All' && TYPE_ICONS[t]}
                {t}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<Megaphone className="w-8 h-8 text-gray-400" />}
              title="No campaigns found"
              description="Create your first campaign to engage customers"
              action={
                <button onClick={() => setShowCreate(true)} className="btn-primary">
                  New Campaign
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map((campaign) => (
                <CampaignCard key={campaign.id} campaign={campaign} onLaunch={handleLaunch} onRefresh={load} />
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === 'Segments' && (
        <SegmentsList segments={segments} loading={loading} onRefresh={load} />
      )}

      <CreateCampaignModal
        open={showCreate}
        segments={segments}
        onClose={() => setShowCreate(false)}
        onCreated={() => { setShowCreate(false); load(); }}
      />
    </div>
  );
}

function CampaignCard({ campaign, onLaunch, onRefresh }: {
  campaign: Campaign; onLaunch: (id: string) => void; onRefresh: () => void;
}) {
  const statusVariant = STATUS_COLORS[campaign.status] || 'gray';

  return (
    <div className="card hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-purple-100 rounded-lg flex items-center justify-center text-purple-600">
            {TYPE_ICONS[campaign.type] || <Megaphone className="w-4 h-4" />}
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">{campaign.name}</p>
            <p className="text-xs text-gray-400">{campaign.type}</p>
          </div>
        </div>
        <Badge variant={statusVariant}>{campaign.status}</Badge>
      </div>

      {campaign.description && (
        <p className="text-xs text-gray-500 mb-3 line-clamp-2">{campaign.description}</p>
      )}

      <div className="grid grid-cols-3 gap-2 mb-3 text-center">
        <div className="bg-gray-50 rounded-lg p-2">
          <p className="text-sm font-bold text-gray-900">{formatNumber(campaign.sentCount ?? 0)}</p>
          <p className="text-[10px] text-gray-400">Sent</p>
        </div>
        <div className="bg-gray-50 rounded-lg p-2">
          <p className="text-sm font-bold text-blue-600">{formatNumber(campaign.openCount ?? 0)}</p>
          <p className="text-[10px] text-gray-400">Opened</p>
        </div>
        <div className="bg-gray-50 rounded-lg p-2">
          <p className="text-sm font-bold text-green-600">{formatNumber(campaign.clickCount ?? 0)}</p>
          <p className="text-[10px] text-gray-400">Clicked</p>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-gray-400 mb-3">
        <div className="flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5" />
          {campaign.scheduledAt ? formatDateTime(campaign.scheduledAt) : 'Not scheduled'}
        </div>
        {campaign.targetSegment && (
          <div className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {campaign.targetSegment.name}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
        <span className="text-xs text-gray-400">{formatRelativeTime(campaign.createdAt)}</span>
        <div className="flex gap-1">
          {campaign.status === 'DRAFT' && (
            <button
              onClick={() => onLaunch(campaign.id)}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700 transition-colors"
            >
              <Play className="w-3 h-3" /> Launch
            </button>
          )}
          <button className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <BarChart2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function SegmentsList({ segments, loading, onRefresh }: {
  segments: Segment[]; loading: boolean; onRefresh: () => void;
}) {
  const [showCreate, setShowCreate] = useState(false);

  return (
    <>
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500">{segments.length} segments</p>
        <button onClick={() => setShowCreate(true)} className="btn-secondary flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Segment
        </button>
      </div>
      {loading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : segments.length === 0 ? (
        <EmptyState
          icon={<Users className="w-8 h-8 text-gray-400" />}
          title="No segments yet"
          description="Create segments to target specific customer groups"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {segments.map((seg) => (
            <div key={seg.id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-2">
                <div className="w-9 h-9 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
                  <Users className="w-4 h-4" />
                </div>
                <span className="text-xs text-gray-400">{formatRelativeTime(seg.createdAt)}</span>
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{seg.name}</h3>
              {seg.description && (
                <p className="text-xs text-gray-500 mb-3 line-clamp-2">{seg.description}</p>
              )}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 text-sm font-medium text-blue-600">
                  <Users className="w-3.5 h-3.5" />
                  {formatNumber(seg.customerCount ?? 0)} customers
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <CreateSegmentModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={() => { setShowCreate(false); onRefresh(); }}
      />
    </>
  );
}

function CreateCampaignModal({ open, segments, onClose, onCreated }: {
  open: boolean; segments: Segment[]; onClose: () => void; onCreated: () => void;
}) {
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const onSubmit = async (data: Record<string, unknown>) => {
    try {
      await campaignApi.create(data);
      toast.success('Campaign created');
      reset();
      onCreated();
    } catch {
      toast.error('Failed to create campaign');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create Campaign"
      size="lg"
      footer={
        <>
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button form="create-campaign-form" type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Creating...' : 'Create Campaign'}
          </button>
        </>
      }
    >
      <form id="create-campaign-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Campaign Name *</label>
          <input {...register('name', { required: true })} className="input-field" placeholder="e.g. Summer Sale 2025" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
            <select {...register('type', { required: true })} className="input-field">
              <option value="EMAIL">Email</option>
              <option value="SMS">SMS</option>
              <option value="ZALO">Zalo</option>
              <option value="PUSH">Push Notification</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Target Segment</label>
            <select {...register('segmentId')} className="input-field">
              <option value="">All Customers</option>
              {segments.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Subject / Title *</label>
          <input {...register('subject', { required: true })} className="input-field" placeholder="Campaign subject or notification title" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Content *</label>
          <textarea {...register('content', { required: true })} className="input-field" rows={4} placeholder="Campaign message content..." />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Schedule Date (optional)</label>
          <input {...register('scheduledAt')} type="datetime-local" className="input-field" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea {...register('description')} className="input-field" rows={2} placeholder="Internal notes about this campaign..." />
        </div>
      </form>
    </Modal>
  );
}

function CreateSegmentModal({ open, onClose, onCreated }: {
  open: boolean; onClose: () => void; onCreated: () => void;
}) {
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const onSubmit = async (data: Record<string, unknown>) => {
    try {
      await segmentApi.create(data);
      toast.success('Segment created');
      reset();
      onCreated();
    } catch {
      toast.error('Failed to create segment');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create Segment"
      footer={
        <>
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button form="create-segment-form" type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Creating...' : 'Create Segment'}
          </button>
        </>
      }
    >
      <form id="create-segment-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Segment Name *</label>
          <input {...register('name', { required: true })} className="input-field" placeholder="e.g. VIP Customers" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea {...register('description')} className="input-field" rows={2} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Filter Criteria (JSON)</label>
          <textarea
            {...register('criteria')}
            className="input-field font-mono text-xs"
            rows={4}
            placeholder='{"stage": "VIP", "minLifetimeValue": 1000000}'
          />
          <p className="text-xs text-gray-400 mt-1">Optional: define filter criteria as JSON</p>
        </div>
      </form>
    </Modal>
  );
}
