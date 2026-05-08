import { Fragment, useEffect, useMemo, useState } from 'react';
import { ShieldCheck, Save, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppSelector } from '../../hooks';
import { authApi } from '../../services/api';
import {
  BUSINESS_ROLES,
  FEATURE_GROUPS,
  FEATURE_LABELS,
  PermissionAction,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  RolePermissionMatrix,
  canAccessAction,
  cachePermissionMatrixFromApi,
  getDefaultPermissionMatrix,
  getPermissionMatrix,
  savePermissionMatrix,
  toApiRolePermissionsPayload,
} from '../../utils/rbac';

const ACTIONS: Array<{ key: PermissionAction; label: string }> = [
  { key: 'view', label: 'V' },
  { key: 'create', label: 'C' },
  { key: 'update', label: 'U' },
  { key: 'delete', label: 'D' },
];

export default function RoleManagement() {
  const user = useAppSelector((s) => s.auth.user);
  const [permissions, setPermissions] = useState<RolePermissionMatrix>(getPermissionMatrix);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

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

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Role Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Configure view/create/update/delete permissions for each role.
          </p>
        </div>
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
      </div>

      {!canEdit && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          You have view-only access. Only users with Role Management update permission can edit this matrix.
        </div>
      )}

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
    </div>
  );
}
