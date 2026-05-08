const CUSTOMER_PAGE_SIZE_OPTIONS_KEY = 'settings.customerPageSizeOptions';
const CUSTOMER_DEFAULT_PAGE_SIZE_KEY = 'settings.customerDefaultPageSize';
const TICKET_PAGE_SIZE_OPTIONS_KEY = 'settings.ticketPageSizeOptions';
const TICKET_DEFAULT_PAGE_SIZE_KEY = 'settings.ticketDefaultPageSize';

const FALLBACK_CUSTOMER_PAGE_SIZE_OPTIONS = [5, 10, 20, 30, 40, 50];
const FALLBACK_CUSTOMER_DEFAULT_PAGE_SIZE = 10;
const FALLBACK_TICKET_PAGE_SIZE_OPTIONS = [10, 20, 30, 50];
const FALLBACK_TICKET_DEFAULT_PAGE_SIZE = 20;

function sanitizePageSizeOptions(options: number[]) {
  const sanitized = Array.from(
    new Set(
      options
        .filter((value) => Number.isFinite(value))
        .map((value) => Math.trunc(value))
        .filter((value) => value > 0)
    )
  ).sort((a, b) => a - b);

  return sanitized.length > 0 ? sanitized : FALLBACK_CUSTOMER_PAGE_SIZE_OPTIONS;
}

export function getCustomerPageSizeOptions() {
  if (typeof window === 'undefined') return FALLBACK_CUSTOMER_PAGE_SIZE_OPTIONS;

  const raw = window.localStorage.getItem(CUSTOMER_PAGE_SIZE_OPTIONS_KEY);
  if (!raw) return FALLBACK_CUSTOMER_PAGE_SIZE_OPTIONS;

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return FALLBACK_CUSTOMER_PAGE_SIZE_OPTIONS;
    return sanitizePageSizeOptions(parsed.map(Number));
  } catch {
    return FALLBACK_CUSTOMER_PAGE_SIZE_OPTIONS;
  }
}

export function setCustomerPageSizeOptions(options: number[]) {
  if (typeof window === 'undefined') return;
  const sanitized = sanitizePageSizeOptions(options);
  window.localStorage.setItem(CUSTOMER_PAGE_SIZE_OPTIONS_KEY, JSON.stringify(sanitized));

  const currentDefault = getCustomerDefaultPageSize();
  if (!sanitized.includes(currentDefault)) {
    window.localStorage.setItem(CUSTOMER_DEFAULT_PAGE_SIZE_KEY, String(sanitized[0]));
  }
}

export function getCustomerDefaultPageSize() {
  const options = getCustomerPageSizeOptions();
  if (typeof window === 'undefined') return FALLBACK_CUSTOMER_DEFAULT_PAGE_SIZE;

  const raw = window.localStorage.getItem(CUSTOMER_DEFAULT_PAGE_SIZE_KEY);
  const parsed = raw ? Number(raw) : FALLBACK_CUSTOMER_DEFAULT_PAGE_SIZE;
  return options.includes(parsed) ? parsed : options[0];
}

export function setCustomerDefaultPageSize(size: number) {
  if (typeof window === 'undefined') return;

  const options = getCustomerPageSizeOptions();
  const normalized = options.includes(size) ? size : options[0];
  window.localStorage.setItem(CUSTOMER_DEFAULT_PAGE_SIZE_KEY, String(normalized));
}

export function parsePageSizeOptionsInput(input: string) {
  return sanitizePageSizeOptions(
    input
      .split(',')
      .map((part) => Number(part.trim()))
      .filter((value) => !Number.isNaN(value))
  );
}

export function formatPageSizeOptions(options: number[]) {
  return sanitizePageSizeOptions(options).join(', ');
}

export function getTicketPageSizeOptions() {
  if (typeof window === 'undefined') return FALLBACK_TICKET_PAGE_SIZE_OPTIONS;
  const raw = window.localStorage.getItem(TICKET_PAGE_SIZE_OPTIONS_KEY);
  if (!raw) return FALLBACK_TICKET_PAGE_SIZE_OPTIONS;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return FALLBACK_TICKET_PAGE_SIZE_OPTIONS;
    return sanitizePageSizeOptions(parsed.map(Number));
  } catch {
    return FALLBACK_TICKET_PAGE_SIZE_OPTIONS;
  }
}

export function setTicketPageSizeOptions(options: number[]) {
  if (typeof window === 'undefined') return;
  const sanitized = sanitizePageSizeOptions(options);
  window.localStorage.setItem(TICKET_PAGE_SIZE_OPTIONS_KEY, JSON.stringify(sanitized));
  const currentDefault = getTicketDefaultPageSize();
  if (!sanitized.includes(currentDefault)) {
    window.localStorage.setItem(TICKET_DEFAULT_PAGE_SIZE_KEY, String(sanitized[0]));
  }
}

export function getTicketDefaultPageSize() {
  const options = getTicketPageSizeOptions();
  if (typeof window === 'undefined') return FALLBACK_TICKET_DEFAULT_PAGE_SIZE;
  const raw = window.localStorage.getItem(TICKET_DEFAULT_PAGE_SIZE_KEY);
  const parsed = raw ? Number(raw) : FALLBACK_TICKET_DEFAULT_PAGE_SIZE;
  return options.includes(parsed) ? parsed : options[0];
}

export function setTicketDefaultPageSize(size: number) {
  if (typeof window === 'undefined') return;
  const options = getTicketPageSizeOptions();
  const normalized = options.includes(size) ? size : options[0];
  window.localStorage.setItem(TICKET_DEFAULT_PAGE_SIZE_KEY, String(normalized));
}

const MAX_PINNED_CONVERSATIONS_KEY = 'settings.maxPinnedConversations';
const FALLBACK_MAX_PINNED_CONVERSATIONS = 3;

export function getMaxPinnedConversations(): number {
  if (typeof window === 'undefined') return FALLBACK_MAX_PINNED_CONVERSATIONS;
  const raw = window.localStorage.getItem(MAX_PINNED_CONVERSATIONS_KEY);
  const parsed = raw ? Number(raw) : FALLBACK_MAX_PINNED_CONVERSATIONS;
  return Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : FALLBACK_MAX_PINNED_CONVERSATIONS;
}

export function setMaxPinnedConversations(max: number) {
  if (typeof window === 'undefined') return;
  const value = Number.isFinite(max) && max > 0 ? Math.trunc(max) : FALLBACK_MAX_PINNED_CONVERSATIONS;
  window.localStorage.setItem(MAX_PINNED_CONVERSATIONS_KEY, String(value));
}
