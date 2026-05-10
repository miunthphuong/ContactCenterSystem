export interface PaginatedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: Record<string, string>;
  timestamp: string;
}

// Auth
export type Role =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'SUPERVISOR'
  | 'AGENT'
  | 'READONLY'
  | 'SYSTEM_ADMIN'
  | 'AGENT_MANAGER'
  | 'MARKETING_MANAGER'
  | 'MARKETER';
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'LOCKED';
export type UserHistoryType = 'ROLE' | 'STATUS' | 'MANAGER';
export interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  avatar?: string;
  role: Role;
  status: UserStatus;
  department?: string;
  lastLoginAt?: string;
  createdAt: string;
  employeeId?: string;
}

export interface UserHistoryItem {
  id: string;
  type: UserHistoryType;
  previousValue?: string | null;
  newValue: string;
  secondaryValue?: string | null;
  changedAt: string;
  effectiveTo?: string | null;
  changedBy?: string | null;
  note?: string | null;
  current: boolean;
}
export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  user: User;
}

// Customer
export type CustomerStage = 'NEW' | 'POTENTIAL' | 'ACTIVE' | 'LOYAL' | 'VIP' | 'LEAD' | 'PROSPECT' | 'CHURNED' | 'INACTIVE';
export type MemberRank = 'NONE' | 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND';
export type Gender = 'MALE' | 'FEMALE' | 'OTHER' | 'UNKNOWN';
export interface Customer {
  id: string;
  phone?: string;
  email?: string;
  fullName: string;
  avatar?: string;
  gender: Gender;
  birthday?: string;
  dateOfBirth?: string;
  address?: string;
  city?: string;
  country: string;
  memberRank: MemberRank;
  stage: CustomerStage;
  totalPoints: number;
  totalOrders?: number;
  lifetimeValue: number;
  notes?: string;
  source?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

// Channel & Conversation
export type ChannelType =
  | 'FACEBOOK_MESSENGER'
  | 'FACEBOOK_COMMENT'
  | 'FACEBOOK_PAGE'
  | 'ZALO_OA'
  | 'ZALO_CALL'
  | 'INSTAGRAM'
  | 'WHATSAPP'
  | 'TELEGRAM'
  | 'TIKTOK'
  | 'SHOPEE'
  | 'LAZADA'
  | 'TIKI'
  | 'EMAIL'
  | 'WEBCHAT'
  | 'WEBSITE_CHAT'
  | 'CALL'
  | 'SMS'
  | 'YOUTUBE'
  | 'GOOGLE_BUSINESS'
  | 'INTERNAL';

export type ConversationStatus = 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'PENDING' | 'RESOLVED' | 'CLOSED';

// Routing
export type RoutingType = 'ROUND_ROBIN' | 'MOST_IDLE' | 'DATA_BASED';
export interface RoutingSettings {
  id: string;
  routingType: RoutingType;
  enabled: boolean;
  lastAssignedAgentId?: string;
  lastAssignedAgentName?: string;
}
export type MessageType = 'TEXT' | 'IMAGE' | 'FILE' | 'AUDIO' | 'VIDEO' | 'STICKER' | 'LOCATION' | 'TEMPLATE' | 'SYSTEM';
export type SenderType = 'CUSTOMER' | 'AGENT' | 'BOT' | 'SYSTEM';

export interface Channel {
  id: string;
  name: string;
  type: ChannelType;
  active: boolean;
}

export interface Message {
  id: string;
  conversationId: string;
  senderType: SenderType;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  messageType: MessageType;
  content: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  isRead: boolean;
  createdAt: string;
}

export interface Conversation {
  id: string;
  customer: Customer;
  customerId?: string;
  channel: Channel;
  channelName?: string;
  channelType?: string;
  assignedAgent?: User;
  status: ConversationStatus;
  priority: string;
  subject?: string;
  lastMessageContent?: string;
  lastMessageAt?: string;
  unreadCount: number;
  hasBotMessage?: boolean;
  hasAgentMessage?: boolean;
  isPinned?: boolean;
  createdAt: string;
}

// Ticket
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'PENDING' | 'ESCALATED' | 'RESOLVED' | 'CLOSED';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface TicketComment {
  id: string;
  author?: User;
  authorName?: string;
  content: string;
  internal?: boolean;
  isInternal?: boolean;
  createdAt: string;
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  customer?: Customer;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  assignedAgentId?: string;
  agentName?: string;
  assignedAgent?: User;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category?: string;
  subCategory?: string;
  tags?: string[];
  slaDueAt?: string;
  resolvedAt?: string;
  createdAt: string;
  updatedAt?: string;
  comments?: TicketComment[];
  conversationIds?: string[];
}

// Campaign
export type CampaignType = 'EMAIL' | 'SMS' | 'ZALO_ZNS' | 'WHATSAPP' | 'PUSH_NOTIFICATION' | 'IN_APP';
export type CampaignStatus = 'DRAFT' | 'SCHEDULED' | 'RUNNING' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'CANCELLED';

export interface Campaign {
  id: string;
  name: string;
  type: CampaignType;
  status: CampaignStatus;
  subject?: string;
  content?: string;
  description?: string;
  segmentId?: string;
  scheduledAt?: string;
  targetSegment?: Segment;
  totalRecipients: number;
  sentCount?: number;
  deliveredCount?: number;
  openCount?: number;
  clickCount?: number;
  readCount?: number;
  createdAt: string;
}

export interface Segment {
  id: string;
  name: string;
  description?: string;
  customerCount?: number;
  criteria?: Record<string, unknown>;
  dynamic?: boolean;
  createdAt: string;
}

// Loyalty
export interface MembershipTier {
  id: string;
  name: string;
  minPoints: number;
  maxPoints?: number;
  pointsMultiplier: number;
  benefits?: string[];
  badgeColor?: string;
}

export interface LoyaltyProgram {
  id: string;
  name: string;
  description?: string;
  status?: string;
  active?: boolean;
  pointsPerAmount?: number;
  pointsPerCurrency?: number;
  currencyPerPoint?: number;
  memberCount?: number;
  totalPointsIssued?: number;
  tiers?: MembershipTier[];
}

export interface CustomerLoyalty {
  id: string;
  customer: Customer;
  program?: LoyaltyProgram;
  currentTier?: MembershipTier;
  currentPoints: number;
  totalPointsEarned?: number;
  totalEarnedPoints?: number;
  totalPointsSpent?: number;
  totalRedeemedPoints?: number;
}

export interface PointTransaction {
  id: string;
  customerId: string;
  type: string;
  points: number;
  description: string;
  createdAt: string;
}

export interface Voucher {
  id: string;
  code: string;
  type?: string;
  discountType?: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  minOrderValue?: number;
  minOrderAmount?: number;
  expiresAt?: string;
  usageLimit?: number;
  usedCount?: number;
  isUsed?: boolean;
  active: boolean;
  customer?: Customer;
}

// Knowledge
export interface KnowledgeCategory {
  id: string;
  name: string;
  slug?: string;
  parentId?: string;
  icon?: string;
  description?: string;
  articleCount?: number;
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  slug?: string;
  summary?: string;
  excerpt?: string;
  content?: string;
  categoryId?: string;
  category?: KnowledgeCategory;
  status: string;
  viewCount?: number;
  tags?: string[];
  author?: User;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// Survey
export interface Survey {
  id: string;
  type: string;
  rating: number;
  feedback?: string;
  agentId?: string;
  customerId?: string;
  channel?: string;
  createdAt: string;
}

export interface SurveyStats {
  averageRating: number;
  totalSurveys: number;
  ratingDistribution: Record<string, number>;
  satisfactionRate: number;
}

// Dashboard
export interface DashboardStats {
  totalCustomers: number;
  openConversations: number;
  openTickets: number;
  activeCampaigns: number;
  avgResponseTime: number;
  satisfactionRate: number;
}

// Notification
export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
  read: boolean;
  createdAt?: string;
}

// AI Analysis
export type AIAnalysisTab = 'Overview' | 'Conversations' | 'Tickets' | 'Agents' | 'CSAT';
export type AIInsightSeverity = 'positive' | 'neutral' | 'warning';
export type AIScoreLabel = 'Excellent' | 'Good' | 'Average' | 'Needs Attention';

export interface AIInsight {
  category: string;
  description: string;
  severity: AIInsightSeverity;
}

export interface AIKpi {
  label: string;
  value: string | number;
  trend: string;
  status: 'good' | 'warning' | 'bad';
}

export interface AICampaignMetricImpact {
  metric: string;
  change: string;        // e.g. "+12%", "-5%", "+0.3 điểm"
  direction: 'up' | 'down' | 'neutral';
  isPositive: boolean;   // true nếu thay đổi là tốt (up revenue = good, up churn = bad)
}

export interface AICampaignSuggestion {
  name: string;
  objective: string;
  channel: string;
  target: string;
  priority: 'high' | 'medium' | 'low';
  expectedImpact: AICampaignMetricImpact[];
  estimatedBudget?: string;      // e.g. "15–30 triệu VND/tháng"
  manpower?: string;             // e.g. "2 Marketing + 1 Content Creator"
  timeline?: string;             // e.g. "2 tuần setup, 6 tuần chạy"
  detailedSteps?: string[];      // 3–5 bước triển khai cụ thể
}

export interface AIActionPlan {
  step: number;
  title: string;
  description: string;
  owner: string;
  estimatedCost: string;
  manpower: string;
  timeline: string;
  kpi: string;
}

export interface AICompetitorInsight {
  benchmark: string;     // Metric name
  industryAvg: string;   // Industry average value
  yourValue: string;     // Current system value
  gap: string;           // Gap description
  recommendation: string;
}

export interface AIAnalysis {
  id: string;
  title: string;
  tab: AIAnalysisTab;
  dateRange: string;
  dateRangeLabel: string;
  createdAt: string;
  summary: string;
  insights: AIInsight[];
  recommendations: string[];
  kpis: AIKpi[];
  campaignSuggestions: AICampaignSuggestion[];
  overallScore: number;
  scoreLabel: AIScoreLabel;
  macroContext?: string;
  microContext?: string;
  competitorInsights?: AICompetitorInsight[];
  actionPlans?: AIActionPlan[];
  dataHash?: string;
}
