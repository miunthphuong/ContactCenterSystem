import { Fragment, useEffect, useMemo, useState } from 'react';
import { ShieldCheck, Save, RotateCcw, Users, Settings2, Trash2, CheckCircle2, Circle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppSelector } from '../../hooks';
import { authApi } from '../../services/api';
import { User } from '../../types';
import {
  BUSINESS_ROLES,
  FEATURE_GROUPS,
  FEATURE_KEYS,
  FEATURE_LABELS,
  PermissionAction,
  PermissionActions,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  RolePermissionMatrix,
  ServerUserPageAccessDto,
  UserPageAccessConfig,
  canAccessAction,
  cachePermissionMatrixFromApi,
  cacheUserPageAccessFromApi,
  clearUserPageAccessCache,
  getDefaultPermissionMatrix,
  getPermissionMatrix,
  savePermissionMatrix,
  toApiRolePermissionsPayload,
  toApiUserPageAccessPayload,
  getUserPageAccess,
} from '../../utils/rbac';

const ACTIONS: Array<{ key: PermissionAction; label: string }> = [
  { key: 'view', label: 'V' },
  { key: 'create', label: 'C' },
  { key: 'update', label: 'U' },
  { key: 'delete', label: 'D' },
];

// ── User page access configure modal ─────────────────────────────────────────

interface UserPageAccessModalProps {
  user: User;
  onClose: () => void;
  onSaved: (userId: string, config: UserPageAccessConfig) => void;
}

const VCUD: Array<{ key: PermissionAction; label: string }> = [
  { key: 'view', label: 'V' },
  { key: 'create', label: 'C' },
  { key: 'update', label: 'U' },
  { key: 'delete', label: 'D' },
];

function buildDefaultAccess(): Record<string, PermissionActions> {
  return FEATURE_KEYS.reduce((acc, k) => {
    acc[k] = { view: true, create: false, update: false, delete: false };
    return acc;
  }, {} as Record<string, PermissionActions>);
}

function UserPageAccessModal({ user, onClose, onSaved }: UserPageAccessModalProps) {
  const cached = getUserPageAccess(user.id);
  const [access, setAccess] = useState<Record<string, PermissionActions>>(() => {
    if (cached.configured) {
      // Merge cached with defaults to ensure all keys present
      const base = buildDefaultAccess();
      FEATURE_KEYS.forEach((k) => {
        if (cached.access[k]) base[k] = { ...cached.access[k] };
      });
      return base;
    }
    return buildDefaultAccess();
  });
  const [saving, setSaving] = useState(false);
  const [isOverride] = useState(cached.configured);

  const toggle = (feature: string, action: PermissionAction) => {
    setAccess((prev) => {
      const current = { ...prev[feature] };
      current[action] = !current[action];
      // V off → clear all; C/U/D on → V on
      if (action === 'view' && !current.view) {
        current.create = false;
        current.update = false;
        current.delete = false;
      } else if (action !== 'view' && current[action]) {
        current.view = true;
      }
      return { ...prev, [feature]: current };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = toApiUserPageAccessPayload(access as Record<import('../../utils/rbac').FeatureKey, PermissionActions>);
      const res = await authApi.updateUserPageAccess(user.id, payload);
      const dto: ServerUserPageAccessDto = res.data?.data;
      cacheUserPageAccessFromApi(user.id, dto);
      onSaved(user.id, getUserPageAccess(user.id));
      toast.success(`Page access saved for ${user.fullName}`);
      onClose();
    } catch {
      toast.error('Failed to save page access');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveOverride = async () => {
    setSaving(true);
    try {
      await authApi.clearUserPageAccess(user.id);
      clearUserPageAccessCache(user.id);
      onSaved(user.id, { configured: false, access: {} as Record<import('../../utils/rbac').FeatureKey, PermissionActions> });
      toast.success(`Override removed — ${user.fullName} will use role permissions`);
      onClose();
    } catch {
      toast.error('Failed to remove override');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">User Page Access</p>
            <h3 className="text-base font-semibold text-gray-900 mt-0.5">{user.fullName}</h3>
            <p className="text-xs text-gray-400">{ROLE_LABELS[user.role as keyof typeof ROLE_LABELS] ?? user.role}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
        </div>

        <div className="px-6 py-2.5 bg-amber-50 border-b border-amber-100 flex-shrink-0">
          <p className="text-xs text-amber-700">
            Configure per-page VCUD access for this user. These settings override their role permissions. V = View · C = Create · U = Update · D = Delete
          </p>
        </div>

        {/* Table */}
        <div className="overflow-y-auto flex-1">
          <table className="min-w-full text-sm">
            <thead className="sticky top-0 bg-white border-b border-gray-100 z-10">
              <tr>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">Page</th>
                {VCUD.map((a) => (
                  <th key={a.key} className="px-2 py-2.5 text-center text-xs font-semibold text-gray-500 w-10">{a.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FEATURE_GROUPS.map((group) => (
                <Fragment key={group.title}>
                  <tr className="bg-gray-50/80">
                    <td colSpan={5} className="px-4 py-1.5 text-[10px] uppercase tracking-wide text-gray-400 font-semibold">
                      {group.title}
                    </td>
                  </tr>
                  {group.features.map((feature) => {
                    const row = access[feature] ?? { view: false, create: false, update: false, delete: false };
                    return (
                      <tr key={feature} className="border-b border-gray-50 hover:bg-gray-50/50">
                        <td className="px-4 py-2 text-gray-700 text-sm">{FEATURE_LABELS[feature]}</td>
                        {VCUD.map((a) => (
                          <td key={a.key} className="px-2 py-2 text-center">
                            <input
                              type="checkbox"
                              checked={Boolean(row[a.key])}
                              onChange={() => toggle(feature, a.key)}
                              className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={handleRemoveOverride}
            disabled={saving || !isOverride}
            className="flex items-center gap-1.5 text-sm text-red-600 hover:text-red-700 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Trash2 className="w-3.5 h-3.5" /> Remove Override
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} disabled={saving} className="btn-secondary text-sm px-4 py-2">
              Cancel
            </button>
            <button type="button" onClick={handleSave} disabled={saving} className="btn-primary text-sm px-4 py-2">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function RoleManagement() {
  const user = useAppSelector((s) => s.auth.user);
  const [permissions, setPermissions] = useState<RolePermissionMatrix>(getPermissionMatrix);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'roles' | 'users'>('roles');

  // User page access tab state
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [configureUser, setConfigureUser] = useState<User | null>(null);
  // Track per-user override status in local state so table updates without full reload
  const [overrideStatus, setOverrideStatus] = useState<Record<string, boolean>>({});

  const canEdit = canAccessAction(user, 'roleManagement', 'update');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const response = await authApi.getRolePermissions();
        const payload = response.data?.data || [];
        cachePermissionMatrixFromApi(payload);
        setPermissions(getPermissionMatrix());
      } catch {
        toast.error('Failed to load permission matrix');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const loadUsers = async () => {
    if (allUsers.length > 0) return;
    setUsersLoading(true);
    try {
      const res = await authApi.getUsers(0, 200);
      const users: User[] = res.data?.data?.content || [];
      setAllUsers(users);
      // Load override status from cache (already fetched by App.tsx for current user)
      // For other users, check localStorage directly
      const statusMap: Record<string, boolean> = {};
      users.forEach((u) => {
        statusMap[u.id] = getUserPageAccess(u.id).configured;
      });
      setOverrideStatus(statusMap);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'users') loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // Load page-access status for each user from API when the tab opens
  useEffect(() => {
    if (activeTab !== 'users' || allUsers.length === 0) return;
    allUsers.forEach((u) => {
      authApi.getUserPageAccess(u.id)
        .then((res) => {
          const dto: ServerUserPageAccessDto = res.data?.data;
          if (dto) {
            cacheUserPageAccessFromApi(u.id, dto);
            setOverrideStatus((prev) => ({ ...prev, [u.id]: dto.hasOverride }));
          }
        })
        .catch(() => {/* silent */});
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allUsers]);

  const roleSummary = useMemo(() => {
    return BUSINESS_ROLES.map((role) => ({
      role,
      total: Object.values(permissions[role]).filter((item) => item.view).length,
    }));
  }, [permissions]);

  const togglePermission = (role: (typeof BUSINESS_ROLES)[number], feature: keyof (typeof FEATURE_LABELS), action: PermissionAction) => {
    if (!canEdit) return;

    setPermissions((prev) => {
      const next: RolePermissionMatrix = {
        ...prev,
        [role]: {
          ...prev[role],
          [feature]: {
            ...prev[role][feature],
            [action]: !prev[role][feature][action],
          },
        },
      };

      // Ensure non-view actions imply view.
      if ((action === 'create' || action === 'update' || action === 'delete') && next[role][feature][action]) {
        next[role][feature].view = true;
      }

      // Turning off view disables all write actions.
      if (action === 'view' && !next[role][feature].view) {
        next[role][feature].create = false;
        next[role][feature].update = false;
        next[role][feature].delete = false;
      }

      return next;
    });
  };

  const handleSave = async () => {
    if (!canEdit) return;

    setSaving(true);
    try {
      await Promise.all(
        BUSINESS_ROLES.map((role) =>
          authApi.updateRolePermissions(role, toApiRolePermissionsPayload(permissions, role))
        )
      );
      savePermissionMatrix(permissions);
      toast.success('Role permissions saved');
    } catch {
      toast.error('Failed to save role permissions');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (!canEdit) return;
    const fallback = getDefaultPermissionMatrix();
    setPermissions(fallback);
    savePermissionMatrix(fallback);
    toast.success('Reset local matrix to defaults. Click Save to persist on server.');
  };

  const filteredUsers = allUsers.filter((u) => {
    const q = userSearch.toLowerCase();
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.department ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Role Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Configure permissions for each role, and set individual page access per user.
          </p>
        </div>
        {activeTab === 'roles' && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleReset}
              disabled={!canEdit || saving || loading}
              className="btn-secondary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!canEdit || saving || loading}
              className="btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Permissions'}
            </button>
          </div>
        )}
      </div>

      {!canEdit && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          You have view-only access. Only users with Role Management update permission can edit this matrix.
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          type="button"
          onClick={() => setActiveTab('roles')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'roles'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <ShieldCheck className="w-4 h-4" /> Role Permissions
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'users'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Users className="w-4 h-4" /> User Page Access
        </button>
      </div>

      {/* ── Tab: Role Permissions ── */}
      {activeTab === 'roles' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
            {roleSummary.map(({ role, total }) => (
              <div key={role} className="card">
                <div className="flex items-center gap-2 mb-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  <h3 className="text-sm font-semibold text-gray-900">{ROLE_LABELS[role]}</h3>
                </div>
                <p className="text-xs text-gray-500 min-h-[38px]">{ROLE_DESCRIPTIONS[role]}</p>
                <p className="mt-2 text-xs font-medium text-blue-700">{total} pages visible</p>
              </div>
            ))}
          </div>

          <div className="card overflow-x-auto">
            {loading ? (
              <p className="text-sm text-gray-500 py-8 text-center">Loading permission matrix...</p>
            ) : (
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="px-3 py-3 text-left font-semibold text-gray-700 min-w-[220px]">Feature / Page</th>
                    {BUSINESS_ROLES.map((role) => (
                      <th key={role} className="px-3 py-3 text-center font-semibold text-gray-700 whitespace-nowrap">
                        {ROLE_LABELS[role]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {FEATURE_GROUPS.map((group) => (
                    <Fragment key={group.title}>
                      <tr className="bg-gray-50/80">
                        <td colSpan={BUSINESS_ROLES.length + 1} className="px-3 py-2 text-xs uppercase tracking-wide text-gray-500 font-semibold">
                          {group.title}
                        </td>
                      </tr>
                      {group.features.map((feature) => (
                        <tr key={feature} className="border-b border-gray-50">
                          <td className="px-3 py-2.5 text-gray-700">{FEATURE_LABELS[feature]}</td>
                          {BUSINESS_ROLES.map((role) => (
                            <td key={`${role}-${feature}`} className="px-3 py-2.5 text-center">
                              <div className="inline-flex items-center gap-2">
                                {ACTIONS.map((action) => (
                                  <label key={`${role}-${feature}-${action.key}`} className="inline-flex items-center gap-1 text-[11px] text-gray-500">
                                    <input
                                      type="checkbox"
                                      checked={permissions[role][feature][action.key]}
                                      onChange={() => togglePermission(role, feature, action.key)}
                                      disabled={!canEdit}
                                      className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 disabled:cursor-not-allowed"
                                    />
                                    {action.label}
                                  </label>
                                ))}
                              </div>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {/* ── Tab: User Page Access ── */}
      {activeTab === 'users' && (
        <div className="card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <input
              type="text"
              placeholder="Search by name, email or department…"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              className="input-field flex-1"
            />
            <p className="text-xs text-gray-500 whitespace-nowrap">
              {filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''}
            </p>
          </div>

          {usersLoading ? (
            <p className="text-sm text-gray-500 py-8 text-center">Loading users…</p>
          ) : filteredUsers.length === 0 ? (
            <p className="text-sm text-gray-400 py-8 text-center">No users found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="px-3 py-3 text-left font-semibold text-gray-700">User</th>
                    <th className="px-3 py-3 text-left font-semibold text-gray-700">Role</th>
                    <th className="px-3 py-3 text-center font-semibold text-gray-700">Access Config</th>
                    {canEdit && <th className="px-3 py-3 text-center font-semibold text-gray-700">Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => {
                    const hasOverride = overrideStatus[u.id] ?? false;
                    return (
                      <tr key={u.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                        <td className="px-3 py-2.5">
                          <p className="font-medium text-gray-900">{u.fullName}</p>
                          <p className="text-xs text-gray-400">{u.email}</p>
                        </td>
                        <td className="px-3 py-2.5 text-gray-600 whitespace-nowrap">
                          {ROLE_LABELS[u.role as keyof typeof ROLE_LABELS] ?? u.role}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          {hasOverride ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 text-blue-700 px-2.5 py-0.5 text-xs font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Custom
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 text-gray-500 px-2.5 py-0.5 text-xs font-medium">
                              <Circle className="w-3.5 h-3.5" /> By Role
                            </span>
                          )}
                        </td>
                        {canEdit && (
                          <td className="px-3 py-2.5 text-center">
                            <button
                              type="button"
                              onClick={() => setConfigureUser(u)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                            >
                              <Settings2 className="w-3.5 h-3.5" />
                              Configure
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Configure modal */}
      {configureUser && (
        <UserPageAccessModal
          user={configureUser}
          onClose={() => setConfigureUser(null)}
          onSaved={(userId, config) => {
            setOverrideStatus((prev) => ({ ...prev, [userId]: config.configured }));
          }}
        />
      )}
    </div>
  );
}
