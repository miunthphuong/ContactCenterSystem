import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Filter, RefreshCw, AlertCircle, Clock, CheckCircle2, ChevronUp, ChevronDown, Download, LayoutList } from 'lucide-react';
import { format } from 'date-fns';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { fetchTickets, createTicket, updateTicketStatus } from '../../store/slices/ticketSlice';
import { Ticket, TicketStatus, TicketPriority, Customer } from '../../types';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import StatusBadge from '../../components/common/StatusBadge';
import SearchInput from '../../components/common/SearchInput';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import { formatRelativeTime, truncate } from '../../utils/format';
import { cn } from '../../utils/cn';
import { matchesIgnoringDiacritics } from '../../utils/stringNormalization';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { customerApi, conversationApi } from '../../services/api';
import { getTicketDefaultPageSize, getTicketPageSizeOptions } from '../../utils/adminSettings';

const STATUS_FILTERS: { label: string; value: string; icon?: React.ReactNode }[] = [
  { label: 'All', value: '' },
  { label: 'Open', value: 'OPEN', icon: <AlertCircle className="w-3 h-3" /> },
  { label: 'In Progress', value: 'IN_PROGRESS', icon: <Clock className="w-3 h-3" /> },
  { label: 'Resolved', value: 'RESOLVED', icon: <CheckCircle2 className="w-3 h-3" /> },
  { label: 'Closed', value: 'CLOSED' },
];

const PRIORITY_COLORS: Record<string, 'danger' | 'warning' | 'info' | 'gray'> = {
  URGENT: 'danger',
  HIGH: 'danger',
  MEDIUM: 'warning',
  LOW: 'info',
};

const PRIORITY_WEIGHT: Record<string, number> = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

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

const VIEW_MODES = ['List', 'Kanban'] as const;
type ViewMode = typeof VIEW_MODES[number];

const KANBAN_COLUMNS: { status: string; label: string; color: string }[] = [
  { status: 'OPEN', label: 'Open', color: 'bg-gray-100' },
  { status: 'IN_PROGRESS', label: 'In Progress', color: 'bg-blue-50' },
  { status: 'PENDING', label: 'Pending', color: 'bg-yellow-50' },
  { status: 'RESOLVED', label: 'Resolved', color: 'bg-green-50' },
];

export default function Tickets() {
    // Export Excel
    const handleExportExcel = async () => {
      if (finalFiltered.length === 0) {
        toast.error('No tickets to export');
        return;
      }
      try {
        const ExcelJS = (await import('exceljs')).default;
        const workbook = new ExcelJS.Workbook();
        workbook.creator = 'Omnichannel Platform';
        workbook.created = new Date();

        const worksheet = workbook.addWorksheet('Tickets', {
          views: [{ state: 'frozen', ySplit: 4 }],
        });

        worksheet.columns = [
          { header: 'Ticket Number', key: 'ticketNumber', width: 18 },
          { header: 'Title', key: 'title', width: 32 },
          { header: 'Customer', key: 'customer', width: 22 },
          { header: 'Priority', key: 'priority', width: 12 },
          { header: 'Status', key: 'status', width: 14 },
          { header: 'Assigned To', key: 'assignedTo', width: 22 },
          { header: 'Created At', key: 'createdAt', width: 20 },
          { header: 'Linked Conversations', key: 'conversations', width: 32 },
        ];

        worksheet.mergeCells('A1:H1');
        const titleCell = worksheet.getCell('A1');
        titleCell.value = 'TICKETS EXPORT';
        titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
        titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
        titleCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF1E40AF' },
        };
        worksheet.getRow(1).height = 28;

        worksheet.mergeCells('A2:H2');
        worksheet.getCell('A2').value = `Generated: ${new Date().toLocaleString()}`;
        worksheet.getCell('A2').font = { name: 'Calibri', size: 11, color: { argb: 'FF475569' } };
        worksheet.getCell('A2').alignment = { horizontal: 'left', vertical: 'middle' };
        worksheet.getRow(2).height = 20;

        const headerRow = worksheet.getRow(4);
        headerRow.values = [
          'Ticket Number',
          'Title',
          'Customer',
          'Priority',
          'Status',
          'Assigned To',
          'Created At',
          'Linked Conversations',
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

        finalFiltered.forEach((ticket) => {
          worksheet.addRow({
            ticketNumber: ticket.ticketNumber,
            title: ticket.title,
            customer: ticket.customer?.fullName || ticket.customerName || '',
            priority: ticket.priority,
            status: ticket.status,
            assignedTo: ticket.assignedAgent?.fullName || ticket.agentName || '',
            createdAt: ticket.createdAt ? format(new Date(ticket.createdAt), 'yyyy-MM-dd HH:mm') : '',
            conversations: ticket.conversationIds && ticket.conversationIds.length > 0
              ? ticket.conversationIds.map((id) => conversationSubjects[id] || id).join('; ')
              : '',
          });
        });

        worksheet.autoFilter = { from: 'A4', to: 'H4' };

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
        link.href = url;
        link.setAttribute('download', `tickets-export-${timestamp}.xlsx`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        toast.success(`Exported ${finalFiltered.length} ticket(s)`);
      } catch {
        toast.error('Failed to export Excel file');
      }
    };
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { tickets, loading, totalPages, totalElements } = useAppSelector((s) => s.tickets);
  const [page, setPage] = useState(0);
  const [pageSizeOptions, setPageSizeOptions] = useState(() => getTicketPageSizeOptions());
  const [pageSize, setPageSize] = useState(() => getTicketDefaultPageSize());
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('List');
  const [showCreate, setShowCreate] = useState(false);
  const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState('');
  const [statusFilter2, setStatusFilter2] = useState('');
  const [customerFilter, setCustomerFilter] = useState('');
  const [assignedToFilter, setAssignedToFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [datePreset, setDatePreset] = useState<'today' | 'week' | 'month' | ''>('');
  const [listSortField, setListSortField] = useState<'customer' | 'assignedTo' | 'priority' | 'status' | 'createdAt' | ''>('');
  const [listSortDir, setListSortDir] = useState<'asc' | 'desc'>('asc');
  const [conversationSubjects, setConversationSubjects] = useState<Record<string, string>>({});

  useEffect(() => {
    const options = getTicketPageSizeOptions();
    const defaultSize = getTicketDefaultPageSize();
    setPageSizeOptions(options);
    setPageSize((current) => (options.includes(current) ? current : defaultSize));
  }, []);

  useEffect(() => {
    dispatch(fetchTickets({ status: statusFilter || undefined, page, size: pageSize }));
  }, [dispatch, statusFilter, page, pageSize]);

  useEffect(() => {
    const ids = Array.from(new Set(tickets.flatMap((ticket) => ticket.conversationIds || [])));
    const missingIds = ids.filter((conversationId) => !conversationSubjects[conversationId]);
    if (missingIds.length === 0) return;

    let active = true;
    Promise.all(missingIds.map(async (conversationId) => {
      try {
        const response = await conversationApi.getById(conversationId);
        const data = response?.data?.data ?? response?.data;
        const subject = (data?.subject as string | undefined)?.trim();
        return [conversationId, subject || `Conversation ${conversationId.slice(0, 8)}...`] as const;
      } catch {
        return [conversationId, `Conversation ${conversationId.slice(0, 8)}...`] as const;
      }
    })).then((entries) => {
      if (!active) return;
      setConversationSubjects((prev) => {
        const next = { ...prev };
        entries.forEach(([conversationId, subject]) => {
          next[conversationId] = subject;
        });
        return next;
      });
    });

    return () => {
      active = false;
    };
  }, [tickets, conversationSubjects]);

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setPage(0);
  };

  const applyDatePreset = (preset: 'today' | 'week' | 'month' | '') => {
    setDatePreset(preset);
    if (!preset) { setDateFrom(''); setDateTo(''); return; }
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    if (preset === 'today') {
      setDateFrom(today); setDateTo(today);
    } else if (preset === 'week') {
      const d = new Date(now); d.setDate(d.getDate() - 7);
      setDateFrom(d.toISOString().split('T')[0]); setDateTo(today);
    } else if (preset === 'month') {
      const d = new Date(now); d.setMonth(d.getMonth() - 1);
      setDateFrom(d.toISOString().split('T')[0]); setDateTo(today);
    }
  };

  const activeFilterCount = [priorityFilter, statusFilter2, customerFilter, assignedToFilter, dateFrom, dateTo].filter(Boolean).length;

  const clearAllFilters = () => {
    setPriorityFilter('');
    setStatusFilter2('');
    setCustomerFilter('');
    setAssignedToFilter('');
    setDateFrom('');
    setDateTo('');
    setDatePreset('');
    setSearchQuery('');
    setStatusFilter('');
    setPage(0);
  };

  const filtered = tickets.filter((t) => {
    const matchesStatus = !statusFilter || t.status === statusFilter;
    const matchesPriority = !priorityFilter || t.priority === priorityFilter;

    if (!searchQuery) return true;
    const matchesSearch = (
      matchesIgnoringDiacritics(t.title, searchQuery) ||
      matchesIgnoringDiacritics(t.ticketNumber, searchQuery) ||
      matchesIgnoringDiacritics(t.customer?.fullName, searchQuery) ||
      matchesIgnoringDiacritics(t.customerName, searchQuery)
    );

    return matchesStatus && matchesPriority && matchesSearch;
  });

  const baseFiltered = (searchQuery ? filtered : tickets.filter((t) => {
    const matchesStatus = !statusFilter || t.status === statusFilter;
    const matchesPriority = !priorityFilter || t.priority === priorityFilter;
    return matchesStatus && matchesPriority;
  })).filter((t) => {
    if (statusFilter2 && t.status !== statusFilter2) return false;
    if (customerFilter) {
      if (!matchesIgnoringDiacritics(t.customer?.fullName || t.customerName, customerFilter)) return false;
    }
    if (assignedToFilter) {
      if (!matchesIgnoringDiacritics(t.assignedAgent?.fullName || t.agentName, assignedToFilter)) return false;
    }
    if (dateFrom || dateTo) {
      const created = t.createdAt ? new Date(t.createdAt) : null;
      if (created) {
        if (dateFrom && created < new Date(dateFrom + 'T00:00:00')) return false;
        if (dateTo && created > new Date(dateTo + 'T23:59:59')) return false;
      }
    }
    return true;
  });

  const finalFiltered = listSortField
    ? [...baseFiltered].sort((a, b) => {
        let aVal: number | string;
        let bVal: number | string;
        if (listSortField === 'customer') {
          aVal = (a.customer?.fullName || a.customerName || '').toLowerCase();
          bVal = (b.customer?.fullName || b.customerName || '').toLowerCase();
        } else if (listSortField === 'assignedTo') {
          aVal = (a.assignedAgent?.fullName || a.agentName || '').toLowerCase();
          bVal = (b.assignedAgent?.fullName || b.agentName || '').toLowerCase();
        } else if (listSortField === 'priority') {
          aVal = PRIORITY_WEIGHT[a.priority] || 0;
          bVal = PRIORITY_WEIGHT[b.priority] || 0;
        } else if (listSortField === 'status') {
          aVal = a.status;
          bVal = b.status;
        } else {
          aVal = a.createdAt || '';
          bVal = b.createdAt || '';
        }
        if (aVal < bVal) return listSortDir === 'asc' ? -1 : 1;
        if (aVal > bVal) return listSortDir === 'asc' ? 1 : -1;
        return 0;
      })
    : baseFiltered;

  const toggleListSort = (field: 'customer' | 'assignedTo' | 'priority' | 'status' | 'createdAt') => {
    if (listSortField === field) {
      setListSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setListSortField(field);
      setListSortDir('asc');
    }
  };

  function SortableHeader({ label, field }: { label: string; field: 'customer' | 'assignedTo' | 'priority' | 'status' | 'createdAt' }) {
    const isActive = listSortField === field;
    return (
      <button
        onClick={() => toggleListSort(field)}
        className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-gray-500 hover:text-gray-800 group transition-colors"
      >
        {label}
        <span className={cn('transition-opacity', isActive ? 'opacity-100 text-blue-600' : 'opacity-0 group-hover:opacity-50')}>
          {isActive && listSortDir === 'desc' ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
        </span>
      </button>
    );
  }

  const ticketStats = useMemo(() => ({
    total: totalElements,
    open: tickets.filter((t) => t.status === 'OPEN').length,
    inProgress: tickets.filter((t) => t.status === 'IN_PROGRESS').length,
    resolved: tickets.filter((t) => ['RESOLVED', 'CLOSED'].includes(t.status)).length,
  }), [tickets, totalElements]);

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-r from-[#173057] via-[#1f4d8f] to-[#2d6dc8] px-6 py-5 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Tickets</h1>
            <p className="text-sm text-white/80 mt-1">
              Track, prioritize, and resolve customer support tickets in one place.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 min-w-[280px]">
            <StatPill icon={<LayoutList className="w-4 h-4" />} label="Tickets" value={ticketStats.total} />
            <StatPill icon={<AlertCircle className="w-4 h-4" />} label="Open" value={ticketStats.open} />
            <StatPill icon={<Clock className="w-4 h-4" />} label="In Progress" value={ticketStats.inProgress} />
            <StatPill icon={<CheckCircle2 className="w-4 h-4" />} label="Resolved" value={ticketStats.resolved} />
          </div>
        </div>
      </div>

      {/* Filters Row */}
      <div className="flex items-center gap-3 flex-wrap">
        <SearchInput
          placeholder="Search tickets..."
          onChange={setSearchQuery}
          className="flex-1 max-w-sm"
        />
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {VIEW_MODES.map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={cn(
                'px-3 py-1 rounded-md text-sm font-medium transition-colors',
                viewMode === mode ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
              )}
            >
              {mode}
            </button>
          ))}
        </div>
        <button
          onClick={() => setShowAdvancedFilter((prev) => !prev)}
          className={cn('btn-secondary flex items-center gap-2 relative', showAdvancedFilter && 'ring-2 ring-blue-300')}
        >
          <Filter className="w-4 h-4" /> Filter
          {activeFilterCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>
        <div className="flex gap-2 ml-auto">
          <button
            onClick={() => dispatch(fetchTickets({ status: statusFilter || undefined, page, size: pageSize }))}
            className="btn-secondary flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button onClick={handleExportExcel} className="btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" /> Export
          </button>
          <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> New Ticket
          </button>
        </div>
      </div>

      {showAdvancedFilter && (
        <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-4">
          {/* Row 1: Priority, Status, Customer, Assigned To */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Priority</label>
              <select
                value={priorityFilter}
                onChange={(e) => { setPriorityFilter(e.target.value); setPage(0); }}
                className="input-field w-full"
              >
                <option value="">All priorities</option>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Status</label>
              <select
                value={statusFilter2}
                onChange={(e) => { setStatusFilter2(e.target.value); setPage(0); }}
                className="input-field w-full"
              >
                <option value="">All statuses</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="PENDING">Pending</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Customer</label>
              <input
                type="text"
                value={customerFilter}
                onChange={(e) => { setCustomerFilter(e.target.value); setPage(0); }}
                placeholder="Search by name..."
                className="input-field w-full"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Assigned To</label>
              <input
                type="text"
                value={assignedToFilter}
                onChange={(e) => { setAssignedToFilter(e.target.value); setPage(0); }}
                placeholder="Search by name..."
                className="input-field w-full"
              />
            </div>
          </div>

          {/* Row 2: Date presets + date range */}
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Quick range</label>
              <div className="flex gap-1">
                {(['today', 'week', 'month'] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => applyDatePreset(datePreset === p ? '' : p)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
                      datePreset === p
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-blue-400'
                    )}
                  >
                    {p === 'today' ? 'Today' : p === 'week' ? 'This week' : 'This month'}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">From</label>
              <input
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(e) => { setDateFrom(e.target.value); setDatePreset(''); setPage(0); }}
                className="input-field"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">To</label>
              <input
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(e) => { setDateTo(e.target.value); setDatePreset(''); setPage(0); }}
                className="input-field"
              />
            </div>
            <button
              onClick={clearAllFilters}
              className="btn-secondary mb-0.5"
            >
              Clear all
            </button>
          </div>
        </div>
      )}

      {/* Status Tabs */}
      <div className="flex gap-1 border-b border-gray-200 -mb-2">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => { setStatusFilter(f.value); setPage(0); }}
            className={cn(
              'flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 transition-colors',
              statusFilter === f.value
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            {f.icon}
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <LoadingSpinner size="lg" />
        </div>
      ) : finalFiltered.length === 0 ? (
        <EmptyState
          icon={<AlertCircle className="w-8 h-8 text-gray-400" />}
          title="No tickets found"
          description="Create a new ticket or adjust your filters"
          action={
            <button onClick={() => setShowCreate(true)} className="btn-primary">
              New Ticket
            </button>
          }
        />
      ) : viewMode === 'List' ? (
        <>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                    Ticket
                  </th>
                  <th className="text-left px-4 py-3">
                    <SortableHeader label="Customer" field="customer" />
                  </th>
                  <th className="text-left px-4 py-3">
                    <SortableHeader label="Priority" field="priority" />
                  </th>
                  <th className="text-left px-4 py-3">
                    <SortableHeader label="Status" field="status" />
                  </th>
                  <th className="text-left px-4 py-3">
                    <SortableHeader label="Assigned To" field="assignedTo" />
                  </th>
                  <th className="text-left px-4 py-3">
                    <SortableHeader label="Created" field="createdAt" />
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                    Linked Conversations
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {finalFiltered.map((ticket) => (
                  <TicketRow
                    key={ticket.id}
                    ticket={ticket}
                    onClick={() => navigate(`/tickets/${ticket.id}`)}
                    onConversationClick={(conversationId) => navigate(`/conversations?id=${conversationId}`)}
                    conversationSubjects={conversationSubjects}
                  />
                ))}
              </tbody>
            </table>
            <Pagination
              page={page}
              totalPages={totalPages}
              totalElements={totalElements}
              size={pageSize}
              onPageChange={setPage}
              pageSizeOptions={pageSizeOptions}
              onPageSizeChange={handlePageSizeChange}
            />
          </div>
        </>
      ) : (
        <KanbanBoard tickets={finalFiltered} onTicketClick={(id) => navigate(`/tickets/${id}`)} />
      )}

      <CreateTicketModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={() => {
          setShowCreate(false);
          dispatch(fetchTickets({ page: 0 }));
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

function TicketRow({
  ticket,
  onClick,
  onConversationClick,
  conversationSubjects,
}: {
  ticket: Ticket;
  onClick: () => void;
  onConversationClick: (conversationId: string) => void;
  conversationSubjects: Record<string, string>;
}) {
  return (
    <tr onClick={onClick} className="hover:bg-gray-50 transition-colors cursor-pointer">
      <td className="px-4 py-3">
        <p className="text-sm font-medium text-gray-900">{truncate(ticket.title, 50)}</p>
        <p className="text-xs text-gray-400">#{ticket.ticketNumber}</p>
      </td>
      <td className="px-4 py-3">
        {(ticket.customer || ticket.customerName) ? (
          <div className="flex items-center gap-2">
            <Avatar name={ticket.customer?.fullName || ticket.customerName} size="sm" />
            <span className="text-sm text-gray-700">{ticket.customer?.fullName || ticket.customerName}</span>
          </div>
        ) : (
          <span className="text-sm text-gray-400">—</span>
        )}
      </td>
      <td className="px-4 py-3">
        <PriorityBadge priority={ticket.priority} />
      </td>
      <td className="px-4 py-3">
        <StatusBadge status={ticket.status as TicketStatus} />
      </td>
      <td className="px-4 py-3">
        {(ticket.assignedAgent || ticket.agentName) ? (
          <div className="flex items-center gap-2">
            <Avatar name={ticket.assignedAgent?.fullName || ticket.agentName} size="sm" />
            <span className="text-sm text-gray-600">{ticket.assignedAgent?.fullName || ticket.agentName}</span>
          </div>
        ) : (
          <span className="text-xs text-gray-400">Unassigned</span>
        )}
      </td>
      <td className="px-4 py-3">
        <span className="text-sm text-gray-400">{formatRelativeTime(ticket.createdAt)}</span>
      </td>
      <td className="px-4 py-3">
        {ticket.conversationIds && ticket.conversationIds.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 max-w-[240px]">
            {ticket.conversationIds.slice(0, 3).map((conversationId) => (
              <button
                key={conversationId}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onConversationClick(conversationId);
                }}
                className="text-xs px-2 py-1 rounded-full bg-blue-50 text-blue-700 hover:bg-blue-100 font-medium"
                title={conversationSubjects[conversationId] || conversationId}
              >
                {truncate(conversationSubjects[conversationId] || conversationId, 24)}
              </button>
            ))}
            {ticket.conversationIds.length > 3 && (
              <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-500 font-medium">
                +{ticket.conversationIds.length - 3}
              </span>
            )}
          </div>
        ) : (
          <span className="text-xs text-gray-400">—</span>
        )}
      </td>
    </tr>
  );
}

function KanbanBoard({ tickets, onTicketClick }: { tickets: Ticket[]; onTicketClick: (id: string) => void }) {
  const dispatch = useAppDispatch();
  const [sortMode, setSortMode] = useState<'severity' | 'date' | 'manual'>('severity');
  const [draggedTicketId, setDraggedTicketId] = useState<string | null>(null);
  const [activeDropStatus, setActiveDropStatus] = useState<string | null>(null);
  const [dropTargetTicketId, setDropTargetTicketId] = useState<string | null>(null);
  const [manualOrder, setManualOrder] = useState<string[]>([]);

  useEffect(() => {
    setManualOrder((currentOrder) => {
      const currentIds = new Set(tickets.map((ticket) => ticket.id));
      const preserved = currentOrder.filter((id) => currentIds.has(id));
      const missing = tickets.map((ticket) => ticket.id).filter((id) => !preserved.includes(id));
      return [...preserved, ...missing];
    });
  }, [tickets]);

  const sortTickets = (arr: Ticket[]) => {
    if (sortMode === 'manual') {
      const orderIndex = new Map(manualOrder.map((id, index) => [id, index]));
      return [...arr].sort((a, b) => (orderIndex.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (orderIndex.get(b.id) ?? Number.MAX_SAFE_INTEGER));
    }
    if (sortMode === 'severity') {
      return [...arr].sort((a, b) => (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0));
    }
    return [...arr].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  };

  const seedManualOrderFromCurrentView = () => {
    const orderedIds = KANBAN_COLUMNS.flatMap((column) => sortTickets(tickets.filter((ticket) => ticket.status === column.status)).map((ticket) => ticket.id));
    setManualOrder(orderedIds);
  };

  const reorderManualOrder = (ticketId: string, targetStatus: string, targetTicketId?: string | null) => {
    const ticketMap = new Map(tickets.map((ticket) => [ticket.id, ticket]));
    const baseOrder = manualOrder.length > 0 ? manualOrder : KANBAN_COLUMNS.flatMap((column) => sortTickets(tickets.filter((ticket) => ticket.status === column.status)).map((ticket) => ticket.id));

    const nextOrder = baseOrder.filter((id) => id !== ticketId);
    const targetColumnIds = nextOrder.filter((id) => ticketMap.get(id)?.status === targetStatus);

    if (targetTicketId && targetColumnIds.includes(targetTicketId)) {
      const targetIndex = nextOrder.indexOf(targetTicketId);
      nextOrder.splice(targetIndex, 0, ticketId);
      return nextOrder;
    }

    const lastTargetId = [...targetColumnIds].pop();
    if (!lastTargetId) {
      const firstForeignIndex = nextOrder.findIndex((id) => {
        const ticket = ticketMap.get(id);
        return ticket && ticket.status !== targetStatus;
      });
      if (firstForeignIndex === -1) {
        nextOrder.push(ticketId);
      } else {
        nextOrder.splice(firstForeignIndex, 0, ticketId);
      }
      return nextOrder;
    }

    const insertAfter = nextOrder.indexOf(lastTargetId);
    nextOrder.splice(insertAfter + 1, 0, ticketId);
    return nextOrder;
  };

  const handleDrop = async (targetStatus: string, targetTicketId?: string | null) => {
    if (!draggedTicketId) return;

    const draggedTicket = tickets.find((ticket) => ticket.id === draggedTicketId);
    const nextManualOrder = reorderManualOrder(draggedTicketId, targetStatus, targetTicketId);
    setManualOrder(nextManualOrder);
    setSortMode('manual');
    setDraggedTicketId(null);
    setActiveDropStatus(null);
    setDropTargetTicketId(null);

    if (!draggedTicket) return;

    if (draggedTicket.status === targetStatus) return;

    const result = await dispatch(updateTicketStatus({ id: draggedTicket.id, status: targetStatus }));
    if (updateTicketStatus.rejected.match(result)) {
      toast.error(typeof result.payload === 'string' ? result.payload : 'Failed to update ticket status');
      return;
    }

    toast.success(`Moved ticket to ${targetStatus.replace('_', ' ').toLowerCase()}`);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-500">Sort by:</span>
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {(['severity', 'date', 'manual'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => {
                if (mode === 'manual' && manualOrder.length === 0) {
                  seedManualOrderFromCurrentView();
                }
                setSortMode(mode);
              }}
              className={cn(
                'px-3 py-1 rounded-md text-xs font-medium transition-colors',
                sortMode === mode ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
              )}
            >
              {mode === 'severity' ? 'By Severity' : mode === 'date' ? 'By Date' : 'Manual'}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {KANBAN_COLUMNS.map((col) => {
          const colTickets = sortTickets(tickets.filter((t) => t.status === col.status));
          return (
            <div
              key={col.status}
              onDragOver={(event) => {
                event.preventDefault();
                if (draggedTicketId) {
                  const hoveredCard = (event.target as HTMLElement).closest('[data-ticket-card="true"]');
                  event.dataTransfer.dropEffect = 'move';
                  setActiveDropStatus(col.status);
                  if (!hoveredCard) {
                    setDropTargetTicketId(null);
                  }
                }
              }}
              onDragLeave={(event) => {
                const nextTarget = event.relatedTarget as Node | null;
                if (nextTarget && event.currentTarget.contains(nextTarget)) {
                  return;
                }
                if (activeDropStatus === col.status) {
                  setActiveDropStatus(null);
                }
                setDropTargetTicketId(null);
              }}
              onDrop={(event) => {
                event.preventDefault();
                void handleDrop(col.status, dropTargetTicketId);
              }}
              className={cn(
                'rounded-xl p-3 min-h-[400px] transition-all',
                col.color,
                activeDropStatus === col.status && draggedTicketId ? 'ring-2 ring-blue-400 ring-offset-2' : ''
              )}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-gray-700 text-sm">{col.label}</h3>
                <span className="text-xs font-bold text-gray-500 bg-white px-2 py-0.5 rounded-full">
                  {colTickets.length}
                </span>
              </div>
              <div className="space-y-2">
                {colTickets.map((ticket) => (
                  <KanbanCard
                    key={ticket.id}
                    ticket={ticket}
                    isDragging={draggedTicketId === ticket.id}
                    isDropTarget={dropTargetTicketId === ticket.id}
                    onClick={() => onTicketClick(ticket.id)}
                    onDragStart={() => setDraggedTicketId(ticket.id)}
                    onDragOver={() => {
                      if (draggedTicketId && draggedTicketId !== ticket.id) {
                        setActiveDropStatus(col.status);
                        setDropTargetTicketId(ticket.id);
                      }
                    }}
                    onDragEnd={() => {
                      setDraggedTicketId(null);
                      setActiveDropStatus(null);
                      setDropTargetTicketId(null);
                    }}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function KanbanCard({
  ticket,
  onClick,
  onDragStart,
  onDragOver,
  onDragEnd,
  isDragging,
  isDropTarget,
}: {
  ticket: Ticket;
  onClick: () => void;
  onDragStart: () => void;
  onDragOver: () => void;
  onDragEnd: () => void;
  isDragging: boolean;
  isDropTarget: boolean;
}) {
  return (
    <div
      data-ticket-card="true"
      draggable
      onClick={onClick}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', ticket.id);
        onDragStart();
      }}
      onDragOver={(event) => {
        event.preventDefault();
        onDragOver();
      }}
      onDragEnd={onDragEnd}
      className={cn(
        'bg-white rounded-lg p-3 shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-all',
        isDragging ? 'opacity-50 scale-[0.98]' : '',
        isDropTarget ? 'ring-2 ring-blue-300 border-blue-300' : ''
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-medium text-gray-900 line-clamp-2">{ticket.title}</p>
        <PriorityBadge priority={ticket.priority} className="flex-shrink-0 text-[10px]" />
      </div>
      <p className="text-xs text-gray-400 mb-2">#{ticket.ticketNumber}</p>
      {(ticket.customer || ticket.customerName) && (
        <div className="flex items-center gap-1.5">
          <Avatar name={ticket.customer?.fullName || ticket.customerName} size="sm" />
          <span className="text-xs text-gray-500">{ticket.customer?.fullName || ticket.customerName}</span>
        </div>
      )}
      <p className="text-xs text-gray-400 mt-2">{formatRelativeTime(ticket.createdAt)}</p>
    </div>
  );
}

function CreateTicketModal({ open, onClose, onCreated }: {
  open: boolean; onClose: () => void; onCreated: () => void;
}) {
  const dispatch = useAppDispatch();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  useEffect(() => {
    if (!open) return;
    setLoadingCustomers(true);
    customerApi.getAll(0, 100)
      .then((res) => {
        setCustomers(res.data?.data?.content || []);
      })
      .catch(() => {
        toast.error('Failed to load customers');
      })
      .finally(() => {
        setLoadingCustomers(false);
      });
  }, [open]);

  const onSubmit = async (data: Record<string, unknown>) => {
    const title = typeof data.title === 'string' ? data.title.trim() : '';
    const description = typeof data.description === 'string' ? data.description.trim() : '';

    if (!data.customerId) {
      toast.error('Please select a customer');
      return;
    }
    if (!title) {
      toast.error('Title is required');
      return;
    }

    const payload: Record<string, unknown> = {
      ...data,
      title,
      description: description || undefined,
      category: data.category || undefined,
    };

    const result = await dispatch(createTicket(payload));
    if (createTicket.fulfilled.match(result)) {
      toast.success('Ticket created');
      reset();
      onCreated();
    } else {
      toast.error(typeof result.payload === 'string' ? result.payload : 'Failed to create ticket');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create New Ticket"
      footer={
        <>
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button form="create-ticket-form" type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Creating...' : 'Create Ticket'}
          </button>
        </>
      }
    >
      <form id="create-ticket-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Customer *</label>
          <select {...register('customerId', { required: true })} className="input-field" disabled={loadingCustomers}>
            <option value="">{loadingCustomers ? 'Loading customers...' : 'Select customer'}</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.fullName}{customer.phone ? ` • ${customer.phone}` : ''}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
          <input {...register('title', { required: true })} className="input-field" placeholder="Brief description of the issue" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea {...register('description')} className="input-field" rows={3} placeholder="Detailed description..." />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
            <select {...register('priority')} className="input-field">
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select {...register('category')} className="input-field">
              <option value="">Select category</option>
              <option value="TECHNICAL">Technical</option>
              <option value="BILLING">Billing</option>
              <option value="GENERAL">General</option>
              <option value="COMPLAINT">Complaint</option>
            </select>
          </div>
        </div>
      </form>
    </Modal>
  );
}
