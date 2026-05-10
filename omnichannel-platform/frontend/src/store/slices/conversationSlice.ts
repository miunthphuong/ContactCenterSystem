import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { conversationApi } from '../../services/api';
import { Conversation, Message } from '../../types';

function bumpConversationWithLatestMessage(state: ConversationState, message: Message) {
  const idx = state.conversations.findIndex((c) => c.id === message.conversationId);
  if (idx === -1) return;

  const updated = {
    ...state.conversations[idx],
    lastMessageContent: message.content,
    lastMessageAt: message.createdAt,
  };

  state.conversations.splice(idx, 1);
  state.conversations.unshift(updated);
}

// Backend returns flat fields; map them into the nested shape the UI expects
function normalizeConversation(raw: Record<string, unknown>): Conversation {
  return {
    ...(raw as unknown as Conversation),
    customer: (raw.customer as Conversation['customer']) ?? (raw.customerId ? {
      id: raw.customerId as string,
      fullName: (raw.customerName as string) ?? '',
      phone: raw.customerPhone as string | undefined,
      email: undefined,
      gender: 'UNKNOWN' as const,
      country: 'VN',
      memberRank: 'NONE' as const,
      stage: 'NEW' as const,
      totalPoints: 0,
      lifetimeValue: 0,
      tags: [],
      createdAt: raw.createdAt as string,
      updatedAt: raw.updatedAt as string,
    } : null) as Conversation['customer'],
    channel: (raw.channel as Conversation['channel']) ?? (raw.channelId ? {
      id: raw.channelId as string,
      name: (raw.channelName as string) ?? '',
      type: raw.channelType as Conversation['channel']['type'],
      active: true,
    } : null) as Conversation['channel'],
    assignedAgent: (raw.assignedAgent as Conversation['assignedAgent']) ?? (raw.assignedAgentId ? {
      id: raw.assignedAgentId as string,
      fullName: (raw.agentName as string) ?? '',
      email: '',
      role: 'AGENT' as const,
      status: 'ACTIVE' as const,
      createdAt: '',
    } : undefined),
  };
}

interface ConversationState {
  conversations: Conversation[];
  activeConversation: Conversation | null;
  messages: Message[];
  loading: boolean;
  messagesLoading: boolean;
  totalPages: number;
  totalElements: number;
  page: number;
}

const initialState: ConversationState = {
  conversations: [],
  activeConversation: null,
  messages: [],
  loading: false,
  messagesLoading: false,
  totalPages: 0,
  totalElements: 0,
  page: 0,
};

export const fetchConversations = createAsyncThunk(
  'conversations/fetchAll',
  async (
    {
      page = 0,
      status,
      channelType,
    }: { page?: number; status?: string; channelType?: string },
    { rejectWithValue }
  ) => {
    try {
      const res = await conversationApi.getAll(page, 200, status, channelType);
      return res.data.data;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch conversations');
    }
  }
);

export const fetchConversationById = createAsyncThunk(
  'conversations/fetchById',
  async (id: string, { rejectWithValue }) => {
    try {
      const res = await conversationApi.getById(id);
      return res.data.data as Conversation;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch conversation');
    }
  }
);

export const fetchMessages = createAsyncThunk(
  'conversations/fetchMessages',
  async (
    { conversationId, page = 0 }: { conversationId: string; page?: number },
    { rejectWithValue }
  ) => {
    try {
      const res = await conversationApi.getMessages(conversationId, page);
      const data = res.data.data;
      return (Array.isArray(data) ? data : data.content) as Message[];
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch messages');
    }
  }
);

export const sendMessage = createAsyncThunk(
  'conversations/sendMessage',
  async (
    {
      conversationId,
      content,
      messageType = 'TEXT',
      fileUrl,
      fileName,
      fileSize,
    }: {
      conversationId: string;
      content: string;
      messageType?: string;
      fileUrl?: string;
      fileName?: string;
      fileSize?: number;
    },
    { rejectWithValue }
  ) => {
    try {
      const res = await conversationApi.sendMessage(conversationId, {
        content,
        messageType,
        fileUrl,
        fileName,
        fileSize,
      });
      return res.data.data as Message;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed to send message');
    }
  }
);

export const markConversationAsRead = createAsyncThunk(
  'conversations/markAsRead',
  async (id: string, { rejectWithValue }) => {
    try {
      await conversationApi.markAsRead(id);
      return id;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed to mark as read');
    }
  }
);

export const toggleConversationPin = createAsyncThunk(
  'conversations/togglePin',
  async (id: string, { rejectWithValue }) => {
    try {
      await conversationApi.togglePin(id);
      return id;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed to toggle pin');
    }
  }
);

export const deleteConversation = createAsyncThunk(
  'conversations/delete',
  async (id: string, { rejectWithValue }) => {
    try {
      await conversationApi.delete(id);
      return id;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed to delete conversation');
    }
  }
);

export const updateConversationStatus = createAsyncThunk(
  'conversations/updateStatus',
  async (
    { id, status }: { id: string; status: string },
    { rejectWithValue }
  ) => {
    try {
      const res = await conversationApi.updateStatus(id, status);
      return res.data.data as Conversation;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed to update status');
    }
  }
);

const conversationSlice = createSlice({
  name: 'conversations',
  initialState,
  reducers: {
    setActiveConversation(state, action: PayloadAction<Conversation | null>) {
      state.activeConversation = action.payload;
      if (action.payload) {
        state.messages = [];
      }
    },
    addIncomingMessage(state, action: PayloadAction<Message>) {
      state.messages.push(action.payload);
      const isBotMessage = action.payload.senderType === 'BOT';
      const isAgentMessage = action.payload.senderType === 'AGENT';
      const conv = state.conversations.find((c) => c.id === action.payload.conversationId);
      if (conv) {
        bumpConversationWithLatestMessage(state, action.payload);
        if (isBotMessage) {
          conv.hasBotMessage = true;
        }
        if (isAgentMessage) {
          conv.hasAgentMessage = true;
        }
        if (
          state.activeConversation?.id !== action.payload.conversationId
        ) {
          conv.unreadCount = (conv.unreadCount || 0) + 1;
        }
      }

      if (state.activeConversation?.id === action.payload.conversationId) {
        state.activeConversation.lastMessageContent = action.payload.content;
        state.activeConversation.lastMessageAt = action.payload.createdAt;
        if (isBotMessage) {
          state.activeConversation.hasBotMessage = true;
        }
        if (isAgentMessage) {
          state.activeConversation.hasAgentMessage = true;
        }
      }
    },
    clearMessages(state) {
      state.messages = [];
    },
    resetUnreadCount(state, action: PayloadAction<string>) {
      const conv = state.conversations.find((c) => c.id === action.payload);
      if (conv) conv.unreadCount = 0;
      if (state.activeConversation?.id === action.payload) {
        state.activeConversation.unreadCount = 0;
      }
    },
    updateConversationInList(state, action: PayloadAction<Conversation>) {
      const idx = state.conversations.findIndex(
        (c) => c.id === action.payload.id
      );
      if (idx !== -1) state.conversations[idx] = action.payload;
      if (state.activeConversation?.id === action.payload.id) {
        state.activeConversation = action.payload;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversations.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.loading = false;
        state.conversations = (action.payload.content as Record<string, unknown>[]).map(normalizeConversation);
        state.totalPages = action.payload.totalPages;
        state.totalElements = action.payload.totalElements;
      })
      .addCase(fetchConversations.rejected, (state) => {
        state.loading = false;
      })
      .addCase(fetchConversationById.fulfilled, (state, action) => {
        state.activeConversation = normalizeConversation(action.payload as unknown as Record<string, unknown>);
      })
      .addCase(fetchMessages.pending, (state) => {
        state.messagesLoading = true;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.messagesLoading = false;
        const sortedMessages = [...action.payload].sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
        state.messages = sortedMessages;

        const hasBotMessage = sortedMessages.some((m) => m.senderType === 'BOT');
        const hasAgentMessage = sortedMessages.some((m) => m.senderType === 'AGENT');

        if (state.activeConversation) {
          state.activeConversation = {
            ...state.activeConversation,
            hasBotMessage,
            hasAgentMessage,
          };

          const idx = state.conversations.findIndex((c) => c.id === state.activeConversation?.id);
          if (idx !== -1) {
            state.conversations[idx] = {
              ...state.conversations[idx],
              hasBotMessage,
              hasAgentMessage,
            };
          }
        }
      })
      .addCase(fetchMessages.rejected, (state) => {
        state.messagesLoading = false;
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.messages.push(action.payload);
        bumpConversationWithLatestMessage(state, action.payload);
        const isAgentMessage = action.payload.senderType === 'AGENT';
        const isBotMessage = action.payload.senderType === 'BOT';

        if (isAgentMessage || isBotMessage) {
          const convIdx = state.conversations.findIndex((c) => c.id === action.payload.conversationId);
          if (convIdx !== -1) {
            state.conversations[convIdx] = {
              ...state.conversations[convIdx],
              hasBotMessage: isBotMessage ? true : state.conversations[convIdx].hasBotMessage,
              hasAgentMessage: isAgentMessage ? true : state.conversations[convIdx].hasAgentMessage,
            };
          }
        }

        if (state.activeConversation?.id === action.payload.conversationId) {
          state.activeConversation = {
            ...state.activeConversation,
            lastMessageContent: action.payload.content,
            lastMessageAt: action.payload.createdAt,
            hasBotMessage: isBotMessage ? true : state.activeConversation.hasBotMessage,
            hasAgentMessage: isAgentMessage ? true : state.activeConversation.hasAgentMessage,
          };
        }
      })
      .addCase(updateConversationStatus.fulfilled, (state, action) => {
        const normalized = normalizeConversation(action.payload as unknown as Record<string, unknown>);
        const idx = state.conversations.findIndex((c) => c.id === normalized.id);
        if (idx !== -1) state.conversations[idx] = normalized;
        if (state.activeConversation?.id === normalized.id) {
          state.activeConversation = normalized;
        }
      })
      .addCase(markConversationAsRead.fulfilled, (state, action) => {
        const id = action.payload;
        const conv = state.conversations.find((c) => c.id === id);
        if (conv) conv.unreadCount = 0;
        if (state.activeConversation?.id === id) {
          state.activeConversation.unreadCount = 0;
        }
      })
      .addCase(toggleConversationPin.fulfilled, (state, action) => {
        const id = action.payload;
        const conv = state.conversations.find((c) => c.id === id);
        if (conv) conv.isPinned = !conv.isPinned;
        if (state.activeConversation?.id === id) {
          state.activeConversation.isPinned = !state.activeConversation.isPinned;
        }
      })
      .addCase(deleteConversation.fulfilled, (state, action) => {
        const id = action.payload;
        state.conversations = state.conversations.filter((c) => c.id !== id);
        if (state.activeConversation?.id === id) {
          state.activeConversation = null;
          state.messages = [];
        }
      });
  },
});

export const {
  setActiveConversation,
  addIncomingMessage,
  clearMessages,
  resetUnreadCount,
  updateConversationInList,
} = conversationSlice.actions;
export default conversationSlice.reducer;
