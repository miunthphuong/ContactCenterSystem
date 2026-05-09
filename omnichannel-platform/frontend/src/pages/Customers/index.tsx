import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Download, Filter, X, Users, CheckCircle2, UserX, Star } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { createCustomer, fetchCustomers, searchCustomers } from '../../store/slices/customerSlice';
import { Customer, CustomerStage, MemberRank } from '../../types';
import { customerApi } from '../../services/api';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import StatusBadge from '../../components/common/StatusBadge';
import SearchInput from '../../components/common/SearchInput';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import { formatCurrency, formatRelativeTime } from '../../utils/format';
import { matchesIgnoringDiacritics } from '../../utils/stringNormalization';
import { getCustomerDefaultPageSize, getCustomerPageSizeOptions } from '../../utils/adminSettings';

const rankColors: Record<MemberRank, { variant: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'gray'; label: string }> = {
  NONE: { variant: 'gray', label: 'None' },
  BRONZE: { variant: 'warning', label: '🥉 Bronze' },
  SILVER: { variant: 'default', label: '🥈 Silver' },
  GOLD: { variant: 'warning', label: '🥇 Gold' },
  PLATINUM: { variant: 'info', label: '💎 Platinum' },
  DIAMOND: { variant: 'primary', label: '💠 Diamond' },
};

const CUSTOMER_STAGE_OPTIONS: CustomerStage[] = [
  'NEW',
  'PROSPECT',
  'LEAD',
  'ACTIVE',
  'LOYAL',
  'VIP',
  'CHURNED',
  'INACTIVE',
];

const CUSTOMER_RANK_OPTIONS: MemberRank[] = [
  'NONE',
  'BRONZE',
  'SILVER',
  'GOLD',
  'PLATINUM',
  'DIAMOND',
];

export default function Customers() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { customers, loading, totalPages, totalElements } = useAppSelector((s) => s.customers);
  const [page, setPage] = useState(0);
  const [pageSizeOptions, setPageSizeOptions] = useState(() => getCustomerPageSizeOptions());
  const [pageSize, setPageSize] = useState(() => getCustomerDefaultPageSize());
  const [query, setQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [stageFilter, setStageFilter] = useState('');
  const [rankFilter, setRankFilter] = useState('');
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const options = getCustomerPageSizeOptions();
    const defaultPageSize = getCustomerDefaultPageSize();
    setPageSizeOptions(options);
    setPageSize((current) => (options.includes(current) ? current : defaultPageSize));
  }, []);

  useEffect(() => {
    if (query.trim()) {
      dispatch(searchCustomers({ q: query, page, size: pageSize }));
    } else {
      dispatch(fetchCustomers({ page, size: pageSize }));
    }
  }, [dispatch, page, pageSize, query]);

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

  const customerStats = useMemo(() => ({
    total: totalElements,
    active: customers.filter((c) => ['ACTIVE', 'LOYAL', 'VIP'].includes(c.stage)).length,
    newCount: customers.filter((c) => ['NEW', 'PROSPECT', 'LEAD'].includes(c.stage)).length,
    churned: customers.filter((c) => ['CHURNED', 'INACTIVE'].includes(c.stage)).length,
  }), [customers, totalElements]);

  const filteredCustomers = useMemo(
    () => customers.filter((customer) => {
      const matchesStage = !stageFilter || customer.stage === stageFilter;
      const matchesRank = !rankFilter || customer.memberRank === rankFilter;
      return matchesStage && matchesRank;
    }),
    [customers, rankFilter, stageFilter]
  );

  const hasActiveFilters = !!query.trim() || !!stageFilter || !!rankFilter;

  const handleSearch = (value: string) => {
    setQuery(value);
    setPage(0);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setPage(0);
  };

  const clearFilters = () => {
    setQuery('');
    setStageFilter('');
    setRankFilter('');
    setPage(0);
    setShowFilterPanel(false);
  };

  const handleExport = async () => {
    if (filteredCustomers.length === 0) {
      toast.error('No customers to export');
      return;
    }

    try {
      const ExcelJS = (await import('exceljs')).default;
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Omnichannel Platform';
      workbook.created = new Date();

      const worksheet = workbook.addWorksheet('Customers', {
        views: [{ state: 'frozen', ySplit: 4 }],
      });

      worksheet.columns = [
        { header: 'ID', key: 'id', width: 38 },
        { header: 'Full Name', key: 'fullName', width: 24 },
        { header: 'Phone', key: 'phone', width: 16 },
        { header: 'Email', key: 'email', width: 28 },
        { header: 'Stage', key: 'stage', width: 14 },
        { header: 'Member Rank', key: 'memberRank', width: 14 },
        { header: 'Total Points', key: 'totalPoints', width: 14 },
        { header: 'Lifetime Value', key: 'lifetimeValue', width: 16 },
        { header: 'City', key: 'city', width: 16 },
        { header: 'Country', key: 'country', width: 14 },
        { header: 'Created At', key: 'createdAt', width: 22 },
        { header: 'Updated At', key: 'updatedAt', width: 22 },
      ];

      worksheet.mergeCells('A1:L1');
      const titleCell = worksheet.getCell('A1');
      titleCell.value = 'CUSTOMERS EXPORT';
      titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
      titleCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1E40AF' },
      };
      worksheet.getRow(1).height = 28;

      worksheet.mergeCells('A2:L2');
      const filters = [
        query.trim() ? `Search: ${query.trim()}` : null,
        stageFilter ? `Stage: ${stageFilter}` : null,
        rankFilter ? `Rank: ${rankFilter}` : null,
      ].filter(Boolean).join(' | ') || 'No filters';
      worksheet.getCell('A2').value = `Generated: ${new Date().toLocaleString()} | ${filters}`;
      worksheet.getCell('A2').font = { name: 'Calibri', size: 11, color: { argb: 'FF475569' } };
      worksheet.getCell('A2').alignment = { horizontal: 'left', vertical: 'middle' };
      worksheet.getRow(2).height = 20;

      const headerRow = worksheet.getRow(4);
      headerRow.values = [
        'ID',
        'Full Name',
        'Phone',
        'Email',
        'Stage',
        'Member Rank',
        'Total Points',
        'Lifetime Value',
        'City',
        'Country',
        'Created At',
        'Updated At',
      ];
      headerRow.height = 22;
      headerRow.eachCell((cell) => {
        cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF0F766E' },
        };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FF0B5E58' } },
          left: { style: 'thin', color: { argb: 'FF0B5E58' } },
          bottom: { style: 'thin', color: { argb: 'FF0B5E58' } },
          right: { style: 'thin', color: { argb: 'FF0B5E58' } },
        };
      });

      filteredCustomers.forEach((customer, index) => {
        const row = worksheet.addRow({
          id: customer.id,
          fullName: customer.fullName,
          phone: customer.phone || '',
          email: customer.email || '',
          stage: customer.stage,
          memberRank: customer.memberRank,
          totalPoints: customer.totalPoints,
          lifetimeValue: customer.lifetimeValue,
          city: customer.city || '',
          country: customer.country || '',
          createdAt: customer.createdAt ? new Date(customer.createdAt) : null,
          updatedAt: customer.updatedAt ? new Date(customer.updatedAt) : null,
        });

        row.eachCell((cell) => {
          cell.font = { name: 'Calibri', size: 11, color: { argb: 'FF1F2937' } };
          cell.alignment = { vertical: 'middle', horizontal: 'left' };
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          };
          if (index % 2 === 1) {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFF8FAFC' },
            };
          }
        });
      });

      worksheet.getColumn('totalPoints').numFmt = '#,##0';
      worksheet.getColumn('lifetimeValue').numFmt = '#,##0.00';
      worksheet.getColumn('createdAt').numFmt = 'yyyy-mm-dd hh:mm:ss';
      worksheet.getColumn('updatedAt').numFmt = 'yyyy-mm-dd hh:mm:ss';
      worksheet.autoFilter = {
        from: 'A4',
        to: 'L4',
      };

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');

      link.href = url;
      link.setAttribute('download', `customers-${timestamp}.xlsx`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success(`Exported ${filteredCustomers.length} customer(s)`);
    } catch {
      toast.error('Failed to export Excel file');
    }
  };

  return (
    <div className="p-6 space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-[#173057] via-[#1f4d8f] to-[#2d6dc8] px-6 py-5 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Customers</h1>
            <p className="text-sm text-white/80 mt-1">
              Manage customer profiles, stages, and loyalty in one place.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 min-w-[280px]">
            <StatPill icon={<Users className="w-4 h-4" />} label="Customers" value={customerStats.total} />
            <StatPill icon={<CheckCircle2 className="w-4 h-4" />} label="Active" value={customerStats.active} />
            <StatPill icon={<Star className="w-4 h-4" />} label="New" value={customerStats.newCount} />
            <StatPill icon={<UserX className="w-4 h-4" />} label="Churned" value={customerStats.churned} />
          </div>
        </div>
      </div>

      <div className="flex gap-3 flex-wrap">
        <SearchInput
          placeholder="Search by name, phone, email..."
          onChange={handleSearch}
          className="flex-1 min-w-[200px]"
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
                  <button onClick={clearFilters} className="text-xs text-blue-600 hover:underline flex items-center gap-1">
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
                  {CUSTOMER_STAGE_OPTIONS.map((stage) => (
                    <option key={stage} value={stage}>{stage}</option>
                  ))}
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
                  {CUSTOMER_RANK_OPTIONS.map((rank) => (
                    <option key={rank} value={rank}>{rank}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
        <div className="flex gap-2 ml-auto">
          <button
            onClick={handleExport}
            disabled={loading || filteredCustomers.length === 0}
            className="btn-secondary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" /> Export
          </button>
          <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Customer
          </button>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Active filters</span>
          {query.trim() && <span className="px-2 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-medium">Search: {query.trim()}</span>}
          {stageFilter && <span className="px-2 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-medium">Stage: {stageFilter}</span>}
          {rankFilter && <span className="px-2 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-medium">Rank: {rankFilter}</span>}
          <span className="text-xs text-gray-400">{filteredCustomers.length} result(s)</span>
        </div>
      )}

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
            action={<button onClick={() => setShowCreate(true)} className="btn-primary">Add Customer</button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Customer</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Contact</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Stage</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Rank</th>
                    <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Lifetime Value</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Added</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredCustomers.map((customer) => (
                    <CustomerRow key={customer.id} customer={customer} onClick={() => navigate(`/customers/${customer.id}`)} />
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              totalPages={totalPages}
              totalElements={totalElements}
              size={pageSize}
              onPageChange={setPage}
              pageSizeOptions={pageSizeOptions}
              onPageSizeChange={handlePageSizeChange}
            />
          </>
        )}
      </div>

      <CreateCustomerModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={() => {
          setShowCreate(false);
          dispatch(fetchCustomers({ page: 0, size: pageSize }));
        }}
      />
    </div>
  );
}

function StatPill({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl bg-white/15 border border-white/20 px-3 py-2">
      <p className="text-[11px] uppercase tracking-wide text-white/75">{label}</p>
      <div className="mt-1 flex items-center justify-between">
        <span className="text-lg font-semibold text-white">{value}</span>
        <span className="text-white/80">{icon}</span>
      </div>
    </div>
  );
}

function CustomerRow({ customer, onClick }: { customer: Customer; onClick: () => void }) {
  const rankInfo = rankColors[customer.memberRank] || rankColors.NONE;
  return (
    <tr onClick={onClick} className="hover:bg-gray-50 transition-colors cursor-pointer">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <Avatar name={customer.fullName} size="md" />
          <div>
            <p className="text-sm font-medium text-gray-900">{customer.fullName}</p>
            {customer.tags?.length > 0 && (
              <div className="flex gap-1 mt-0.5">
                {customer.tags.slice(0, 2).map((tag, index) => (
                  <span key={index} className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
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
        <span className="text-sm font-medium text-gray-900">{formatCurrency(customer.lifetimeValue)}</span>
      </td>
      <td className="px-4 py-3">
        <span className="text-sm text-gray-400">{formatRelativeTime(customer.createdAt)}</span>
      </td>
    </tr>
  );
}

function CreateCustomerModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const dispatch = useAppDispatch();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm();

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
        // Let create endpoint validate if precheck fails.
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
        // Let create endpoint validate if precheck fails.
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
          <button form="create-customer-form" type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Creating...' : 'Create Customer'}
          </button>
        </>
      }
    >
      <form id="create-customer-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
            <input {...register('fullName', { required: true })} className="input-field" placeholder="Nguyen Van A" />
            {errors.fullName && <p className="mt-1 text-xs text-red-600">Full name is required</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input {...register('phone')} className="input-field" placeholder="0901234567" />
            {errors.phone && <p className="mt-1 text-xs text-red-600">{String(errors.phone.message || 'Invalid phone')}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input {...register('email')} type="email" className="input-field" placeholder="email@example.com" />
            {errors.email && <p className="mt-1 text-xs text-red-600">{String(errors.email.message || 'Invalid email')}</p>}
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
