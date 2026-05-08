import {
  format,
  formatDistanceToNow,
  parseISO,
  isValid,
} from 'date-fns';

// Timezone constants (UTC offset in hours)
export const TIMEZONE_OPTIONS = {
  'Asia/Ho_Chi_Minh': { label: 'Vietnam (UTC+7)', offset: 7 },
  'Asia/Bangkok': { label: 'Bangkok (UTC+7)', offset: 7 },
  'Asia/Kolkata': { label: 'India (UTC+5:30)', offset: 5.5 },
  'America/New_York': { label: 'US - Eastern (UTC-5/-4)', offset: -5 },
  'America/Chicago': { label: 'US - Central (UTC-6/-5)', offset: -6 },
  'America/Denver': { label: 'US - Mountain (UTC-7/-6)', offset: -7 },
  'America/Los_Angeles': { label: 'US - Pacific (UTC-8/-7)', offset: -8 },
  'UTC': { label: 'UTC (UTC+0)', offset: 0 },
} as const;

export type TimezoneKey = keyof typeof TIMEZONE_OPTIONS;

const ISO_TZ_SUFFIX_REGEX = /(Z|[+-]\d{2}:\d{2})$/;

function parseInputDate(date: string | Date): Date {
  if (date instanceof Date) return date;
  // Backend often returns LocalDateTime without timezone. Treat it as UTC to avoid +/- timezone drift.
  const normalized = ISO_TZ_SUFFIX_REGEX.test(date) ? date : `${date}Z`;
  return parseISO(normalized);
}

// Get current browser timezone
export function getBrowserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

// Get timezone offset from browser or specified timezone
export function getTimezoneOffset(timezone?: string): number {
  const tz = (timezone || getBrowserTimezone()) as TimezoneKey;
  return TIMEZONE_OPTIONS[tz]?.offset || 0;
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '-';
  const d = parseInputDate(date);
  if (!isValid(d)) return '-';
  return format(d, 'MMM d, yyyy');
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '-';
  const d = parseInputDate(date);
  if (!isValid(d)) return '-';
  return format(d, 'MMM d, yyyy HH:mm');
}

export function formatTime(date: string | Date | null | undefined): string {
  if (!date) return '';
  const d = parseInputDate(date);
  if (!isValid(d)) return '';
  return format(d, 'HH:mm');
}

/**
 * Format relative time (e.g., "2 hours ago")
 * @param date - Timestamp string or Date object
 * @param timezone - Optional timezone (uses browser timezone if not specified)
 * @returns Formatted relative time string
 */
export function formatRelativeTime(
  date: string | Date | null | undefined,
  timezone?: string
): string {
  if (!date) return '';

  void timezone;
  const d = parseInputDate(date);
  if (!isValid(d)) return '';

  const diff = Date.now() - d.getTime();
  if (diff < 0) {
    return formatDistanceToNow(d, { addSuffix: true });
  }

  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) {
    return 'just now';
  }

  if (minutes < 60) {
    return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  }

  if (hours < 24) {
    return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  }

  if (days < 7) {
    return `${days} day${days > 1 ? 's' : ''} ago`;
  }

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

export function getUserIdShort(uuid: string): string {
  // Convert UUID to 6-digit unique ID by using hash
  // Remove hyphens and take characters, convert to number
  const cleaned = uuid.replace(/-/g, '');
  // Use hex to decimal conversion on a substring for consistent 6-digit output
  let hash = 0;
  for (let i = 0; i < cleaned.length; i++) {
    const char = cleaned.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  // Convert to 6-digit positive number (000000 to 999999)
  const sixDigit = Math.abs(hash) % 1000000;
  return String(sixDigit).padStart(6, '0');
}
