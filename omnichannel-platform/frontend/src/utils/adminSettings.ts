const CUSTOMER_PAGE_SIZE_OPTIONS_KEY = 'settings.customerPageSizeOptions';
const CUSTOMER_DEFAULT_PAGE_SIZE_KEY = 'settings.customerDefaultPageSize';
const TICKET_PAGE_SIZE_OPTIONS_KEY = 'settings.ticketPageSizeOptions';
const TICKET_DEFAULT_PAGE_SIZE_KEY = 'settings.ticketDefaultPageSize';
const USER_PAGE_SIZE_OPTIONS_KEY = 'settings.userPageSizeOptions';
const USER_DEFAULT_PAGE_SIZE_KEY = 'settings.userDefaultPageSize';
const DEPARTMENT_OPTIONS_KEY = 'settings.departmentOptions';

const FALLBACK_CUSTOMER_PAGE_SIZE_OPTIONS = [5, 10, 20, 30, 40, 50];
const FALLBACK_CUSTOMER_DEFAULT_PAGE_SIZE = 10;
const FALLBACK_TICKET_PAGE_SIZE_OPTIONS = [10, 20, 30, 50];
const FALLBACK_TICKET_DEFAULT_PAGE_SIZE = 20;
const FALLBACK_USER_PAGE_SIZE_OPTIONS = [5, 10, 20, 30, 50];
const FALLBACK_USER_DEFAULT_PAGE_SIZE = 10;
const FALLBACK_DEPARTMENT_OPTIONS = ['Customer Support', 'Marketing', 'Admin'];

function sanitizeDepartmentOptions(options: string[]) {
  const normalized = options
    .map((value) => value.trim())
    .filter((value) => value.length > 0);

  const unique = Array.from(new Set(normalized));
  return unique.length > 0 ? unique : FALLBACK_DEPARTMENT_OPTIONS;
}

export function getDepartmentOptions() {
  if (typeof window === 'undefined') return FALLBACK_DEPARTMENT_OPTIONS;

  const raw = window.localStorage.getItem(DEPARTMENT_OPTIONS_KEY);
  if (!raw) return FALLBACK_DEPARTMENT_OPTIONS;

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return FALLBACK_DEPARTMENT_OPTIONS;
    return sanitizeDepartmentOptions(parsed.map(String));
  } catch {
    return FALLBACK_DEPARTMENT_OPTIONS;
  }
}

export function setDepartmentOptions(options: string[]) {
  if (typeof window === 'undefined') return;
  const sanitized = sanitizeDepartmentOptions(options);
  window.localStorage.setItem(DEPARTMENT_OPTIONS_KEY, JSON.stringify(sanitized));
}

export function parseDepartmentOptionsInput(input: string) {
  return sanitizeDepartmentOptions(
    input
      .split(',')
      .map((part) => part.trim())
      .filter((value) => value.length > 0)
  );
}

export function formatDepartmentOptions(options: string[]) {
  return sanitizeDepartmentOptions(options).join(', ');
}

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

export function getUserPageSizeOptions() {
  if (typeof window === 'undefined') return FALLBACK_USER_PAGE_SIZE_OPTIONS;
  const raw = window.localStorage.getItem(USER_PAGE_SIZE_OPTIONS_KEY);
  if (!raw) return FALLBACK_USER_PAGE_SIZE_OPTIONS;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return FALLBACK_USER_PAGE_SIZE_OPTIONS;
    return sanitizePageSizeOptions(parsed.map(Number));
  } catch {
    return FALLBACK_USER_PAGE_SIZE_OPTIONS;
  }
}

export function setUserPageSizeOptions(options: number[]) {
  if (typeof window === 'undefined') return;
  const sanitized = sanitizePageSizeOptions(options);
  window.localStorage.setItem(USER_PAGE_SIZE_OPTIONS_KEY, JSON.stringify(sanitized));
  const currentDefault = getUserDefaultPageSize();
  if (!sanitized.includes(currentDefault)) {
    window.localStorage.setItem(USER_DEFAULT_PAGE_SIZE_KEY, String(sanitized[0]));
  }
}

export function getUserDefaultPageSize() {
  const options = getUserPageSizeOptions();
  if (typeof window === 'undefined') return FALLBACK_USER_DEFAULT_PAGE_SIZE;
  const raw = window.localStorage.getItem(USER_DEFAULT_PAGE_SIZE_KEY);
  const parsed = raw ? Number(raw) : FALLBACK_USER_DEFAULT_PAGE_SIZE;
  return options.includes(parsed) ? parsed : options[0];
}

export function setUserDefaultPageSize(size: number) {
  if (typeof window === 'undefined') return;
  const options = getUserPageSizeOptions();
  const normalized = options.includes(size) ? size : options[0];
  window.localStorage.setItem(USER_DEFAULT_PAGE_SIZE_KEY, String(normalized));
}

const MAX_PINNED_CONVERSATIONS_KEY = 'settings.maxPinnedConversations';
const FALLBACK_MAX_PINNED_CONVERSATIONS = 3;

const CHATBOT_DATA_PAGE_SIZE_OPTIONS_KEY = 'settings.chatbotDataPageSizeOptions';
const CHATBOT_DATA_DEFAULT_PAGE_SIZE_KEY = 'settings.chatbotDataDefaultPageSize';
const FALLBACK_CHATBOT_DATA_PAGE_SIZE_OPTIONS = [10, 20, 50];
const FALLBACK_CHATBOT_DATA_DEFAULT_PAGE_SIZE = 10;

export function getChatbotDataPageSizeOptions() {
  if (typeof window === 'undefined') return FALLBACK_CHATBOT_DATA_PAGE_SIZE_OPTIONS;
  const raw = window.localStorage.getItem(CHATBOT_DATA_PAGE_SIZE_OPTIONS_KEY);
  if (!raw) return FALLBACK_CHATBOT_DATA_PAGE_SIZE_OPTIONS;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return FALLBACK_CHATBOT_DATA_PAGE_SIZE_OPTIONS;
    return sanitizePageSizeOptions(parsed.map(Number));
  } catch { return FALLBACK_CHATBOT_DATA_PAGE_SIZE_OPTIONS; }
}

export function setChatbotDataPageSizeOptions(options: number[]) {
  if (typeof window === 'undefined') return;
  const sanitized = sanitizePageSizeOptions(options);
  window.localStorage.setItem(CHATBOT_DATA_PAGE_SIZE_OPTIONS_KEY, JSON.stringify(sanitized));
  const currentDefault = getChatbotDataDefaultPageSize();
  if (!sanitized.includes(currentDefault)) {
    window.localStorage.setItem(CHATBOT_DATA_DEFAULT_PAGE_SIZE_KEY, String(sanitized[0]));
  }
}

export function getChatbotDataDefaultPageSize() {
  const options = getChatbotDataPageSizeOptions();
  if (typeof window === 'undefined') return FALLBACK_CHATBOT_DATA_DEFAULT_PAGE_SIZE;
  const raw = window.localStorage.getItem(CHATBOT_DATA_DEFAULT_PAGE_SIZE_KEY);
  const parsed = raw ? Number(raw) : FALLBACK_CHATBOT_DATA_DEFAULT_PAGE_SIZE;
  return options.includes(parsed) ? parsed : options[0];
}

export function setChatbotDataDefaultPageSize(size: number) {
  if (typeof window === 'undefined') return;
  const options = getChatbotDataPageSizeOptions();
  const normalized = options.includes(size) ? size : options[0];
  window.localStorage.setItem(CHATBOT_DATA_DEFAULT_PAGE_SIZE_KEY, String(normalized));
}

const COMPANY_TIMEZONE_KEY = 'settings.companyTimezone';
const COMPANY_LANGUAGE_KEY = 'settings.companyLanguage';

const FALLBACK_COMPANY_TIMEZONE = 'Asia/Ho_Chi_Minh';
const FALLBACK_COMPANY_LANGUAGE = 'vi';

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

export function getCompanyTimezone() {
  if (typeof window === 'undefined') return FALLBACK_COMPANY_TIMEZONE;
  return window.localStorage.getItem(COMPANY_TIMEZONE_KEY) || FALLBACK_COMPANY_TIMEZONE;
}

export function setCompanyTimezone(timezone: string) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(COMPANY_TIMEZONE_KEY, timezone || FALLBACK_COMPANY_TIMEZONE);
  // Keep conversation timezone selector in sync with Settings timezone.
  window.localStorage.setItem('app_timezone_preference', timezone || FALLBACK_COMPANY_TIMEZONE);
}

export function getCompanyLanguage() {
  if (typeof window === 'undefined') return FALLBACK_COMPANY_LANGUAGE;
  return window.localStorage.getItem(COMPANY_LANGUAGE_KEY) || FALLBACK_COMPANY_LANGUAGE;
}

export function setCompanyLanguage(language: string) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(COMPANY_LANGUAGE_KEY, language || FALLBACK_COMPANY_LANGUAGE);
}

// ─────────────────────────────────────────────
// AI Business Profile
// ─────────────────────────────────────────────
const AI_BUSINESS_PROFILE_KEY = 'settings.aiBusinessProfile';

export interface AIBusinessProfile {
  companyName: string;
  industry: string;
  businessModel: string;          // B2C / B2B / B2B2C
  mainProducts: string;
  targetCustomer: string;
  geographicFocus: string;
  companySize: string;            // Startup / SME / Mid-market / Enterprise
  annualRevenue: string;          // optional rough range
  mainCompetitors: string;
  currentChallenges: string;
  keyFocusAreas: string;          // comma-separated: retention, upsell, acquisition,...
  analyticsGoals: string;         // what they want AI analysis to focus on
  additionalContext: string;
}

const FALLBACK_AI_BUSINESS_PROFILE: AIBusinessProfile = {
  companyName: '',
  industry: '',
  businessModel: 'B2C',
  mainProducts: '',
  targetCustomer: '',
  geographicFocus: 'Việt Nam',
  companySize: 'SME',
  annualRevenue: '',
  mainCompetitors: '',
  currentChallenges: '',
  keyFocusAreas: '',
  analyticsGoals: '',
  additionalContext: '',
};

export function getAIBusinessProfile(): AIBusinessProfile {
  if (typeof window === 'undefined') return FALLBACK_AI_BUSINESS_PROFILE;
  try {
    const raw = window.localStorage.getItem(AI_BUSINESS_PROFILE_KEY);
    if (!raw) return FALLBACK_AI_BUSINESS_PROFILE;
    return { ...FALLBACK_AI_BUSINESS_PROFILE, ...JSON.parse(raw) };
  } catch {
    return FALLBACK_AI_BUSINESS_PROFILE;
  }
}

export function setAIBusinessProfile(profile: Partial<AIBusinessProfile>): void {
  if (typeof window === 'undefined') return;
  const current = getAIBusinessProfile();
  window.localStorage.setItem(AI_BUSINESS_PROFILE_KEY, JSON.stringify({ ...current, ...profile }));
}

export function hasAIBusinessProfile(): boolean {
  const p = getAIBusinessProfile();
  return !!(p.companyName || p.industry || p.analyticsGoals);
}

