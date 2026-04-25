import { useEffect, useState } from 'react';
import { Gift, Star, Tag, ArrowUpRight, ArrowDownLeft, Plus, Users } from 'lucide-react';
import { loyaltyApi } from '../../services/api';
import { LoyaltyProgram, MembershipTier, Voucher } from '../../types';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatCurrency, formatDateTime, formatRelativeTime, formatNumber } from '../../utils/format';
import { cn } from '../../utils/cn';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

const TABS = ['Programs', 'Vouchers', 'Transactions'] as const;
type Tab = typeof TABS[number];

export default function Loyalty() {
  const [activeTab, setActiveTab] = useState<Tab>('Programs');
  const [programs, setPrograms] = useState<LoyaltyProgram[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateProgram, setShowCreateProgram] = useState(false);
  const [showCreateVoucher, setShowCreateVoucher] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [progRes, vouchRes] = await Promise.all([
        loyaltyApi.getPrograms().catch(() => ({ data: { data: { content: [] } } })),
        loyaltyApi.getVouchers(0, 50).catch(() => ({ data: { data: { content: [] } } })),
      ]);
      setPrograms(progRes.data.data?.content || progRes.data.data || []);
      setVouchers(vouchRes.data.data?.content || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Loyalty Programs</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage customer loyalty, tiers, and vouchers</p>
        </div>
        <div className="flex gap-2">
          {activeTab === 'Programs' && (
            <button onClick={() => setShowCreateProgram(true)} className="btn-primary flex items-center gap-2">
              <Plus className="w-4 h-4" /> New Program
            </button>
          )}
          {activeTab === 'Vouchers' && (
            <button onClick={() => setShowCreateVoucher(true)} className="btn-primary flex items-center gap-2">
              <Plus className="w-4 h-4" /> New Voucher
            </button>
          )}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <SummaryCard
          icon={<Gift className="w-5 h-5 text-purple-600" />}
          bg="bg-purple-100"
          label="Active Programs"
          value={programs.filter((p) => p.active).length}
        />
        <SummaryCard
          icon={<Tag className="w-5 h-5 text-green-600" />}
          bg="bg-green-100"
          label="Active Vouchers"
          value={vouchers.filter((v) => v.active && !v.isUsed).length}
        />
        <SummaryCard
          icon={<Users className="w-5 h-5 text-blue-600" />}
          bg="bg-blue-100"
          label="Enrolled Members"
          value={programs.reduce((acc, p) => acc + (p.memberCount ?? 0), 0)}
        />
        <SummaryCard
          icon={<Star className="w-5 h-5 text-yellow-600" />}
          bg="bg-yellow-100"
          label="Points Issued"
          value={formatNumber(programs.reduce((acc, p) => acc + (p.totalPointsIssued ?? 0), 0))}
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-0 border-b border-gray-200">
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

      {loading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : (
        <>
          {activeTab === 'Programs' && (
            <ProgramsTab programs={programs} onRefresh={load} />
          )}
          {activeTab === 'Vouchers' && (
            <VouchersTab vouchers={vouchers} />
          )}
          {activeTab === 'Transactions' && (
            <TransactionsTab />
          )}
        </>
      )}

      <CreateProgramModal
        open={showCreateProgram}
        onClose={() => setShowCreateProgram(false)}
        onCreated={() => { setShowCreateProgram(false); load(); }}
      />
      <CreateVoucherModal
        open={showCreateVoucher}
        programs={programs}
        onClose={() => setShowCreateVoucher(false)}
        onCreated={() => { setShowCreateVoucher(false); load(); }}
      />
    </div>
  );
}

function SummaryCard({ icon, bg, label, value }: {
  icon: React.ReactNode; bg: string; label: string; value: number | string;
}) {
  return (
    <div className="card flex items-center gap-3">
      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', bg)}>
        {icon}
      </div>
      <div>
        <p className="text-xl font-bold text-gray-900">{value}</p>
        <p className="text-xs text-gray-500">{label}</p>
      </div>
    </div>
  );
}

function ProgramsTab({ programs, onRefresh }: { programs: LoyaltyProgram[]; onRefresh: () => void }) {
  if (programs.length === 0) {
    return (
      <EmptyState
        icon={<Gift className="w-8 h-8 text-gray-400" />}
        title="No loyalty programs"
        description="Create a loyalty program to start rewarding customers"
      />
    );
  }

  return (
    <div className="space-y-4">
      {programs.map((program) => (
        <ProgramCard key={program.id} program={program} />
      ))}
    </div>
  );
}

function ProgramCard({ program }: { program: LoyaltyProgram }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="card">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl flex items-center justify-center">
            <Gift className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{program.name}</h3>
            <p className="text-xs text-gray-500">{program.description}</p>
          </div>
        </div>
        <Badge variant={program.active ? 'success' : 'gray'}>
          {program.active ? 'Active' : 'Inactive'}
        </Badge>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-3">
        <div className="bg-gray-50 rounded-lg p-2 text-center">
          <p className="text-lg font-bold text-gray-900">{formatNumber(program.memberCount ?? 0)}</p>
          <p className="text-[10px] text-gray-400">Members</p>
        </div>
        <div className="bg-gray-50 rounded-lg p-2 text-center">
          <p className="text-lg font-bold text-purple-600">{program.pointsPerCurrency ?? 1}x</p>
          <p className="text-[10px] text-gray-400">Points/VND</p>
        </div>
        <div className="bg-gray-50 rounded-lg p-2 text-center">
          <p className="text-lg font-bold text-green-600">{formatNumber(program.totalPointsIssued ?? 0)}</p>
          <p className="text-[10px] text-gray-400">Points Issued</p>
        </div>
      </div>

      <button
        onClick={() => setExpanded(!expanded)}
        className="text-xs text-blue-600 hover:underline"
      >
        {expanded ? 'Hide tiers' : `Show ${program.tiers?.length ?? 0} tiers`}
      </button>

      {expanded && program.tiers && program.tiers.length > 0 && (
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {program.tiers.map((tier) => (
            <TierCard key={tier.id} tier={tier} />
          ))}
        </div>
      )}
    </div>
  );
}

function TierCard({ tier }: { tier: MembershipTier }) {
  const tierColors: Record<string, string> = {
    BRONZE: 'from-amber-400 to-amber-600',
    SILVER: 'from-gray-400 to-gray-500',
    GOLD: 'from-yellow-400 to-yellow-600',
    PLATINUM: 'from-blue-400 to-blue-600',
    DIAMOND: 'from-purple-400 to-purple-600',
  };
  const gradient = tierColors[tier.name?.toUpperCase()] || 'from-gray-400 to-gray-500';

  return (
    <div className={cn('rounded-lg p-3 text-white bg-gradient-to-br', gradient)}>
      <p className="font-semibold text-sm">{tier.name}</p>
      <p className="text-xs opacity-80 mt-0.5">Min: {formatNumber(tier.minPoints)} pts</p>
      <p className="text-xs opacity-80">Multiplier: {tier.pointsMultiplier}x</p>
    </div>
  );
}

function VouchersTab({ vouchers }: { vouchers: Voucher[] }) {
  const [filter, setFilter] = useState<'all' | 'active' | 'used'>('all');

  const filtered = vouchers.filter((v) => {
    if (filter === 'active') return v.active && !v.isUsed;
    if (filter === 'used') return v.isUsed;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex gap-1">
        {(['all', 'active', 'used'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize',
              filter === f ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:bg-gray-100'
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Tag className="w-8 h-8 text-gray-400" />}
          title="No vouchers found"
          description="Create vouchers to offer discounts to customers"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((voucher) => (
            <VoucherCard key={voucher.id} voucher={voucher} />
          ))}
        </div>
      )}
    </div>
  );
}

function VoucherCard({ voucher }: { voucher: Voucher }) {
  const isExpired = voucher.expiresAt && new Date(voucher.expiresAt) < new Date();

  return (
    <div className={cn(
      'rounded-xl border-2 border-dashed p-4 relative overflow-hidden',
      voucher.isUsed || isExpired ? 'border-gray-200 bg-gray-50' : 'border-purple-200 bg-purple-50'
    )}>
      {(voucher.isUsed || isExpired) && (
        <div className="absolute top-2 right-2">
          <Badge variant="gray">{voucher.isUsed ? 'Used' : 'Expired'}</Badge>
        </div>
      )}
      <div className="flex items-center gap-2 mb-2">
        <Tag className={cn('w-4 h-4', voucher.isUsed || isExpired ? 'text-gray-400' : 'text-purple-600')} />
        <span className="font-mono text-sm font-bold text-gray-900">{voucher.code}</span>
      </div>
      <p className="text-lg font-bold text-purple-700 mb-1">
        {voucher.discountType === 'PERCENTAGE'
          ? `${voucher.discountValue}% OFF`
          : formatCurrency(voucher.discountValue)}
      </p>
      {voucher.minOrderValue && (
        <p className="text-xs text-gray-500">Min. order: {formatCurrency(voucher.minOrderValue)}</p>
      )}
      {voucher.expiresAt && (
        <p className="text-xs text-gray-400 mt-2">Expires: {formatDateTime(voucher.expiresAt)}</p>
      )}
      {voucher.customer && (
        <p className="text-xs text-gray-500 mt-1">For: {voucher.customer.fullName}</p>
      )}
    </div>
  );
}

function TransactionsTab() {
  return (
    <div className="card">
      <h2 className="font-semibold text-gray-900 mb-4">Recent Point Transactions</h2>
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
            <div className={cn(
              'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
              i % 2 === 0 ? 'bg-green-100' : 'bg-red-100'
            )}>
              {i % 2 === 0
                ? <ArrowUpRight className="w-4 h-4 text-green-600" />
                : <ArrowDownLeft className="w-4 h-4 text-red-600" />}
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">
                {i % 2 === 0 ? 'Points Earned' : 'Points Redeemed'}
              </p>
              <p className="text-xs text-gray-400">Customer #{1000 + i}</p>
            </div>
            <div className="text-right">
              <p className={cn('text-sm font-bold', i % 2 === 0 ? 'text-green-600' : 'text-red-600')}>
                {i % 2 === 0 ? '+' : '-'}{formatNumber((i + 1) * 50)} pts
              </p>
              <p className="text-xs text-gray-400">Just now</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CreateProgramModal({ open, onClose, onCreated }: {
  open: boolean; onClose: () => void; onCreated: () => void;
}) {
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<Record<string, unknown>>({
    defaultValues: { pointsPerCurrency: 1, active: true },
  });

  const onSubmit = async (data: Record<string, unknown>) => {
    try {
      await loyaltyApi.createProgram(data);
      toast.success('Program created');
      reset();
      onCreated();
    } catch {
      toast.error('Failed to create program');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create Loyalty Program"
      footer={
        <>
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button form="create-program-form" type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Creating...' : 'Create Program'}
          </button>
        </>
      }
    >
      <form id="create-program-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Program Name *</label>
          <input {...register('name', { required: true })} className="input-field" placeholder="e.g. Star Rewards" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea {...register('description')} className="input-field" rows={2} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Points per 1 VND</label>
            <input {...register('pointsPerCurrency', { valueAsNumber: true })} type="number" step="0.1" min="0" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Currency per Point</label>
            <input {...register('currencyPerPoint', { valueAsNumber: true })} type="number" step="1" min="0" className="input-field" placeholder="e.g. 100" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input {...register('active')} type="checkbox" id="active" className="w-4 h-4" />
          <label htmlFor="active" className="text-sm text-gray-700">Active immediately</label>
        </div>
      </form>
    </Modal>
  );
}

function CreateVoucherModal({ open, programs, onClose, onCreated }: {
  open: boolean; programs: LoyaltyProgram[]; onClose: () => void; onCreated: () => void;
}) {
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<Record<string, unknown>>({
    defaultValues: { discountType: 'PERCENTAGE', discountValue: 10 },
  });

  const onSubmit = async (data: Record<string, unknown>) => {
    try {
      await loyaltyApi.createVoucher(data);
      toast.success('Voucher created');
      reset();
      onCreated();
    } catch {
      toast.error('Failed to create voucher');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create Voucher"
      footer={
        <>
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button form="create-voucher-form" type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Creating...' : 'Create Voucher'}
          </button>
        </>
      }
    >
      <form id="create-voucher-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Voucher Code *</label>
          <input {...register('code', { required: true })} className="input-field font-mono" placeholder="SUMMER25" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Discount Type</label>
            <select {...register('discountType')} className="input-field">
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FIXED">Fixed Amount (VND)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Discount Value *</label>
            <input {...register('discountValue', { required: true, valueAsNumber: true })} type="number" min="0" className="input-field" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Min. Order Value</label>
          <input {...register('minOrderValue', { valueAsNumber: true })} type="number" min="0" className="input-field" placeholder="0" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Date</label>
          <input {...register('expiresAt')} type="datetime-local" className="input-field" />
        </div>
        {programs.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Link to Program</label>
            <select {...register('loyaltyProgramId')} className="input-field">
              <option value="">None</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        )}
      </form>
    </Modal>
  );
}
