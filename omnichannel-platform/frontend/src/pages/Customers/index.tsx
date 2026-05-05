import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Download, Filter, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { fetchCustomers, searchCustomers, createCustomer } from '../../store/slices/customerSlice';
import { Customer, MemberRank, CustomerStage } from '../../types';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import StatusBadge from '../../components/common/StatusBadge';
import SearchInput from '../../components/common/SearchInput';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import { formatCurrency, formatRelativeTime } from '../../utils/format';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

const rankColors: Record<MemberRank, { variant: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'gray'; label: string }> = {
  NONE: { variant: 'gray', label: 'None' },
  BRONZE: { variant: 'warning', label: '🥉 Bronze' },
  SILVER: { variant: 'default', label: '🥈 Silver' },
  GOLD: { variant: 'warning', label: '🥇 Gold' },
  PLATINUM: { variant: 'info', label: '💎 Platinum' },
  DIAMOND: { variant: 'primary', label: '💠 Diamond' },
};

export default function Customers() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { customers, loading, totalPages, totalElements } = useAppSelector(
    (s) => s.customers
  );
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [stageFilter, setStageFilter] = useState('');
  const [rankFilter, setRankFilter] = useState('');
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query) {
      dispatch(searchCustomers({ q: query, page }));
    } else {
      dispatch(fetchCustomers({ page }));
    }
  }, [dispatch, page, query]);

  useEffect(() => {
    if (!showFilterPanel) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setShowFilterPanel(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showFilterPanel]);

  const handleSearch = (q: string) => {
    setQuery(q);
    setPage(0);
  };

  const filteredCustomers = customers.filter((customer) => {
    const matchesStage = !stageFilter || customer.stage === stageFilter;
    const matchesRank = !rankFilter || customer.memberRank === rankFilter;
    return matchesStage && matchesRank;
  });

  const hasActiveFilters = !!query.trim() || !!stageFilter || !!rankFilter;

  const clearFilters = () => {
    setQuery('');
    setStageFilter('');
    setRankFilter('');
    setPage(0);
    setShowFilterPanel(false);
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {totalElements.toLocaleString()} total customers
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" /> Export
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Customer
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex gap-3">
        <SearchInput
          placeholder="Search by name, phone, email..."
          onChange={handleSearch}
          className="flex-1 max-w-md"
        />
        <div className="relative" ref={filterRef}>
          <button
            onClick={() => setShowFilterPanel((prev) => !prev)}
            className={hasActiveFilters ? 'btn-secondary flex items-center gap-2 border-blue-200 text-blue-700' : 'btn-secondary flex items-center gap-2'}
          >
            <Filter className="w-4 h-4" /> Filter
          </button>
          {showFilterPanel && (
            <div className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-gray-200 bg-white p-4 shadow-lg z-20 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-800">Customer filters</span>
                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                  >
                    <X className="w-3 h-3" /> Clear
                  </button>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Stage</label>
                <select
                  value={stageFilter}
                  onChange={(e) => setStageFilter(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-400"
                >
                  <option value="">All stages</option>
                  <option value="NEW">New</option>
                  <option value="PROSPECT">Prospect</option>
                  <option value="LEAD">Lead</option>
                  <option value="ACTIVE">Active</option>
                  <option value="LOYAL">Loyal</option>
                  <option value="VIP">VIP</option>
                  <option value="CHURNED">Churned</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Rank</label>
                <select
                  value={rankFilter}
                  onChange={(e) => setRankFilter(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-400"
                >
                  <option value="">All ranks</option>
                  <option value="NONE">None</option>
                  <option value="BRONZE">Bronze</option>
                  <option value="SILVER">Silver</option>
                  <option value="GOLD">Gold</option>
                  <option value="PLATINUM">Platinum</option>
                  <option value="DIAMOND">Diamond</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
            Active filters
          </span>
          {query.trim() && (
            <span className="px-2 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-medium">
              Search: {query.trim()}
            </span>
          )}
          {stageFilter && (
            <span className="px-2 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-medium">
              Stage: {stageFilter}
            </span>
          )}
          {rankFilter && (
            <span className="px-2 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-medium">
              Rank: {rankFilter}
            </span>
          )}
          <span className="text-xs text-gray-400">{filteredCustomers.length} result(s)</span>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <LoadingSpinner size="lg" />
          </div>
        ) : filteredCustomers.length === 0 ? (
          <EmptyState
            icon={<span className="text-3xl">👥</span>}
            title="No customers found"
            description="Add your first customer or adjust search filters"
            action={
              <button onClick={() => setShowCreate(true)} className="btn-primary">
                Add Customer
              </button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                      Customer
                    </th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                      Contact
                    </th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                      Stage
                    </th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                      Rank
                    </th>
                    <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                      Lifetime Value
                    </th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                      Added
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredCustomers.map((customer) => (
                    <CustomerRow
                      key={customer.id}
                      customer={customer}
                      onClick={() => navigate(`/customers/${customer.id}`)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              totalPages={totalPages}
              totalElements={totalElements}
              size={20}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <CreateCustomerModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={() => {
          setShowCreate(false);
          dispatch(fetchCustomers({ page: 0 }));
        }}
      />
    </div>
  );
}

function CustomerRow({ customer, onClick }: { customer: Customer; onClick: () => void }) {
  const rankInfo = rankColors[customer.memberRank] || rankColors.NONE;
  return (
    <tr
      onClick={onClick}
      className="hover:bg-gray-50 transition-colors cursor-pointer"
    >
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <Avatar name={customer.fullName} size="md" />
          <div>
            <p className="text-sm font-medium text-gray-900">{customer.fullName}</p>
            {customer.tags?.length > 0 && (
              <div className="flex gap-1 mt-0.5">
                {customer.tags.slice(0, 2).map((tag, i) => (
                  <span key={i} className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </td>
      <td className="px-4 py-3">
        <p className="text-sm text-gray-700">{customer.phone || '—'}</p>
        <p className="text-xs text-gray-400">{customer.email || '—'}</p>
      </td>
      <td className="px-4 py-3">
        <StatusBadge status={customer.stage as CustomerStage} />
      </td>
      <td className="px-4 py-3">
        <Badge variant={rankInfo.variant}>{rankInfo.label}</Badge>
      </td>
      <td className="px-4 py-3 text-right">
        <span className="text-sm font-medium text-gray-900">
          {formatCurrency(customer.lifetimeValue)}
        </span>
      </td>
      <td className="px-4 py-3">
        <span className="text-sm text-gray-400">
          {formatRelativeTime(customer.createdAt)}
        </span>
      </td>
    </tr>
  );
}

function CreateCustomerModal({
  open, onClose, onCreated,
}: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const dispatch = useAppDispatch();
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm();

  const onSubmit = async (data: Record<string, unknown>) => {
    const phone = typeof data.phone === 'string' ? data.phone.trim() : '';
    const email = typeof data.email === 'string' ? data.email.trim() : '';

    if (phone) {
      try {
        const existingByPhone = await customerApi.getByPhone(phone);
        if (existingByPhone.data?.data?.id) {
          setError('phone', { type: 'manual', message: 'Phone number already exists' });
          toast.error('Phone number already exists');
          return;
        }
      } catch {
        // Ignore precheck errors and let create endpoint validate.
      }
    }

    if (email) {
      try {
        const searchResult = await customerApi.search(email, 0, 20);
        const duplicateEmail = (searchResult.data?.data?.content || []).find(
          (customer: Customer) => customer.email?.toLowerCase() === email.toLowerCase()
        );
        if (duplicateEmail) {
          setError('email', { type: 'manual', message: 'Email already exists' });
          toast.error('Email already exists');
          return;
        }
      } catch {
        // Ignore precheck errors and let create endpoint validate.
      }
    }

    const result = await dispatch(createCustomer(data));
    if (createCustomer.fulfilled.match(result)) {
      toast.success('Customer created successfully');
      reset();
      onCreated();
    } else {
      const backendMessage = typeof result.payload === 'string' ? result.payload : 'Failed to create customer';
      if (backendMessage.toLowerCase().includes('phone')) {
        setError('phone', { type: 'manual', message: backendMessage });
      }
      if (backendMessage.toLowerCase().includes('email')) {
        setError('email', { type: 'manual', message: backendMessage });
      }
      toast.error(backendMessage);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add New Customer"
      footer={
        <>
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button
            form="create-customer-form"
            type="submit"
            disabled={isSubmitting}
            className="btn-primary"
          >
            {isSubmitting ? 'Creating...' : 'Create Customer'}
          </button>
        </>
      }
    >
      <form
        id="create-customer-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Full Name *
            </label>
            <input
              {...register('fullName', { required: true })}
              className="input-field"
              placeholder="Nguyen Van A"
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-red-600">Full name is required</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input {...register('phone')} className="input-field" placeholder="0901234567" />
            {errors.phone && (
              <p className="mt-1 text-xs text-red-600">{String(errors.phone.message || 'Invalid phone')}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input {...register('email')} type="email" className="input-field" placeholder="email@example.com" />
            {errors.email && (
              <p className="mt-1 text-xs text-red-600">{String(errors.email.message || 'Invalid email')}</p>
            )}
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
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea {...register('notes')} className="input-field" rows={3} placeholder="Additional notes..." />
          </div>
        </div>
      </form>
    </Modal>
  );
}
