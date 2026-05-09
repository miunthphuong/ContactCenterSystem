import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Filter,
  Lock,
  Search,
  Shield,
  Users,
  UserX,
  Building2,
  Edit2,
  ChevronUp,
  ChevronDown,
  Download,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import EditUserModal from '../../components/admin/EditUserModal';
import { authApi } from '../../services/api';
import { User, UserStatus } from '../../types';
import {
  BUSINESS_ROLES,
  BusinessRole,
  ROLE_LABELS,
  canAccessAction,
  getEffectiveRoleForUser,
} from '../../utils/rbac';
import { useAppSelector } from '../../hooks';
import { formatRelativeTime, getUserIdShort } from '../../utils/format';
import { getDepartmentOptions, getUserDefaultPageSize, getUserPageSizeOptions } from '../../utils/adminSettings';
import { cn } from '../../utils/cn';

// Role badge: same color family per group, manager = darker shade, whitespace-nowrap prevents wrapping
const ROLE_BADGE_CLASS: Record<BusinessRole, string> = {
  SYSTEM_ADMIN:       'bg-blue-100 text-blue-700 whitespace-nowrap',
  AGENT_MANAGER:      'bg-orange-200 text-orange-800 whitespace-nowrap',
  AGENT:              'bg-orange-100 text-orange-600 whitespace-nowrap',
  MARKETING_MANAGER:  'bg-violet-200 text-violet-800 whitespace-nowrap',
  MARKETER:           'bg-violet-100 text-violet-600 whitespace-nowrap',
};

// Priority for sorting managers first within department
const ROLE_SORT_PRIORITY: Record<BusinessRole, number> = {
  SYSTEM_ADMIN: 0,
  AGENT_MANAGER: 1,
  MARKETING_MANAGER: 1,
  AGENT: 2,
  MARKETER: 2,
};

const STATUS_BADGE_VARIANT: Record<UserStatus, 'success' | 'warning' | 'danger'> = {
  ACTIVE: 'success',
  INACTIVE: 'warning',
  LOCKED: 'danger',
};

type RoleFilter = 'ALL' | BusinessRole;
type StatusFilter = 'ALL' | UserStatus;
type DepartmentFilter = 'ALL' | string;

export default function UserManagement() {
  const currentUser = useAppSelector((s) => s.auth.user);
  const canManage = canAccessAction(currentUser, 'userManagement', 'update');

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [departmentFilter, setDepartmentFilter] = useState<DepartmentFilter>('ALL');
  const [managers, setManagers] = useState<Record<string, { id: string; fullName: string; email: string } | null>>({});

  const [editUserModal, setEditUserModal] = useState<{
    open: boolean;
    user?: User;
  }>({
    open: false,
  });

  const [sortField, setSortField] = useState<'id' | 'fullName' | 'department' | 'manager' | 'role' | 'status' | 'lastLoginAt' | ''>('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(() => getUserDefaultPageSize());
  const [pageSizeOptions] = useState(() => getUserPageSizeOptions());

  useEffect(() => {
    const loadUsers = async () => {
      setLoading(true);
      try {
        const response = await authApi.getUsers(0, 200);
        const loadedUsers = response.data?.data?.content || [];
        setUsers(loadedUsers);
        
        // Load manager info for agents and marketers
        const effectiveRole = getEffectiveRoleForUser(currentUser);
        const isSystemAdmin = effectiveRole === 'SYSTEM_ADMIN';
        
        const newManagers: Record<string, { id: string; fullName: string; email: string } | null> = {};
        for (const user of loadedUsers) {
          const userRole = getEffectiveRoleForUser(user);
          if (userRole === 'AGENT') {
            try {
              const assignmentRes = await authApi.getAgentCurrentManager(user.id);
              if (assignmentRes.data?.data) {
                newManagers[user.id] = {
                  id: assignmentRes.data.data.managerId,
                  fullName: assignmentRes.data.data.managerName,
                  email: assignmentRes.data.data.managerEmail,
                };
              }
            } catch {
              // No assignment
            }
          } else if (userRole === 'MARKETER') {
            try {
              const assignmentRes = await authApi.getMarketerCurrentManager(user.id);
              if (assignmentRes.data?.data) {
                newManagers[user.id] = {
                  id: assignmentRes.data.data.managerId,
                  fullName: assignmentRes.data.data.managerName,
                  email: assignmentRes.data.data.managerEmail,
                };
              }
            } catch {
              // No assignment
            }
          }
        }
        setManagers(newManagers);
      } catch {
        toast.error('Failed to load users');
      } finally {
        setLoading(false);
      }
    };
    loadUsers();
  }, []);

  // Reset to page 0 whenever filters or sort changes
  useEffect(() => {
    setPage(0);
  }, [query, roleFilter, statusFilter, departmentFilter, sortField, sortDir]);

  const stats = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.status === 'ACTIVE').length;
    const inactive = users.filter((u) => u.status === 'INACTIVE').length;
    const locked = users.filter((u) => u.status === 'LOCKED').length;
    return { total, active, inactive, locked };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();

    let filtered = users.filter((user) => {
      const effectiveRole = getEffectiveRoleForUser(user);
      const matchesQuery = !q
        || user.fullName.toLowerCase().includes(q)
        || user.email.toLowerCase().includes(q)
        || effectiveRole.toLowerCase().includes(q)
        || user.status.toLowerCase().includes(q);

      const matchesRole = roleFilter === 'ALL' || effectiveRole === roleFilter;
      const matchesStatus = statusFilter === 'ALL' || user.status === statusFilter;
      const matchesDept = departmentFilter === 'ALL' || (user.department === departmentFilter);

      return matchesQuery && matchesRole && matchesStatus && matchesDept;
    });

    // Apply sorting
    if (sortField) {
      filtered = [...filtered].sort((a, b) => {
        let aVal: string | number = '';
        let bVal: string | number = '';

        if (sortField === 'id') {
          aVal = getUserIdShort(a.id);
          bVal = getUserIdShort(b.id);
        } else if (sortField === 'fullName') {
          aVal = a.fullName.toLowerCase();
          bVal = b.fullName.toLowerCase();
        } else if (sortField === 'department') {
          aVal = (a.department || '').toLowerCase();
          bVal = (b.department || '').toLowerCase();
        } else if (sortField === 'manager') {
          aVal = (managers[a.id]?.fullName || '').toLowerCase();
          bVal = (managers[b.id]?.fullName || '').toLowerCase();
        } else if (sortField === 'role') {
          aVal = getEffectiveRoleForUser(a);
          bVal = getEffectiveRoleForUser(b);
        } else if (sortField === 'status') {
          aVal = a.status;
          bVal = b.status;
        } else if (sortField === 'lastLoginAt') {
          aVal = (a.lastLoginAt || '').toString();
          bVal = (b.lastLoginAt || '').toString();
        }

        if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
        return 0;
      });
    } else {
      // Default sort: department → manager first → name
      filtered = [...filtered].sort((a, b) => {
        const aDept = (a.department || 'Z').toLowerCase();
        const bDept = (b.department || 'Z').toLowerCase();
        if (aDept !== bDept) return aDept.localeCompare(bDept);
        const aPriority = ROLE_SORT_PRIORITY[getEffectiveRoleForUser(a)] ?? 99;
        const bPriority = ROLE_SORT_PRIORITY[getEffectiveRoleForUser(b)] ?? 99;
        if (aPriority !== bPriority) return aPriority - bPriority;
        return a.fullName.toLowerCase().localeCompare(b.fullName.toLowerCase());
      });
    }

    return filtered;
  }, [users, query, roleFilter, statusFilter, departmentFilter, sortField, sortDir, managers]);

  const handleRoleChange = async (userId: string, role: BusinessRole) => {
    if (!canManage) return;
    try {
      await authApi.updateUserRole(userId, role);
      setUsers((prev) => prev.map((user) => (user.id === userId ? { ...user, role } : user)));
      toast.success('User role updated');
    } catch {
      toast.error('Failed to update role');
    }
  };

  const handleStatusChange = async (userId: string, status: UserStatus) => {
    if (!canManage) return;
    try {
      await authApi.updateUserStatus(userId, status);
      setUsers((prev) => prev.map((user) => (user.id === userId ? { ...user, status } : user)));
      toast.success('User status updated');
    } catch {
      toast.error('Failed to update status');
    }
  };

  const openEditModal = (user: User) => {
    if (!canManage) {
      toast.error('You do not have permission to edit users');
      return;
    }
    setEditUserModal({ open: true, user });
  };

  const handleEditUserSave = (updatedUser: User, newManager: { id: string; fullName: string; email: string } | null) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === updatedUser.id ? updatedUser : u))
    );
    setManagers((prev) => ({
      ...prev,
      [updatedUser.id]: newManager,
    }));
    setEditUserModal({ open: false });
  };

  const handleExportExcel = async () => {
    if (filteredUsers.length === 0) {
      toast.error('No users to export');
      return;
    }

    try {
      const ExcelJS = (await import('exceljs')).default;
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Omnichannel Platform';
      workbook.created = new Date();

      const worksheet = workbook.addWorksheet('Users', {
        views: [{ state: 'frozen', ySplit: 4 }],
      });

      worksheet.columns = [
        { header: 'ID', key: 'id', width: 12 },
        { header: 'User', key: 'user', width: 34 },
        { header: 'Manager', key: 'manager', width: 30 },
        { header: 'Role', key: 'role', width: 18 },
        { header: 'Status', key: 'status', width: 12 },
        { header: 'Last Login', key: 'lastLoginAt', width: 22 },
      ];

      worksheet.mergeCells('A1:F1');
      const titleCell = worksheet.getCell('A1');
      titleCell.value = 'USERS EXPORT';
      titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
      titleCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1E40AF' },
      };
      worksheet.getRow(1).height = 28;

      worksheet.mergeCells('A2:F2');
      const filters = [
        query.trim() ? `Search: ${query.trim()}` : null,
        roleFilter !== 'ALL' ? `Role: ${roleFilter}` : null,
        statusFilter !== 'ALL' ? `Status: ${statusFilter}` : null,
        departmentFilter !== 'ALL' ? `Department: ${departmentFilter}` : null,
      ].filter(Boolean).join(' | ') || 'No filters';
      worksheet.getCell('A2').value = `Generated: ${new Date().toLocaleString()} | ${filters}`;
      worksheet.getCell('A2').font = { name: 'Calibri', size: 11, color: { argb: 'FF475569' } };
      worksheet.getCell('A2').alignment = { horizontal: 'left', vertical: 'middle' };
      worksheet.getRow(2).height = 20;

      const headerRow = worksheet.getRow(4);
      headerRow.values = ['ID', 'User', 'Manager', 'Role', 'Status', 'Last Login'];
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

      let currentExportDept: string | null = null;

      filteredUsers.forEach((user, index) => {
        const dept = user.department || 'No Department';
        if (dept !== currentExportDept) {
          const groupRow = worksheet.addRow({
            id: `Department: ${dept}`,
          });
          worksheet.mergeCells(`A${groupRow.number}:F${groupRow.number}`);
          const groupCell = groupRow.getCell(1);
          groupCell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF334155' } };
          groupCell.alignment = { horizontal: 'left', vertical: 'middle' };
          groupCell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF1F5F9' },
          };
          groupCell.border = {
            top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          };
          currentExportDept = dept;
        }

        const effectiveRole = getEffectiveRoleForUser(user);
        const managerName = managers[user.id]
          ? `${managers[user.id]?.fullName}\n${managers[user.id]?.email}`
          : '—';
        const row = worksheet.addRow({
          id: getUserIdShort(user.id),
          user: `${user.fullName}\n${user.email}`,
          manager: managerName,
          role: ROLE_LABELS[effectiveRole],
          status: user.status,
          lastLoginAt: user.lastLoginAt ? formatRelativeTime(user.lastLoginAt) : 'Never',
        });

        row.eachCell((cell) => {
          cell.font = { name: 'Calibri', size: 11, color: { argb: 'FF1F2937' } };
          cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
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
        row.height = 34;
      });

      worksheet.autoFilter = {
        from: 'A4',
        to: 'F4',
      };

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');

      link.href = url;
      link.setAttribute('download', `users-export-${timestamp}.xlsx`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success(`Exported ${filteredUsers.length} user(s)`);
    } catch {
      toast.error('Failed to export Excel file');
    }
  };

  // Get unique departments
  const uniqueDepartments = useMemo(() => {
    const depts = new Set<string>();
    getDepartmentOptions().forEach((dept) => depts.add(dept));
    users.forEach((u) => {
      if (u.department) depts.add(u.department);
    });
    return Array.from(depts).sort();
  }, [users]);

  // Get manager options for dropdowns (filter by manager roles)
  const managerOptions = useMemo(
    () =>
      users.filter((u) => {
        const role = getEffectiveRoleForUser(u);
        return role === 'AGENT_MANAGER' || role === 'MARKETING_MANAGER';
      }),
    [users]
  );

  const paginatedUsers = useMemo(
    () => filteredUsers.slice(page * pageSize, (page + 1) * pageSize),
    [filteredUsers, page, pageSize]
  );

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setPage(0);
  };

  const toggleSort = (field: 'id' | 'fullName' | 'department' | 'manager' | 'role' | 'status' | 'lastLoginAt') => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  function SortableHeader({ label, field }: { label: string; field: 'id' | 'fullName' | 'department' | 'manager' | 'role' | 'status' | 'lastLoginAt' }) {
    const isActive = sortField === field;
    return (
      <button
        onClick={() => toggleSort(field)}
        className="flex items-center gap-1 font-semibold text-gray-700 hover:text-gray-900 group transition-colors"
      >
        {label}
        <span className={cn('transition-opacity', isActive ? 'opacity-100 text-blue-600' : 'opacity-0 group-hover:opacity-50')}>
          {isActive && sortDir === 'desc' ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </span>
      </button>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#173057] via-[#1f4d8f] to-[#2d6dc8] px-6 py-5 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">User Management</h1>
            <p className="text-sm text-white/80 mt-1">
              Manage user roles, account status, and access level in one place.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 min-w-[280px]">
            <StatPill icon={<Users className="w-4 h-4" />} label="Users" value={stats.total} />
            <StatPill icon={<CheckCircle2 className="w-4 h-4" />} label="Active" value={stats.active} />
            <StatPill icon={<UserX className="w-4 h-4" />} label="Inactive" value={stats.inactive} />
            <StatPill icon={<Lock className="w-4 h-4" />} label="Locked" value={stats.locked} />
          </div>
        </div>
      </div>

      {!canManage && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          You have view-only access. Only users with User Management update permission can edit users.
        </div>
      )}

      <div className="card">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="relative lg:col-span-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, email, role, status"
              className="input-field pl-9"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
              className="input-field"
            >
              <option value="ALL">All Roles</option>
              {BUSINESS_ROLES.map((role) => (
                <option key={role} value={role}>{ROLE_LABELS[role]}</option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="input-field"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="LOCKED">LOCKED</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value as DepartmentFilter)}
              className="input-field"
            >
              <option value="ALL">All Departments</option>
              {uniqueDepartments.map((dept) => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <button
              onClick={handleExportExcel}
              disabled={filteredUsers.length === 0}
              className="input-field bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors w-full flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
          <span className="inline-flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" />
            Showing {filteredUsers.length} / {users.length} users
            {filteredUsers.length !== users.length && (
              <span className="text-gray-400">(filtered)</span>
            )}
          </span>
          {(query || roleFilter !== 'ALL' || statusFilter !== 'ALL' || departmentFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setRoleFilter('ALL');
                setStatusFilter('ALL');
                setDepartmentFilter('ALL');
              }}
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="divide-y divide-gray-100">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="px-6 py-4 animate-pulse flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gray-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 bg-gray-200 rounded w-40" />
                  <div className="h-3 bg-gray-100 rounded w-64" />
                </div>
                <div className="h-8 bg-gray-100 rounded w-44" />
              </div>
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center text-gray-500 text-sm">
            <Users className="w-8 h-8 mx-auto text-gray-300 mb-2" />
            <p className="font-medium text-gray-700">No users found</p>
            <p className="text-gray-500 mt-1">Try adjusting your search or filters.</p>
          </div>
        ) : paginatedUsers.length === 0 ? (
          <div className="py-16 text-center text-gray-500 text-sm">
            <Users className="w-8 h-8 mx-auto text-gray-300 mb-2" />
            <p className="font-medium text-gray-700">No users found</p>
            <p className="text-gray-500 mt-1">Try adjusting your search or filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
                <thead className="bg-gray-50/80 sticky top-0 z-10">
                <tr className="border-b border-gray-100">
                  <th className="px-6 py-3 text-left"><SortableHeader label="ID" field="id" /></th>
                  <th className="px-6 py-3 text-left"><SortableHeader label="User" field="fullName" /></th>
                  <th className="px-6 py-3 text-left"><SortableHeader label="Manager" field="manager" /></th>
                  <th className="px-6 py-3 text-left"><SortableHeader label="Role" field="role" /></th>
                  <th className="px-6 py-3 text-left"><SortableHeader label="Status" field="status" /></th>
                  <th className="px-6 py-3 text-left"><SortableHeader label="Last Login" field="lastLoginAt" /></th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
                <tbody>
                {paginatedUsers.map((user, idx) => {
                  const effectiveRole = getEffectiveRoleForUser(user);
                  const manager = managers[user.id];
                  const currentDept = user.department || 'No Department';
                  const prevDept = idx > 0 ? (paginatedUsers[idx - 1].department || 'No Department') : null;
                  const isDeptChange = currentDept !== prevDept;

                    return (
                      <React.Fragment key={user.id}>
                      {isDeptChange && (
                        <tr className="bg-gray-50/60 border-t-2 border-b border-gray-200">
                          <td colSpan={7} className="px-6 py-2.5">
                            <div className="flex items-center gap-2">
                              <Building2 className="w-4 h-4 text-gray-600" />
                              <span className="font-semibold text-gray-700">{currentDept}</span>
                              <span className="ml-auto text-xs text-gray-500 bg-white rounded px-2 py-1 border border-gray-200">
                                {filteredUsers.filter((u) => (u.department || 'No Department') === currentDept).length} users
                              </span>
                            </div>
                          </td>
                        </tr>
                      )}
                      <tr className="border-b border-gray-100 hover:bg-blue-50/30 transition-colors">
                        <td className="px-6 py-4 font-mono text-sm font-semibold text-blue-600">{getUserIdShort(user.id)}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <Avatar name={user.fullName} src={user.avatar} size="sm" />
                            <div>
                              <p className="font-medium text-gray-800 leading-tight">{user.fullName}</p>
                              <p className="text-gray-500 mt-0.5">{user.email}</p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4 text-sm">
                          {manager ? (
                            <div className="flex flex-col">
                              <p className="font-medium text-gray-800">{manager.fullName}</p>
                              <p className="text-gray-500 text-xs">{manager.email}</p>
                            </div>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Badge className={ROLE_BADGE_CLASS[effectiveRole]}>{ROLE_LABELS[effectiveRole]}</Badge>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Badge variant={STATUS_BADGE_VARIANT[user.status]} dot>{user.status}</Badge>
                          </div>
                        </td>

                        <td className="px-6 py-4 text-gray-500">
                          <span className="inline-flex items-center gap-1.5">
                            <Shield className="w-3.5 h-3.5 text-gray-400" />
                            {user.lastLoginAt ? formatRelativeTime(user.lastLoginAt) : 'Never'}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openEditModal(user)}
                              disabled={!canManage}
                              className="inline-flex items-center gap-2 text-xs font-medium text-blue-600 hover:text-blue-700 px-3 py-1.5 rounded-md border border-blue-200 hover:bg-blue-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              Edit
                            </button>


                          </div>
                        </td>
                        </tr>
                      </React.Fragment>
                  );
                })}
              </tbody>
            </table>
            <Pagination
              page={page}
              totalPages={Math.ceil(filteredUsers.length / pageSize)}
              totalElements={filteredUsers.length}
              size={pageSize}
              onPageChange={setPage}
              pageSizeOptions={pageSizeOptions}
              onPageSizeChange={handlePageSizeChange}
            />
          </div>
        )}
      </div>

      {/* Edit User Modal */}
      {editUserModal.user && (
        <EditUserModal
          open={editUserModal.open}
          onClose={() => setEditUserModal({ open: false })}
          user={editUserModal.user}
          manager={managers[editUserModal.user.id] || null}
          onSave={handleEditUserSave}
          availableManagers={managerOptions}
        />
      )}
    </div>
  );
}

function StatPill({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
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
