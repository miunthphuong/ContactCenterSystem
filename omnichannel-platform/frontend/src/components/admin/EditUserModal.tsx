import { useEffect, useState } from 'react';
import { AlertCircle, Calendar, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal';
import { authApi } from '../../services/api';
import { User, UserHistoryItem, UserStatus } from '../../types';
import { BUSINESS_ROLES, ROLE_LABELS, getEffectiveRoleForUser } from '../../utils/rbac';
import { getDepartmentOptions } from '../../utils/adminSettings';
import type { BusinessRole } from '../../utils/rbac';

interface EditUserModalProps {
  open: boolean;
  onClose: () => void;
  user: User;
  manager: { id: string; fullName: string; email: string } | null;
  onSave: (updatedUser: User, newManager: { id: string; fullName: string; email: string } | null) => void;
  availableManagers: User[];
}

export default function EditUserModal({
  open,
  onClose,
  user,
  manager,
  onSave,
  availableManagers,
}: EditUserModalProps) {
  const [formData, setFormData] = useState<{
    fullName: string;
    email: string;
    phone: string;
    department: string;
    role: string;
    status: UserStatus;
    managerId: string;
  }>({
    fullName: user.fullName,
    email: user.email,
    phone: user.phone || '',
    department: user.department || '',
    role: getEffectiveRoleForUser(user),
    status: user.status,
    managerId: manager?.id || '',
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<'details' | 'history'>('details');

  // History state
  const [history, setHistory] = useState<UserHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const configuredDepartments = getDepartmentOptions();
  const departmentOptions = formData.department && !configuredDepartments.includes(formData.department)
    ? [...configuredDepartments, formData.department]
    : configuredDepartments;

  useEffect(() => {
    if (open) {
      setFormData({
        fullName: user.fullName,
        email: user.email,
        phone: user.phone || '',
        department: user.department || '',
        role: getEffectiveRoleForUser(user),
        status: user.status,
        managerId: manager?.id || '',
      });
      setErrors({});
      setActiveTab('details');
      setHistory([]);
    }
  }, [open, user, manager]);

  const loadHistory = async () => {
    setHistoryLoading(true);
    try {
      const response = await authApi.getUserHistory(user.id);
      setHistory(response.data?.data || []);
    } catch {
      toast.error('Failed to load user history');
    } finally {
      setHistoryLoading(false);
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      // Update role
      if (formData.role !== getEffectiveRoleForUser(user)) {
        await authApi.updateUserRole(user.id, formData.role as BusinessRole);
      }

      // Update status
      if (formData.status !== user.status) {
        await authApi.updateUserStatus(user.id, formData.status as UserStatus);
      }

      // Update manager assignment if it's an agent or marketer
      const effectiveRole = getEffectiveRoleForUser(user);
      if ((effectiveRole === 'AGENT' || effectiveRole === 'MARKETER') && formData.managerId) {
        if (effectiveRole === 'AGENT') {
          await authApi.assignAgentManager(user.id, formData.managerId);
        } else if (effectiveRole === 'MARKETER') {
          await authApi.assignMarketerManager(user.id, formData.managerId);
        }
      }

      // Update basic info (department, phone, etc.)
      // This would need a dedicated endpoint
      const updatedUser: User = {
        ...user,
        fullName: formData.fullName,
        department: formData.department,
        phone: formData.phone,
        role: formData.role as BusinessRole,
        status: formData.status,
      };

      const newManagerInfo = formData.managerId
        ? (() => {
            const found = availableManagers.find((m) => m.id === formData.managerId);
            return found ? { id: found.id, fullName: found.fullName, email: found.email } : null;
          })()
        : null;

      onSave(updatedUser, newManagerInfo);
      toast.success('User updated successfully');
      onClose();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to update user');
    } finally {
      setLoading(false);
    }
  };

  const selectedManager = availableManagers.find((m) => m.id === formData.managerId);
  const effectiveRole = getEffectiveRoleForUser(user);
  const canAssignManager = formData.role === 'AGENT' || formData.role === 'MARKETER';

  const formatHistoryValue = (type: UserHistoryItem['type'], value?: string | null) => {
    if (!value) return 'Empty';
    if (type === 'ROLE' && value in ROLE_LABELS) {
      return ROLE_LABELS[value as BusinessRole];
    }
    return value;
  };

  const renderHistoryTitle = (item: UserHistoryItem) => {
    if (item.type === 'MANAGER') return item.newValue;
    return item.type === 'ROLE' ? 'Role' : 'Status';
  };

  const renderHistoryDescription = (item: UserHistoryItem) => {
    if (item.type === 'MANAGER') {
      return item.secondaryValue || 'Manager assignment';
    }

    if (!item.previousValue) {
      return `Initial ${item.type.toLowerCase()}: ${formatHistoryValue(item.type, item.newValue)}`;
    }

    return `Changed from ${formatHistoryValue(item.type, item.previousValue)} to ${formatHistoryValue(item.type, item.newValue)}`;
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit User" size="lg">
      <div className="space-y-4">

        <div className="flex border-b border-gray-200">
          <button
            type="button"
            onClick={() => setActiveTab('details')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'details'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Details
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('history'); if (history.length === 0) loadHistory(); }}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'history'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            History
          </button>
        </div>

        {/* ── Details tab ── */}
        {activeTab === 'details' && (
          <div className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                className="input-field"
                disabled={loading}
              />
              {errors.fullName && (
                <p className="mt-1 text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {errors.fullName}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                className="input-field"
                disabled={true}
              />
              <p className="mt-1 text-xs text-gray-500">Email cannot be changed</p>
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="input-field"
                disabled={loading}
              />
            </div>

            {/* Department */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
              <select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                className="input-field"
                disabled={loading}
              >
                {departmentOptions.map((department) => (
                  <option key={department} value={department}>{department}</option>
                ))}
              </select>
            </div>

            {/* Role */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="input-field"
                disabled={loading}
              >
                {BUSINESS_ROLES.map((role) => (
                  <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                ))}
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as UserStatus })}
                className="input-field"
                disabled={loading}
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="LOCKED">LOCKED</option>
              </select>
            </div>

            {/* Manager (quick select) */}
            {canAssignManager && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Manager</label>
                <select
                  value={formData.managerId}
                  onChange={(e) => setFormData({ ...formData, managerId: e.target.value })}
                  className="input-field"
                  disabled={loading}
                >
                  <option value="">Unassigned</option>
                  {availableManagers.map((m) => (
                    <option key={m.id} value={m.id}>{m.fullName} ({m.email})</option>
                  ))}
                </select>
                {selectedManager && (
                  <p className="mt-1 text-xs text-gray-500">Current: {selectedManager.fullName}</p>
                )}
              </div>
            )}

            {/* Buttons */}
            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
              <button type="button" onClick={onClose} disabled={loading} className="btn btn-secondary">
                Cancel
              </button>
              <button type="button" onClick={handleSave} disabled={loading} className="btn btn-primary">
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        )}

        {/* ── History tab ── */}
        {activeTab === 'history' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Current Role</p>
                <p className="mt-2 font-semibold text-gray-900">{ROLE_LABELS[effectiveRole]}</p>
              </div>
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Current Status</p>
                <p className="mt-2 font-semibold text-gray-900">{user.status}</p>
              </div>
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <div className="flex items-center gap-2 text-gray-600">
                  <Users className="w-4 h-4" />
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Current Manager</p>
                </div>
                <p className="mt-2 font-semibold text-gray-900">{manager?.fullName || 'Unassigned'}</p>
                {manager?.email && <p className="text-xs text-gray-500 mt-1">{manager.email}</p>}
              </div>
            </div>

            {/* History timeline */}
            <div>
              <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4" />
                User History
              </h3>
              {historyLoading ? (
                <div className="text-center py-6 text-gray-500 text-sm">Loading...</div>
              ) : history.length === 0 ? (
                <div className="text-center py-6 text-gray-500 text-sm">No history available yet</div>
              ) : (
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {history.map((item) => (
                    <div key={`${item.type}-${item.id}`} className="rounded-lg border border-gray-200 p-3 text-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium text-gray-800">{renderHistoryTitle(item)}</p>
                          <p className="text-gray-600 text-xs mt-0.5">{renderHistoryDescription(item)}</p>
                        </div>
                        <span className="rounded-full bg-gray-100 px-2 py-1 text-[11px] font-medium text-gray-600">
                          {item.type}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-2 text-xs text-gray-500 flex-wrap">
                        <span>At: {new Date(item.changedAt).toLocaleDateString()}</span>
                        {item.effectiveTo ? (
                          <span>To: {new Date(item.effectiveTo).toLocaleDateString()}</span>
                        ) : (
                          item.current && <span className="text-green-600 font-medium">Current</span>
                        )}
                        {item.changedBy && <span>By: {item.changedBy}</span>}
                      </div>
                      {item.note && <p className="mt-1 text-xs text-gray-500">Note: {item.note}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Close button */}
            <div className="flex justify-end pt-3 border-t border-gray-200">
              <button type="button" onClick={onClose} className="btn btn-secondary">Close</button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
