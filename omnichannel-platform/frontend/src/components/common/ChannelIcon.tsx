import { MessageCircle, Mail, Phone, MessageSquare } from 'lucide-react';
import { cn } from '../../utils/cn';
import { ChannelType } from '../../types';

interface ChannelIconProps {
  type: ChannelType;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showLabel?: boolean;
}

const channelConfig: Record<string, { label: string; color: string; bg: string; emoji: string }> = {
  FACEBOOK_MESSENGER: { label: 'Messenger', color: 'text-blue-600', bg: 'bg-blue-100', emoji: '💬' },
  FACEBOOK_COMMENT: { label: 'Facebook', color: 'text-blue-700', bg: 'bg-blue-100', emoji: '👍' },
  ZALO_OA: { label: 'Zalo', color: 'text-blue-500', bg: 'bg-blue-50', emoji: '🔵' },
  ZALO_CALL: { label: 'Zalo Call', color: 'text-blue-500', bg: 'bg-blue-50', emoji: '📞' },
  INSTAGRAM: { label: 'Instagram', color: 'text-pink-600', bg: 'bg-pink-100', emoji: '📸' },
  WHATSAPP: { label: 'WhatsApp', color: 'text-green-600', bg: 'bg-green-100', emoji: '💚' },
  TELEGRAM: { label: 'Telegram', color: 'text-sky-500', bg: 'bg-sky-100', emoji: '✈️' },
  MS_TEAMS: { label: 'MS Teams', color: 'text-indigo-600', bg: 'bg-indigo-100', emoji: '🟪' },
  TIKTOK: { label: 'TikTok', color: 'text-gray-900', bg: 'bg-gray-100', emoji: '🎵' },
  SHOPEE: { label: 'Shopee', color: 'text-orange-600', bg: 'bg-orange-100', emoji: '🛒' },
  LAZADA: { label: 'Lazada', color: 'text-blue-700', bg: 'bg-blue-100', emoji: '🛍️' },
  TIKI: { label: 'Tiki', color: 'text-blue-500', bg: 'bg-blue-50', emoji: '📦' },
  EMAIL: { label: 'Email', color: 'text-gray-600', bg: 'bg-gray-100', emoji: '📧' },
  WEBCHAT: { label: 'Web Chat', color: 'text-purple-600', bg: 'bg-purple-100', emoji: '💻' },
  CALL: { label: 'Call', color: 'text-green-700', bg: 'bg-green-100', emoji: '📱' },
  SMS: { label: 'SMS', color: 'text-yellow-600', bg: 'bg-yellow-100', emoji: '📨' },
  YOUTUBE: { label: 'YouTube', color: 'text-red-600', bg: 'bg-red-100', emoji: '▶️' },
  GOOGLE_BUSINESS: { label: 'Google', color: 'text-blue-600', bg: 'bg-blue-100', emoji: '🔍' },
  INTERNAL: { label: 'Internal', color: 'text-gray-500', bg: 'bg-gray-100', emoji: '🏢' },
};

const sizeMap = {
  sm: 'w-6 h-6 text-xs',
  md: 'w-8 h-8 text-sm',
  lg: 'w-10 h-10 text-base',
};

export default function ChannelIcon({ type, size = 'md', className, showLabel }: ChannelIconProps) {
  const config = channelConfig[type] || { label: type, color: 'text-gray-600', bg: 'bg-gray-100', emoji: '💬' };

  return (
    <span className={cn('inline-flex items-center gap-1', className)}>
      <span
        className={cn(
          'rounded-full flex items-center justify-center flex-shrink-0',
          sizeMap[size],
          config.bg
        )}
        title={config.label}
      >
        <span className={cn(config.color, 'leading-none')}>{config.emoji}</span>
      </span>
      {showLabel && (
        <span className={cn('text-sm font-medium', config.color)}>
          {config.label}
        </span>
      )}
    </span>
  );
}

export { channelConfig };
