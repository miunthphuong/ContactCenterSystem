import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Settings as SettingsIcon, Users, Globe, Bell, Shield,
  Clock, Zap, Save, Plus, Trash2, Copy, Check,
  ExternalLink, Bot, Eye, EyeOff, Pencil,
} from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { useAppSelector } from '../../hooks';
import { attachmentSettingsApi, authApi, channelApi, chatbotApi } from '../../services/api';
import { cn } from '../../utils/cn';
import {
  formatPageSizeOptions,
  getCustomerDefaultPageSize,
  getCustomerPageSizeOptions,
  parsePageSizeOptionsInput,
  setCustomerDefaultPageSize,
  setCustomerPageSizeOptions,
  getTicketDefaultPageSize,
  getTicketPageSizeOptions,
  setTicketDefaultPageSize,
  setTicketPageSizeOptions,
} from '../../utils/adminSettings';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

const TAB_GROUPS = [
  {
    group: 'System',
    tabs: [
      { id: 'general', label: 'General', icon: <SettingsIcon className="w-4 h-4" /> },
      { id: 'channels', label: 'Channels', icon: <Globe className="w-4 h-4" /> },
      { id: 'chatbot', label: 'AI Chatbot', icon: <Bot className="w-4 h-4" /> },
      { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
      { id: 'security', label: 'Security', icon: <Shield className="w-4 h-4" /> },
    ],
  },
  {
    group: 'Business',
    tabs: [
      { id: 'team', label: 'Team', icon: <Users className="w-4 h-4" /> },
      { id: 'business', label: 'Business Hours', icon: <Clock className="w-4 h-4" /> },
      { id: 'sla', label: 'SLA', icon: <Zap className="w-4 h-4" /> },
    ],
  },
] as const;

type TabId = typeof TAB_GROUPS[number]['tabs'][number]['id'];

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
          <nav className="space-y-4">
            {TAB_GROUPS.map((group) => (
              <div key={group.group}>
                <p className="px-3 mb-1 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  {group.group}
                </p>
                <div className="space-y-0.5">
                  {group.tabs.map((tab) => (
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
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {activeTab === 'general' && <GeneralSettings />}
          {activeTab === 'team' && <TeamSettings currentUserId={currentUser?.id} />}
          {activeTab === 'channels' && <ChannelSettings />}
          {activeTab === 'chatbot' && <ChatbotSettings />}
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
  const [loadingAttachmentSettings, setLoadingAttachmentSettings] = useState(true);
  const { register, handleSubmit, watch, setValue, formState: { isSubmitting } } = useForm({
    defaultValues: {
      companyName: 'OmniCRM',
      supportEmail: 'support@omnichannel.com',
      timezone: 'Asia/Ho_Chi_Minh',
      language: 'vi',
      customerPageSizeOptions: formatPageSizeOptions(getCustomerPageSizeOptions()),
      customerDefaultPageSize: String(getCustomerDefaultPageSize()),
      ticketPageSizeOptions: formatPageSizeOptions(getTicketPageSizeOptions()),
      ticketDefaultPageSize: String(getTicketDefaultPageSize()),
      attachmentMaxFileSizeMb: '100',
      attachmentMaxFilesPerUpload: '10',
    },
  });

  const pageSizeOptionsInput = watch('customerPageSizeOptions');
  const parsedPageSizeOptions = parsePageSizeOptionsInput(pageSizeOptionsInput || '');

  const ticketPageSizeOptionsInput = watch('ticketPageSizeOptions');
  const parsedTicketPageSizeOptions = parsePageSizeOptionsInput(ticketPageSizeOptionsInput || '');

  useEffect(() => {
    const currentDefault = String(getCustomerDefaultPageSize());
    if (!parsedPageSizeOptions.map(String).includes(watch('customerDefaultPageSize'))) {
      setValue('customerDefaultPageSize', parsedPageSizeOptions.map(String).includes(currentDefault) ? currentDefault : String(parsedPageSizeOptions[0]));
    }
  }, [parsedPageSizeOptions, setValue, watch]);

  useEffect(() => {
    const currentDefault = String(getTicketDefaultPageSize());
    if (!parsedTicketPageSizeOptions.map(String).includes(watch('ticketDefaultPageSize'))) {
      setValue('ticketDefaultPageSize', parsedTicketPageSizeOptions.map(String).includes(currentDefault) ? currentDefault : String(parsedTicketPageSizeOptions[0]));
    }
  }, [parsedTicketPageSizeOptions, setValue, watch]);

  useEffect(() => {
    attachmentSettingsApi.getSettings()
      .then((response) => {
        const settings = response.data?.data;
        if (!settings) return;
        setValue('attachmentMaxFileSizeMb', String(settings.maxFileSizeMb));
        setValue('attachmentMaxFilesPerUpload', String(settings.maxFilesPerUpload));
      })
      .catch(() => {
        toast.error('Failed to load attachment settings');
      })
      .finally(() => setLoadingAttachmentSettings(false));
  }, [setValue]);

  const onSubmit = async (data: Record<string, string>) => {
    await new Promise((r) => setTimeout(r, 500));
    const options = parsePageSizeOptionsInput(data.customerPageSizeOptions || '');
    setCustomerPageSizeOptions(options);
    setCustomerDefaultPageSize(Number(data.customerDefaultPageSize));
    const ticketOptions = parsePageSizeOptionsInput(data.ticketPageSizeOptions || '');
    setTicketPageSizeOptions(ticketOptions);
    setTicketDefaultPageSize(Number(data.ticketDefaultPageSize));
    await attachmentSettingsApi.updateSettings({
      maxFileSizeMb: Number(data.attachmentMaxFileSizeMb),
      maxFilesPerUpload: Number(data.attachmentMaxFilesPerUpload),
    });
    setValue('customerPageSizeOptions', formatPageSizeOptions(options));
    setValue('customerDefaultPageSize', String(getCustomerDefaultPageSize()));
    setValue('ticketPageSizeOptions', formatPageSizeOptions(ticketOptions));
    setValue('ticketDefaultPageSize', String(getTicketDefaultPageSize()));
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

      <SettingsSection
        title="Customer List"
        description="Configure the page size options shown on the Customers page for admins and agents."
      >
        <div className="space-y-4 max-w-xl">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Allowed page sizes</label>
            <input
              {...register('customerPageSizeOptions')}
              className="input-field"
              placeholder="5, 10, 20, 30, 40, 50"
            />
            <p className="mt-1 text-xs text-gray-500">Use comma-separated numbers. Example: 5, 10, 20, 30, 40, 50</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Default page size</label>
            <select {...register('customerDefaultPageSize')} className="input-field max-w-xs">
              {parsedPageSizeOptions.map((size) => (
                <option key={size} value={String(size)}>{size} items</option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-500">The Customers page will use this value first, and users can still switch within the allowed list.</p>
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        title="Ticket List"
        description="Configure the page size options shown on the Tickets page for admins and agents."
      >
        <div className="space-y-4 max-w-xl">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Allowed page sizes</label>
            <input
              {...register('ticketPageSizeOptions')}
              className="input-field"
              placeholder="10, 20, 30, 50"
            />
            <p className="mt-1 text-xs text-gray-500">Use comma-separated numbers. Example: 10, 20, 30, 50</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Default page size</label>
            <select {...register('ticketDefaultPageSize')} className="input-field max-w-xs">
              {parsedTicketPageSizeOptions.map((size) => (
                <option key={size} value={String(size)}>{size} items</option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-500">The Tickets page will use this value first, and users can still switch within the allowed list.</p>
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        title="Conversation Attachments"
        description="Configure upload limits for files attached in the Conversations page."
      >
        <div className="grid grid-cols-2 gap-4 max-w-xl">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Max file size (MB)</label>
            <input
              {...register('attachmentMaxFileSizeMb')}
              type="number"
              min="1"
              max="500"
              className="input-field"
              disabled={loadingAttachmentSettings}
            />
            <p className="mt-1 text-xs text-gray-500">Current target: 100 MB. Backend enforces this limit for every file.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Max files per upload</label>
            <input
              {...register('attachmentMaxFilesPerUpload')}
              type="number"
              min="1"
              max="20"
              className="input-field"
              disabled={loadingAttachmentSettings}
            />
            <p className="mt-1 text-xs text-gray-500">Current target: 10 files. Chat composer and backend both enforce this value.</p>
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

interface ChannelRecord {
  id: string;
  name: string;
  type: string;
  pageId?: string;
  webhookUrl?: string;
  active: boolean;
  config?: string;
}

// Shared sub-component: webhook info box with copy button
function WebhookInfoBox({ url, color = 'blue', envVar, verifyToken }: {
  url: string;
  color?: 'blue' | 'green' | 'teal';
  envVar?: string;
  verifyToken?: string;
}) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const cls = color === 'green'
    ? { bg: 'bg-green-50 border-green-100', text: 'text-green-700', code: 'text-green-900 border-green-200', btn: 'bg-green-600 hover:bg-green-700', sub: 'text-green-600' }
    : color === 'teal'
    ? { bg: 'bg-teal-50 border-teal-100', text: 'text-teal-700', code: 'text-teal-900 border-teal-200', btn: 'bg-teal-600 hover:bg-teal-700', sub: 'text-teal-600' }
    : { bg: 'bg-blue-50 border-blue-100', text: 'text-blue-700', code: 'text-blue-900 border-blue-200', btn: 'bg-blue-600 hover:bg-blue-700', sub: 'text-blue-600' };
  const isLocalWebhookUrl = /localhost|127\.0\.0\.1|::1/.test(url);
  return (
    <div className={`mb-4 p-3 ${cls.bg} border rounded-xl`}>
      <p className={`text-xs font-medium ${cls.text} mb-1`}>Webhook URL (paste into Developer Portal)</p>
      <div className="flex items-center gap-2">
        <code className={`flex-1 text-xs ${cls.code} bg-white border rounded px-2 py-1 truncate`}>{url}</code>
        <button onClick={handleCopy} className={`flex items-center gap-1 px-2 py-1 text-xs ${cls.btn} text-white rounded-lg transition-colors flex-shrink-0`}>
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p className={`text-xs ${cls.sub} mt-1.5`}>
        Verify Token:{' '}
        <span className="font-mono font-medium">{verifyToken ?? 'omnichannel-verify-token'}</span>
        {' '}
        {envVar ? (
          <>
            (env: <span className="font-mono">{envVar}</span>)
          </>
        ) : (
          '(configured in Settings)'
        )}
      </p>
      {isLocalWebhookUrl && (
        <div className="mt-2 rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-700">
          URL này đang là local nên Meta không gọi được webhook thực tế. Hãy dùng URL public HTTPS (ngrok/cloudflared) rồi cập nhật lại.
        </div>
      )}
    </div>
  );
}

// Shared sub-component: channel row card
function ChannelCard({ ch, icon, idLabel, onToggle, onDelete, onEdit }: {
  ch: ChannelRecord; icon: string; idLabel?: string;
  onToggle: (id: string) => void; onDelete: (id: string) => void;
  onEdit?: (ch: ChannelRecord) => void;
}) {
  return (
    <div className="flex items-center justify-between p-3 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors">
      <div className="flex items-center gap-3">
        <span className="text-2xl">{icon}</span>
        <div>
          <p className="text-sm font-medium text-gray-900">{ch.name}</p>
          {idLabel && ch.pageId && <p className="text-xs text-gray-400">{idLabel}: {ch.pageId}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onToggle(ch.id)}
          disabled={!onEdit}
          title={!onEdit ? 'Only Admin/Super Admin can manage channels' : undefined}
          className={cn('px-2.5 py-1 rounded-lg text-xs font-medium transition-colors',
            !onEdit && 'opacity-50 cursor-not-allowed bg-gray-100 text-gray-500',
            ch.active ? 'bg-green-100 text-green-700 hover:bg-gray-100 hover:text-gray-600'
              : 'bg-gray-100 text-gray-500 hover:bg-green-100 hover:text-green-700')}
        >
          {ch.active ? 'Active' : 'Inactive'}
        </button>
        {onEdit && (
          <button onClick={() => onEdit(ch)} className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors" title="Edit">
            <Pencil className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={() => onDelete(ch.id)}
          disabled={!onEdit}
          title={!onEdit ? 'Only Admin/Super Admin can manage channels' : undefined}
          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function ChannelSettings() {
  const currentUser = useAppSelector((s) => s.auth.user);
  const canManageChannels = currentUser?.role === 'ADMIN' || currentUser?.role === 'SUPER_ADMIN';
  const [channels, setChannels] = useState<ChannelRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFbModal, setShowFbModal] = useState(false);
  const [showWaModal, setShowWaModal] = useState(false);
  const [editChannel, setEditChannel] = useState<ChannelRecord | null>(null);
  const [showEditToken, setShowEditToken] = useState(false);
  const [testingWaWebhook, setTestingWaWebhook] = useState(false);

  const fbForm = useForm<{ name: string; pageId: string; accessToken: string }>();
  const waForm = useForm<{ name: string; phoneNumberId: string; accessToken: string; verifyToken: string }>({
    defaultValues: { verifyToken: 'omnichannel-whatsapp-token' },
  });
const [showZaloModal, setShowZaloModal] = useState(false);
const zaloForm = useForm<{ name: string; appId: string; accessToken: string }>();
const zaloChannels = channels.filter((c) => c.type === 'ZALO');

// Instagram integration
const [showIgModal, setShowIgModal] = useState(false);
const igForm = useForm<{ name: string; pageId: string; accessToken: string }>();
const igChannels = channels.filter((c) => c.type === 'INSTAGRAM');
const isLocalHost = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
const webhookBase = isLocalHost
  ? 'http://localhost:8081/api/v1/webhook'
  : `${window.location.origin}/api/v1/webhook`;
const igWebhookUrl = `${webhookBase}/instagram`;

const onCreateInstagram = async (data: { name: string; pageId: string; accessToken: string }) => {
  if (!canManageChannels) {
    toast.error('Only Admin/Super Admin can manage channels');
    return;
  }
  try {
    const r = await channelApi.create({
      name: data.name, type: 'INSTAGRAM',
      pageId: data.pageId, accessToken: data.accessToken, webhookUrl: igWebhookUrl,
    });
    setChannels((prev) => [...prev, r.data?.data]);
    toast.success('Instagram connected!');
    igForm.reset();
    setShowIgModal(false);
  } catch {
    toast.error('Failed to connect Instagram channel');
  }
};
  const editForm = useForm<{ name: string; accessToken: string }>();

  const fbWebhookUrl = `${webhookBase}/facebook`;
  const waWebhookUrl = `${webhookBase}/whatsapp`;

  useEffect(() => {
    channelApi.getAll()
      .then((r) => setChannels(r.data?.data ?? []))
      .catch(() => toast.error('Failed to load channels'))
      .finally(() => setLoading(false));
  }, []);

  const onCreateZalo = async (data: { name: string; appId: string; accessToken: string }) => {
  if (!canManageChannels) {
    toast.error('Only Admin/Super Admin can manage channels');
    return;
  }
  try {
    await channelApi.create({ ...data, type: 'ZALO' });
    toast.success('Kết nối Zalo OA thành công');
    setShowZaloModal(false);
    zaloForm.reset();
    // Reload channels nếu cần
  } catch {
    toast.error('Kết nối Zalo OA thất bại');
  }
};

const handleDelete = async (id: string) => {
    if (!canManageChannels) {
      toast.error('Only Admin/Super Admin can manage channels');
      return;
    }
    try {
      await channelApi.delete(id);
      setChannels((prev) => prev.filter((c) => c.id !== id));
      toast.success('Channel removed');
    } catch {
      toast.error('Failed to remove channel');
    }
  };

  const handleToggle = async (id: string) => {
    if (!canManageChannels) {
      toast.error('Only Admin/Super Admin can manage channels');
      return;
    }
    try {
      const r = await channelApi.toggle(id);
      const updated = r.data?.data;
      setChannels((prev) => prev.map((c) => c.id === id ? { ...c, active: updated.active } : c));
    } catch {
      toast.error('Failed to toggle channel');
    }
  };

  const onCreateFacebook = async (data: { name: string; pageId: string; accessToken: string }) => {
    if (!canManageChannels) {
      toast.error('Only Admin/Super Admin can manage channels');
      return;
    }
    try {
      const r = await channelApi.create({
        name: data.name, type: 'FACEBOOK_MESSENGER',
        pageId: data.pageId, accessToken: data.accessToken, webhookUrl: fbWebhookUrl,
      });
      setChannels((prev) => [...prev, r.data?.data]);
      toast.success('Facebook Messenger connected!');
      fbForm.reset();
      setShowFbModal(false);
    } catch {
      toast.error('Failed to connect Facebook channel');
    }
  };

  const onCreateWhatsApp = async (data: { name: string; phoneNumberId: string; accessToken: string; verifyToken: string }) => {
    if (!canManageChannels) {
      toast.error('Only Admin/Super Admin can manage channels');
      return;
    }
    try {
      const r = await channelApi.create({
        name: data.name, type: 'WHATSAPP',
        pageId: data.phoneNumberId,   // phoneNumberId stored in pageId field
        accessToken: data.accessToken,
        webhookUrl: waWebhookUrl,
        config: JSON.stringify({ verifyToken: data.verifyToken.trim() }),
      });
      setChannels((prev) => [...prev, r.data?.data]);
      toast.success('WhatsApp connected!');
      waForm.reset({ verifyToken: 'omnichannel-whatsapp-token' });
      setShowWaModal(false);
    } catch {
      toast.error('Failed to connect WhatsApp channel');
    }
  };

  const openEdit = (ch: ChannelRecord) => {
    setEditChannel(ch);
    setShowEditToken(false);
    editForm.reset({ name: ch.name, accessToken: '' });
  };

  const onEditSubmit = async (data: { name: string; accessToken: string }) => {
    if (!editChannel) return;
    if (!canManageChannels) {
      toast.error('Only Admin/Super Admin can update channel settings');
      return;
    }
    try {
      const payload: Record<string, unknown> = { name: data.name };
      if (data.accessToken.trim()) payload.accessToken = data.accessToken.trim();
      const r = await channelApi.update(editChannel.id, payload);
      const updated = r.data?.data;
      setChannels((prev) => prev.map((c) => c.id === editChannel.id ? { ...c, ...updated } : c));
      toast.success('Channel updated');
      setEditChannel(null);
    } catch (error) {
      if (!axios.isAxiosError(error) || error.response?.status !== 403) {
        toast.error('Failed to update channel');
      }
    }
  };

  const fbChannels = channels.filter((c) => c.type === 'FACEBOOK_MESSENGER');
  const waChannels = channels.filter((c) => c.type === 'WHATSAPP');
  const otherChannels = channels.filter((c) => c.type !== 'FACEBOOK_MESSENGER' && c.type !== 'WHATSAPP');

  const waVerifyToken = (() => {
    const activeWa = waChannels.find((c) => c.active) ?? waChannels[0];
    if (!activeWa?.config) return 'omnichannel-whatsapp-token';
    try {
      const parsed = JSON.parse(activeWa.config);
      if (typeof parsed?.verifyToken === 'string' && parsed.verifyToken.trim().length > 0) {
        return parsed.verifyToken.trim();
      }
    } catch {
      // ignore invalid JSON config
    }
    return 'omnichannel-whatsapp-token';
  })();

  const testWhatsAppWebhook = async () => {
    setTestingWaWebhook(true);
    try {
      const challenge = `local-check-${Date.now()}`;
      const params = new URLSearchParams({
        'hub.mode': 'subscribe',
        'hub.verify_token': waVerifyToken,
        'hub.challenge': challenge,
      });
      const res = await fetch(`/api/v1/webhook/whatsapp?${params.toString()}`);
      const text = await res.text();

      if (!res.ok || text.trim() !== challenge) {
        toast.error('Webhook test failed: verify token mismatch or endpoint unreachable');
        return;
      }
      toast.success('Webhook endpoint OK (backend verify passed)');
    } catch {
      toast.error('Webhook test failed: cannot reach backend endpoint');
    } finally {
      setTestingWaWebhook(false);
    }
  };

  return (
    <div className="space-y-6">

      {/* ── Facebook Messenger ── */}
      <SettingsSection title="Facebook Messenger" description="Nhận và trả lời tin nhắn từ Facebook Page của bạn">
        <WebhookInfoBox url={fbWebhookUrl} color="blue" envVar="FACEBOOK_VERIFY_TOKEN" />
        <div className="flex justify-end mb-3">
          <button
            onClick={() => setShowFbModal(true)}
            className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!canManageChannels}
            title={!canManageChannels ? 'Only Admin/Super Admin can manage channels' : undefined}
          >
            <Plus className="w-4 h-4" /> Kết nối Facebook Page
          </button>
        </div>
        {loading ? (
          <p className="text-sm text-gray-400 text-center py-4">Đang tải...</p>
        ) : fbChannels.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Chưa có Facebook Page nào được kết nối</p>
        ) : (
          <div className="space-y-2">
            {fbChannels.map((ch) => (
              <ChannelCard key={ch.id} ch={ch} icon="🔵" idLabel="Page ID"
                onToggle={handleToggle} onDelete={handleDelete} onEdit={canManageChannels ? openEdit : undefined} />
            ))}
          </div>
        )}
      </SettingsSection>

      {/* ── Instagram ── */}
      <SettingsSection title="Instagram" description="Nhận và trả lời tin nhắn từ Instagram Business của bạn">
        <WebhookInfoBox url={igWebhookUrl} color="blue" envVar="INSTAGRAM_VERIFY_TOKEN" />
        <div className="flex justify-end mb-3">
          <button
            onClick={() => setShowIgModal(true)}
            className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!canManageChannels}
            title={!canManageChannels ? 'Only Admin/Super Admin can manage channels' : undefined}
          >
            <Plus className="w-4 h-4" /> Kết nối Instagram
          </button>
        </div>
        {loading ? (
          <p className="text-sm text-gray-400 text-center py-4">Đang tải...</p>
        ) : igChannels.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Chưa có Instagram nào được kết nối</p>
        ) : (
          <div className="space-y-2">
            {igChannels.map((ch) => (
              <ChannelCard key={ch.id} ch={ch} icon="🟣" idLabel="IG User/Page ID"
                onToggle={handleToggle} onDelete={handleDelete} onEdit={canManageChannels ? openEdit : undefined} />
            ))}
          </div>
        )}
      </SettingsSection>

      {/* ── Instagram Connect Modal ── */}
      <Modal open={showIgModal} onClose={() => { setShowIgModal(false); igForm.reset(); }} title="Kết nối Instagram"
        footer={
          <>
            <button onClick={() => { setShowIgModal(false); igForm.reset(); }} className="btn-secondary">Huỷ</button>
            <button form="ig-form" type="submit" disabled={igForm.formState.isSubmitting} className="btn-primary">
              {igForm.formState.isSubmitting ? 'Đang kết nối...' : 'Kết nối'}
            </button>
          </>
        }
      >
        <form id="ig-form" onSubmit={igForm.handleSubmit(onCreateInstagram)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên kênh *</label>
            <input {...igForm.register('name', { required: true })} placeholder="VD: Instagram Shop" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Instagram User/Page ID *</label>
            <input {...igForm.register('pageId', { required: true })} placeholder="VD: 17841400000000000" className="input-field" />
            <p className="text-xs text-gray-400 mt-1">Tìm trong Instagram Business Settings</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Access Token *</label>
            <input {...igForm.register('accessToken', { required: true })} type="password" placeholder="IGQVJ..." className="input-field" />
            <p className="text-xs text-gray-400 mt-1">
              Tạo từ{' '}
              <a href="https://developers.facebook.com/tools/explorer/" target="_blank" rel="noreferrer"
                className="text-blue-600 hover:underline inline-flex items-center gap-0.5">
                Graph API Explorer <ExternalLink className="w-3 h-3" />
              </a>
            </p>
          </div>
          <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-700">
            <strong>Các bước cấu hình:</strong>
            <ol className="mt-1 ml-3 list-decimal space-y-1">
              <li>Vào Facebook Developer Portal → App → Instagram → Webhooks</li>
              <li>Subscribe fields: <strong>messages</strong></li>
              <li>Nhập Webhook URL và Verify Token ở trên</li>
              <li>Subscribe webhook vào Instagram Business của bạn</li>
            </ol>
          </div>
        </form>
      </Modal>

      {/* ── WhatsApp Business ── */}

{/* ── Zalo OA ── */}
<SettingsSection title="Zalo OA" description="Nhận và trả lời tin nhắn từ Zalo Official Account của bạn">
  <WebhookInfoBox
    url={`${webhookBase}/zalo`}
    color="teal"
    envVar="ZALO_VERIFY_TOKEN"
  />
  <div className="flex justify-end mb-3">
    <button
      onClick={() => setShowZaloModal(true)}
      className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
      disabled={!canManageChannels}
      title={!canManageChannels ? 'Only Admin/Super Admin can manage channels' : undefined}
    >
      <Plus className="w-4 h-4" /> Kết nối Zalo OA
    </button>
  </div>
  {loading ? (
    <p className="text-sm text-gray-400 text-center py-4">Đang tải...</p>
  ) : zaloChannels.length === 0 ? (
    <p className="text-sm text-gray-400 text-center py-4">Chưa có OA nào được kết nối</p>
  ) : (
    <div className="space-y-2">
      {zaloChannels.map((ch) => (
        <ChannelCard key={ch.id} ch={ch} icon="🟦" idLabel="App ID"
          onToggle={handleToggle} onDelete={handleDelete} onEdit={canManageChannels ? openEdit : undefined} />
      ))}
    </div>
  )}
</SettingsSection>

      <SettingsSection title="WhatsApp Business" description="Nhận và trả lời tin nhắn từ số WhatsApp Business của bạn">
        <WebhookInfoBox url={waWebhookUrl} color="green" verifyToken={waVerifyToken} />
        <div className="flex justify-end gap-2 mb-3">
          <button
            onClick={testWhatsAppWebhook}
            disabled={testingWaWebhook}
            className="btn-secondary text-sm"
          >
            {testingWaWebhook ? 'Đang test...' : 'Test Webhook'}
          </button>
          <button
            onClick={() => setShowWaModal(true)}
            className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!canManageChannels}
            title={!canManageChannels ? 'Only Admin/Super Admin can manage channels' : undefined}
          >
            <Plus className="w-4 h-4" /> Kết nối WhatsApp
          </button>
        </div>
        {loading ? (
          <p className="text-sm text-gray-400 text-center py-4">Đang tải...</p>
        ) : waChannels.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Chưa có số WhatsApp nào được kết nối</p>
        ) : (
          <div className="space-y-2">
            {waChannels.map((ch) => (
              <ChannelCard key={ch.id} ch={ch} icon="💬" idLabel="Phone Number ID"
                onToggle={handleToggle} onDelete={handleDelete} onEdit={canManageChannels ? openEdit : undefined} />
            ))}
          </div>
        )}
      </SettingsSection>

      {/* ── Other channels ── */}
      {otherChannels.length > 0 && (
        <SettingsSection title="Kênh khác" description="Các kênh tích hợp khác">
          <div className="space-y-2">
            {otherChannels.map((ch) => (
              <div key={ch.id} className="flex items-center justify-between p-3 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors">
                <div>
                  <p className="text-sm font-medium text-gray-900">{ch.name}</p>
                  <p className="text-xs text-gray-400">{ch.type}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={ch.active ? 'success' : 'gray'}>{ch.active ? 'Active' : 'Inactive'}</Badge>
                  <button onClick={() => handleDelete(ch.id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </SettingsSection>
      )}

      {/* ── Facebook Connect Modal ── */}
      <Modal open={showFbModal} onClose={() => { setShowFbModal(false); fbForm.reset(); }} title="Kết nối Facebook Page"
        footer={
          <>
            <button onClick={() => { setShowFbModal(false); fbForm.reset(); }} className="btn-secondary">Huỷ</button>
            <button form="fb-form" type="submit" disabled={fbForm.formState.isSubmitting} className="btn-primary">
              {fbForm.formState.isSubmitting ? 'Đang kết nối...' : 'Kết nối'}
            </button>
          </>
        }
      >
        <form id="fb-form" onSubmit={fbForm.handleSubmit(onCreateFacebook)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên kênh *</label>
            <input {...fbForm.register('name', { required: true })} placeholder="VD: Fanpage Cửa Hàng" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Facebook Page ID *</label>
            <input {...fbForm.register('pageId', { required: true })} placeholder="VD: 123456789012345" className="input-field" />
            <p className="text-xs text-gray-400 mt-1">Tìm trong Facebook Page Settings → About</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Page Access Token *</label>
            <input {...fbForm.register('accessToken', { required: true })} type="password" placeholder="EAAxxxxx..." className="input-field" />
            <p className="text-xs text-gray-400 mt-1">
              Tạo từ{' '}
              <a href="https://developers.facebook.com/tools/explorer/" target="_blank" rel="noreferrer"
                className="text-blue-600 hover:underline inline-flex items-center gap-0.5">
                Graph API Explorer <ExternalLink className="w-3 h-3" />
              </a>
            </p>
          </div>
          <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-700">
            <strong>Các bước cấu hình:</strong>
            <ol className="mt-1 ml-3 list-decimal space-y-1">
              <li>Vào Facebook Developer Portal → App → Webhooks</li>
              <li>Subscribe fields: <strong>messages</strong>, <strong>messaging_postbacks</strong></li>
              <li>Nhập Webhook URL và Verify Token ở trên</li>
              <li>Subscribe webhook vào Facebook Page của bạn</li>
            </ol>
          </div>
        </form>
      </Modal>

      {/* ── Edit Channel Modal ── */}
      <Modal
        open={editChannel !== null}
        onClose={() => setEditChannel(null)}
        title={`Chỉnh sửa: ${editChannel?.name ?? ''}`}
        footer={
          <>
            <button onClick={() => setEditChannel(null)} className="btn-secondary">Huỷ</button>
            <button form="edit-ch-form" type="submit" disabled={editForm.formState.isSubmitting} className="btn-primary">
              {editForm.formState.isSubmitting ? 'Đang lưu...' : 'Lưu'}
            </button>
          </>
        }
      >
        <form id="edit-ch-form" onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên kênh</label>
            <input {...editForm.register('name', { required: true })} className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Access Token mới <span className="text-gray-400 font-normal">(để trống nếu không đổi)</span>
            </label>
            <div className="relative">
              <input
                {...editForm.register('accessToken')}
                type={showEditToken ? 'text' : 'password'}
                placeholder="EAAxxxxx..."
                className="input-field pr-10"
              />
              <button
                type="button"
                onClick={() => setShowEditToken((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showEditToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* ── WhatsApp Connect Modal ── */}

{/* ── Zalo Connect Modal ── */}
<Modal open={showZaloModal} onClose={() => { setShowZaloModal(false); zaloForm.reset(); }} title="Kết nối Zalo OA"
  footer={
    <>
      <button onClick={() => { setShowZaloModal(false); zaloForm.reset(); }} className="btn-secondary">Huỷ</button>
      <button form="zalo-form" type="submit" disabled={zaloForm.formState.isSubmitting} className="btn-primary">
        {zaloForm.formState.isSubmitting ? 'Đang kết nối...' : 'Kết nối'}
      </button>
    </>
  }
>
  <form id="zalo-form" onSubmit={zaloForm.handleSubmit(onCreateZalo)} className="space-y-4">
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">Tên OA *</label>
      <input {...zaloForm.register('name', { required: true })} placeholder="VD: OA Hỗ trợ" className="input-field" />
    </div>
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">App ID *</label>
      <input {...zaloForm.register('appId', { required: true })} placeholder="VD: 123456789012345" className="input-field" />
    </div>
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">Access Token *</label>
      <input {...zaloForm.register('accessToken', { required: true })} type="password" placeholder="ZALO_ACCESS_TOKEN" className="input-field" />
    </div>
    <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-700">
      <strong>Các bước cấu hình:</strong>
      <ol className="mt-1 ml-3 list-decimal space-y-1">
        <li>Vào Zalo OA Portal → Cài đặt → Webhook</li>
        <li>Nhập Webhook URL và Verify Token ở trên</li>
        <li>Lấy App ID và Access Token từ Zalo OA Portal</li>
      </ol>
    </div>
  </form>
</Modal>

      <Modal open={showWaModal} onClose={() => { setShowWaModal(false); waForm.reset({ verifyToken: 'omnichannel-whatsapp-token' }); }} title="Kết nối WhatsApp Business"
        footer={
          <>
            <button onClick={() => { setShowWaModal(false); waForm.reset({ verifyToken: 'omnichannel-whatsapp-token' }); }} className="btn-secondary">Huỷ</button>
            <button form="wa-form" type="submit" disabled={waForm.formState.isSubmitting} className="btn-primary">
              {waForm.formState.isSubmitting ? 'Đang kết nối...' : 'Kết nối'}
            </button>
          </>
        }
      >
        <form id="wa-form" onSubmit={waForm.handleSubmit(onCreateWhatsApp)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên kênh *</label>
            <input {...waForm.register('name', { required: true })} placeholder="VD: WhatsApp Hỗ trợ" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number ID *</label>
            <input {...waForm.register('phoneNumberId', { required: true })} placeholder="VD: 123456789012345" className="input-field" />
            <p className="text-xs text-gray-400 mt-1">Tìm trong WhatsApp Manager → Phone Numbers</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Access Token *</label>
            <input {...waForm.register('accessToken', { required: true })} type="password" placeholder="EAAxxxxx..." className="input-field" />
            <p className="text-xs text-gray-400 mt-1">
              Tạo từ{' '}
              <a href="https://developers.facebook.com/tools/explorer/" target="_blank" rel="noreferrer"
                className="text-green-600 hover:underline inline-flex items-center gap-0.5">
                Meta Graph API Explorer <ExternalLink className="w-3 h-3" />
              </a>
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Verify Token *</label>
            <input
              {...waForm.register('verifyToken', { required: true })}
              placeholder="VD: omnichannel-whatsapp-token"
              className="input-field"
            />
            <p className="text-xs text-gray-400 mt-1">Nhập đúng token này vào Meta Webhook Verify Token.</p>
          </div>
          <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-700">
            <strong>Các bước cấu hình:</strong>
            <ol className="mt-1 ml-3 list-decimal space-y-1">
              <li>Vào Meta Developer Portal → App → WhatsApp → Configuration</li>
              <li>Nhập Webhook URL và Verify Token ở trên</li>
              <li>Subscribe fields: <strong>messages</strong></li>
              <li>Lấy Phone Number ID từ WhatsApp → Getting Started</li>
            </ol>
          </div>
        </form>
      </Modal>

    </div>
  );
}

// ── AI Chatbot Settings ───────────────────────────────────────────────────────

interface ChatbotCfg {
  enabled: boolean;
  systemPrompt: string;
  model: string;
  maxTokens: number;
  botName: string;
  // Anthropic
  apiKeyConfigured: boolean;
  apiKeyMasked?: string;
  // Provider
  provider: 'ANTHROPIC' | 'AZURE';
  // Azure OpenAI
  azureEndpoint?: string;
  azureDeployment?: string;
  azureApiVersion?: string;
  azureModel?: string;
  azureApiKeyConfigured: boolean;
  azureApiKeyMasked?: string;
}

type FormFields = Pick<ChatbotCfg, 'enabled' | 'systemPrompt' | 'model' | 'maxTokens' | 'botName' | 'provider'
  | 'azureEndpoint' | 'azureDeployment' | 'azureApiVersion' | 'azureModel'>;

const CLAUDE_MODELS = [
  { value: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6 (Recommended)' },
  { value: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5 (Faster)' },
  { value: 'claude-opus-4-7', label: 'Claude Opus 4.7 (Most capable)' },
];

function ApiKeyField({
  configured, masked, newKey, setNewKey, onClear, clearing, placeholder,
}: {
  configured: boolean; masked?: string; newKey: string;
  setNewKey: (v: string) => void; onClear: () => void;
  clearing: boolean; placeholder: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      {configured ? (
        <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-100 rounded-xl mb-3">
          <Check className="w-4 h-4 text-green-600 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-green-800">Key đã cấu hình</p>
            {masked && <p className="text-xs text-green-600 font-mono mt-0.5">{masked}</p>}
          </div>
          <button type="button" onClick={onClear} disabled={clearing}
            className="text-xs text-red-500 hover:text-red-700 font-medium flex-shrink-0">
            {clearing ? 'Đang xóa...' : 'Xóa key'}
          </button>
        </div>
      ) : (
        <div className="p-2.5 bg-amber-50 border border-amber-100 rounded-xl mb-3 text-xs text-amber-700">
          Chưa có key — chatbot sẽ không hoạt động cho đến khi nhập key bên dưới.
        </div>
      )}
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          value={newKey}
          onChange={(e) => setNewKey(e.target.value)}
          placeholder={configured ? '••• nhập key mới để thay thế •••' : placeholder}
          className="input-field pr-10 font-mono text-sm"
        />
        <button type="button" onClick={() => setShow((v) => !v)}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      <p className="text-xs text-gray-400 mt-1">Nhập key mới rồi nhấn "Lưu cài đặt" để áp dụng</p>
    </div>
  );
}

function ChatbotSettings() {
  const [cfg, setCfg] = useState<ChatbotCfg | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newAnthropicKey, setNewAnthropicKey] = useState('');
  const [newAzureKey, setNewAzureKey] = useState('');
  const [clearingAnthropicKey, setClearingAnthropicKey] = useState(false);
  const [clearingAzureKey, setClearingAzureKey] = useState(false);

  const { register, handleSubmit, reset, watch } = useForm<FormFields>();
  const provider = watch('provider');
  const enabled = watch('enabled');

  useEffect(() => {
    chatbotApi.getSettings()
      .then((r) => {
        const data: ChatbotCfg = r.data?.data;
        setCfg(data);
        reset({
          enabled: data.enabled,
          systemPrompt: data.systemPrompt,
          model: data.model,
          maxTokens: data.maxTokens,
          botName: data.botName,
          provider: data.provider ?? 'ANTHROPIC',
          azureEndpoint: data.azureEndpoint ?? 'https://ifd-copilot-openai-test.openai.azure.com/',
          azureDeployment: data.azureDeployment ?? 'IFD-Copilot-TEST',
          azureApiVersion: data.azureApiVersion ?? '2024-12-01-preview',
          azureModel: data.azureModel ?? 'gpt-4o-mini',
        });
      })
      .catch(() => toast.error('Không thể tải cài đặt chatbot'))
      .finally(() => setLoading(false));
  }, [reset]);

  const onSubmit = async (data: FormFields) => {
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        enabled: data.enabled,
        systemPrompt: data.systemPrompt,
        model: data.model,
        maxTokens: Number(data.maxTokens),
        botName: data.botName,
        provider: data.provider,
        azureEndpoint: data.azureEndpoint,
        azureDeployment: data.azureDeployment,
        azureApiVersion: data.azureApiVersion,
        azureModel: data.azureModel,
      };
      if (newAnthropicKey.trim()) payload.apiKey = newAnthropicKey.trim();
      if (newAzureKey.trim())     payload.azureApiKey = newAzureKey.trim();

      const r = await chatbotApi.updateSettings(payload);
      setCfg(r.data?.data);
      setNewAnthropicKey('');
      setNewAzureKey('');
      toast.success('Đã lưu cài đặt chatbot');
    } catch {
      toast.error('Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  const clearKey = async (field: 'apiKey' | 'azureApiKey', setClearing: (v: boolean) => void) => {
    setClearing(true);
    try {
      const r = await chatbotApi.updateSettings({ [field]: '' });
      setCfg(r.data?.data);
      toast.success('Đã xóa API key');
    } catch { toast.error('Xóa thất bại'); }
    finally { setClearing(false); }
  };

  if (loading) return <p className="text-sm text-gray-400 py-8 text-center">Đang tải...</p>;

  const isAzure = (provider ?? cfg?.provider) === 'AZURE';
  const activeKeyOk = isAzure ? cfg?.azureApiKeyConfigured : cfg?.apiKeyConfigured;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

      {/* ── Status + Enable toggle ── */}
      <SettingsSection title="AI Chatbot"
        description="Tự động trả lời khách hàng từ Facebook và WhatsApp khi chưa có nhân viên tiếp nhận">
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
          <div className="flex items-center gap-3">
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center',
              enabled ? 'bg-blue-100' : 'bg-gray-200')}>
              <Bot className={cn('w-5 h-5', enabled ? 'text-blue-600' : 'text-gray-400')} />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {enabled ? 'Chatbot đang hoạt động' : 'Chatbot đang tắt'}
              </p>
              <p className="text-xs text-gray-500">
                {activeKeyOk ? 'API key đã được cấu hình' : 'Chưa có API key — xem cấu hình bên dưới'}
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" {...register('enabled')} className="sr-only peer" />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer
              peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px]
              after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all
              peer-checked:bg-blue-600" />
          </label>
        </div>
      </SettingsSection>

      {/* ── Provider selector ── */}
      <SettingsSection title="AI Provider" description="Chọn nhà cung cấp AI để xử lý tự động trả lời">
        <div className="flex gap-3">
          {([
            { value: 'ANTHROPIC', label: 'Anthropic Claude', emoji: '🤖', color: 'purple' },
            { value: 'AZURE',     label: 'Azure OpenAI',     emoji: '☁️', color: 'blue'   },
          ] as const).map((p) => {
            const active = (provider ?? cfg?.provider ?? 'ANTHROPIC') === p.value;
            return (
              <label key={p.value}
                className={cn(
                  'flex-1 flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all',
                  active
                    ? p.color === 'purple' ? 'border-purple-400 bg-purple-50' : 'border-blue-400 bg-blue-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                )}>
                <input type="radio" value={p.value} {...register('provider')} className="sr-only" />
                <span className="text-2xl">{p.emoji}</span>
                <div>
                  <p className={cn('text-sm font-semibold',
                    active ? (p.color === 'purple' ? 'text-purple-700' : 'text-blue-700') : 'text-gray-700')}>
                    {p.label}
                  </p>
                  <p className="text-xs text-gray-400">
                    {p.value === 'ANTHROPIC' ? 'claude-sonnet / haiku / opus' : 'gpt-4o-mini · deployment-based'}
                  </p>
                </div>
              </label>
            );
          })}
        </div>
      </SettingsSection>

      {/* ── Anthropic config ── */}
      {!isAzure && (
        <SettingsSection title="Anthropic API Key"
          description="Khóa API Claude — lưu trong DB, ưu tiên hơn biến môi trường ANTHROPIC_API_KEY">
          <ApiKeyField
            configured={cfg?.apiKeyConfigured ?? false}
            masked={cfg?.apiKeyMasked}
            newKey={newAnthropicKey}
            setNewKey={setNewAnthropicKey}
            onClear={() => clearKey('apiKey', setClearingAnthropicKey)}
            clearing={clearingAnthropicKey}
            placeholder="sk-ant-api03-..."
          />
          <p className="text-xs text-gray-400 mt-2">
            Lấy key tại{' '}
            <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer"
              className="text-purple-600 hover:underline inline-flex items-center gap-0.5">
              console.anthropic.com <ExternalLink className="w-3 h-3" />
            </a>
          </p>
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Model</label>
            <select {...register('model')} className="input-field max-w-xs">
              {CLAUDE_MODELS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>
        </SettingsSection>
      )}

      {/* ── Azure OpenAI config ── */}
      {isAzure && (
        <SettingsSection title="Azure OpenAI"
          description="Cấu hình Azure OpenAI — subscription key lưu trong DB, ưu tiên hơn biến môi trường AZURE_OPENAI_API_KEY">
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Endpoint</label>
              <input {...register('azureEndpoint')} className="input-field font-mono text-sm"
                placeholder="https://your-resource.openai.azure.com/" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Deployment name</label>
              <input {...register('azureDeployment')} className="input-field font-mono text-sm"
                placeholder="IFD-Copilot-TEST" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Model name</label>
              <input {...register('azureModel')} className="input-field font-mono text-sm"
                placeholder="gpt-4o-mini" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">API version</label>
              <input {...register('azureApiVersion')} className="input-field font-mono text-sm"
                placeholder="2024-12-01-preview" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Subscription Key</label>
            <ApiKeyField
              configured={cfg?.azureApiKeyConfigured ?? false}
              masked={cfg?.azureApiKeyMasked}
              newKey={newAzureKey}
              setNewKey={setNewAzureKey}
              onClear={() => clearKey('azureApiKey', setClearingAzureKey)}
              clearing={clearingAzureKey}
              placeholder="18f6a530..."
            />
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Lấy key tại{' '}
            <a href="https://portal.azure.com/" target="_blank" rel="noreferrer"
              className="text-blue-600 hover:underline inline-flex items-center gap-0.5">
              portal.azure.com <ExternalLink className="w-3 h-3" />
            </a>
            {' '}→ Azure OpenAI → Keys and Endpoint
          </p>
        </SettingsSection>
      )}

      {/* ── Bot identity ── */}
      <SettingsSection title="Thông tin Bot" description="Tên hiển thị và giới hạn phản hồi">
        <div className="grid grid-cols-2 gap-4 max-w-md">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên Bot</label>
            <input {...register('botName')} placeholder="AI Assistant" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Max tokens</label>
            <input {...register('maxTokens', { valueAsNumber: true })}
              type="number" min={128} max={4096} step={128} className="input-field" />
            <p className="text-xs text-gray-400 mt-1">128 – 4096, khuyến nghị 1024</p>
          </div>
        </div>
      </SettingsSection>

      {/* ── System prompt ── */}
      <SettingsSection title="System Prompt"
        description="Hướng dẫn cho AI về vai trò, phong cách và kiến thức cần có">
        <textarea {...register('systemPrompt')} rows={10}
          className="w-full text-sm border border-gray-200 rounded-xl p-3 resize-y
            focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 font-mono leading-relaxed"
          placeholder="VD: Bạn là nhân viên hỗ trợ của [Tên công ty]..." />
        <div className="mt-3 p-3 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-700 space-y-1">
          <p className="font-medium">Gợi ý:</p>
          <ul className="ml-3 list-disc space-y-0.5">
            <li>Tên công ty, lĩnh vực kinh doanh, sản phẩm/dịch vụ chính</li>
            <li>Giờ làm việc, thông tin liên hệ</li>
            <li>Chính sách đổi trả, bảo hành thường gặp</li>
            <li>Khi nào nên chuyển sang nhân viên hỗ trợ</li>
          </ul>
        </div>
      </SettingsSection>

      {/* ── Behaviour ── */}
      <SettingsSection title="Hoạt động" description="Cách chatbot phối hợp với nhân viên">
        <div className="space-y-3 text-sm text-gray-600">
          {[
            'Chatbot tự động trả lời khi hội thoại chưa có nhân viên tiếp nhận',
            'Chatbot dừng lại ngay khi nhân viên được giao tiếp nhận hội thoại',
            'Tin nhắn AI hiển thị badge AI để nhân viên dễ nhận biết',
            'Chatbot không hoạt động trên hội thoại đã RESOLVED hoặc CLOSED',
          ].map((text) => (
            <div key={text} className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
              <span>{text}</span>
            </div>
          ))}
        </div>
      </SettingsSection>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
          <Save className="w-4 h-4" />
          {saving ? 'Đang lưu...' : 'Lưu cài đặt'}
        </button>
      </div>
    </form>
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
