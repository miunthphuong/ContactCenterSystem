import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus, Megaphone, Mail, MessageSquare, Send,
  Play, Pause, XCircle, Users, Calendar, Pencil, Filter,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { campaignApi, segmentApi } from '../../services/api';
import { Campaign, Segment } from '../../types';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import SearchInput from '../../components/common/SearchInput';
import Modal from '../../components/common/Modal';
import { formatDateTime, formatRelativeTime, formatNumber } from '../../utils/format';
import { cn } from '../../utils/cn';
import { matchesIgnoringDiacritics } from '../../utils/stringNormalization';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

const TYPE_FILTER_OPTIONS = ['All', 'EMAIL', 'SMS', 'ZALO_ZNS', 'PUSH_NOTIFICATION'] as const;
type TypeFilter = typeof TYPE_FILTER_OPTIONS[number];
const STATUS_FILTER_OPTIONS = ['All', 'DRAFT', 'SCHEDULED', 'RUNNING', 'PAUSED', 'COMPLETED', 'CANCELLED'] as const;
type StatusFilter = typeof STATUS_FILTER_OPTIONS[number];

const TYPE_ICONS: Record<string, React.ReactNode> = {
  EMAIL: <Mail className="w-4 h-4" />,
  SMS: <MessageSquare className="w-4 h-4" />,
  ZALO_ZNS: <Send className="w-4 h-4" />,
  PUSH_NOTIFICATION: <Megaphone className="w-4 h-4" />,
};

const STATUS_COLORS: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'gray'> = {
  DRAFT: 'gray',
  SCHEDULED: 'info',
  RUNNING: 'success',
  ACTIVE: 'success',
  PAUSED: 'warning',
  COMPLETED: 'default',
  CANCELLED: 'danger',
};

const SUGGESTION_DRAFT_KEY = 'campaignSuggestionDraft';
const CAMPAIGN_PAGE_SIZE = 12;
const SEGMENT_PAGE_SIZE = 12;

const toDateTimeLocalValue = (value?: string) => {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const tzOffsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - tzOffsetMs).toISOString().slice(0, 16);
};

type CreateCampaignFormValues = {
  name: string;
  type: 'EMAIL' | 'SMS' | 'ZALO_ZNS' | 'PUSH_NOTIFICATION';
  segmentId: string;
  subject: string;
  content: string;
  scheduledAt: string;
  description: string;
};

export default function Campaigns() {
  const location = useLocation();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState(true);
  const [loadingSegments, setLoadingSegments] = useState(true);
  const [loadingMoreCampaigns, setLoadingMoreCampaigns] = useState(false);
  const [loadingMoreSegments, setLoadingMoreSegments] = useState(false);
  const [campaignPage, setCampaignPage] = useState(0);
  const [segmentPage, setSegmentPage] = useState(0);
  const [hasMoreCampaigns, setHasMoreCampaigns] = useState(true);
  const [hasMoreSegments, setHasMoreSegments] = useState(true);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [segmentFilter, setSegmentFilter] = useState<string>('All');
  const [keywordFilter, setKeywordFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [datePreset, setDatePreset] = useState<'today' | 'week' | 'month' | ''>('');
  const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [activeTab, setActiveTab] = useState<'Campaigns' | 'Segments'>('Campaigns');
  const [prefillCampaign, setPrefillCampaign] = useState<Partial<CreateCampaignFormValues> | null>(null);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [viewingCampaign, setViewingCampaign] = useState<Campaign | null>(null);
  const campaignLoadMoreRef = useRef<HTMLDivElement | null>(null);
  const segmentLoadMoreRef = useRef<HTMLDivElement | null>(null);

  const loadSegmentPage = useCallback(async (page: number, append: boolean) => {
    if (append) {
      setLoadingMoreSegments(true);
    } else {
      setLoadingSegments(true);
    }

    try {
      const segRes = await segmentApi.getAll(page, SEGMENT_PAGE_SIZE);
      const paged = segRes.data.data;
      const nextItems = paged?.content || [];

      setSegments((prev) => (append ? [...prev, ...nextItems] : nextItems));
      setSegmentPage(paged?.page ?? page);
      setHasMoreSegments(!(paged?.last ?? nextItems.length < SEGMENT_PAGE_SIZE));
    } catch {
      if (!append) {
        setSegments([]);
      }
      toast.error(append ? 'Failed to load more segments' : 'Failed to load segments');
    } finally {
      if (append) {
        setLoadingMoreSegments(false);
      } else {
        setLoadingSegments(false);
      }
    }
  }, []);

  const reloadSegments = useCallback(async () => {
    setSegmentPage(0);
    setHasMoreSegments(true);
    await loadSegmentPage(0, false);
  }, [loadSegmentPage]);

  const loadCampaignPage = useCallback(async (page: number, append: boolean) => {
    if (append) {
      setLoadingMoreCampaigns(true);
    } else {
      setLoadingCampaigns(true);
    }

    try {
      const campRes = await campaignApi.getAll(page, CAMPAIGN_PAGE_SIZE);
      const paged = campRes.data.data;
      const nextItems = paged?.content || [];

      setCampaigns((prev) => (append ? [...prev, ...nextItems] : nextItems));
      setCampaignPage(paged?.page ?? page);
      setHasMoreCampaigns(!(paged?.last ?? nextItems.length < CAMPAIGN_PAGE_SIZE));
    } catch {
      if (!append) {
        setCampaigns([]);
      }
      toast.error(append ? 'Failed to load more campaigns' : 'Failed to load campaigns');
    } finally {
      if (append) {
        setLoadingMoreCampaigns(false);
      } else {
        setLoadingCampaigns(false);
      }
    }
  }, []);

  const reloadCampaigns = useCallback(async () => {
    setCampaignPage(0);
    setHasMoreCampaigns(true);
    await loadCampaignPage(0, false);
  }, [loadCampaignPage]);

  useEffect(() => {
    void Promise.all([reloadCampaigns(), reloadSegments()]);
  }, [reloadCampaigns, reloadSegments]);

  useEffect(() => {
    if (activeTab !== 'Campaigns' || !hasMoreCampaigns || loadingCampaigns || loadingMoreCampaigns) {
      return;
    }

    const sentinel = campaignLoadMoreRef.current;
    if (!sentinel) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loadingMoreCampaigns && hasMoreCampaigns) {
          void loadCampaignPage(campaignPage + 1, true);
        }
      },
      { root: null, rootMargin: '200px 0px', threshold: 0.1 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [activeTab, campaignPage, hasMoreCampaigns, loadCampaignPage, loadingCampaigns, loadingMoreCampaigns]);

  useEffect(() => {
    if (activeTab !== 'Segments' || !hasMoreSegments || loadingSegments || loadingMoreSegments) {
      return;
    }

    const sentinel = segmentLoadMoreRef.current;
    if (!sentinel) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loadingMoreSegments && hasMoreSegments) {
          void loadSegmentPage(segmentPage + 1, true);
        }
      },
      { root: null, rootMargin: '200px 0px', threshold: 0.1 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [activeTab, hasMoreSegments, loadSegmentPage, loadingMoreSegments, loadingSegments, segmentPage]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('fromAI') !== '1') {
      return;
    }
    const raw = localStorage.getItem(SUGGESTION_DRAFT_KEY);
    if (!raw) {
      return;
    }
    try {
      const suggestion = JSON.parse(raw) as {
        name?: string;
        objective?: string;
        channel?: string;
        target?: string;
      };
      setPrefillCampaign({
        name: suggestion.name || '',
        type: 'EMAIL',
        subject: suggestion.name || 'Campaign from AI suggestion',
        content: suggestion.objective || '',
        description: [suggestion.channel ? `Channel: ${suggestion.channel}` : '', suggestion.target ? `Target: ${suggestion.target}` : '']
          .filter(Boolean)
          .join(' | '),
      });
      setShowCreate(true);
      setActiveTab('Campaigns');
    } finally {
      localStorage.removeItem(SUGGESTION_DRAFT_KEY);
    }
  }, [location.search]);

  const handleLaunch = async (id: string) => {
    try {
      await campaignApi.launch(id);
      toast.success('Campaign launched');
      await reloadCampaigns();
    } catch {
      toast.error('Failed to launch campaign');
    }
  };

  const handlePause = async (id: string) => {
    try {
      await campaignApi.pause(id);
      toast.success('Campaign paused');
      await reloadCampaigns();
    } catch {
      toast.error('Failed to pause campaign');
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await campaignApi.cancel(id);
      toast.success('Campaign cancelled');
      await reloadCampaigns();
    } catch {
      toast.error('Failed to cancel campaign');
    }
  };

  const handleEdit = (campaign: Campaign) => {
    if (campaign.status !== 'SCHEDULED' && campaign.status !== 'DRAFT') {
      toast.error('Only draft or scheduled campaigns can be edited');
      return;
    }

    setEditingCampaign(campaign);
    setPrefillCampaign({
      name: campaign.name,
      type: campaign.type as CreateCampaignFormValues['type'],
      segmentId: campaign.segmentId || '',
      subject: campaign.subject || '',
      content: campaign.content || '',
      scheduledAt: toDateTimeLocalValue(campaign.scheduledAt),
      description: campaign.description || '',
    });
    setShowCreate(true);
  };

  const handleView = (campaign: Campaign) => {
    setViewingCampaign(campaign);
  };

  const segmentNameById = useMemo(() => {
    return new Map(segments.map((segment) => [segment.id, segment.name]));
  }, [segments]);

  const filtered = useMemo(() => {
    return campaigns.filter((campaign) => {
      const matchType = typeFilter === 'All' || campaign.type === typeFilter;
      const matchStatus = statusFilter === 'All' || campaign.status === statusFilter;
      const matchSegment = segmentFilter === 'All' || (campaign.segmentId || '__ALL__') === segmentFilter;

      const createdAt = campaign.createdAt ? new Date(campaign.createdAt) : null;
      const matchDate = (() => {
        if (!dateFrom && !dateTo) {
          return true;
        }
        if (!createdAt || Number.isNaN(createdAt.getTime())) {
          return false;
        }
        if (dateFrom && createdAt < new Date(`${dateFrom}T00:00:00`)) {
          return false;
        }
        if (dateTo && createdAt > new Date(`${dateTo}T23:59:59`)) {
          return false;
        }
        return true;
      })();

      if (!keywordFilter.trim()) {
        return matchType && matchStatus && matchSegment && matchDate;
      }

      const matchKeyword = (
        matchesIgnoringDiacritics(campaign.name, keywordFilter) ||
        matchesIgnoringDiacritics(campaign.subject, keywordFilter) ||
        matchesIgnoringDiacritics(campaign.content, keywordFilter) ||
        matchesIgnoringDiacritics(campaign.description, keywordFilter)
      );

      return matchType && matchStatus && matchSegment && matchDate && matchKeyword;
    });
  }, [campaigns, dateFrom, dateTo, keywordFilter, segmentFilter, statusFilter, typeFilter]);

  const activeFilterCount = [
    typeFilter !== 'All',
    statusFilter !== 'All',
    segmentFilter !== 'All',
    keywordFilter.trim() !== '',
    dateFrom !== '',
    dateTo !== '',
  ].filter(Boolean).length;

  const activeFilterLabels = useMemo(() => {
    const labels: string[] = [];
    if (typeFilter !== 'All') labels.push(`Type: ${typeFilter}`);
    if (statusFilter !== 'All') labels.push(`Status: ${statusFilter}`);
    if (segmentFilter !== 'All') {
      const segmentName = segmentFilter === '__ALL__'
        ? 'All customers'
        : (segments.find((segment) => segment.id === segmentFilter)?.name || segmentFilter);
      labels.push(`Segment: ${segmentName}`);
    }
    if (keywordFilter.trim()) labels.push(`Keyword: ${keywordFilter.trim()}`);
    if (dateFrom || dateTo) labels.push(`Date: ${dateFrom || '...'} -> ${dateTo || '...'}`);
    return labels;
  }, [dateFrom, dateTo, keywordFilter, segmentFilter, segments, statusFilter, typeFilter]);

  const applyDatePreset = (preset: 'today' | 'week' | 'month' | '') => {
    setDatePreset(preset);
    if (!preset) {
      setDateFrom('');
      setDateTo('');
      return;
    }

    const now = new Date();
    const today = now.toISOString().split('T')[0];
    if (preset === 'today') {
      setDateFrom(today);
      setDateTo(today);
      return;
    }
    if (preset === 'week') {
      const d = new Date(now);
      d.setDate(d.getDate() - 7);
      setDateFrom(d.toISOString().split('T')[0]);
      setDateTo(today);
      return;
    }
    const d = new Date(now);
    d.setMonth(d.getMonth() - 1);
    setDateFrom(d.toISOString().split('T')[0]);
    setDateTo(today);
  };

  const clearAllFilters = () => {
    setTypeFilter('All');
    setStatusFilter('All');
    setSegmentFilter('All');
    setKeywordFilter('');
    setDateFrom('');
    setDateTo('');
    setDatePreset('');
  };

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Campaigns</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage marketing campaigns & audience segments</p>
        </div>
        <button
          onClick={() => {
            setPrefillCampaign(null);
            setEditingCampaign(null);
            setShowCreate(true);
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> New Campaign
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total', value: campaigns.length, color: 'text-gray-900' },
          { label: 'Running', value: campaigns.filter((c) => c.status === 'RUNNING' || c.status === 'ACTIVE').length, color: 'text-green-600' },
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
          {/* Filters Row */}
          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-3 space-y-3">
            <div className="flex items-center gap-3 flex-wrap">
              <SearchInput
                placeholder="Search campaigns..."
                value={keywordFilter}
                onChange={setKeywordFilter}
                className="w-full max-w-xs"
              />
              <button
                onClick={() => setShowAdvancedFilter((prev) => !prev)}
                className={cn(
                  'btn-secondary flex items-center gap-2 relative border-gray-300',
                  showAdvancedFilter && 'ring-2 ring-blue-300 bg-blue-50 text-blue-700 border-blue-200'
                )}
              >
                <Filter className="w-4 h-4" /> Filters
                {activeFilterCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>
              {activeFilterCount > 0 && (
                <button onClick={clearAllFilters} className="btn-secondary">Clear all</button>
              )}
            </div>

            {activeFilterLabels.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {activeFilterLabels.map((label) => (
                  <span
                    key={label}
                    className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200"
                  >
                    {label}
                  </span>
                ))}
              </div>
            )}
          </div>

          {showAdvancedFilter && (
            <div className="bg-gradient-to-b from-white to-gray-50 border border-gray-200 rounded-2xl p-4 space-y-4">
              <div className="flex flex-wrap gap-4">
                <div className="flex flex-col min-w-[140px]">
                  <label className="text-xs font-semibold text-gray-600 block mb-1">Type</label>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
                  >
                    {TYPE_FILTER_OPTIONS.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col min-w-[140px]">
                  <label className="text-xs font-semibold text-gray-600 block mb-1">Status</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
                  >
                    {STATUS_FILTER_OPTIONS.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col min-w-[180px] max-w-[260px]">
                  <label className="text-xs font-semibold text-gray-600 block mb-1">Segment</label>
                  <select
                    value={segmentFilter}
                    onChange={(e) => setSegmentFilter(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
                  >
                    <option value="All">All segments</option>
                    <option value="__ALL__">All customers (no segment)</option>
                    {segments.map((segment) => (
                      <option key={segment.id} value={segment.id}>{segment.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-3">
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-600 block mb-1">Quick range</label>
                    <div className="flex gap-1">
                      {(['today', 'week', 'month'] as const).map((preset) => (
                        <button
                          key={preset}
                          onClick={() => applyDatePreset(datePreset === preset ? '' : preset)}
                          className={cn(
                            'px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
                            datePreset === preset
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white text-gray-600 border-gray-200 hover:border-blue-400'
                          )}
                        >
                          {preset === 'today' ? 'Today' : preset === 'week' ? 'This week' : 'This month'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600 block mb-1">From</label>
                    <input
                      type="date"
                      value={dateFrom}
                      max={dateTo || undefined}
                      onChange={(e) => {
                        setDateFrom(e.target.value);
                        setDatePreset('');
                      }}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600 block mb-1">To</label>
                    <input
                      type="date"
                      value={dateTo}
                      min={dateFrom || undefined}
                      onChange={(e) => {
                        setDateTo(e.target.value);
                        setDatePreset('');
                      }}
                      className="input-field"
                    />
                  </div>
                  <div className="flex flex-col justify-end">
                    <button onClick={clearAllFilters} className="btn-secondary">Clear all</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {loadingCampaigns && campaigns.length === 0 ? (
            <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
          ) : filtered.length === 0 && !hasMoreCampaigns ? (
            <EmptyState
              icon={<Megaphone className="w-8 h-8 text-gray-400" />}
              title="No campaigns found"
              description="Create your first campaign to engage customers"
              action={
                <button onClick={() => { setPrefillCampaign(null); setEditingCampaign(null); setShowCreate(true); }} className="btn-primary">
                  New Campaign
                </button>
              }
            />
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filtered.map((campaign) => (
                  <CampaignCard
                    key={campaign.id}
                    campaign={campaign}
                    segmentName={campaign.segmentId ? segmentNameById.get(campaign.segmentId) : campaign.targetSegment?.name}
                    onLaunch={handleLaunch}
                    onPause={handlePause}
                    onCancel={handleCancel}
                    onEdit={handleEdit}
                    onView={handleView}
                  />
                ))}
              </div>

              {filtered.length === 0 && hasMoreCampaigns && (
                <div className="text-center text-sm text-gray-500 py-2">Loading more campaigns for this filter...</div>
              )}

              <div ref={campaignLoadMoreRef} className="flex items-center justify-center py-2 min-h-8">
                {loadingMoreCampaigns && <LoadingSpinner size="sm" />}
              </div>

              {!hasMoreCampaigns && filtered.length > 0 && (
                <p className="text-center text-xs text-gray-400">You have reached the end of the list</p>
              )}
            </div>
          )}
        </>
      )}

      {activeTab === 'Segments' && (
        <SegmentsList
          segments={segments}
          loading={loadingSegments}
          loadingMore={loadingMoreSegments}
          hasMore={hasMoreSegments}
          loadMoreRef={segmentLoadMoreRef}
          onRefresh={reloadSegments}
        />
      )}

      <CreateCampaignModal
        open={showCreate}
        segments={segments}
        onClose={() => {
          setShowCreate(false);
          setPrefillCampaign(null);
          setEditingCampaign(null);
        }}
        initialValues={prefillCampaign}
        editingCampaign={editingCampaign}
        onSaved={async (updatedCampaign, mode) => {
          setShowCreate(false);
          setPrefillCampaign(null);
          setEditingCampaign(null);
          if (mode === 'edit' && updatedCampaign) {
            setCampaigns((prev) => prev.map((campaign) => (
              campaign.id === updatedCampaign.id ? { ...campaign, ...updatedCampaign } : campaign
            )));
            return;
          }
          await reloadCampaigns();
        }}
      />

      <CampaignViewModal
        open={Boolean(viewingCampaign)}
        campaign={viewingCampaign}
        segmentName={viewingCampaign?.segmentId ? segmentNameById.get(viewingCampaign.segmentId) : viewingCampaign?.targetSegment?.name}
        onClose={() => setViewingCampaign(null)}
      />
    </div>
  );
}

function CampaignCard({ campaign, segmentName, onLaunch, onPause, onCancel, onEdit, onView }: {
  campaign: Campaign;
  segmentName?: string;
  onLaunch: (id: string) => void;
  onPause: (id: string) => void;
  onCancel: (id: string) => void;
  onEdit: (campaign: Campaign) => void;
  onView: (campaign: Campaign) => void;
}) {
  const statusVariant = STATUS_COLORS[campaign.status] || 'gray';
  const canLaunch = campaign.status === 'DRAFT' || campaign.status === 'SCHEDULED' || campaign.status === 'PAUSED';
  const canPause = campaign.status === 'RUNNING' || campaign.status === 'ACTIVE';
  const canCancel = campaign.status !== 'COMPLETED' && campaign.status !== 'CANCELLED';
  const canEdit = campaign.status === 'SCHEDULED' || campaign.status === 'DRAFT';

  return (
    <div className="card hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-purple-100 rounded-lg flex items-center justify-center text-purple-600">
            {TYPE_ICONS[campaign.type] || <Megaphone className="w-4 h-4" />}
          </div>
          <div>
            <button
              type="button"
              onClick={() => onView(campaign)}
              className="text-sm font-semibold text-gray-900 hover:text-blue-600 text-left transition-colors"
              title="View campaign details"
            >
              {campaign.name}
            </button>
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
          <p className="text-sm font-bold text-blue-600">{formatNumber(campaign.readCount ?? campaign.openCount ?? 0)}</p>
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
        {segmentName && (
          <div className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {segmentName}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
        <span className="text-xs text-gray-400">{formatRelativeTime(campaign.createdAt)}</span>
        <div className="flex gap-1">
          {canEdit && (
            <button
              onClick={() => onEdit(campaign)}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-600 text-white text-xs rounded-lg hover:bg-slate-700 transition-colors"
            >
              <Pencil className="w-3 h-3" /> Edit
            </button>
          )}
          {canLaunch && (
            <button
              onClick={() => onLaunch(campaign.id)}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700 transition-colors"
            >
              <Play className="w-3 h-3" /> Launch
            </button>
          )}
          {canPause && (
            <button
              onClick={() => onPause(campaign.id)}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-amber-500 text-white text-xs rounded-lg hover:bg-amber-600 transition-colors"
            >
              <Pause className="w-3 h-3" /> Pause
            </button>
          )}
          {canCancel && (
            <button
              onClick={() => onCancel(campaign.id)}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-rose-500 text-white text-xs rounded-lg hover:bg-rose-600 transition-colors"
            >
              <XCircle className="w-3 h-3" /> Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function CampaignViewModal({ open, campaign, segmentName, onClose }: {
  open: boolean;
  campaign: Campaign | null;
  segmentName?: string;
  onClose: () => void;
}) {
  if (!campaign) {
    return null;
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Campaign Details"
      size="lg"
      footer={<button onClick={onClose} className="btn-primary">Close</button>}
    >
      <div className="space-y-4 text-sm">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-gray-500">Name</p>
            <p className="font-medium text-gray-900">{campaign.name}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Status</p>
            <p className="font-medium text-gray-900">{campaign.status}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Type</p>
            <p className="font-medium text-gray-900">{campaign.type}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Segment</p>
            <p className="font-medium text-gray-900">{segmentName || 'All customers'}</p>
          </div>
          <div className="col-span-2">
            <p className="text-xs text-gray-500">Subject</p>
            <p className="font-medium text-gray-900">{campaign.subject || '-'}</p>
          </div>
          <div className="col-span-2">
            <p className="text-xs text-gray-500">Description</p>
            <p className="font-medium text-gray-900 whitespace-pre-wrap">{campaign.description || '-'}</p>
          </div>
          <div className="col-span-2">
            <p className="text-xs text-gray-500">Content</p>
            <p className="font-medium text-gray-900 whitespace-pre-wrap">{campaign.content || '-'}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 pt-2 border-t border-gray-100">
          <div>
            <p className="text-xs text-gray-500">Scheduled</p>
            <p className="font-medium text-gray-900">{campaign.scheduledAt ? formatDateTime(campaign.scheduledAt) : '-'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Sent</p>
            <p className="font-medium text-gray-900">{formatNumber(campaign.sentCount ?? 0)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Opened</p>
            <p className="font-medium text-gray-900">{formatNumber(campaign.readCount ?? campaign.openCount ?? 0)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Clicked</p>
            <p className="font-medium text-gray-900">{formatNumber(campaign.clickCount ?? 0)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Created At</p>
            <p className="font-medium text-gray-900">{formatDateTime(campaign.createdAt)}</p>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function SegmentsList({ segments, loading, loadingMore, hasMore, loadMoreRef, onRefresh }: {
  segments: Segment[];
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  loadMoreRef: React.RefObject<HTMLDivElement>;
  onRefresh: () => Promise<void>;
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
        <div className="space-y-4">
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

          <div ref={loadMoreRef} className="flex items-center justify-center py-2 min-h-8">
            {loadingMore && <LoadingSpinner size="sm" />}
          </div>

          {!hasMore && segments.length > 0 && (
            <p className="text-center text-xs text-gray-400">You have reached the end of the list</p>
          )}
        </div>
      )}

      <CreateSegmentModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={async () => {
          setShowCreate(false);
          await onRefresh();
        }}
      />
    </>
  );
}

function CreateCampaignModal({ open, segments, initialValues, editingCampaign, onClose, onSaved }: {
  open: boolean;
  segments: Segment[];
  initialValues?: Partial<CreateCampaignFormValues> | null;
  editingCampaign?: Campaign | null;
  onClose: () => void;
  onSaved: (campaign: Campaign | null, mode: 'create' | 'edit') => void | Promise<void>;
}) {
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<CreateCampaignFormValues>({
    defaultValues: {
      name: '',
      type: 'EMAIL',
      segmentId: '',
      subject: '',
      content: '',
      scheduledAt: '',
      description: '',
    },
  });

  useEffect(() => {
    if (!open) {
      return;
    }
    reset({
      name: initialValues?.name || '',
      type: initialValues?.type || 'EMAIL',
      segmentId: initialValues?.segmentId || '',
      subject: initialValues?.subject || '',
      content: initialValues?.content || '',
      scheduledAt: initialValues?.scheduledAt || '',
      description: initialValues?.description || '',
    });
  }, [open, initialValues, reset]);

  const onSubmit = async (data: CreateCampaignFormValues) => {
    const payload: Record<string, unknown> = {
      name: data.name,
      type: data.type,
      subject: data.subject,
      content: data.content,
    };
    if (data.segmentId) {
      payload.segmentId = data.segmentId;
    }
    if (data.scheduledAt) {
      payload.scheduledAt = data.scheduledAt;
    }
    if (data.description) {
      payload.description = data.description;
    }

    try {
      if (editingCampaign) {
        const res = await campaignApi.update(editingCampaign.id, payload);
        const updatedCampaign = (res.data?.data || null) as Campaign | null;
        toast.success('Campaign updated');
        await onSaved(updatedCampaign, 'edit');
      } else {
        await campaignApi.create(payload);
        toast.success('Campaign created');
        await onSaved(null, 'create');
      }
      reset();
    } catch {
      toast.error(editingCampaign ? 'Failed to update campaign' : 'Failed to create campaign');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingCampaign ? 'Edit Campaign' : 'Create Campaign'}
      size="lg"
      footer={
        <>
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button form="create-campaign-form" type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? (editingCampaign ? 'Saving...' : 'Creating...') : (editingCampaign ? 'Save Changes' : 'Create Campaign')}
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
                <option value="ZALO_ZNS">Zalo ZNS</option>
                <option value="PUSH_NOTIFICATION">Push Notification</option>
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
