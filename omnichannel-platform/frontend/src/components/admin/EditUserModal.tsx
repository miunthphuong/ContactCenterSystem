import { useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal';
import { authApi } from '../../services/api';
import { User, UserStatus } from '../../types';
import { BUSINESS_ROLES, ROLE_LABELS, getEffectiveRoleForUser } from '../../utils/rbac';
import { getDepartmentOptions } from '../../utils/adminSettings';
import type { BusinessRole } from '../../utils/rbac';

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
    }
  }, [open, user, manager]);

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
  const canAssignManager = effectiveRole === 'AGENT' || effectiveRole === 'MARKETER';

  return (
    <Modal open={open} onClose={onClose} title="Edit User">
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
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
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
              <option key={department} value={department}>
                {department}
              </option>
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
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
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

        {/* Manager Assignment */}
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
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.email})
                </option>
              ))}
            </select>
            {selectedManager && (
              <p className="mt-1 text-xs text-gray-500">
                Current: {selectedManager.fullName}
              </p>
            )}
          </div>
        )}

        {/* Buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="btn btn-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={loading}
            className="btn btn-primary"
          >
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
