import { useState } from 'react';
import { User, Lock, Save, Eye, EyeOff, BadgeCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import Avatar from '../../components/common/Avatar';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { authApi } from '../../services/api';
import { setUser } from '../../store/slices/authSlice';
import { ROLE_LABELS } from '../../utils/rbac';
import type { BusinessRole } from '../../utils/rbac';

export default function Profile() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);

  // ── Personal Info ──────────────────────────────────────────────────────────
  const [info, setInfo] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
  });
  const [infoLoading, setInfoLoading] = useState(false);

  const handleSaveInfo = async () => {
    if (!info.fullName.trim()) {
      toast.error('Full name is required');
      return;
    }
    setInfoLoading(true);
    try {
      await authApi.updateProfile({
        fullName: info.fullName,
        phone: info.phone,
      });
      dispatch(
        setUser({
          ...user!,
          fullName: info.fullName,
          phone: info.phone,
        })
      );
      toast.success('Profile updated');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update profile');
    } finally {
      setInfoLoading(false);
    }
  };

  // ── Change Password ────────────────────────────────────────────────────────
  const [pwd, setPwd] = useState({ oldPassword: '', newPassword: '', confirm: '' });
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);

  const handleChangePassword = async () => {
    if (!pwd.oldPassword || !pwd.newPassword) {
      toast.error('Please fill in all password fields');
      return;
    }
    if (pwd.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    if (pwd.newPassword !== pwd.confirm) {
      toast.error('New passwords do not match');
      return;
    }
    setPwdLoading(true);
    try {
      await authApi.changePassword({
        oldPassword: pwd.oldPassword,
        newPassword: pwd.newPassword,
      });
      toast.success('Password changed successfully');
      setPwd({ oldPassword: '', newPassword: '', confirm: '' });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to change password');
    } finally {
      setPwdLoading(false);
    }
  };

  const roleLabel =
    user?.role && user.role in ROLE_LABELS
      ? ROLE_LABELS[user.role as BusinessRole]
      : user?.role ?? '—';

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
        <p className="text-sm text-gray-500 mt-0.5">View and manage your account information</p>
      </div>

      {/* Identity Card */}
      <div className="card flex items-center gap-5">
        <Avatar name={user?.fullName || ''} src={user?.avatar} size="lg" />
        <div className="min-w-0">
          <p className="text-lg font-semibold text-gray-900 truncate">{user?.fullName}</p>
          <p className="text-sm text-gray-500 truncate">{user?.email}</p>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs font-medium bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
              <BadgeCheck className="w-3 h-3" />
              {roleLabel}
            </span>
            {user?.employeeId && (
              <span className="text-xs text-gray-400">ID: {user.employeeId}</span>
            )}
            {user?.department && (
              <span className="text-xs text-gray-400">· {user.department}</span>
            )}
          </div>
        </div>
      </div>

      {/* Personal Info */}
      <div className="card space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <User className="w-4 h-4 text-blue-600" />
          <h2 className="font-semibold text-gray-800">Personal Information</h2>
        </div>

        {/* Email — read only */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input
            type="text"
            value={user?.email || ''}
            disabled
            className="input bg-gray-50 text-gray-400 cursor-not-allowed"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
            <input
              type="text"
              value={info.fullName}
              onChange={(e) => setInfo({ ...info, fullName: e.target.value })}
              className="input"
              placeholder="Your full name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input
              type="text"
              value={info.phone}
              onChange={(e) => setInfo({ ...info, phone: e.target.value })}
              className="input"
              placeholder="+84 xxx xxx xxx"
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            onClick={handleSaveInfo}
            disabled={infoLoading}
            className="btn-primary flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {infoLoading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Change Password */}
      <div className="card space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <Lock className="w-4 h-4 text-blue-600" />
          <h2 className="font-semibold text-gray-800">Change Password</h2>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
          <div className="relative">
            <input
              type={showOld ? 'text' : 'password'}
              value={pwd.oldPassword}
              onChange={(e) => setPwd({ ...pwd, oldPassword: e.target.value })}
              className="input pr-10"
              placeholder="Enter current password"
            />
            <button
              type="button"
              onClick={() => setShowOld(!showOld)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showOld ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                value={pwd.newPassword}
                onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })}
                className="input pr-10"
                placeholder="Min. 6 characters"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
            <input
              type="password"
              value={pwd.confirm}
              onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })}
              className="input"
              placeholder="Repeat new password"
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            onClick={handleChangePassword}
            disabled={pwdLoading}
            className="btn-primary flex items-center gap-2 disabled:opacity-50"
          >
            <Lock className="w-4 h-4" />
            {pwdLoading ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </div>
    </div>
  );
}
