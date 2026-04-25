import {
  format,
  formatDistanceToNow,
  parseISO,
  isValid,
} from 'date-fns';

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '-';
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(d)) return '-';
  return format(d, 'MMM d, yyyy');
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '-';
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(d)) return '-';
  return format(d, 'MMM d, yyyy HH:mm');
}

export function formatTime(date: string | Date | null | undefined): string {
  if (!date) return '';
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(d)) return '';
  return format(d, 'HH:mm');
}

export function formatRelativeTime(
  date: string | Date | null | undefined
): string {
  if (!date) return '';
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(d)) return '';
  return formatDistanceToNow(d, { addSuffix: true });
}

export function formatNumber(n: number | null | undefined): string {
  if (n == null) return '0';
  return new Intl.NumberFormat().format(n);
}

export function formatCurrency(
  amount: number | null | undefined,
  currency = 'VND'
): string {
  if (amount == null) return '0 ₫';
  if (currency === 'VND') {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function getInitials(name: string): string {
  if (!name) return '?';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('');
}

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return `${str.slice(0, maxLength)}...`;
}

export function getChannelLabel(type: string): string {
  const labels: Record<string, string> = {
    FACEBOOK_MESSENGER: 'Messenger',
    FACEBOOK_COMMENT: 'Facebook',
    ZALO_OA: 'Zalo',
    ZALO_CALL: 'Zalo Call',
    INSTAGRAM: 'Instagram',
    WHATSAPP: 'WhatsApp',
    TELEGRAM: 'Telegram',
    TIKTOK: 'TikTok',
    SHOPEE: 'Shopee',
    LAZADA: 'Lazada',
    TIKI: 'Tiki',
    EMAIL: 'Email',
    WEBCHAT: 'Web Chat',
    CALL: 'Call',
    SMS: 'SMS',
    YOUTUBE: 'YouTube',
    GOOGLE_BUSINESS: 'Google',
    INTERNAL: 'Internal',
  };
  return labels[type] || type;
}
