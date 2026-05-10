import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Settings as SettingsIcon, Globe, Bell, Shield,
  Clock, Zap, Save, Plus, Trash2, Copy, Check,
  ExternalLink, Bot, Eye, EyeOff, Pencil, Brain,
} from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { useAppSelector } from '../../hooks';
import { attachmentSettingsApi, authApi, channelApi, chatbotApi, routingApi } from '../../services/api';
import { cn } from '../../utils/cn';
import {
  formatDepartmentOptions,
  formatPageSizeOptions,
  getCompanyLanguage,
  getCompanyTimezone,
  getDepartmentOptions,
  getCustomerDefaultPageSize,
  getCustomerPageSizeOptions,
  parseDepartmentOptionsInput,
  parsePageSizeOptionsInput,
  setCompanyLanguage,
  setCompanyTimezone,
  setDepartmentOptions,
  setCustomerDefaultPageSize,
  setCustomerPageSizeOptions,
  getTicketDefaultPageSize,
  getTicketPageSizeOptions,
  setTicketDefaultPageSize,
  setTicketPageSizeOptions,
  getUserDefaultPageSize,
  getUserPageSizeOptions,
  setUserDefaultPageSize,
  setUserPageSizeOptions,
  getMaxPinnedConversations,
  setMaxPinnedConversations,
  getChatbotDataPageSizeOptions,
  getChatbotDataDefaultPageSize,
  setChatbotDataPageSizeOptions,
  setChatbotDataDefaultPageSize,
  getAIBusinessProfile,
  setAIBusinessProfile,
  hasAIBusinessProfile,
  AIBusinessProfile,
} from '../../utils/adminSettings';
import { canAccessAction } from '../../utils/rbac';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

type TabId =
  | 'general-company'
  | 'general-lists'
  | 'general-attachments'
  | 'channels-social'
  | 'channels-support'
  | 'channels-marketplace'
  | 'chatbot-assistant'
  | 'chatbot-data'
  | 'notifications'
  | 'security'
  | 'business'
  | 'sla'
  | 'routing'
  | 'ai-profile';

type TabItem = {
  id: TabId;
  label: string;
  icon: React.ReactNode;
  children?: Array<{ id: TabId; label: string }>;
};

const TAB_GROUPS: Array<{ group: string; tabs: TabItem[] }> = [
  {
    group: 'System',
    tabs: [
      {
        id: 'general-company',
        label: 'General',
        icon: <SettingsIcon className="w-4 h-4" />,
        children: [
          { id: 'general-company', label: 'Company' },
          { id: 'general-lists', label: 'List Defaults' },
          { id: 'general-attachments', label: 'Attachments' },
        ],
      },
      {
        id: 'channels-social',
        label: 'Channels',
        icon: <Globe className="w-4 h-4" />,
        children: [
          { id: 'channels-social', label: 'Social Channels' },
          { id: 'channels-support', label: 'Support Channels' },
          { id: 'channels-marketplace', label: 'Marketplace' },
        ],
      },
      {
        id: 'chatbot-assistant',
        label: 'AI Chatbot',
        icon: <Bot className="w-4 h-4" />,
        children: [
          { id: 'chatbot-assistant', label: 'Assistant Config' },
        ],
      },
      { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
      { id: 'security', label: 'Security', icon: <Shield className="w-4 h-4" /> },
    ],
  },
  {
    group: 'Business',
    tabs: [
      { id: 'business', label: 'Business Hours', icon: <Clock className="w-4 h-4" /> },
      { id: 'sla', label: 'SLA', icon: <Zap className="w-4 h-4" /> },
      { id: 'routing', label: 'Routing', icon: <Zap className="w-4 h-4" /> },
    ],
  },
  {
    group: 'AI & Analytics',
    tabs: [
      { id: 'ai-profile', label: 'AI Business Profile', icon: <Brain className="w-4 h-4" /> },
    ],
  },
] as const;

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function Settings() {
  const [activeTab, setActiveTab] = useState<TabId>('general-company');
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
                  {group.tabs.map((tab) => {
                    const isTabActive = tab.children
                      ? tab.children.some((child) => child.id === activeTab)
                      : activeTab === tab.id;

                    return (
                      <div key={tab.id}>
                        <button
                          onClick={() => setActiveTab(tab.id)}
                          className={cn(
                            'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left',
                            isTabActive
                              ? 'bg-blue-50 text-blue-700'
                              : 'text-gray-600 hover:bg-gray-100'
                          )}
                        >
                          {tab.icon}
                          {tab.label}
                        </button>
                        {tab.children && isTabActive && (
                          <div className="mt-1 ml-6 space-y-1">
                            {tab.children.map((child) => (
                              <button
                                key={child.id}
                                onClick={() => setActiveTab(child.id)}
                                className={cn(
                                  'w-full text-left px-2 py-1.5 rounded-md text-xs font-medium transition-colors',
                                  activeTab === child.id
                                    ? 'bg-blue-100 text-blue-700'
                                    : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
                                )}
                              >
                                {child.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {activeTab === 'general-company' && <GeneralSettings view="company" />}
          {activeTab === 'general-lists' && <GeneralSettings view="lists" />}
          {activeTab === 'general-attachments' && <GeneralSettings view="attachments" />}
          {activeTab === 'channels-social' && <ChannelSettings view="social" />}
          {activeTab === 'channels-support' && <ChannelSettings view="support" />}
          {activeTab === 'channels-marketplace' && <ChannelSettings view="marketplace" />}
          {activeTab === 'chatbot-assistant' && <ChatbotSettings view="assistant" />}
          {activeTab === 'notifications' && <NotificationSettings />}
          {activeTab === 'security' && <SecuritySettings />}
          {activeTab === 'business' && <BusinessHoursSettings />}
          {activeTab === 'sla' && <SLASettings />}
          {activeTab === 'routing' && <RoutingSettings />}
          {activeTab === 'ai-profile' && <AIBusinessProfileSettings />}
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

function GeneralSettings({ view }: { view: 'company' | 'lists' | 'attachments' }) {
  const [loadingAttachmentSettings, setLoadingAttachmentSettings] = useState(true);
  const { register, handleSubmit, watch, setValue, formState: { isSubmitting } } = useForm({
    defaultValues: {
      companyName: 'OmniCRM',
      supportEmail: 'support@omnichannel.com',
      timezone: getCompanyTimezone(),
      language: getCompanyLanguage(),
      departmentOptions: formatDepartmentOptions(getDepartmentOptions()),
      customerPageSizeOptions: formatPageSizeOptions(getCustomerPageSizeOptions()),
      customerDefaultPageSize: String(getCustomerDefaultPageSize()),
      ticketPageSizeOptions: formatPageSizeOptions(getTicketPageSizeOptions()),
      ticketDefaultPageSize: String(getTicketDefaultPageSize()),
      userPageSizeOptions: formatPageSizeOptions(getUserPageSizeOptions()),
      userDefaultPageSize: String(getUserDefaultPageSize()),
      maxPinnedConversations: String(getMaxPinnedConversations()),
      chatbotDataPageSizeOptions: formatPageSizeOptions(getChatbotDataPageSizeOptions()),
      chatbotDataDefaultPageSize: String(getChatbotDataDefaultPageSize()),
      attachmentMaxFileSizeMb: '100',
      attachmentMaxFilesPerUpload: '10',
    },
  });

  const pageSizeOptionsInput = watch('customerPageSizeOptions');
  const parsedPageSizeOptions = parsePageSizeOptionsInput(pageSizeOptionsInput || '');

  const ticketPageSizeOptionsInput = watch('ticketPageSizeOptions');
  const parsedTicketPageSizeOptions = parsePageSizeOptionsInput(ticketPageSizeOptionsInput || '');
  const userPageSizeOptionsInput = watch('userPageSizeOptions');
  const parsedUserPageSizeOptions = parsePageSizeOptionsInput(userPageSizeOptionsInput || '');
  const chatbotDataPageSizeOptionsInput = watch('chatbotDataPageSizeOptions');
  const parsedChatbotDataPageSizeOptions = parsePageSizeOptionsInput(chatbotDataPageSizeOptionsInput || '');
  const showCompany = view === 'company';
  const showLists = view === 'lists';
  const showAttachments = view === 'attachments';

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
    const currentDefault = String(getUserDefaultPageSize());
    if (!parsedUserPageSizeOptions.map(String).includes(watch('userDefaultPageSize'))) {
      setValue('userDefaultPageSize', parsedUserPageSizeOptions.map(String).includes(currentDefault) ? currentDefault : String(parsedUserPageSizeOptions[0]));
    }
  }, [parsedUserPageSizeOptions, setValue, watch]);

  useEffect(() => {
    const currentDefault = String(getChatbotDataDefaultPageSize());
    if (!parsedChatbotDataPageSizeOptions.map(String).includes(watch('chatbotDataDefaultPageSize'))) {
      setValue('chatbotDataDefaultPageSize', parsedChatbotDataPageSizeOptions.map(String).includes(currentDefault) ? currentDefault : String(parsedChatbotDataPageSizeOptions[0]));
    }
  }, [parsedChatbotDataPageSizeOptions, setValue, watch]);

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
    setCompanyTimezone(data.timezone);
    setCompanyLanguage(data.language);
    const options = parsePageSizeOptionsInput(data.customerPageSizeOptions || '');
    setCustomerPageSizeOptions(options);
    setCustomerDefaultPageSize(Number(data.customerDefaultPageSize));
    const ticketOptions = parsePageSizeOptionsInput(data.ticketPageSizeOptions || '');
    setTicketPageSizeOptions(ticketOptions);
    setTicketDefaultPageSize(Number(data.ticketDefaultPageSize));
    const userOptions = parsePageSizeOptionsInput(data.userPageSizeOptions || '');
    setUserPageSizeOptions(userOptions);
    setUserDefaultPageSize(Number(data.userDefaultPageSize));
    const chatbotDataOptions = parsePageSizeOptionsInput(data.chatbotDataPageSizeOptions || '');
    setChatbotDataPageSizeOptions(chatbotDataOptions);
    setChatbotDataDefaultPageSize(Number(data.chatbotDataDefaultPageSize));
    const departments = parseDepartmentOptionsInput(data.departmentOptions || '');
    setDepartmentOptions(departments);
    const maxPinned = Number(data.maxPinnedConversations);
    if (Number.isFinite(maxPinned) && maxPinned > 0) setMaxPinnedConversations(maxPinned);
    await attachmentSettingsApi.updateSettings({
      maxFileSizeMb: Number(data.attachmentMaxFileSizeMb),
      maxFilesPerUpload: Number(data.attachmentMaxFilesPerUpload),
    });
    setValue('departmentOptions', formatDepartmentOptions(getDepartmentOptions()));
    setValue('customerPageSizeOptions', formatPageSizeOptions(options));
    setValue('customerDefaultPageSize', String(getCustomerDefaultPageSize()));
    setValue('ticketPageSizeOptions', formatPageSizeOptions(ticketOptions));
    setValue('ticketDefaultPageSize', String(getTicketDefaultPageSize()));
    setValue('userPageSizeOptions', formatPageSizeOptions(userOptions));
    setValue('userDefaultPageSize', String(getUserDefaultPageSize()));
    setValue('chatbotDataPageSizeOptions', formatPageSizeOptions(chatbotDataOptions));
    setValue('chatbotDataDefaultPageSize', String(getChatbotDataDefaultPageSize()));
    setValue('timezone', getCompanyTimezone());
    setValue('language', getCompanyLanguage());
    toast.success('Settings saved');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {showCompany && (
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
                <option value="America/New_York">America/New York (UTC-5/-4)</option>
                <option value="America/Chicago">America/Chicago (UTC-6/-5)</option>
                <option value="America/Denver">America/Denver (UTC-7/-6)</option>
                <option value="America/Los_Angeles">America/Los Angeles (UTC-8/-7)</option>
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
      )}

      {showLists && (
      <SettingsSection
        title="Pagination"
        description="Configure page size options for each list page. These settings persist per browser."
      >
        <div className="space-y-8 max-w-xl">
          {/* User List */}
          <div>
            <h3 className="text-sm font-semibold text-gray-800 mb-3 pb-1.5 border-b border-gray-100">User Management</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Allowed page sizes</label>
                <input
                  {...register('userPageSizeOptions')}
                  className="input-field"
                  placeholder="5, 10, 20, 30, 50"
                />
                <p className="mt-1 text-xs text-gray-500">Comma-separated numbers. Example: 5, 10, 20, 30, 50</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Default page size</label>
                <select {...register('userDefaultPageSize')} className="input-field max-w-xs">
                  {parsedUserPageSizeOptions.map((size) => (
                    <option key={size} value={String(size)}>{size} items</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Customer List */}
          <div>
            <h3 className="text-sm font-semibold text-gray-800 mb-3 pb-1.5 border-b border-gray-100">Customer List</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Allowed page sizes</label>
                <input
                  {...register('customerPageSizeOptions')}
                  className="input-field"
                  placeholder="5, 10, 20, 30, 40, 50"
                />
                <p className="mt-1 text-xs text-gray-500">Comma-separated numbers. Example: 5, 10, 20, 30, 40, 50</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Default page size</label>
                <select {...register('customerDefaultPageSize')} className="input-field max-w-xs">
                  {parsedPageSizeOptions.map((size) => (
                    <option key={size} value={String(size)}>{size} items</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Ticket List */}
          <div>
            <h3 className="text-sm font-semibold text-gray-800 mb-3 pb-1.5 border-b border-gray-100">Ticket List</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Allowed page sizes</label>
                <input
                  {...register('ticketPageSizeOptions')}
                  className="input-field"
                  placeholder="10, 20, 30, 50"
                />
                <p className="mt-1 text-xs text-gray-500">Comma-separated numbers. Example: 10, 20, 30, 50</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Default page size</label>
                <select {...register('ticketDefaultPageSize')} className="input-field max-w-xs">
                  {parsedTicketPageSizeOptions.map((size) => (
                    <option key={size} value={String(size)}>{size} items</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Chatbot Data */}
          <div>
            <h3 className="text-sm font-semibold text-gray-800 mb-3 pb-1.5 border-b border-gray-100">Chatbot Data</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Allowed page sizes</label>
                <input
                  {...register('chatbotDataPageSizeOptions')}
                  className="input-field"
                  placeholder="10, 20, 50"
                />
                <p className="mt-1 text-xs text-gray-500">Comma-separated numbers. Example: 10, 20, 50</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Default page size</label>
                <select {...register('chatbotDataDefaultPageSize')} className="input-field max-w-xs">
                  {parsedChatbotDataPageSizeOptions.map((size) => (
                    <option key={size} value={String(size)}>{size} items</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </SettingsSection>
      )}

      {showLists && (
      <SettingsSection
        title="Department List"
        description="Configure department options used in User Management and Edit User form."
      >
        <div className="space-y-2 max-w-xl">
          <label className="block text-sm font-medium text-gray-700">Department options</label>
          <input
            {...register('departmentOptions')}
            className="input-field"
            placeholder="Customer Support, Marketing, Admin"
          />
          <p className="text-xs text-gray-500">Use comma-separated values. Example: Customer Support, Marketing, Admin</p>
        </div>
      </SettingsSection>
      )}

      {showLists && (
      <SettingsSection
        title="Conversation Pins"
        description="Set the maximum number of conversations an agent can pin at the same time."
      >
        <div className="space-y-2 max-w-xs">
          <label className="block text-sm font-medium text-gray-700">Max pinned conversations</label>
          <input
            {...register('maxPinnedConversations')}
            type="number"
            min="1"
            max="20"
            className="input-field"
          />
          <p className="text-xs text-gray-500">Default is 3. Agents will see a warning when they reach this limit.</p>
        </div>
      </SettingsSection>
      )}

      {showAttachments && (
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
      )}

      <div className="flex justify-end">
        <button type="submit" disabled={isSubmitting} className="btn-primary flex items-center gap-2">
          <Save className="w-4 h-4" /> {isSubmitting ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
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

function ChannelSettings({ view }: { view: 'social' | 'support' | 'marketplace' }) {
  const currentUser = useAppSelector((s) => s.auth.user);
  const canManageChannels = canAccessAction(currentUser, 'settings', 'update');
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

// Instagram integration
const [showIgModal, setShowIgModal] = useState(false);
const igForm = useForm<{ name: string; pageId: string; accessToken: string }>();

// Telegram integration
const [showTelegramModal, setShowTelegramModal] = useState(false);
const telegramForm = useForm<{ name: string; botToken: string }>();

// Email integration
const [showEmailModal, setShowEmailModal] = useState(false);
const emailForm = useForm<{ name: string; mailgunDomain: string; mailgunApiKey: string; identifier: string }>();

// SMS integration
const [showSmsModal, setShowSmsModal] = useState(false);
const smsForm = useForm<{ name: string; twilioAccountSid: string; twilioAuthToken: string; identifier: string }>();
// MS Teams integration
  const [showTeamsModal, setShowTeamsModal] = useState(false);
  const teamsForm = useForm<{ name: string; appId: string; appPassword: string }>();
// Webchat integration
const [showWebchatModal, setShowWebchatModal] = useState(false);
const webchatForm = useForm<{ name: string }>();

// Generic channels
const [showGenericModal, setShowGenericModal] = useState<string | null>(null);
const genericForm = useForm<{ name: string; pageId: string }>();
const socialChannelTypes = ['TIKTOK', 'YOUTUBE', 'GOOGLE_BUSINESS'];
const supportChannelTypes = ['CALL'];
const marketplaceChannelTypes = ['SHOPEE', 'LAZADA', 'TIKI', 'AMAZON', 'EBAY', 'ETSY', 'WALMART', 'BEST_BUY', 'TARGET', 'HOME_DEPOT', 'MERCARI'];

  const isLocalHost = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
  const webhookBase = isLocalHost
    ? 'http://localhost:8081/api/v1/webhook'
    : `${window.location.origin}/api/v1/webhook`;
  const igWebhookUrl = `${webhookBase}/instagram`;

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

  const onCreateTeams = async (data: { name: string; appId: string; appPassword: string }) => {
    if (!canManageChannels) {
      toast.error('Only Admin/Super Admin can manage channels');
      return;
    }
    try {
      const teamsWebhookUrl = `${webhookBase}/msteams`;
      const r = await channelApi.create({
        name: data.name, type: 'MS_TEAMS',
        pageId: data.appId,
        accessToken: data.appPassword,
        webhookUrl: teamsWebhookUrl,
      });
      setChannels((prev) => [...prev, r.data?.data]);
      toast.success('Microsoft Teams connected!');
      teamsForm.reset();
      setShowTeamsModal(false);
    } catch {
      toast.error('Failed to connect Microsoft Teams');
    }
  };

  const onCreateTelegram = async (data: { name: string; botToken: string }) => {
    if (!canManageChannels) {
      toast.error('Only Admin/Super Admin can manage channels');
      return;
    }
    try {
      const telegramWebhookUrl = `${webhookBase}/telegram/${data.botToken}`;
      const r = await channelApi.create({
        name: data.name, type: 'TELEGRAM',
        accessToken: data.botToken,
        webhookUrl: telegramWebhookUrl,
      });
      setChannels((prev) => [...prev, r.data?.data]);
      toast.success('Telegram bot connected!');
      telegramForm.reset();
      setShowTelegramModal(false);
    } catch {
      toast.error('Failed to connect Telegram bot');
    }
  };

  const onCreateEmail = async (data: { name: string; mailgunDomain: string; mailgunApiKey: string; identifier: string }) => {
    if (!canManageChannels) {
      toast.error('Only Admin/Super Admin can manage channels');
      return;
    }
    try {
      const r = await channelApi.create({
        name: data.name, type: 'EMAIL',
        pageId: data.mailgunDomain,
        accessToken: data.mailgunApiKey,
        identifier: data.identifier,
        webhookUrl: `${webhookBase}/email`,
      });
      setChannels((prev) => [...prev, r.data?.data]);
      toast.success('Email channel configured!');
      emailForm.reset();
      setShowEmailModal(false);
    } catch {
      toast.error('Failed to configure email channel');
    }
  };

  const onCreateSms = async (data: { name: string; twilioAccountSid: string; twilioAuthToken: string; identifier: string }) => {
    if (!canManageChannels) {
      toast.error('Only Admin/Super Admin can manage channels');
      return;
    }
    try {
      const r = await channelApi.create({
        name: data.name, type: 'SMS',
        pageId: data.twilioAccountSid,
        accessToken: data.twilioAuthToken,
        identifier: data.identifier,
        webhookUrl: `${webhookBase}/sms`,
      });
      setChannels((prev) => [...prev, r.data?.data]);
      toast.success('SMS channel configured!');
      smsForm.reset();
      setShowSmsModal(false);
    } catch {
      toast.error('Failed to configure SMS channel');
    }
  };

  const onCreateWebchat = async (data: { name: string }) => {
    if (!canManageChannels) {
      toast.error('Only Admin/Super Admin can manage channels');
      return;
    }
    try {
      const r = await channelApi.create({
        name: data.name, type: 'WEBCHAT',
      });
      setChannels((prev) => [...prev, r.data?.data]);
      toast.success('Webchat channel created!');
      webchatForm.reset();
      setShowWebchatModal(false);
    } catch {
      toast.error('Failed to create webchat channel');
    }
  };

  const onCreateGeneric = async (data: { name: string; pageId: string }, channelType: string) => {
    if (!canManageChannels) {
      toast.error('Only Admin/Super Admin can manage channels');
      return;
    }
    try {
      const r = await channelApi.create({
        name: data.name, type: channelType,
        pageId: data.pageId,
        webhookUrl: `${webhookBase}/generic/${channelType}/${data.pageId}`,
      });
      setChannels((prev) => [...prev, r.data?.data]);
      toast.success(`${channelType} channel created!`);
      genericForm.reset();
      setShowGenericModal(null);
    } catch {
      toast.error(`Failed to create ${channelType} channel`);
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
  const igChannels = channels.filter((c) => c.type === 'INSTAGRAM');
  const zaloChannels = channels.filter((c) => c.type === 'ZALO');
  const teamsChannels = channels.filter((c) => c.type === 'MS_TEAMS');
  const telegramChannels = channels.filter((c) => c.type === 'TELEGRAM');
  const emailChannels = channels.filter((c) => c.type === 'EMAIL');
  const smsChannels = channels.filter((c) => c.type === 'SMS');
  const webchatChannels = channels.filter((c) => c.type === 'WEBCHAT');
  const tiktokChannels = channels.filter((c) => c.type === 'TIKTOK');
  const youtubeChannels = channels.filter((c) => c.type === 'YOUTUBE');
  const googleBusinessChannels = channels.filter((c) => c.type === 'GOOGLE_BUSINESS');
  const callChannels = channels.filter((c) => c.type === 'CALL');
  const otherChannels = channels.filter((c) => !['FACEBOOK_MESSENGER', 'WHATSAPP', 'INSTAGRAM', 'ZALO', 'TELEGRAM', 'MS_TEAMS', 'EMAIL', 'SMS', 'WEBCHAT', 'TIKTOK', 'YOUTUBE', 'GOOGLE_BUSINESS', 'CALL', 'SHOPEE', 'LAZADA', 'TIKI', 'AMAZON', 'EBAY', 'ETSY', 'WALMART', 'BEST_BUY', 'TARGET', 'HOME_DEPOT', 'MERCARI'].includes(c.type));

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

  const showSocial = view === 'social';
  const showSupport = view === 'support';
  const showMarketplace = view === 'marketplace';

  return (
    <div className="space-y-6">

      {showSocial && (
        <>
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
      <SettingsSection title="WhatsApp Business" description="Nhận và trả lời tin nhắn từ WhatsApp Business Account của bạn">
        <WebhookInfoBox url={waWebhookUrl} color="green" envVar="WHATSAPP_VERIFY_TOKEN" verifyToken={waVerifyToken} />
        <div className="flex gap-2 mb-3 justify-end">
          <button
            onClick={testWhatsAppWebhook}
            disabled={testingWaWebhook || !canManageChannels}
            className="btn-secondary flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Zap className="w-4 h-4" /> {testingWaWebhook ? 'Testing...' : 'Test Webhook'}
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
          <p className="text-sm text-gray-400 text-center py-4">Chưa có WhatsApp nào được kết nối</p>
        ) : (
          <div className="space-y-2">
            {waChannels.map((ch) => (
              <ChannelCard key={ch.id} ch={ch} icon="💚" idLabel="Phone Number ID"
                onToggle={handleToggle} onDelete={handleDelete} onEdit={canManageChannels ? openEdit : undefined} />
            ))}
          </div>
        )}
      </SettingsSection>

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

      {/* ── Microsoft Teams ── */}
      <SettingsSection title="Microsoft Teams" description="Nhận và trả lời tin nhắn từ Microsoft Teams qua Azure Bot Service">
        <WebhookInfoBox url={`${webhookBase}/msteams`} color="blue" />
        <div className="flex justify-end mb-3">
          <button
            onClick={() => setShowTeamsModal(true)}
            className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!canManageChannels}
            title={!canManageChannels ? 'Only Admin/Super Admin can manage channels' : undefined}
          >
            <Plus className="w-4 h-4" /> Kết nối MS Teams
          </button>
        </div>
        {loading ? (
          <p className="text-sm text-gray-400 text-center py-4">Đang tải...</p>
        ) : teamsChannels.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Chưa có Microsoft Teams nào được kết nối</p>
        ) : (
          <div className="space-y-2">
            {teamsChannels.map((ch) => (
              <ChannelCard key={ch.id} ch={ch} icon="🟪" idLabel="App ID"
                onToggle={handleToggle} onDelete={handleDelete} onEdit={canManageChannels ? openEdit : undefined} />
            ))}
          </div>
        )}
      </SettingsSection>

      {/* ── Social Marketplace Channels (TikTok, YouTube, Google Business) ── */}
      <SettingsSection title="Social Media & Content Platforms" description="TikTok, YouTube, Google Business">
        {socialChannelTypes.map((type) => {
          const typeChannels = channels.filter((c) => c.type === type);
          const icons: Record<string, string> = {
            TIKTOK: '🎵', YOUTUBE: '🎬', GOOGLE_BUSINESS: '🔍'
          };
          return (
            <div key={type} className="mb-6 pb-6 border-b border-gray-100 last:border-b-0">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-gray-900">{type}</h3>
                <button
                  onClick={() => { genericForm.reset(); setShowGenericModal(type); }}
                  className="btn-primary flex items-center gap-2 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={!canManageChannels}
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
              </div>
              {loading ? (
                <p className="text-xs text-gray-400">Đang tải...</p>
              ) : typeChannels.length === 0 ? (
                <p className="text-xs text-gray-400">Chưa có kênh nào</p>
              ) : (
                <div className="space-y-2">
                  {typeChannels.map((ch) => (
                    <ChannelCard key={ch.id} ch={ch} icon={icons[type] || '📱'} idLabel="Shop ID"
                      onToggle={handleToggle} onDelete={handleDelete} onEdit={canManageChannels ? openEdit : undefined} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </SettingsSection>
        </>
      )}

      {showSupport && (
        <>
      {/* ── Telegram ── */}
      <SettingsSection title="Telegram" description="Nhận và trả lời tin nhắn từ Telegram Bot của bạn">
        <WebhookInfoBox url={`${webhookBase}/telegram/{botToken}`} color="teal" />
        <div className="flex justify-end mb-3">
          <button
            onClick={() => setShowTelegramModal(true)}
            className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!canManageChannels}
          >
            <Plus className="w-4 h-4" /> Kết nối Telegram Bot
          </button>
        </div>
        {loading ? (
          <p className="text-sm text-gray-400 text-center py-4">Đang tải...</p>
        ) : telegramChannels.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Chưa có bot nào được kết nối</p>
        ) : (
          <div className="space-y-2">
            {telegramChannels.map((ch) => (
              <ChannelCard key={ch.id} ch={ch} icon="🤖" idLabel="Bot Token"
                onToggle={handleToggle} onDelete={handleDelete} onEdit={canManageChannels ? openEdit : undefined} />
            ))}
          </div>
        )}
      </SettingsSection>

      {/* ── Email ── */}
      <SettingsSection title="Email (Mailgun)" description="Nhận email và trả lời qua email gateway">
        <WebhookInfoBox url={`${webhookBase}/email`} envVar="MAILGUN_DOMAIN" />
        <div className="flex justify-end mb-3">
          <button
            onClick={() => setShowEmailModal(true)}
            className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!canManageChannels}
          >
            <Plus className="w-4 h-4" /> Cấu hình Email
          </button>
        </div>
        {loading ? (
          <p className="text-sm text-gray-400 text-center py-4">Đang tải...</p>
        ) : emailChannels.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Chưa có email nào được cấu hình</p>
        ) : (
          <div className="space-y-2">
            {emailChannels.map((ch) => (
              <ChannelCard key={ch.id} ch={ch} icon="📧" idLabel="Email"
                onToggle={handleToggle} onDelete={handleDelete} onEdit={canManageChannels ? openEdit : undefined} />
            ))}
          </div>
        )}
      </SettingsSection>

      {/* ── SMS ── */}
      <SettingsSection title="SMS (Twilio)" description="Nhận SMS và trả lời tin nhắn SMS">
        <WebhookInfoBox url={`${webhookBase}/sms`} envVar="TWILIO_ACCOUNT_SID" />
        <div className="flex justify-end mb-3">
          <button
            onClick={() => setShowSmsModal(true)}
            className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!canManageChannels}
          >
            <Plus className="w-4 h-4" /> Cấu hình SMS
          </button>
        </div>
        {loading ? (
          <p className="text-sm text-gray-400 text-center py-4">Đang tải...</p>
        ) : smsChannels.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Chưa có SMS nào được cấu hình</p>
        ) : (
          <div className="space-y-2">
            {smsChannels.map((ch) => (
              <ChannelCard key={ch.id} ch={ch} icon="💬" idLabel="Phone"
                onToggle={handleToggle} onDelete={handleDelete} onEdit={canManageChannels ? openEdit : undefined} />
            ))}
          </div>
        )}
      </SettingsSection>

      {/* ── Webchat ── */}
      <SettingsSection title="Web Chat Widget" description="Chat trực tiếp từ website của bạn">
        <WebhookInfoBox url={`${webhookBase}/webchat`} color="green" />
        <div className="flex justify-end mb-3">
          <button
            onClick={() => setShowWebchatModal(true)}
            className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!canManageChannels}
          >
            <Plus className="w-4 h-4" /> Tạo Webchat
          </button>
        </div>
        {loading ? (
          <p className="text-sm text-gray-400 text-center py-4">Đang tải...</p>
        ) : webchatChannels.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Chưa có webchat nào được tạo</p>
        ) : (
          <div className="space-y-2">
            {webchatChannels.map((ch) => (
              <ChannelCard key={ch.id} ch={ch} icon="💻" 
                onToggle={handleToggle} onDelete={handleDelete} onEdit={canManageChannels ? openEdit : undefined} />
            ))}
          </div>
        )}
      </SettingsSection>

      {/* ── Phone/Call ── */}
      <SettingsSection title="Phone Channels" description="Quản lý kênh gọi điện">
        {supportChannelTypes.map((type) => {
          const typeChannels = channels.filter((c) => c.type === type);
          const icons: Record<string, string> = {
            CALL: '☎️'
          };
          return (
            <div key={type} className="mb-6 pb-6 border-b border-gray-100 last:border-b-0">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-gray-900">{type}</h3>
                <button
                  onClick={() => { genericForm.reset(); setShowGenericModal(type); }}
                  className="btn-primary flex items-center gap-2 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={!canManageChannels}
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
              </div>
              {loading ? (
                <p className="text-xs text-gray-400">Đang tải...</p>
              ) : typeChannels.length === 0 ? (
                <p className="text-xs text-gray-400">Chưa có kênh nào</p>
              ) : (
                <div className="space-y-2">
                  {typeChannels.map((ch) => (
                    <ChannelCard key={ch.id} ch={ch} icon={icons[type] || '📱'} idLabel="Phone ID"
                      onToggle={handleToggle} onDelete={handleDelete} onEdit={canManageChannels ? openEdit : undefined} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </SettingsSection>
        </>
      )}

      {showMarketplace && (
        <>
      {/* ── Marketplace Channels ── */}
      <SettingsSection title="Marketplace Channels" description="APAC: Shopee, Lazada, Tiki | US: Amazon, eBay, Etsy, Walmart, Best Buy, Target, Home Depot, Mercari">
        {marketplaceChannelTypes.map((type) => {
          const typeChannels = channels.filter((c) => c.type === type);
          const icons: Record<string, string> = {
            // APAC Marketplaces
            SHOPEE: '🛒', LAZADA: '🛍️', TIKI: '🎁',
            // US Marketplaces
            AMAZON: '🔶', EBAY: '🔴', ETSY: '🧡', WALMART: '🔵',
            BEST_BUY: '💛', TARGET: '🎯', HOME_DEPOT: '🧱', MERCARI: '💜'
          };
          return (
            <div key={type} className="mb-6 pb-6 border-b border-gray-100 last:border-b-0">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-gray-900">{type}</h3>
                <button
                  onClick={() => { genericForm.reset(); setShowGenericModal(type); }}
                  className="btn-primary flex items-center gap-2 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={!canManageChannels}
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
              </div>
              {loading ? (
                <p className="text-xs text-gray-400">Đang tải...</p>
              ) : typeChannels.length === 0 ? (
                <p className="text-xs text-gray-400">Chưa có kênh nào</p>
              ) : (
                <div className="space-y-2">
                  {typeChannels.map((ch) => (
                    <ChannelCard key={ch.id} ch={ch} icon={icons[type] || '📱'} idLabel="Shop ID"
                      onToggle={handleToggle} onDelete={handleDelete} onEdit={canManageChannels ? openEdit : undefined} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </SettingsSection>

      {/* ── Other channels ── */}
      {otherChannels.length > 0 && !showMarketplace && (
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
        </>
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
            <input {...waForm.register('name', { required: true })} placeholder="VD: WhatsApp Support" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number ID *</label>
            <input {...waForm.register('phoneNumberId', { required: true })} placeholder="VD: 1024199447453710" className="input-field" />
            <p className="text-xs text-gray-400 mt-1">Tìm trong WhatsApp Business App → Settings → Phone Numbers</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Access Token *</label>
            <input {...waForm.register('accessToken', { required: true })} type="password" placeholder="EAAB..." className="input-field" />
            <p className="text-xs text-gray-400 mt-1">Tạo từ Meta Business Account hoặc Graph API</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Verify Token</label>
            <input {...waForm.register('verifyToken')} placeholder="omnichannel-whatsapp-token" className="input-field" />
            <p className="text-xs text-gray-400 mt-1">Token dùng để xác nhận webhook (giữ giá trị mặc định nếu không thay đổi)</p>
          </div>
          <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-700">
            <strong>Các bước cấu hình:</strong>
            <ol className="mt-1 ml-3 list-decimal space-y-1">
              <li>Vào Meta Business Account → WhatsApp Business App</li>
              <li>Đi đến API Settings → Webhooks</li>
              <li>Cấu hình Callback URL và Verify Token như ở trên</li>
              <li>Subscribe webhook events: messages, message_status</li>
              <li>Thêm phone number và tạo Access Token từ System User hoặc App</li>
            </ol>
          </div>
        </form>
      </Modal>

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
  </form>
</Modal>

      {/* ── MS Teams Connect Modal ── */}
      <Modal open={showTeamsModal} onClose={() => { setShowTeamsModal(false); teamsForm.reset(); }} title="Kết nối Microsoft Teams"
        footer={
          <>
            <button onClick={() => { setShowTeamsModal(false); teamsForm.reset(); }} className="btn-secondary">Huỷ</button>
            <button form="teams-form" type="submit" disabled={teamsForm.formState.isSubmitting} className="btn-primary">
              {teamsForm.formState.isSubmitting ? 'Đang kết nối...' : 'Kết nối'}
            </button>
          </>
        }
      >
        <form id="teams-form" onSubmit={teamsForm.handleSubmit(onCreateTeams)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên kênh *</label>
            <input {...teamsForm.register('name', { required: true })} placeholder="VD: Teams Support" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">App ID (Microsoft App ID) *</label>
            <input {...teamsForm.register('appId', { required: true })} placeholder="VD: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" className="input-field" />
            <p className="text-xs text-gray-400 mt-1">Tìm trong Azure Portal → Bot Registration → Configuration</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">App Password (Client Secret) *</label>
            <input {...teamsForm.register('appPassword', { required: true })} type="password" placeholder="Client secret value..." className="input-field" />
            <p className="text-xs text-gray-400 mt-1">Tạo trong Azure Active Directory → App registrations → Certificates &amp; secrets</p>
          </div>
          <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-xs text-indigo-700">
            <strong>Các bước cấu hình:</strong>
            <ol className="mt-1 ml-3 list-decimal space-y-1">
              <li>Tạo Azure Bot resource trong Azure Portal</li>
              <li>Vào Configuration → đặt Messaging endpoint: <code className="bg-indigo-100 px-1 rounded">{webhookBase}/msteams</code></li>
              <li>Bật Microsoft Teams channel trong Channels tab</li>
              <li>Lấy App ID và tạo Client Secret trong App Registration</li>
            </ol>
          </div>
        </form>
      </Modal>

      {/* ── Telegram Connect Modal ── */}
      <Modal open={showTelegramModal} onClose={() => { setShowTelegramModal(false); telegramForm.reset(); }} title="Kết nối Telegram Bot"
        footer={
          <>
            <button onClick={() => { setShowTelegramModal(false); telegramForm.reset(); }} className="btn-secondary">Huỷ</button>
            <button form="telegram-form" type="submit" disabled={telegramForm.formState.isSubmitting} className="btn-primary">
              {telegramForm.formState.isSubmitting ? 'Đang kết nối...' : 'Kết nối'}
            </button>
          </>
        }
      >
        <form id="telegram-form" onSubmit={telegramForm.handleSubmit(onCreateTelegram)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên Bot *</label>
            <input {...telegramForm.register('name', { required: true })} placeholder="VD: Support Bot" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bot Token *</label>
            <input {...telegramForm.register('botToken', { required: true })} type="password" placeholder="123456789:ABCD..." className="input-field" />
            <p className="text-xs text-gray-400 mt-1">Lấy từ BotFather trên Telegram</p>
          </div>
        </form>
      </Modal>

      {/* ── Email Connect Modal ── */}
      <Modal open={showEmailModal} onClose={() => { setShowEmailModal(false); emailForm.reset(); }} title="Cấu hình Email (Mailgun)"
        footer={
          <>
            <button onClick={() => { setShowEmailModal(false); emailForm.reset(); }} className="btn-secondary">Huỷ</button>
            <button form="email-form" type="submit" disabled={emailForm.formState.isSubmitting} className="btn-primary">
              {emailForm.formState.isSubmitting ? 'Đang cấu hình...' : 'Cấu hình'}
            </button>
          </>
        }
      >
        <form id="email-form" onSubmit={emailForm.handleSubmit(onCreateEmail)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên kênh *</label>
            <input {...emailForm.register('name', { required: true })} placeholder="VD: Email Support" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mailgun Domain *</label>
            <input {...emailForm.register('mailgunDomain', { required: true })} placeholder="mg.example.com" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mailgun API Key *</label>
            <input {...emailForm.register('mailgunApiKey', { required: true })} type="password" placeholder="key-xxxx" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email Address *</label>
            <input {...emailForm.register('identifier', { required: true })} type="email" placeholder="support@example.com" className="input-field" />
          </div>
        </form>
      </Modal>

      {/* ── SMS Connect Modal ── */}
      <Modal open={showSmsModal} onClose={() => { setShowSmsModal(false); smsForm.reset(); }} title="Cấu hình SMS (Twilio)"
        footer={
          <>
            <button onClick={() => { setShowSmsModal(false); smsForm.reset(); }} className="btn-secondary">Huỷ</button>
            <button form="sms-form" type="submit" disabled={smsForm.formState.isSubmitting} className="btn-primary">
              {smsForm.formState.isSubmitting ? 'Đang cấu hình...' : 'Cấu hình'}
            </button>
          </>
        }
      >
        <form id="sms-form" onSubmit={smsForm.handleSubmit(onCreateSms)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên kênh *</label>
            <input {...smsForm.register('name', { required: true })} placeholder="VD: SMS Support" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Twilio Account SID *</label>
            <input {...smsForm.register('twilioAccountSid', { required: true })} placeholder="AC..." className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Twilio Auth Token *</label>
            <input {...smsForm.register('twilioAuthToken', { required: true })} type="password" placeholder="xxxx" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number *</label>
            <input {...smsForm.register('identifier', { required: true })} placeholder="+1234567890" className="input-field" />
          </div>
        </form>
      </Modal>

      {/* ── Webchat Connect Modal ── */}
      <Modal open={showWebchatModal} onClose={() => { setShowWebchatModal(false); webchatForm.reset(); }} title="Tạo Webchat"
        footer={
          <>
            <button onClick={() => { setShowWebchatModal(false); webchatForm.reset(); }} className="btn-secondary">Huỷ</button>
            <button form="webchat-form" type="submit" disabled={webchatForm.formState.isSubmitting} className="btn-primary">
              {webchatForm.formState.isSubmitting ? 'Đang tạo...' : 'Tạo'}
            </button>
          </>
        }
      >
        <form id="webchat-form" onSubmit={webchatForm.handleSubmit(onCreateWebchat)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên widget *</label>
            <input {...webchatForm.register('name', { required: true })} placeholder="VD: Website Chat" className="input-field" />
          </div>
          <p className="text-xs text-gray-500 mt-2">Webchat sẽ được nhúng vào website của bạn qua script tag.</p>
        </form>
      </Modal>

      {/* ── Generic Channel Modal ── */}
      <Modal open={showGenericModal !== null} onClose={() => { setShowGenericModal(null); genericForm.reset(); }} title={`Thêm ${showGenericModal}`}
        footer={
          <>
            <button onClick={() => { setShowGenericModal(null); genericForm.reset(); }} className="btn-secondary">Huỷ</button>
            <button form="generic-form" type="submit" disabled={genericForm.formState.isSubmitting} className="btn-primary">
              {genericForm.formState.isSubmitting ? 'Đang thêm...' : 'Thêm'}
            </button>
          </>
        }
      >
        <form id="generic-form" onSubmit={genericForm.handleSubmit((data) => onCreateGeneric(data, showGenericModal!))} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên cửa hàng/Page *</label>
            <input {...genericForm.register('name', { required: true })} placeholder="VD: My Shop" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Shop/Page ID *</label>
            <input {...genericForm.register('pageId', { required: true })} placeholder="Shop ID hoặc Page ID" className="input-field" />
            <p className="text-xs text-gray-400 mt-1">Tìm trên trang cấu hình của {showGenericModal}</p>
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

function ChatbotSettings({ view }: { view: 'assistant' | 'data' }) {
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
  const showAssistant = view === 'assistant';

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

      {showAssistant && (
        <>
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
        </>
      )}

      {showAssistant && (
        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
            <Save className="w-4 h-4" />
            {saving ? 'Đang lưu...' : 'Lưu cài đặt'}
          </button>
        </div>
      )}
    </form>
  );
}

type NotifSettings = {
  newConversation: boolean; newMessage: boolean; customerReply: boolean;
  ticketAssigned: boolean; ticketOverdue: boolean;
  dailyReport: boolean; weeklyReport: boolean;
  emailNotifications: boolean; browserNotifications: boolean; soundNotifications: boolean;
};

const NOTIF_DEFAULTS: NotifSettings = {
  newConversation: true, newMessage: true, customerReply: true,
  ticketAssigned: true, ticketOverdue: true,
  dailyReport: false, weeklyReport: true,
  emailNotifications: true, browserNotifications: true, soundNotifications: false,
};

function loadNotifPrefsLocal(): NotifSettings {
  try {
    const raw = localStorage.getItem('notif_prefs');
    if (raw) return { ...NOTIF_DEFAULTS, ...JSON.parse(raw) };
  } catch {/* */}
  return NOTIF_DEFAULTS;
}

function saveNotifPrefsLocal(p: NotifSettings): void {
  try { localStorage.setItem('notif_prefs', JSON.stringify(p)); } catch {/* */}
}

function NotificationSettings() {
  const [settings, setSettings] = useState<NotifSettings>(() => loadNotifPrefsLocal());

  const toggle = (key: keyof NotifSettings) => {
    setSettings((prev: NotifSettings) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleBrowserToggle = () => {
    if (!settings.browserNotifications && 'Notification' in window && Notification.permission !== 'granted') {
      Notification.requestPermission().then((perm) => {
        if (perm === 'granted') {
          setSettings((prev: NotifSettings) => ({ ...prev, browserNotifications: true }));
        } else {
          toast.error('Browser notifications permission denied. Please allow in browser settings.');
        }
      });
    } else {
      toggle('browserNotifications');
    }
  };

  const handleSave = () => {
    saveNotifPrefsLocal(settings);
    toast.success('Notification preferences saved');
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
  ];

  const deliveryItems = [
    { key: 'emailNotifications' as const, label: 'Email notifications', description: 'Receive notifications via email' },
    { key: 'browserNotifications' as const, label: 'Browser push notifications', description: 'Show browser notifications when a new event arrives', onToggle: handleBrowserToggle },
    { key: 'soundNotifications' as const, label: 'Sound alerts', description: 'Play a sound when a new notification arrives' },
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

      <SettingsSection title="Delivery Methods" description="How you want to receive notifications">
        <div className="space-y-4">
          {deliveryItems.map((item) => (
            <div key={item.key} className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-700">{item.label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{item.description}</p>
              </div>
              <button
                onClick={item.onToggle ?? (() => toggle(item.key))}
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

      <div className="flex justify-end">
        <button onClick={handleSave} className="btn-primary flex items-center gap-2">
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

// ---------------------------------------------------------------------------
// Routing Settings
// ---------------------------------------------------------------------------
function RoutingSettings() {
  const [routingType, setRoutingType] = React.useState<'ROUND_ROBIN' | 'MOST_IDLE' | 'DATA_BASED'>('ROUND_ROBIN');
  const [enabled, setEnabled] = React.useState(true);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  useEffect(() => {
    routingApi.getSettings()
      .then((res) => {
        const s = res.data?.data;
        if (s) {
          setRoutingType(s.routingType);
          setEnabled(s.enabled);
        }
      })
      .catch(() => toast.error('Failed to load routing settings'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await routingApi.updateSettings(routingType, enabled);
      toast.success('Routing settings saved');
    } catch {
      toast.error('Failed to save routing settings');
    } finally {
      setSaving(false);
    }
  };

  const ROUTING_OPTIONS: Array<{
    value: 'ROUND_ROBIN' | 'MOST_IDLE' | 'DATA_BASED';
    label: string;
    description: string;
  }> = [
    {
      value: 'ROUND_ROBIN',
      label: 'Round Robin',
      description: 'Conversations are assigned to agents in turn, evenly distributing the load.',
    },
    {
      value: 'MOST_IDLE',
      label: 'Most Idle Agent',
      description: 'Assign to the agent who currently has the fewest active conversations.',
    },
    {
      value: 'DATA_BASED',
      label: 'Data-based / Predictive',
      description: 'Assign to the agent with the highest resolution rate for this channel based on historical data.',
    },
  ];

  if (loading) {
    return (
      <SettingsSection title="Conversation Routing">
        <div className="flex items-center justify-center py-12 text-gray-400 text-sm">Loading…</div>
      </SettingsSection>
    );
  }

  return (
    <SettingsSection
      title="Conversation Routing"
      description="Configure how incoming conversations are automatically assigned to agents."
    >
      {/* Enable / Disable toggle */}
      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg mb-6">
        <div>
          <p className="font-medium text-gray-900 text-sm">Auto-assignment</p>
          <p className="text-xs text-gray-500 mt-0.5">
            When enabled, incoming messages are automatically routed to an available agent.
          </p>
        </div>
        <button
          onClick={() => setEnabled((v) => !v)}
          className={cn(
            'relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none',
            enabled ? 'bg-blue-600' : 'bg-gray-300'
          )}
          aria-checked={enabled}
          role="switch"
        >
          <span
            className={cn(
              'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
              enabled ? 'translate-x-6' : 'translate-x-1'
            )}
          />
        </button>
      </div>

      {/* Routing algorithm selection */}
      <div className="space-y-3">
        <p className="text-sm font-medium text-gray-700 mb-2">Assignment strategy</p>
        {ROUTING_OPTIONS.map((opt) => (
          <label
            key={opt.value}
            className={cn(
              'flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors',
              routingType === opt.value
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300 bg-white'
            )}
          >
            <input
              type="radio"
              name="routingType"
              value={opt.value}
              checked={routingType === opt.value}
              onChange={() => setRoutingType(opt.value)}
              className="mt-0.5 h-4 w-4 text-blue-600 border-gray-300"
            />
            <div>
              <p className={cn('text-sm font-semibold', routingType === opt.value ? 'text-blue-700' : 'text-gray-800')}>
                {opt.label}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">{opt.description}</p>
            </div>
          </label>
        ))}
      </div>

      <div className="flex justify-end mt-6">
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary flex items-center gap-2 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving…' : 'Save Routing Settings'}
        </button>
      </div>
    </SettingsSection>
  );
}

// ---------------------------------------------------------------------------
// AI Business Profile Settings
// ---------------------------------------------------------------------------
function AIBusinessProfileSettings() {
  const defaultProfile: AIBusinessProfile = {
    companyName: '',
    industry: '',
    businessModel: '',
    mainProducts: '',
    targetCustomer: '',
    keyFocusAreas: '',
    mainCompetitors: '',
    currentChallenges: '',
    analyticsGoals: '',
    annualRevenue: '',
    companySize: '',
    geographicFocus: '',
    additionalContext: '',
  };

  const { register, handleSubmit, reset, formState: { isSubmitting, isDirty } } = useForm<AIBusinessProfile>({
    defaultValues: () => Promise.resolve({ ...defaultProfile, ...getAIBusinessProfile() }),
  });

  const onSubmit = async (data: AIBusinessProfile) => {
    await new Promise((r) => setTimeout(r, 300));
    setAIBusinessProfile(data);
    reset(data);
    toast.success('AI Business Profile saved — future analyses will use this context');
  };

  const handleClear = () => {
    const empty = { ...defaultProfile };
    setAIBusinessProfile(empty);
    reset(empty);
    toast.success('Profile cleared');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Banner */}
      <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-100 rounded-xl">
        <Brain className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-blue-800">AI Analysis Context</p>
          <p className="text-xs text-blue-600 mt-0.5">
            Fill in your business profile below. The AI analysis engine will read this information
            to generate more accurate insights, relevant campaign suggestions, and industry-specific
            recommendations tailored to your business.
          </p>
        </div>
      </div>

      {/* Basic Info */}
      <SettingsSection title="Thông tin doanh nghiệp" description="Mô tả cơ bản về công ty và lĩnh vực hoạt động">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tên công ty</label>
              <input {...register('companyName')} className="input-field" placeholder="VD: Công ty TNHH ABC" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ngành nghề / Lĩnh vực</label>
              <input {...register('industry')} className="input-field" placeholder="VD: Bán lẻ thời trang, F&B, SaaS..." />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mô hình kinh doanh</label>
              <input {...register('businessModel')} className="input-field" placeholder="VD: B2C, B2B, D2C, Marketplace..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quy mô doanh thu (ước tính)</label>
              <input {...register('annualRevenue')} className="input-field" placeholder="VD: 1–5 tỷ VND/tháng" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quy mô đội ngũ</label>
              <input {...register('companySize')} className="input-field" placeholder="VD: 20–50 nhân sự" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Khu vực hoạt động</label>
              <input {...register('geographicFocus')} className="input-field" placeholder="VD: TP.HCM, Hà Nội, toàn quốc" />
            </div>
          </div>
        </div>
      </SettingsSection>

      {/* Products & Customers */}
      <SettingsSection title="Sản phẩm & Khách hàng" description="Mô tả sản phẩm/dịch vụ và tệp khách hàng mục tiêu">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Sản phẩm / Dịch vụ chính</label>
            <textarea
              {...register('mainProducts')}
              rows={3}
              className="w-full text-sm border border-gray-200 rounded-xl p-3 resize-y focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
              placeholder="VD: Quần áo thời trang nữ cao cấp, phụ kiện, túi xách..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Khách hàng mục tiêu</label>
            <textarea
              {...register('targetCustomer')}
              rows={3}
              className="w-full text-sm border border-gray-200 rounded-xl p-3 resize-y focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
              placeholder="VD: Phụ nữ 25–40 tuổi, thu nhập trung–cao, quan tâm đến thời trang..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Kênh bán hàng / tiếp thị chính</label>
            <input
              {...register('keyFocusAreas')}
              className="input-field"
              placeholder="VD: Facebook, Instagram, Shopee, website, cửa hàng offline..."
            />
          </div>
        </div>
      </SettingsSection>

      {/* Competitive & Strategic */}
      <SettingsSection title="Cạnh tranh & Thách thức" description="Thông tin để phân tích đối thủ và xác định điểm cần cải thiện">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Đối thủ cạnh tranh chính</label>
            <textarea
              {...register('mainCompetitors')}
              rows={2}
              className="w-full text-sm border border-gray-200 rounded-xl p-3 resize-y focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
              placeholder="VD: Công ty X (mạnh về giá), Công ty Y (mạnh về online), thương hiệu ngoại Z..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Thách thức hiện tại</label>
            <textarea
              {...register('currentChallenges')}
              rows={3}
              className="w-full text-sm border border-gray-200 rounded-xl p-3 resize-y focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
              placeholder="VD: Tỷ lệ chốt đơn thấp, khách không quay lại, chi phí vận hành cao, thiếu nhân lực CSKH..."
            />
          </div>
        </div>
      </SettingsSection>

      {/* Analysis Goals */}
      <SettingsSection title="Mục tiêu phân tích" description="Chỉ định trọng tâm cho AI khi thực hiện phân tích báo cáo">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mục tiêu / Trọng tâm cần phân tích</label>
            <textarea
              {...register('analyticsGoals')}
              rows={3}
              className="w-full text-sm border border-gray-200 rounded-xl p-3 resize-y focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
              placeholder="VD: Tăng tỷ lệ chuyển đổi, cải thiện CSAT, giảm thời gian phản hồi, mở rộng kênh mới..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Thông tin bổ sung (tuỳ chọn)</label>
            <textarea
              {...register('additionalContext')}
              rows={3}
              className="w-full text-sm border border-gray-200 rounded-xl p-3 resize-y focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
              placeholder="Bất kỳ thông tin nào khác bạn muốn AI biết: chiến lược hiện tại, kế hoạch mở rộng, điểm mạnh đặc biệt..."
            />
          </div>
        </div>
      </SettingsSection>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={handleClear}
          className="btn-secondary flex items-center gap-2 text-sm text-red-500 hover:text-red-700"
        >
          Xoá toàn bộ profile
        </button>
        <button type="submit" disabled={isSubmitting} className="btn-primary flex items-center gap-2">
          <Save className="w-4 h-4" />
          {isSubmitting ? 'Đang lưu...' : isDirty ? 'Lưu Profile' : 'Profile đã được lưu'}
        </button>
      </div>
    </form>
  );
}
