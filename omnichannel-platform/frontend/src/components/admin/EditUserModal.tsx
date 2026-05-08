import { useEffect, useState } from 'react';
import { AlertCircle, Calendar, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal';
import { authApi } from '../../services/api';
import { User, UserStatus } from '../../types';
import { BUSINESS_ROLES, ROLE_LABELS, getEffectiveRoleForUser } from '../../utils/rbac';
import { getDepartmentOptions } from '../../utils/adminSettings';
import type { BusinessRole } from '../../utils/rbac';

interface ManagerAssignment {
  id: string;
  managerId: string;
  managerName: string;
  managerEmail: string;
  assignedFrom: string;
  assignedTo: string | null;
  reason?: string;
  isActive: boolean;
}

interface EditUserModalProps {
  open: boolean;
  onClose: () => void;
  user: User;
  manager: { id: string; fullName: string; email: string } | null;
  onSave: (updatedUser: User) => void;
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
  const [history, setHistory] = useState<ManagerAssignment[]>([]);
  const [currentAssignment, setCurrentAssignment] = useState<ManagerAssignment | null>(null);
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
      setCurrentAssignment(null);
    }
  }, [open, user, manager]);

  const loadHistory = async () => {
    const role = getEffectiveRoleForUser(user);
    if (role !== 'AGENT' && role !== 'MARKETER') return;
    setHistoryLoading(true);
    try {
      const userType = role === 'AGENT' ? 'agent' : 'marketer';
      const [histRes, currRes] = await Promise.all([
        userType === 'agent' ? authApi.getAgentManagerHistory(user.id) : authApi.getMarketerManagerHistory(user.id),
        userType === 'agent' ? authApi.getAgentCurrentManager(user.id) : authApi.getMarketerCurrentManager(user.id),
      ]);
      setHistory(histRes.data?.data || []);
      setCurrentAssignment(currRes.data?.data || null);
    } catch {
      toast.error('Failed to load manager history');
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
        department: formData.department,
        phone: formData.phone,
        role: formData.role as BusinessRole,
        status: formData.status,
      };

      onSave(updatedUser);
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
  const canShowManagerHistory = formData.role === 'AGENT' || formData.role === 'MARKETER';

  useEffect(() => {
    if (!canShowManagerHistory && activeTab === 'history') {
      setActiveTab('details');
    }
  }, [canShowManagerHistory, activeTab]);

  return (
    <Modal open={open} onClose={onClose} title="Edit User" size={canShowManagerHistory ? 'lg' : undefined}>
      <div className="space-y-4">

        {/* Tab switcher – only for AGENT / MARKETER */}
        {canShowManagerHistory && (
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
              Manager History
            </button>
          </div>
        )}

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
            {canShowManagerHistory && (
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
            {/* Current assignment */}
            {currentAssignment && (
              <div className="rounded-lg border border-green-200 bg-green-50 p-4">
                <div className="mb-2 flex items-center gap-2 text-green-700">
                  <Users className="w-4 h-4" />
                  <span className="font-semibold text-sm">Current Manager</span>
                </div>
                <p className="font-medium text-gray-800 text-sm">{currentAssignment.managerName}</p>
                <p className="text-gray-600 text-sm">{currentAssignment.managerEmail}</p>
                <p className="text-green-600 text-xs mt-1">
                  Assigned from {new Date(currentAssignment.assignedFrom).toLocaleDateString()}
                </p>
                {currentAssignment.reason && (
                  <p className="text-gray-500 text-xs">Reason: {currentAssignment.reason}</p>
                )}
              </div>
            )}


            {/* History timeline */}
            <div>
              <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4" />
                Assignment History
              </h3>
              {historyLoading ? (
                <div className="text-center py-6 text-gray-500 text-sm">Loading...</div>
              ) : history.length === 0 ? (
                <div className="text-center py-6 text-gray-500 text-sm">No manager assignments yet</div>
              ) : (
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {history.map((a) => (
                    <div key={a.id} className="rounded-lg border border-gray-200 p-3 text-sm">
                      <p className="font-medium text-gray-800">{a.managerName}</p>
                      <p className="text-gray-600 text-xs">{a.managerEmail}</p>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500 flex-wrap">
                        <span>From: {new Date(a.assignedFrom).toLocaleDateString()}</span>
                        {a.assignedTo ? (
                          <span>To: {new Date(a.assignedTo).toLocaleDateString()}</span>
                        ) : (
                          <span className="text-green-600 font-medium">Current</span>
                        )}
                        {a.assignedTo && (
                          <span>
                            {Math.ceil((new Date(a.assignedTo).getTime() - new Date(a.assignedFrom).getTime()) / 86400000)} days
                          </span>
                        )}
                      </div>
                      {a.reason && <p className="mt-1 text-xs text-gray-500">Reason: {a.reason}</p>}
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
