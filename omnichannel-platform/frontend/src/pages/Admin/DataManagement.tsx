import React, { useState, useEffect, useCallback } from 'react';
import {
  Trash2, DatabaseZap, RefreshCw, Play, ChevronDown, ChevronUp,
  AlertTriangle, CheckCircle2, Clock, RotateCcw, Info, Users,
  MessageSquare, Ticket, Megaphone, BookOpen, Gift, BarChart3,
  Globe, ShieldAlert, Package, Wifi, Settings2,
  Tag, Pencil, X, MessageCircle,
} from 'lucide-react';
import api from '../../services/api';
import { cn } from '../../utils/cn';
import LoadingSpinner from '../../components/common/LoadingSpinner';

// ─── Types ───────────────────────────────────────────────────────────────────

interface DomainCount {
  key: string;
  label: string;
  count: number;
  dependsOn: string[];
  description: string;
  dangerous: boolean;
}

interface DataPreview {
  domains: DomainCount[];
  totalRecords: number;
}

interface DomainSnapshot {
  domain: string;
  label: string;
  count: number;
}

interface BackupRecord {
  id: string;
  createdAt: string;
  deletedAt: string | null;
  revertedAt: string | null;
  createdByEmail: string;
  description: string | null;
  status: 'ACTIVE' | 'REVERTED';
  flag: string | null;
  comment: string | null;
  revertCount: number;
  domains: DomainSnapshot[];
  totalDeleted: number;
}

// ─── Backup flag config ───────────────────────────────────────────────────────

const BACKUP_FLAGS = [
  { value: 'STABLE',       label: 'Stable',       color: 'bg-green-100 text-green-700 border-green-300'  },
  { value: 'DEMO',         label: 'Demo',         color: 'bg-blue-100 text-blue-700 border-blue-300'    },
  { value: 'TESTING',      label: 'Testing',      color: 'bg-yellow-100 text-yellow-700 border-yellow-300' },
  { value: 'EXPERIMENTAL', label: 'Experimental', color: 'bg-purple-100 text-purple-700 border-purple-300' },
] as const;

function flagStyle(flag: string | null) {
  return BACKUP_FLAGS.find(f => f.value === flag) ?? null;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const DOMAIN_ICONS: Record<string, React.ReactNode> = {
  users:         <Users className="w-4 h-4" />,
  customers:     <Users className="w-4 h-4" />,
  conversations: <MessageSquare className="w-4 h-4" />,
  messages:      <MessageSquare className="w-4 h-4" />,
  tickets:       <Ticket className="w-4 h-4" />,
  campaigns:     <Megaphone className="w-4 h-4" />,
  knowledge:     <BookOpen className="w-4 h-4" />,
  loyalty:       <Gift className="w-4 h-4" />,
  surveys:       <BarChart3 className="w-4 h-4" />,
  channels:      <Wifi className="w-4 h-4" />,
};

const BUSINESS_DOMAINS = [
  { value: 'ecommerce',  label: 'E-Commerce / Retail',    icon: '🛍️', desc: 'Online store, product orders, delivery support' },
  { value: 'banking',    label: 'Banking & Finance',       icon: '🏦', desc: 'Accounts, loans, cards, transactions' },
  { value: 'healthcare', label: 'Healthcare / Hospital',   icon: '🏥', desc: 'Appointments, prescriptions, insurance claims' },
  { value: 'hospitality',label: 'Hotel & Hospitality',     icon: '🏨', desc: 'Reservations, room service, guest experience' },
  { value: 'technology', label: 'Technology / SaaS',       icon: '💻', desc: 'API integrations, subscriptions, tech support' },
  { value: 'education',  label: 'Education & Training',    icon: '🎓', desc: 'Enrollment, courses, exams, scholarships' },
  { value: 'cnc',        label: 'CNC / Precision Mfg.',   icon: '⚙️', desc: 'Machining orders, tooling, quality control' },
  { value: 'logistics',  label: 'Logistics & Shipping',    icon: '🚚', desc: 'Freight tracking, customs, delivery coordination' },
  { value: 'realestate', label: 'Real Estate & Property',  icon: '🏠', desc: 'Listings, viewings, lease & property management' },
  { value: 'fnb',        label: 'Food & Beverage',         icon: '🍽️', desc: 'Reservations, orders, menu inquiries, complaints' },
  { value: 'automotive', label: 'Automotive / Garage',     icon: '🔧', desc: 'Service bookings, repairs, parts, warranty' },
  { value: 'insurance',  label: 'Insurance & Risk',        icon: '🛡️', desc: 'Claims, policy renewals, coverage inquiries' },
  { value: 'pharma',     label: 'Pharmaceutical / Pharmacy',icon: '💊', desc: 'Drug consultation, prescriptions, OTC products' },
  { value: 'restaurant', label: 'Restaurant & Dining',       icon: '🍜', desc: 'Table reservations, menu, food quality feedback' },
  { value: 'spa',        label: 'Spa & Wellness',            icon: '💆', desc: 'Appointments, treatments, wellness packages' },
  { value: 'nail',       label: 'Nail Salon & Beauty',       icon: '💅', desc: 'Nail art, bookings, service quality' },
  { value: 'airbnb',     label: 'Short-term Rental / Airbnb',icon: '🏡', desc: 'Check-in, amenities, guest issues' },
  { value: 'fashion',    label: 'Fashion & Apparel',         icon: '👗', desc: 'Style advice, sizing, returns & exchanges' },
];

const SEEDABLE_DOMAINS = [
  { key: 'users',         label: 'Staff / Agents',      icon: 'users' },
  { key: 'customers',     label: 'Customers',           icon: 'customers' },
  { key: 'conversations', label: 'Conversations',       icon: 'conversations' },
  { key: 'tickets',       label: 'Tickets',             icon: 'tickets' },
  { key: 'campaigns',     label: 'Campaigns',           icon: 'campaigns' },
  { key: 'knowledge',     label: 'Knowledge Base',      icon: 'knowledge' },
  { key: 'loyalty',       label: 'Loyalty & Vouchers',  icon: 'loyalty' },
  { key: 'surveys',       label: 'Surveys',             icon: 'surveys' },
];

interface SliderConfig {
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit: string;
  marks: number[];
  countKey: string;
}

const DOMAIN_COUNT_CONFIG: Record<string, SliderConfig> = {
  users:         { label: 'Staff / Agents to create', min: 1, max: 2000,  step: 10, defaultValue: 3,  unit: 'agents',        marks: [1, 500, 1000, 1500, 2000],       countKey: 'userCount'         },
  customers:     { label: 'Number of customers',       min: 1, max: 10000, step: 50, defaultValue: 15, unit: 'customers',     marks: [1, 2500, 5000, 7500, 10000],     countKey: 'customerCount'     },
  conversations: { label: 'Number of conversations',   min: 1, max: 20000, step: 50, defaultValue: 12, unit: 'conversations', marks: [1, 5000, 10000, 15000, 20000],   countKey: 'conversationCount' },
  tickets:       { label: 'Number of tickets',         min: 1, max: 5000,  step: 25, defaultValue: 5,  unit: 'tickets',       marks: [1, 1000, 2500, 4000, 5000],      countKey: 'ticketCount'       },
  campaigns:     { label: 'Number of campaigns',       min: 1, max: 2000,  step: 10, defaultValue: 3,  unit: 'campaigns',     marks: [1, 500, 1000, 1500, 2000],       countKey: 'campaignCount'     },
  knowledge:     { label: 'Knowledge articles',        min: 1, max: 2000,  step: 10, defaultValue: 5,  unit: 'articles',      marks: [1, 500, 1000, 1500, 2000],       countKey: 'knowledgeCount'    },
  loyalty:       { label: 'Vouchers to create',        min: 1, max: 5000,  step: 25, defaultValue: 5,  unit: 'vouchers',      marks: [1, 1000, 2500, 4000, 5000],      countKey: 'loyaltyCount'      },
  surveys:       { label: 'Number of surveys',         min: 1, max: 5000,  step: 25, defaultValue: 5,  unit: 'surveys',       marks: [1, 1000, 2500, 4000, 5000],      countKey: 'surveyCount'       },
};

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function DataManagement() {
  const [tab, setTab] = useState<'reset' | 'seed'>('reset');

  return (
    <div className="space-y-6 p-6 bg-gray-50 min-h-screen">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <DatabaseZap className="w-7 h-7 text-blue-600" />
          Data Management
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage system data: delete, backup, revert, and generate test data by business domain.
        </p>
      </div>

      <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-300 rounded-lg">
        <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-amber-800">
          <strong>SYSTEM ADMIN only.</strong> All delete operations are logged in the backup history.
          The account <code className="bg-amber-100 px-1 rounded">admin@omnichannel.com</code> is always preserved.
        </div>
      </div>

      <div className="flex gap-1 bg-white border border-gray-200 rounded-lg p-1 w-fit">
        <button
          onClick={() => setTab('reset')}
          className={cn(
            'px-4 py-2 rounded-md text-sm font-medium transition-colors',
            tab === 'reset' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'
          )}
        >
          <span className="flex items-center gap-2">
            <Trash2 className="w-4 h-4" /> Reset & Backup
          </span>
        </button>
        <button
          onClick={() => setTab('seed')}
          className={cn(
            'px-4 py-2 rounded-md text-sm font-medium transition-colors',
            tab === 'seed' ? 'bg-green-600 text-white' : 'text-gray-600 hover:bg-gray-100'
          )}
        >
          <span className="flex items-center gap-2">
            <Play className="w-4 h-4" /> Seed Test Data
          </span>
        </button>
      </div>

      {tab === 'reset' ? <ResetTab /> : <SeedTab />}
    </div>
  );
}

// ─── Reset Tab ───────────────────────────────────────────────────────────────

function ResetTab() {
  const [preview, setPreview] = useState<DataPreview | null>(null);
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [description, setDescription] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [reverting, setReverting] = useState<string | null>(null);
  const [deletingBackup, setDeletingBackup] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [editingBackup, setEditingBackup] = useState<string | null>(null);
  const [editFlag, setEditFlag] = useState<string>('');
  const [editComment, setEditComment] = useState<string>('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [expandedBackup, setExpandedBackup] = useState<string | null>(null);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [pvRes, bkRes] = await Promise.all([
        api.get('/admin/data/preview'),
        api.get('/admin/data/backups'),
      ]);
      setPreview(pvRes.data.data);
      setBackups(bkRes.data.data);
    } catch {
      showToast('error', 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const selectWithDeps = (key: string, checked: boolean) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (checked) {
        next.add(key);
        const domain = preview?.domains.find(d => d.key === key);
        domain?.dependsOn.forEach(dep => next.add(dep));
      } else {
        next.delete(key);
      }
      return next;
    });
  };

  const handleReset = async () => {
    if (confirmText !== 'DELETE DATA') return;
    setResetting(true);
    try {
      await api.post('/admin/data/reset', {
        domains: Array.from(selected),
        description: description || null,
      });
      showToast('success', `Deleted ${selected.size} domain(s). Backup record created.`);
      setSelected(new Set());
      setConfirmText('');
      setDescription('');
      setShowConfirm(false);
      await fetchData();
    } catch (e: any) {
      showToast('error', e.response?.data?.message || 'Failed to delete data');
    } finally {
      setResetting(false);
    }
  };

  const handleRevert = async (backupId: string) => {
    setReverting(backupId);
    try {
      await api.post(`/admin/data/backups/${backupId}/revert?businessDomain=ecommerce`);
      showToast('success', 'Reverted successfully. Default data has been restored.');
      await fetchData();
    } catch (e: any) {
      showToast('error', e.response?.data?.message || 'Failed to revert');
    } finally {
      setReverting(null);
    }
  };

  const handleDeleteBackup = async (backupId: string) => {
    setDeletingBackup(backupId);
    try {
      await api.delete(`/admin/data/backups/${backupId}`);
      showToast('success', 'Backup deleted.');
      setConfirmDelete(null);
      await fetchData();
    } catch (e: any) {
      showToast('error', e.response?.data?.message || 'Failed to delete backup');
    } finally {
      setDeletingBackup(null);
    }
  };

  const openEdit = (b: BackupRecord) => {
    setEditingBackup(b.id);
    setEditFlag(b.flag ?? '');
    setEditComment(b.comment ?? '');
  };

  const handleSaveEdit = async (backupId: string) => {
    setSavingEdit(true);
    try {
      await api.patch(`/admin/data/backups/${backupId}`, {
        flag: editFlag || null,
        comment: editComment || null,
      });
      showToast('success', 'Backup updated.');
      setEditingBackup(null);
      await fetchData();
    } catch (e: any) {
      showToast('error', e.response?.data?.message || 'Failed to update backup');
    } finally {
      setSavingEdit(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner /></div>;

  const selectedDomains = preview?.domains.filter(d => selected.has(d.key)) ?? [];
  const totalToDelete = selectedDomains.reduce((s, d) => s + d.count, 0);
  const hasDangerous = selectedDomains.some(d => d.dangerous);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      <div className="xl:col-span-2 space-y-4">
        <div className="bg-white rounded-lg shadow border border-gray-200">
          <div className="p-4 border-b flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Current Data</h2>
            <button onClick={fetchData} className="p-1.5 hover:bg-gray-100 rounded-lg">
              <RefreshCw className="w-4 h-4 text-gray-500" />
            </button>
          </div>
          <div className="divide-y divide-gray-100">
            {preview?.domains.map(domain => (
              <label
                key={domain.key}
                className={cn(
                  'flex items-center gap-4 p-4 cursor-pointer hover:bg-gray-50 transition-colors',
                  selected.has(domain.key) && 'bg-red-50'
                )}
              >
                <input
                  type="checkbox"
                  checked={selected.has(domain.key)}
                  onChange={e => selectWithDeps(domain.key, e.target.checked)}
                  className="w-4 h-4 text-red-600 rounded border-gray-300"
                />
                <div className={cn('p-2 rounded-lg', selected.has(domain.key) ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-500')}>
                  {DOMAIN_ICONS[domain.key] ?? <Package className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 text-sm">{domain.label}</span>
                    {domain.dangerous && (
                      <span className="px-1.5 py-0.5 bg-red-100 text-red-700 text-xs rounded font-medium">Cascade</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5 truncate">{domain.description}</p>
                  {domain.dependsOn.length > 0 && selected.has(domain.key) && (
                    <p className="text-xs text-red-600 mt-0.5">⚠ Will also delete: {domain.dependsOn.join(', ')}</p>
                  )}
                </div>
                <div className="text-right flex-shrink-0">
                  <span className={cn('text-lg font-bold', domain.count > 0 ? (selected.has(domain.key) ? 'text-red-600' : 'text-gray-700') : 'text-gray-300')}>
                    {domain.count.toLocaleString()}
                  </span>
                  <p className="text-xs text-gray-400">records</p>
                </div>
              </label>
            ))}
          </div>
          <div className="p-4 border-t bg-gray-50 flex items-center justify-between">
            <span className="text-sm text-gray-600">
              Total: <strong>{preview?.totalRecords.toLocaleString()}</strong> records
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setSelected(new Set(preview?.domains.map(d => d.key) ?? []))}
                className="text-xs text-blue-600 hover:text-blue-800 underline"
              >
                Select all
              </button>
              <span className="text-gray-300">|</span>
              <button
                onClick={() => setSelected(new Set())}
                className="text-xs text-gray-500 hover:text-gray-700 underline"
              >
                Clear
              </button>
            </div>
          </div>
        </div>

        {selected.size > 0 && (
          <div className={cn('rounded-lg border-2 p-5', hasDangerous ? 'border-red-300 bg-red-50' : 'border-orange-300 bg-orange-50')}>
            <div className="flex items-start gap-3 mb-4">
              <AlertTriangle className={cn('w-5 h-5 flex-shrink-0 mt-0.5', hasDangerous ? 'text-red-500' : 'text-orange-500')} />
              <div>
                <h3 className={cn('font-semibold', hasDangerous ? 'text-red-800' : 'text-orange-800')}>
                  About to delete {selected.size} domain(s) — {totalToDelete.toLocaleString()} records
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  Data will be permanently deleted. A backup record will be created automatically before deletion.
                </p>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Note (optional)</label>
                <input
                  type="text"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="e.g. Reset for demo with client ABC on Jun 15"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                />
              </div>
              {!showConfirm ? (
                <button
                  onClick={() => setShowConfirm(true)}
                  className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg text-sm transition-colors flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" /> Proceed to delete {selected.size} domain(s)
                </button>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-red-700">
                    Type <code className="bg-red-100 px-1.5 py-0.5 rounded font-mono">DELETE DATA</code> to confirm:
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={confirmText}
                      onChange={e => setConfirmText(e.target.value)}
                      placeholder="DELETE DATA"
                      className="flex-1 px-3 py-2 border-2 border-red-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-red-400"
                    />
                    <button
                      onClick={handleReset}
                      disabled={confirmText !== 'DELETE DATA' || resetting}
                      className="px-4 py-2 bg-red-600 disabled:bg-gray-300 hover:bg-red-700 text-white font-semibold rounded-lg text-sm transition-colors flex items-center gap-2"
                    >
                      {resetting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      Confirm Delete
                    </button>
                    <button
                      onClick={() => { setShowConfirm(false); setConfirmText(''); }}
                      className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right: Backup history */}
      <div className="space-y-4">
        <div className="bg-white rounded-lg shadow border border-gray-200">
          <div className="p-4 border-b">
            <h2 className="font-semibold text-gray-900">Backup History</h2>
            <p className="text-xs text-gray-500 mt-0.5">{backups.length} records</p>
          </div>
          {backups.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">
              <Clock className="w-8 h-8 mx-auto mb-2 opacity-30" />
              No backups yet
            </div>
          ) : (
            <div className="divide-y divide-gray-100 max-h-[70vh] overflow-y-auto">
              {backups.map(b => {
                const fs = flagStyle(b.flag);
                const isEditing = editingBackup === b.id;
                const isConfirmingDelete = confirmDelete === b.id;
                return (
                  <div key={b.id} className="p-4">
                    {/* Header row */}
                    <div className="flex items-center gap-2 mb-1">
                      <span className={cn('w-2 h-2 rounded-full flex-shrink-0', b.status === 'ACTIVE' ? 'bg-green-500' : 'bg-blue-400')} />
                      <span className="text-xs font-medium text-gray-700 truncate flex-1">{b.createdByEmail}</span>
                      {fs && (
                        <span className={cn('text-xs px-1.5 py-0.5 rounded border font-medium flex items-center gap-1', fs.color)}>
                          <Tag className="w-3 h-3" />{fs.label}
                        </span>
                      )}
                    </div>

                    {/* Description */}
                    {b.description && (
                      <p className="text-xs text-gray-500 italic mb-1 truncate">"{b.description}"</p>
                    )}

                    {/* Comment */}
                    {b.comment && !isEditing && (
                      <div className="flex items-start gap-1 mb-1">
                        <MessageCircle className="w-3 h-3 text-gray-400 flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-gray-600 leading-relaxed">{b.comment}</p>
                      </div>
                    )}

                    {/* Timestamps */}
                    <div className="text-xs text-gray-500 space-y-0.5">
                      <p className="flex items-center gap-1">
                        <Trash2 className="w-3 h-3" /> Deleted: {fmtTime(b.deletedAt)}
                      </p>
                      {b.revertedAt && (
                        <p className="flex items-center gap-1 text-blue-600">
                          <RotateCcw className="w-3 h-3" /> Last reverted: {fmtTime(b.revertedAt)}
                        </p>
                      )}
                    </div>

                    {/* Domain tags */}
                    <div className="flex flex-wrap gap-1 mt-2">
                      {b.domains.map(d => (
                        <span key={d.domain} className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                          {d.label} ({d.count})
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-gray-400 mt-1">Total: {b.totalDeleted.toLocaleString()} records</p>

                    {/* Inline edit: flag + comment */}
                    {isEditing && (
                      <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg space-y-2">
                        <div>
                          <label className="text-xs font-medium text-gray-700 mb-1 block">Flag</label>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              onClick={() => setEditFlag('')}
                              className={cn('text-xs px-2 py-1 rounded border transition-colors',
                                editFlag === '' ? 'bg-gray-200 border-gray-400 font-medium' : 'bg-white border-gray-200 hover:border-gray-300'
                              )}
                            >None</button>
                            {BACKUP_FLAGS.map(f => (
                              <button
                                key={f.value}
                                onClick={() => setEditFlag(f.value)}
                                className={cn('text-xs px-2 py-1 rounded border transition-colors', f.color,
                                  editFlag === f.value ? 'ring-2 ring-offset-1 ring-blue-400' : 'opacity-70 hover:opacity-100'
                                )}
                              >{f.label}</button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="text-xs font-medium text-gray-700 mb-1 block">Comment</label>
                          <textarea
                            value={editComment}
                            onChange={e => setEditComment(e.target.value)}
                            placeholder="Add a note about this backup..."
                            rows={2}
                            className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
                          />
                        </div>
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => setEditingBackup(null)}
                            className="text-xs px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded"
                          >Cancel</button>
                          <button
                            onClick={() => handleSaveEdit(b.id)}
                            disabled={savingEdit}
                            className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded flex items-center gap-1 disabled:bg-gray-300"
                          >
                            {savingEdit ? <RefreshCw className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                            Save
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Confirm delete */}
                    {isConfirmingDelete && (
                      <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-xs text-red-700 font-medium mb-2">Delete this backup record?</p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setConfirmDelete(null)}
                            className="text-xs px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded"
                          >Cancel</button>
                          <button
                            onClick={() => handleDeleteBackup(b.id)}
                            disabled={deletingBackup === b.id}
                            className="text-xs px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded flex items-center gap-1 disabled:bg-gray-300"
                          >
                            {deletingBackup === b.id ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                            Delete
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Action row */}
                    <div className="mt-3 flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => setExpandedBackup(expandedBackup === b.id ? null : b.id)}
                        className="text-xs text-gray-500 hover:text-gray-700 flex items-center gap-1"
                      >
                        {expandedBackup === b.id ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        Details
                      </button>

                      {/* Edit flag/comment */}
                      {!isEditing && (
                        <button
                          onClick={() => isEditing ? setEditingBackup(null) : openEdit(b)}
                          className="text-xs text-gray-500 hover:text-indigo-600 flex items-center gap-1"
                        >
                          <Pencil className="w-3 h-3" />
                          {b.flag || b.comment ? 'Edit' : 'Flag & note'}
                        </button>
                      )}

                      {/* Delete */}
                      {!isConfirmingDelete && (
                        <button
                          onClick={() => { setConfirmDelete(b.id); setEditingBackup(null); }}
                          className="text-xs text-gray-400 hover:text-red-600 flex items-center gap-1"
                        >
                          <X className="w-3 h-3" />
                          Delete
                        </button>
                      )}

                      {/* Revert — always available */}
                      <button
                        onClick={() => handleRevert(b.id)}
                        disabled={reverting === b.id}
                        className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 ml-auto"
                      >
                        {reverting === b.id
                          ? <RefreshCw className="w-3 h-3 animate-spin" />
                          : <RotateCcw className="w-3 h-3" />
                        }
                        {b.status === 'REVERTED' ? `Revert (${b.revertCount})` : 'Revert'}
                      </button>
                    </div>

                    {/* Expanded details */}
                    {expandedBackup === b.id && (
                      <div className="mt-2 p-2 bg-gray-50 rounded text-xs text-gray-600 space-y-1">
                        <p><strong>ID:</strong> {b.id}</p>
                        <p><strong>Created:</strong> {fmtTime(b.createdAt)}</p>
                        <p><strong>Deleted at:</strong> {fmtTime(b.deletedAt)}</p>
                        {b.revertedAt && <p><strong>Last reverted at:</strong> {fmtTime(b.revertedAt)}</p>}
                        {b.flag && <p><strong>Flag:</strong> {flagStyle(b.flag)?.label ?? b.flag}</p>}
                        {b.comment && <p><strong>Comment:</strong> {b.comment}</p>}
                        <p><strong>Domains:</strong></p>
                        <ul className="pl-3 space-y-0.5">
                          {b.domains.map(d => <li key={d.domain}>{d.label}: {d.count} records</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className={cn(
          'fixed bottom-6 right-6 px-5 py-3 rounded-lg shadow-xl text-sm font-medium flex items-center gap-2 z-50',
          toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
        )}>
          {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          {toast.msg}
        </div>
      )}
    </div>
  );
}

// ─── Seed Tab ────────────────────────────────────────────────────────────────

const DEFAULT_COUNTS: Record<string, number> = {
  userCount:         3,
  customerCount:     15,
  conversationCount: 12,
  ticketCount:        5,
  campaignCount:      3,
  knowledgeCount:     5,
  loyaltyCount:       5,
  surveyCount:        5,
};

type PresetKey = 'small' | 'medium' | 'large';
interface QuantityPreset {
  key: PresetKey;
  label: string;
  icon: string;
  desc: string;
  defaults: Record<string, number>;
  maxes: Record<string, number>;
  marks: Record<string, number[]>;
}
const QUANTITY_PRESETS: QuantityPreset[] = [
  {
    key: 'small',
    label: 'Small',
    icon: '🌱',
    desc: 'Quick demo',
    defaults: { userCount: 3,  customerCount: 20,   conversationCount: 15,   ticketCount: 5,   campaignCount: 3,  knowledgeCount: 10,  loyaltyCount: 10,  surveyCount: 10  },
    maxes:    { userCount: 20, customerCount: 100,  conversationCount: 200,  ticketCount: 50,  campaignCount: 20, knowledgeCount: 50,  loyaltyCount: 50,  surveyCount: 50  },
    marks:    { userCount: [1,5,10,15,20], customerCount: [1,25,50,75,100], conversationCount: [1,50,100,150,200], ticketCount: [1,10,25,40,50], campaignCount: [1,5,10,15,20], knowledgeCount: [1,10,25,40,50], loyaltyCount: [1,10,25,40,50], surveyCount: [1,10,25,40,50] },
  },
  {
    key: 'medium',
    label: 'Medium',
    icon: '🌿',
    desc: 'Realistic dataset',
    defaults: { userCount: 10,  customerCount: 200,  conversationCount: 150,  ticketCount: 50,  campaignCount: 10, knowledgeCount: 50,  loyaltyCount: 80,  surveyCount: 80  },
    maxes:    { userCount: 100, customerCount: 500,  conversationCount: 1000, ticketCount: 200, campaignCount: 100,knowledgeCount: 200, loyaltyCount: 300, surveyCount: 300 },
    marks:    { userCount: [1,25,50,75,100], customerCount: [1,100,250,400,500], conversationCount: [1,250,500,750,1000], ticketCount: [1,50,100,150,200], campaignCount: [1,25,50,75,100], knowledgeCount: [1,50,100,150,200], loyaltyCount: [1,75,150,225,300], surveyCount: [1,75,150,225,300] },
  },
  {
    key: 'large',
    label: 'Large',
    icon: '🌳',
    desc: 'Full-scale load',
    defaults: { userCount: 50,   customerCount: 1000, conversationCount: 800,   ticketCount: 300, campaignCount: 50, knowledgeCount: 200, loyaltyCount: 500, surveyCount: 500 },
    maxes:    { userCount: 2000, customerCount: 10000,conversationCount: 20000, ticketCount: 5000,campaignCount: 2000,knowledgeCount: 2000,loyaltyCount: 5000,surveyCount: 5000 },
    marks:    { userCount: [1,500,1000,1500,2000], customerCount: [1,2500,5000,7500,10000], conversationCount: [1,5000,10000,15000,20000], ticketCount: [1,1000,2500,4000,5000], campaignCount: [1,500,1000,1500,2000], knowledgeCount: [1,500,1000,1500,2000], loyaltyCount: [1,1000,2500,4000,5000], surveyCount: [1,1000,2500,4000,5000] },
  },
];

function SeedTab() {
  const [selectedBiz, setSelectedBiz] = useState('ecommerce');
  const [selectedDomains, setSelectedDomains] = useState<Set<string>>(
    new Set(['customers', 'conversations', 'tickets'])
  );
  const [counts, setCounts] = useState<Record<string, number>>({ ...QUANTITY_PRESETS[0].defaults });
  const [preset, setPreset] = useState<PresetKey>('small');
  const [seeding, setSeeding] = useState(false);
  const [result, setResult] = useState<Record<string, any> | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 5000);
  };

  const toggleDomain = (key: string) => {
    setSelectedDomains(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const setCount = (key: string, val: number) =>
    setCounts(prev => ({ ...prev, [key]: val }));

  const applyPreset = (key: PresetKey) => {
    const p = QUANTITY_PRESETS.find(p => p.key === key)!;
    setPreset(key);
    setCounts(prev => ({ ...prev, ...p.defaults }));
  };

  const currentPreset = QUANTITY_PRESETS.find(p => p.key === preset)!;
  const maxFor    = (countKey: string) => currentPreset.maxes[countKey]    ?? 100;
  const marksFor  = (countKey: string) => currentPreset.marks[countKey]   ?? [1];
  const stepFor   = (countKey: string) => Math.max(1, Math.floor(maxFor(countKey) / 100));

  const handleSeed = async () => {
    setSeeding(true);
    setResult(null);
    const t0 = Date.now();
    try {
      const res = await api.post('/admin/data/seed', {
        domains: Array.from(selectedDomains),
        businessDomain: selectedBiz,
        ...counts,
      });
      const clientMs = Date.now() - t0;
      setResult({ ...res.data.data, clientDurationMs: clientMs });
      showToast('success', 'Test data generated successfully!');
    } catch (e: any) {
      showToast('error', e.response?.data?.message || 'Failed to seed data');
    } finally {
      setSeeding(false);
    }
  };

  const biz = BUSINESS_DOMAINS.find(b => b.value === selectedBiz);
  const countableDomains = SEEDABLE_DOMAINS.filter(
    d => selectedDomains.has(d.key) && DOMAIN_COUNT_CONFIG[d.key]
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      <div className="xl:col-span-2 space-y-5">

        {/* Section 1: Business Domain */}
        <div className="bg-white rounded-lg shadow border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Globe className="w-4 h-4 text-green-600" /> Select Business Domain
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {BUSINESS_DOMAINS.map(bd => (
              <button
                key={bd.value}
                onClick={() => setSelectedBiz(bd.value)}
                className={cn(
                  'flex items-start gap-3 p-3 rounded-lg border-2 text-left transition-all',
                  selectedBiz === bd.value
                    ? 'border-green-500 bg-green-50'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                )}
              >
                <span className="text-xl flex-shrink-0 mt-0.5">{bd.icon}</span>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-gray-800 leading-tight">{bd.label}</div>
                  <div className="text-xs text-gray-400 mt-0.5 leading-tight line-clamp-2">{bd.desc}</div>
                </div>
              </button>
            ))}
          </div>
          {biz && (
            <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2 text-sm text-green-800">
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>Generates realistic demo data for <strong>{biz.label}</strong>: {biz.desc}.</span>
            </div>
          )}
        </div>

        {/* Section 2: Data Types */}
        <div className="bg-white rounded-lg shadow border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <DatabaseZap className="w-4 h-4 text-green-600" /> Select Data Types to Generate
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SEEDABLE_DOMAINS.map(d => (
              <label
                key={d.key}
                className={cn(
                  'flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-all',
                  selectedDomains.has(d.key)
                    ? 'border-green-500 bg-green-50'
                    : 'border-gray-200 hover:bg-gray-50'
                )}
              >
                <input
                  type="checkbox"
                  checked={selectedDomains.has(d.key)}
                  onChange={() => toggleDomain(d.key)}
                  className="w-4 h-4 text-green-600 rounded border-gray-300"
                />
                <span className={cn(selectedDomains.has(d.key) ? 'text-green-700' : 'text-gray-500')}>
                  {DOMAIN_ICONS[d.icon] ?? <Package className="w-4 h-4" />}
                </span>
                <span className="text-xs font-medium text-gray-700">{d.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Section 3: Quantities */}
        <div className="bg-white rounded-lg shadow border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-green-600" /> Configure Quantities
          </h2>

          {/* Preset selector — 3 options only */}
          <div className="grid grid-cols-3 gap-3 mb-5">
            {QUANTITY_PRESETS.map(p => (
              <button
                key={p.key}
                onClick={() => applyPreset(p.key)}
                className={cn(
                  'flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 transition-all text-center',
                  preset === p.key
                    ? 'border-green-500 bg-green-50 shadow-sm'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                )}
              >
                <span className="text-2xl">{p.icon}</span>
                <span className={cn('text-sm font-bold', preset === p.key ? 'text-green-700' : 'text-gray-700')}>{p.label}</span>
                <span className="text-[11px] text-gray-400">{p.desc}</span>
              </button>
            ))}
          </div>

          {countableDomains.length === 0 ? (
            <div className="text-sm text-gray-400 text-center py-6 border-2 border-dashed border-gray-200 rounded-lg">
              Select data types above that support quantity configuration
              <br /><span className="text-xs">(Customers, Conversations, Tickets, Campaigns, Knowledge, Surveys)</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {countableDomains.map(d => {
                const cfg  = DOMAIN_COUNT_CONFIG[d.key];
                const max  = maxFor(cfg.countKey);
                const step = stepFor(cfg.countKey);
                const marks = marksFor(cfg.countKey);
                const val  = Math.min(counts[cfg.countKey] ?? cfg.defaultValue, max);
                return (
                  <div key={d.key}>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-sm font-medium text-gray-700">{cfg.label}</label>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={1}
                          max={max}
                          value={val}
                          onChange={e => {
                            const n = Math.max(1, Math.min(max, Number(e.target.value) || 1));
                            setCount(cfg.countKey, n);
                          }}
                          className="w-20 text-right text-sm font-bold text-green-700 border border-gray-200 rounded-md px-2 py-0.5 focus:outline-none focus:border-green-400 tabular-nums"
                        />
                        <span className="text-xs text-gray-400">{cfg.unit}</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={1} max={max} step={step}
                      value={val}
                      onChange={e => setCount(cfg.countKey, Number(e.target.value))}
                      className="w-full accent-green-600"
                    />
                    <div className="flex justify-between text-xs text-gray-400 mt-1">
                      {marks.map(m => <span key={m}>{m >= 1000 ? `${m/1000}k` : m}</span>)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Action button */}
        <button
          onClick={handleSeed}
          disabled={seeding || selectedDomains.size === 0}
          className="w-full py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          {seeding
            ? <><RefreshCw className="w-4 h-4 animate-spin" /> Generating data...</>
            : <><Play className="w-4 h-4" /> Generate test data for {biz?.label}</>
          }
        </button>
      </div>

      {/* Right: Result + Tips */}
      <div className="space-y-4">
        {result ? (
          <div className="bg-white rounded-lg shadow border border-green-200 p-5">
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              <h3 className="font-semibold text-green-800">Data generated successfully!</h3>
            </div>
            <p className="text-sm text-gray-600 mb-1">
              Domain: <strong>{BUSINESS_DOMAINS.find(b => b.value === result.businessDomain)?.label}</strong>
            </p>
            {result.durationFormatted && (
              <div className="flex items-center gap-3 mb-3 text-xs">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium">
                  ⚡ Server: {result.durationFormatted}
                </span>
                {result.clientDurationMs && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 font-medium">
                    🌐 Total: {result.clientDurationMs >= 60000
                      ? `${Math.floor(result.clientDurationMs / 60000)}m ${Math.floor((result.clientDurationMs % 60000) / 1000)}s`
                      : result.clientDurationMs >= 1000
                        ? `${(result.clientDurationMs / 1000).toFixed(1)}s`
                        : `${result.clientDurationMs}ms`}
                  </span>
                )}
                {result.completedAt && (
                  <span className="text-gray-400">{new Date(result.completedAt).toLocaleTimeString()}</span>
                )}
              </div>
            )}
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-500 border-b">
                  <th className="text-left pb-2">Data Type</th>
                  <th className="text-right pb-2">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {Object.entries(result.recordsCreated as Record<string, number>).map(([d, count]) => (
                  <tr key={d}>
                    <td className="py-1.5 text-gray-700 capitalize">{d}</td>
                    <td className="py-1.5 text-right font-semibold text-green-700">+{count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow border border-gray-200 p-8 text-center text-gray-400">
            <Globe className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Seed results will appear here</p>
          </div>
        )}

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-blue-800 mb-2 flex items-center gap-1">
            <Info className="w-4 h-4" /> Notes
          </h3>
          <ul className="text-xs text-blue-700 space-y-1.5">
            <li>• Seed data is <strong>added</strong> to existing data — nothing is deleted.</li>
            <li>• <strong>Reset first</strong> if you want to start from a clean slate.</li>
            <li>• Demo emails and phone numbers avoid real-world conflicts.</li>
            <li>• Each domain provides industry-appropriate content and names.</li>
            <li>• "Loyalty & Vouchers" scales automatically with customer count.</li>
          </ul>
        </div>
      </div>

      {toast && (
        <div className={cn(
          'fixed bottom-6 right-6 px-5 py-3 rounded-lg shadow-xl text-sm font-medium flex items-center gap-2 z-50',
          toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
        )}>
          {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          {toast.msg}
        </div>
      )}
    </div>
  );
}

// ─── Utils ───────────────────────────────────────────────────────────────────

function fmtTime(iso: string | null | undefined) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-GB', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}
