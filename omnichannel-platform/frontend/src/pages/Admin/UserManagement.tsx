import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Filter,
  Lock,
  Search,
  Shield,
  Users,
  UserX,
  History,
  Building2,
  Edit2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import ManagerHistoryModal from '../../components/admin/ManagerHistoryModal';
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
import { formatRelativeTime } from '../../utils/format';

const ROLE_BADGE_VARIANT: Record<BusinessRole, 'primary' | 'success' | 'warning' | 'default'> = {
  SYSTEM_ADMIN: 'primary',
  AGENT_MANAGER: 'warning',
  AGENT: 'default',
  MARKETING_MANAGER: 'success',
  MARKETER: 'default',
};

const STATUS_BADGE_VARIANT: Record<UserStatus, 'success' | 'warning' | 'danger'> = {
  ACTIVE: 'success',
  INACTIVE: 'warning',
  LOCKED: 'danger',
};

type RoleFilter = 'ALL' | BusinessRole;
type StatusFilter = 'ALL' | UserStatus;

export default function UserManagement() {
  const currentUser = useAppSelector((s) => s.auth.user);
  const canManage = canAccessAction(currentUser, 'userManagement', 'update');

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [managers, setManagers] = useState<Record<string, { id: string; fullName: string; email: string } | null>>({});
  const [managerHistoryModal, setManagerHistoryModal] = useState<{
    isOpen: boolean;
    userId?: string;
    userName?: string;
    userType?: 'agent' | 'marketer';
  }>({
    isOpen: false,
  });

  const [editUserModal, setEditUserModal] = useState<{
    open: boolean;
    user?: User;
  }>({
    open: false,
  });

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

  const stats = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.status === 'ACTIVE').length;
    const inactive = users.filter((u) => u.status === 'INACTIVE').length;
    const locked = users.filter((u) => u.status === 'LOCKED').length;
    return { total, active, inactive, locked };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();

    return users.filter((user) => {
      const effectiveRole = getEffectiveRoleForUser(user);
      const matchesQuery = !q
        || user.fullName.toLowerCase().includes(q)
        || user.email.toLowerCase().includes(q)
        || effectiveRole.toLowerCase().includes(q)
        || user.status.toLowerCase().includes(q);

      const matchesRole = roleFilter === 'ALL' || effectiveRole === roleFilter;
      const matchesStatus = statusFilter === 'ALL' || user.status === statusFilter;

      return matchesQuery && matchesRole && matchesStatus;
    });
  }, [users, query, roleFilter, statusFilter]);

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

  const openManagerHistory = (user: User) => {
    const effectiveRole = getEffectiveRoleForUser(user);
    if (effectiveRole === 'AGENT') {
      setManagerHistoryModal({
        isOpen: true,
        userId: user.id,
        userName: user.fullName,
        userType: 'agent',
      });
    } else if (effectiveRole === 'MARKETER') {
      setManagerHistoryModal({
        isOpen: true,
        userId: user.id,
        userName: user.fullName,
        userType: 'marketer',
      });
    }
  };

  const openEditModal = (user: User) => {
    if (!canManage) {
      toast.error('You do not have permission to edit users');
      return;
    }
    setEditUserModal({ open: true, user });
  };

  const handleEditUserSave = (updatedUser: User) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === updatedUser.id ? updatedUser : u))
    );
    setEditUserModal({ open: false });
  };

  // Get manager options for dropdowns (filter by manager roles)
  const managerOptions = useMemo(
    () =>
      users.filter((u) => {
        const role = getEffectiveRoleForUser(u);
        return role === 'AGENT_MANAGER' || role === 'MARKETING_MANAGER';
      }),
    [users]
  );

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
          <div className="relative lg:col-span-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, email, role, status"
              className="input-field pl-9"
            />
          </div>

          <div className="lg:col-span-3">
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

          <div className="lg:col-span-3">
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
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
          <span className="inline-flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" />
            Showing {filteredUsers.length} / {users.length} users
          </span>
          {(query || roleFilter !== 'ALL' || statusFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setRoleFilter('ALL');
                setStatusFilter('ALL');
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
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50/80">
                <tr className="border-b border-gray-100">
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">User</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Department</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Manager</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Role</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Status</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Last Login</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => {
                  const effectiveRole = getEffectiveRoleForUser(user);
                  const manager = managers[user.id];

                  return (
                    <tr key={user.id} className="border-b border-gray-100 hover:bg-blue-50/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={user.fullName} src={user.avatar} size="sm" />
                          <div>
                            <p className="font-medium text-gray-800 leading-tight">{user.fullName}</p>
                            <p className="text-gray-500 mt-0.5">{user.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-sm text-gray-600">
                        <div className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-gray-400" />
                          {user.department || '—'}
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
                          <Badge variant={ROLE_BADGE_VARIANT[effectiveRole]}>{ROLE_LABELS[effectiveRole]}</Badge>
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

                          {(effectiveRole === 'AGENT' || effectiveRole === 'MARKETER') && (
                            <button
                              onClick={() => openManagerHistory(user)}
                              className="inline-flex items-center gap-2 text-xs font-medium text-emerald-600 hover:text-emerald-700 px-3 py-1.5 rounded-md border border-emerald-200 hover:bg-emerald-50 transition-colors"
                            >
                              <History className="w-3.5 h-3.5" />
                              History
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manager History Modal */}
      {managerHistoryModal.userId && (
        <ManagerHistoryModal
          open={managerHistoryModal.isOpen}
          onClose={() => setManagerHistoryModal({ isOpen: false })}
          userId={managerHistoryModal.userId}
          userName={managerHistoryModal.userName || ''}
          userType={managerHistoryModal.userType as 'agent' | 'marketer'}
        />
      )}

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
