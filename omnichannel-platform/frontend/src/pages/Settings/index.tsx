import { useState } from 'react';
import {
  Settings as SettingsIcon, Users, Globe, Bell, Shield,
  Clock, Zap, Building, Save, Plus, Trash2, Edit2, Check,
} from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { useAppSelector } from '../../hooks';
import { authApi } from '../../services/api';
import { cn } from '../../utils/cn';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

const TABS = [
  { id: 'general', label: 'General', icon: <SettingsIcon className="w-4 h-4" /> },
  { id: 'team', label: 'Team', icon: <Users className="w-4 h-4" /> },
  { id: 'channels', label: 'Channels', icon: <Globe className="w-4 h-4" /> },
  { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
  { id: 'security', label: 'Security', icon: <Shield className="w-4 h-4" /> },
  { id: 'business', label: 'Business Hours', icon: <Clock className="w-4 h-4" /> },
  { id: 'sla', label: 'SLA', icon: <Zap className="w-4 h-4" /> },
] as const;

type TabId = typeof TABS[number]['id'];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function Settings() {
  const [activeTab, setActiveTab] = useState<TabId>('general');
  const currentUser = useAppSelector((s) => s.auth.user);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">Configure your platform settings</p>
      </div>

      <div className="flex gap-6">
        {/* Left Nav */}
        <div className="w-52 flex-shrink-0">
          <nav className="space-y-0.5">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left',
                  activeTab === tab.id
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100'
                )}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {activeTab === 'general' && <GeneralSettings />}
          {activeTab === 'team' && <TeamSettings currentUserId={currentUser?.id} />}
          {activeTab === 'channels' && <ChannelSettings />}
          {activeTab === 'notifications' && <NotificationSettings />}
          {activeTab === 'security' && <SecuritySettings />}
          {activeTab === 'business' && <BusinessHoursSettings />}
          {activeTab === 'sla' && <SLASettings />}
        </div>
      </div>
    </div>
  );
}

function SettingsSection({ title, description, children }: {
  title: string; description?: string; children: React.ReactNode;
}) {
  return (
    <div className="card mb-6">
      <div className="mb-4">
        <h2 className="font-semibold text-gray-900">{title}</h2>
        {description && <p className="text-sm text-gray-500 mt-0.5">{description}</p>}
      </div>
      {children}
    </div>
  );
}

function GeneralSettings() {
  const { register, handleSubmit, formState: { isSubmitting } } = useForm({
    defaultValues: {
      companyName: 'OmniCRM',
      supportEmail: 'support@omnichannel.com',
      timezone: 'Asia/Ho_Chi_Minh',
      language: 'vi',
    },
  });

  const onSubmit = async () => {
    await new Promise((r) => setTimeout(r, 500));
    toast.success('Settings saved');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <SettingsSection title="Company Information" description="Basic information about your organization">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Company Name</label>
            <input {...register('companyName')} className="input-field max-w-md" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Support Email</label>
            <input {...register('supportEmail')} type="email" className="input-field max-w-md" />
          </div>
          <div className="grid grid-cols-2 gap-4 max-w-md">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Timezone</label>
              <select {...register('timezone')} className="input-field">
                <option value="Asia/Ho_Chi_Minh">Asia/Ho Chi Minh (UTC+7)</option>
                <option value="Asia/Bangkok">Asia/Bangkok (UTC+7)</option>
                <option value="Asia/Singapore">Asia/Singapore (UTC+8)</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Language</label>
              <select {...register('language')} className="input-field">
                <option value="vi">Tiếng Việt</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>
        </div>
      </SettingsSection>

      <div className="flex justify-end">
        <button type="submit" disabled={isSubmitting} className="btn-primary flex items-center gap-2">
          <Save className="w-4 h-4" /> {isSubmitting ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}

const MOCK_TEAM = [
  { id: '1', fullName: 'Admin User', email: 'admin@omnichannel.com', role: 'SUPER_ADMIN', status: 'ACTIVE' },
  { id: '2', fullName: 'Agent One', email: 'agent1@omnichannel.com', role: 'AGENT', status: 'ACTIVE' },
  { id: '3', fullName: 'Supervisor A', email: 'supervisor@omnichannel.com', role: 'SUPERVISOR', status: 'ACTIVE' },
];

function TeamSettings({ currentUserId }: { currentUserId?: string }) {
  const [members, setMembers] = useState(MOCK_TEAM);
  const [showInvite, setShowInvite] = useState(false);
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const onInvite = async (data: Record<string, unknown>) => {
    await new Promise((r) => setTimeout(r, 500));
    setMembers((prev) => [...prev, {
      id: Date.now().toString(),
      fullName: String(data.fullName),
      email: String(data.email),
      role: String(data.role),
      status: 'ACTIVE',
    }]);
    toast.success('Team member invited');
    reset();
    setShowInvite(false);
  };

  return (
    <div>
      <SettingsSection title="Team Members" description="Manage agents and supervisors">
        <div className="flex justify-end mb-4">
          <button onClick={() => setShowInvite(true)} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Invite Member
          </button>
        </div>
        <div className="space-y-2">
          {members.map((member) => (
            <div key={member.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
              <Avatar name={member.fullName} size="md" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">{member.fullName}</p>
                <p className="text-xs text-gray-400">{member.email}</p>
              </div>
              <Badge variant={member.role === 'SUPER_ADMIN' ? 'primary' : member.role === 'SUPERVISOR' ? 'warning' : 'default'}>
                {member.role.replace('_', ' ')}
              </Badge>
              <Badge variant={member.status === 'ACTIVE' ? 'success' : 'gray'}>{member.status}</Badge>
              {member.id !== currentUserId && (
                <button className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </SettingsSection>

      <Modal
        open={showInvite}
        onClose={() => setShowInvite(false)}
        title="Invite Team Member"
        footer={
          <>
            <button onClick={() => setShowInvite(false)} className="btn-secondary">Cancel</button>
            <button form="invite-form" type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Inviting...' : 'Send Invite'}
            </button>
          </>
        }
      >
        <form id="invite-form" onSubmit={handleSubmit(onInvite)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
            <input {...register('fullName', { required: true })} className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
            <input {...register('email', { required: true })} type="email" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select {...register('role')} className="input-field">
              <option value="AGENT">Agent</option>
              <option value="SUPERVISOR">Supervisor</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
        </form>
      </Modal>
    </div>
  );
}

const CHANNEL_TYPES = [
  { type: 'FACEBOOK_PAGE', label: 'Facebook Page', icon: '🔵', connected: true },
  { type: 'ZALO_OA', label: 'Zalo OA', icon: '💙', connected: true },
  { type: 'WEBSITE_CHAT', label: 'Website Chat', icon: '🌐', connected: false },
  { type: 'EMAIL', label: 'Email', icon: '📧', connected: false },
  { type: 'INSTAGRAM', label: 'Instagram', icon: '📷', connected: false },
  { type: 'WHATSAPP', label: 'WhatsApp', icon: '💬', connected: false },
  { type: 'TELEGRAM', label: 'Telegram', icon: '✈️', connected: false },
  { type: 'TIKTOK', label: 'TikTok', icon: '🎵', connected: false },
];

function ChannelSettings() {
  const [channels, setChannels] = useState(CHANNEL_TYPES);

  const toggle = (type: string) => {
    setChannels((prev) =>
      prev.map((c) => c.type === type ? { ...c, connected: !c.connected } : c)
    );
    toast.success('Channel settings updated');
  };

  return (
    <SettingsSection title="Connected Channels" description="Manage your omnichannel integrations">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {channels.map((ch) => (
          <div key={ch.type} className="flex items-center justify-between p-3 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">{ch.icon}</span>
              <div>
                <p className="text-sm font-medium text-gray-900">{ch.label}</p>
                <p className="text-xs text-gray-400">{ch.connected ? 'Connected' : 'Not connected'}</p>
              </div>
            </div>
            <button
              onClick={() => toggle(ch.type)}
              className={cn(
                'px-3 py-1 rounded-lg text-xs font-medium transition-colors',
                ch.connected
                  ? 'bg-green-100 text-green-700 hover:bg-red-100 hover:text-red-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-700'
              )}
            >
              {ch.connected ? 'Disconnect' : 'Connect'}
            </button>
          </div>
        ))}
      </div>
    </SettingsSection>
  );
}

function NotificationSettings() {
  const [settings, setSettings] = useState({
    newConversation: true,
    newMessage: true,
    ticketAssigned: true,
    ticketOverdue: true,
    customerReply: true,
    dailyReport: false,
    weeklyReport: true,
    emailNotifications: true,
    browserNotifications: true,
    soundNotifications: false,
  });

  const toggle = (key: keyof typeof settings) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const groups = [
    {
      title: 'Conversation Alerts',
      items: [
        { key: 'newConversation' as const, label: 'New conversation assigned' },
        { key: 'newMessage' as const, label: 'New message received' },
        { key: 'customerReply' as const, label: 'Customer replied' },
      ],
    },
    {
      title: 'Ticket Alerts',
      items: [
        { key: 'ticketAssigned' as const, label: 'Ticket assigned to me' },
        { key: 'ticketOverdue' as const, label: 'Ticket SLA overdue' },
      ],
    },
    {
      title: 'Reports',
      items: [
        { key: 'dailyReport' as const, label: 'Daily summary report' },
        { key: 'weeklyReport' as const, label: 'Weekly performance report' },
      ],
    },
    {
      title: 'Delivery Methods',
      items: [
        { key: 'emailNotifications' as const, label: 'Email notifications' },
        { key: 'browserNotifications' as const, label: 'Browser push notifications' },
        { key: 'soundNotifications' as const, label: 'Sound alerts' },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <SettingsSection key={group.title} title={group.title}>
          <div className="space-y-3">
            {group.items.map((item) => (
              <div key={item.key} className="flex items-center justify-between">
                <span className="text-sm text-gray-700">{item.label}</span>
                <button
                  onClick={() => toggle(item.key)}
                  className={cn(
                    'relative w-10 h-5 rounded-full transition-colors flex-shrink-0',
                    settings[item.key] ? 'bg-blue-600' : 'bg-gray-200'
                  )}
                >
                  <span className={cn(
                    'absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform',
                    settings[item.key] && 'translate-x-5'
                  )} />
                </button>
              </div>
            ))}
          </div>
        </SettingsSection>
      ))}
      <div className="flex justify-end">
        <button onClick={() => toast.success('Notification settings saved')} className="btn-primary flex items-center gap-2">
          <Save className="w-4 h-4" /> Save Preferences
        </button>
      </div>
    </div>
  );
}

function SecuritySettings() {
  const { register, handleSubmit, watch, formState: { isSubmitting, errors } } = useForm();

  const onChangePassword = async (data: Record<string, unknown>) => {
    try {
      await authApi.changePassword({ currentPassword: data.currentPassword, newPassword: data.newPassword });
      toast.success('Password changed successfully');
    } catch {
      toast.error('Failed to change password');
    }
  };

  return (
    <div className="space-y-6">
      <SettingsSection title="Change Password" description="Update your account password">
        <form onSubmit={handleSubmit(onChangePassword)} className="space-y-4 max-w-md">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Current Password *</label>
            <input {...register('currentPassword', { required: true })} type="password" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Password *</label>
            <input
              {...register('newPassword', { required: true, minLength: { value: 6, message: 'Minimum 6 characters' } })}
              type="password"
              className="input-field"
            />
            {errors.newPassword && <p className="text-xs text-red-500 mt-1">{String(errors.newPassword.message)}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password *</label>
            <input
              {...register('confirmPassword', {
                required: true,
                validate: (val) => val === watch('newPassword') || 'Passwords do not match',
              })}
              type="password"
              className="input-field"
            />
            {errors.confirmPassword && <p className="text-xs text-red-500 mt-1">{String(errors.confirmPassword.message)}</p>}
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary flex items-center gap-2">
            <Shield className="w-4 h-4" /> {isSubmitting ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </SettingsSection>

      <SettingsSection title="Active Sessions" description="Manage your active login sessions">
        <div className="space-y-2">
          {[
            { device: 'Chrome on macOS', location: 'Ho Chi Minh City, VN', current: true, time: 'Now' },
            { device: 'Safari on iPhone', location: 'Ho Chi Minh City, VN', current: false, time: '2 hours ago' },
          ].map((session, i) => (
            <div key={i} className="flex items-center justify-between p-3 border border-gray-100 rounded-xl">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-gray-900">{session.device}</p>
                  {session.current && <Badge variant="success">Current</Badge>}
                </div>
                <p className="text-xs text-gray-400">{session.location} · {session.time}</p>
              </div>
              {!session.current && (
                <button className="text-xs text-red-500 hover:text-red-700 font-medium">
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      </SettingsSection>
    </div>
  );
}

function BusinessHoursSettings() {
  const [hours, setHours] = useState(
    DAYS.map((day, i) => ({
      day,
      enabled: i < 5,
      start: '09:00',
      end: '18:00',
    }))
  );

  const toggleDay = (i: number) => {
    setHours((prev) => prev.map((h, idx) => idx === i ? { ...h, enabled: !h.enabled } : h));
  };

  const updateTime = (i: number, field: 'start' | 'end', value: string) => {
    setHours((prev) => prev.map((h, idx) => idx === i ? { ...h, [field]: value } : h));
  };

  return (
    <SettingsSection title="Business Hours" description="Define when your support team is available">
      <div className="space-y-2 mb-6">
        {hours.map((h, i) => (
          <div key={h.day} className="flex items-center gap-4 py-2">
            <button
              onClick={() => toggleDay(i)}
              className={cn(
                'relative w-10 h-5 rounded-full transition-colors flex-shrink-0',
                h.enabled ? 'bg-blue-600' : 'bg-gray-200'
              )}
            >
              <span className={cn(
                'absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform',
                h.enabled && 'translate-x-5'
              )} />
            </button>
            <span className={cn('text-sm w-24 flex-shrink-0', h.enabled ? 'text-gray-900 font-medium' : 'text-gray-400')}>
              {h.day}
            </span>
            {h.enabled ? (
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={h.start}
                  onChange={(e) => updateTime(i, 'start', e.target.value)}
                  className="input-field py-1 text-sm w-32"
                />
                <span className="text-gray-400 text-sm">to</span>
                <input
                  type="time"
                  value={h.end}
                  onChange={(e) => updateTime(i, 'end', e.target.value)}
                  className="input-field py-1 text-sm w-32"
                />
              </div>
            ) : (
              <span className="text-sm text-gray-400">Closed</span>
            )}
          </div>
        ))}
      </div>
      <div className="flex justify-end">
        <button onClick={() => toast.success('Business hours saved')} className="btn-primary flex items-center gap-2">
          <Save className="w-4 h-4" /> Save Hours
        </button>
      </div>
    </SettingsSection>
  );
}

const DEFAULT_SLAS = [
  { priority: 'CRITICAL', responseTime: 15, resolutionTime: 2, unit: 'hours' },
  { priority: 'HIGH', responseTime: 60, resolutionTime: 8, unit: 'hours' },
  { priority: 'MEDIUM', responseTime: 240, resolutionTime: 24, unit: 'hours' },
  { priority: 'LOW', responseTime: 480, resolutionTime: 72, unit: 'hours' },
];

function SLASettings() {
  const [slas, setSlas] = useState(DEFAULT_SLAS);

  const update = (i: number, field: string, value: string) => {
    setSlas((prev) => prev.map((s, idx) => idx === i ? { ...s, [field]: parseInt(value) || 0 } : s));
  };

  const priorityColors: Record<string, string> = {
    CRITICAL: 'text-red-600',
    HIGH: 'text-orange-600',
    MEDIUM: 'text-yellow-600',
    LOW: 'text-blue-600',
  };

  return (
    <SettingsSection title="SLA Policies" description="Set response and resolution time targets by priority">
      <div className="space-y-3">
        <div className="grid grid-cols-4 gap-3 text-xs font-semibold text-gray-500 uppercase tracking-wider px-2">
          <span>Priority</span>
          <span>First Response (min)</span>
          <span>Resolution (hours)</span>
          <span>Status</span>
        </div>
        {slas.map((sla, i) => (
          <div key={sla.priority} className="grid grid-cols-4 gap-3 items-center p-3 bg-gray-50 rounded-xl">
            <span className={cn('text-sm font-semibold', priorityColors[sla.priority])}>
              {sla.priority}
            </span>
            <input
              type="number"
              value={sla.responseTime}
              onChange={(e) => update(i, 'responseTime', e.target.value)}
              className="input-field py-1.5 text-sm"
              min={1}
            />
            <input
              type="number"
              value={sla.resolutionTime}
              onChange={(e) => update(i, 'resolutionTime', e.target.value)}
              className="input-field py-1.5 text-sm"
              min={1}
            />
            <Badge variant="success">Active</Badge>
          </div>
        ))}
      </div>
      <div className="flex justify-end mt-6">
        <button onClick={() => toast.success('SLA policies saved')} className="btn-primary flex items-center gap-2">
          <Save className="w-4 h-4" /> Save SLA Policies
        </button>
      </div>
    </SettingsSection>
  );
}
