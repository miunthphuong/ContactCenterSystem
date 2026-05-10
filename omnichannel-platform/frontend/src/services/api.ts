import axios, { AxiosInstance, AxiosResponse } from 'axios';
import toast from 'react-hot-toast';

const API_BASE = '/api/v1';

const api: AxiosInstance = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      window.location.href = '/login';
    } else if (error.response?.status === 403) {
      toast.error('Access denied');
    } else if (error.response?.status >= 500) {
      toast.error('Server error. Please try again.');
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (data: Record<string, unknown>) =>
    api.post('/auth/register', data),
  refresh: (refreshToken: string) =>
    api.post('/auth/refresh', null, { params: { refreshToken } }),
  me: () => api.get('/auth/me'),
  updateProfile: (data: Record<string, unknown>) =>
    api.put('/auth/profile', data),
  changePassword: (data: Record<string, unknown>) =>
    api.put('/auth/change-password', data),
  getUsers: (page = 0, size = 20, role?: string) =>
    api.get('/auth/users', { params: { page, size, ...(role ? { role } : {}) } }),
  updateUserRole: (id: string, role: string) =>
    api.put(`/auth/users/${id}/role`, null, { params: { role } }),
  updateUserStatus: (id: string, status: string) =>
    api.put(`/auth/users/${id}/status`, null, { params: { status } }),
  getUserHistory: (id: string) =>
    api.get(`/auth/users/${id}/history`),
  getRolePermissions: () =>
    api.get('/auth/permissions'),
  updateRolePermissions: (role: string, permissions: Array<Record<string, unknown>>) =>
    api.put(`/auth/permissions/${role}`, { permissions }),
  // User page access overrides
  getUserPageAccess: (id: string) =>
    api.get(`/auth/users/${id}/page-access`),
  updateUserPageAccess: (id: string, features: Array<{ featureKey: string; canView: boolean; canCreate: boolean; canUpdate: boolean; canDelete: boolean }>) =>
    api.put(`/auth/users/${id}/page-access`, { features }),
  clearUserPageAccess: (id: string) =>
    api.delete(`/auth/users/${id}/page-access`),
  // Manager Assignments
  assignAgentManager: (agentId: string, managerId: string, reason?: string) =>
    api.post(`/manager-assignments/agents/${agentId}/manager`, { managerId, reason }),
  getAgentManagerHistory: (agentId: string) =>
    api.get(`/manager-assignments/agents/${agentId}/manager-history`),
  getAgentCurrentManager: (agentId: string) =>
    api.get(`/manager-assignments/agents/${agentId}/manager-current`),
  assignMarketerManager: (marketerId: string, managerId: string, reason?: string) =>
    api.post(`/manager-assignments/marketers/${marketerId}/manager`, { managerId, reason }),
  getMarketerManagerHistory: (marketerId: string) =>
    api.get(`/manager-assignments/marketers/${marketerId}/manager-history`),
  getMarketerCurrentManager: (marketerId: string) =>
    api.get(`/manager-assignments/marketers/${marketerId}/manager-current`),
};

export const customerApi = {
  getAll: (page = 0, size = 20, sort = 'createdAt,desc') =>
    api.get('/customers', { params: { page, size, sort } }),
  getById: (id: string) => api.get(`/customers/${id}`),
  getByPhone: (phone: string) => api.get(`/customers/phone/${phone}`),
  search: (q: string, page = 0, size = 20) =>
    api.get('/customers/search', { params: { q, page, size } }),
  create: (data: Record<string, unknown>) => api.post('/customers', data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/customers/${id}`, data),
  delete: (id: string) => api.delete(`/customers/${id}`),
  addTag: (id: string, name: string, color: string) =>
    api.post(`/customers/${id}/tags`, { name, color }),
  removeTag: (id: string, tagId: string) =>
    api.delete(`/customers/${id}/tags/${tagId}`),
  updateStage: (id: string, stage: string) =>
    api.put(`/customers/${id}/stage`, { stage }),
  updateRank: (id: string, rank: string) =>
    api.put(`/customers/${id}/member-rank`, { rank }),
  getStats: () => api.get('/customers/stats'),
};

export const conversationApi = {
  getAll: (page = 0, size = 30, status?: string, channelType?: string) =>
    api.get('/conversations', { params: { page, size, status, channelType } }),
  getById: (id: string) => api.get(`/conversations/${id}`),
  getMessages: (id: string, page = 0, size = 50) =>
    api.get(`/conversations/${id}/messages`, { params: { page, size } }),
  getByCustomer: (customerId: string, page = 0, size = 10) =>
    api.get(`/conversations/customer/${customerId}`, { params: { page, size } }),
  create: (data: Record<string, unknown>) => api.post('/conversations', data),
  uploadAttachment: (
    files: File[],
    onProgress?: (percent: number) => void
  ) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    return api.post('/conversations/attachments', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (!onProgress) return;
        const total = event.total ?? 0;
        if (total <= 0) {
          onProgress(0);
          return;
        }
        const percent = Math.min(100, Math.round((event.loaded / total) * 100));
        onProgress(percent);
      },
    });
  },
  sendMessage: (id: string, data: Record<string, unknown>) =>
    api.post(`/conversations/${id}/messages`, data),
  assign: (id: string, agentId: string) =>
    api.put(`/conversations/${id}/assign`, { agentId }),
  updateStatus: (id: string, status: string) =>
    api.put(`/conversations/${id}/status`, null, { params: { status } }),
  delete: (id: string) => api.delete(`/conversations/${id}`),
  togglePin: (id: string) => api.put(`/conversations/${id}/toggle-pin`),
  markAsRead: (id: string) => api.put(`/conversations/${id}/messages/read`),
  getStats: () => api.get('/conversations/stats'),
};

export const routingApi = {
  getSettings: () => api.get('/routing/settings'),
  updateSettings: (routingType: string, enabled: boolean) =>
    api.put('/routing/settings', { routingType, enabled }),
  reassign: (conversationId: string, agentId: string) =>
    api.post(`/routing/conversations/${conversationId}/reassign`, null, {
      params: { agentId },
    }),
};

export const attachmentSettingsApi = {
  getSettings: () => api.get('/conversations/attachments/settings'),
  updateSettings: (data: Record<string, unknown>) =>
    api.put('/conversations/attachments/settings', data),
};

export const channelApi = {
  getAll: () => api.get('/channels'),
  create: (data: Record<string, unknown>) => api.post('/channels', data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/channels/${id}`, data),
  delete: (id: string) => api.delete(`/channels/${id}`),
  toggle: (id: string) => api.put(`/channels/${id}/toggle`),
};

export const ticketApi = {
  getAll: (params: { page?: number; size?: number; status?: string; customerId?: string } = {}) =>
    api.get('/tickets', { params: { page: 0, size: 20, ...params } }),
  getById: (id: string) => api.get(`/tickets/${id}`),
  getByNumber: (number: string) => api.get(`/tickets/number/${number}`),
  getByCustomer: (customerId: string, page = 0, size = 10) =>
    api.get('/tickets', { params: { customerId, page, size } }),
  create: (data: Record<string, unknown>) => api.post('/tickets', data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/tickets/${id}`, data),
  assign: (id: string, agentId: string) =>
    api.put(`/tickets/${id}/assign`, null, { params: { agentId } }),
  updateStatus: (id: string, status: string) =>
    api.put(`/tickets/${id}/status`, null, { params: { status } }),
  addComment: (id: string, data: Record<string, unknown>) =>
    api.post(`/tickets/${id}/comments`, {
      ...data,
      internal: data.internal ?? data.isInternal ?? false,
    }),
  escalate: (id: string) => api.put(`/tickets/${id}/escalate`),
  getStats: () => api.get('/tickets/stats'),
  linkConversation: (id: string, conversationId: string) =>
    api.post(`/tickets/${id}/conversations/${conversationId}`),
  unlinkConversation: (id: string, conversationId: string) =>
    api.delete(`/tickets/${id}/conversations/${conversationId}`),
};

export const campaignApi = {
  getAll: (page = 0, size = 20) =>
    api.get('/campaigns', { params: { page, size } }),
  getById: (id: string) => api.get(`/campaigns/${id}`),
  create: (data: Record<string, unknown>) => api.post('/campaigns', data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/campaigns/${id}`, data),
  schedule: (id: string, scheduledAt: string) =>
    api.put(`/campaigns/${id}/schedule`, null, { params: { scheduledAt } }),
  launch: (id: string) => api.put(`/campaigns/${id}/launch`),
  pause: (id: string) => api.put(`/campaigns/${id}/pause`),
  cancel: (id: string) => api.put(`/campaigns/${id}/cancel`),
  getStats: (id: string) => api.get(`/campaigns/${id}/stats`),
};

export const segmentApi = {
  getAll: (page = 0, size = 50) =>
    api.get('/segments', { params: { page, size } }),
  getById: (id: string) => api.get(`/segments/${id}`),
  create: (data: Record<string, unknown>) => api.post('/segments', data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/segments/${id}`, data),
  delete: (id: string) => api.delete(`/segments/${id}`),
  getCustomers: (id: string, page = 0) =>
    api.get(`/segments/${id}/customers`, { params: { page } }),
};

export const loyaltyApi = {
  getPrograms: (page = 0, size = 20) =>
    api.get('/loyalty/programs', { params: { page, size } }),
  createProgram: (data: Record<string, unknown>) =>
    api.post('/loyalty/programs', data),
  updateProgram: (id: string, data: Record<string, unknown>) =>
    api.put(`/loyalty/programs/${id}`, data),
  getCustomerLoyalty: (customerId: string) =>
    api.get(`/loyalty/customers/${customerId}`),
  enrollCustomer: (customerId: string, programId: string) =>
    api.post('/loyalty/enroll', { customerId, programId }),
  earnPoints: (customerId: string, points: number, description: string) =>
    api.post('/loyalty/earn', { customerId, points, description }),
  redeemPoints: (customerId: string, points: number, description: string) =>
    api.post('/loyalty/redeem', { customerId, points, description }),
  getTransactions: (customerId: string, page = 0) =>
    api.get(`/loyalty/customers/${customerId}/transactions`, { params: { page } }),
  getVouchers: (page = 0, size = 50) =>
    api.get('/vouchers', { params: { page, size } }),
  createVoucher: (data: Record<string, unknown>) =>
    api.post('/vouchers', data),
  validateVoucher: (code: string, customerId: string, orderAmount: number) =>
    api.get('/vouchers/validate', { params: { code, customerId, orderAmount } }),
  getStats: () => api.get('/loyalty/stats'),
};

export const knowledgeApi = {
  getArticles: (params: { page?: number; size?: number; status?: string; categoryId?: string } = {}) =>
    api.get('/knowledge/articles', { params: { page: 0, size: 50, ...params } }),
  getArticle: (id: string) => api.get(`/knowledge/articles/${id}`),
  search: (q: string, page = 0, size = 10) =>
    api.get('/knowledge/articles/search', { params: { q, page, size } }),
  searchArticles: (q: string) =>
    api.get('/knowledge/articles/search', { params: { q } }),
  createArticle: (data: Record<string, unknown>) =>
    api.post('/knowledge/articles', data),
  updateArticle: (id: string, data: Record<string, unknown>) =>
    api.put(`/knowledge/articles/${id}`, data),
  deleteArticle: (id: string) => api.delete(`/knowledge/articles/${id}`),
  publishArticle: (id: string) =>
    api.put(`/knowledge/articles/${id}/publish`),
  archiveArticle: (id: string) =>
    api.put(`/knowledge/articles/${id}/archive`),
  getCategories: () => api.get('/knowledge/categories'),
  createCategory: (data: Record<string, unknown>) =>
    api.post('/knowledge/categories', data),
  deleteCategory: (id: string) => api.delete(`/knowledge/categories/${id}`),
};

export const surveyApi = {
  getAll: (page = 0) => api.get('/surveys', { params: { page } }),
  submit: (data: Record<string, unknown>) => api.post('/surveys', data),
  getStats: (from?: string, to?: string, agentId?: string) =>
    api.get('/surveys/stats', { params: { from, to, agentId } }),
};

export const chatbotApi = {
  getSettings: () => api.get('/chatbot/settings'),
  updateSettings: (data: Record<string, unknown>) => api.put('/chatbot/settings', data),
  ask: (question: string) => api.post('/chatbot/ask', { question }),
};

export const dataSourceApi = {
  list: () => api.get('/chatbot/data-sources'),
  get: (id: string) => api.get(`/chatbot/data-sources/${id}`),
  create: (data: Record<string, unknown>) => api.post('/chatbot/data-sources', data),
  crawlSite: (data: Record<string, unknown>) => api.post('/chatbot/data-sources/crawl-site', data),
  upload: (name: string, file: File) => {
    const form = new FormData();
    form.append('name', name);
    form.append('file', file);
    return api.post('/chatbot/data-sources/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  createApiJson: (data: Record<string, unknown>) => api.post('/chatbot/data-sources/api-json', data),
  testApiConnectionInline: (data: Record<string, unknown>) =>
    api.post('/chatbot/data-sources/test-api-connection', data),
  testRemoteConnectionInline: (data: Record<string, unknown>) =>
    api.post('/chatbot/data-sources/test-remote-connection', data),
  testConnection: (id: string) => api.post(`/chatbot/data-sources/${id}/test-connection`),
  download: (id: string) => api.get(`/chatbot/data-sources/${id}/download`, { responseType: 'blob' }),
  delete: (id: string) => api.delete(`/chatbot/data-sources/${id}`),
  recrawl: (id: string) => api.post(`/chatbot/data-sources/${id}/recrawl`),
  toggleActive: (id: string, isActive: boolean) => api.put(`/chatbot/data-sources/${id}/active`, null, { params: { isActive } }),
  update: (id: string, data: Record<string, unknown>) =>
    api.patch(`/chatbot/data-sources/${id}`, data),
};

export const analyticsApi = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getConversationStats: (from: string, to: string) =>
    api.get('/analytics/conversations', { params: { from, to } }),
  getTicketStats: (from: string, to: string) =>
    api.get('/analytics/tickets', { params: { from, to } }),
  getAgentStats: (from: string, to: string) =>
    api.get('/analytics/agents', { params: { from, to } }),
  getDailyTrend: (from: string, to: string) =>
    api.get('/analytics/trends/daily', { params: { from, to } }),
};

export default api;
