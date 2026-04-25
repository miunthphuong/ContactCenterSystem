import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { conversationApi } from '../../services/api';
import { Conversation, Message } from '../../types';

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
      const res = await conversationApi.getAll(page, 30, status, channelType);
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
      return res.data.data as { content: Message[] };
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
    }: { conversationId: string; content: string; messageType?: string },
    { rejectWithValue }
  ) => {
    try {
      const res = await conversationApi.sendMessage(conversationId, {
        content,
        messageType,
      });
      return res.data.data as Message;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed to send message');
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
      const conv = state.conversations.find(
        (c) => c.id === action.payload.conversationId
      );
      if (conv) {
        conv.lastMessageContent = action.payload.content;
        conv.lastMessageAt = action.payload.createdAt;
        if (
          state.activeConversation?.id !== action.payload.conversationId
        ) {
          conv.unreadCount = (conv.unreadCount || 0) + 1;
        }
      }
    },
    clearMessages(state) {
      state.messages = [];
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
        state.conversations = action.payload.content;
        state.totalPages = action.payload.totalPages;
        state.totalElements = action.payload.totalElements;
      })
      .addCase(fetchConversations.rejected, (state) => {
        state.loading = false;
      })
      .addCase(fetchConversationById.fulfilled, (state, action) => {
        state.activeConversation = action.payload;
      })
      .addCase(fetchMessages.pending, (state) => {
        state.messagesLoading = true;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.messagesLoading = false;
        state.messages = [...action.payload.content].reverse();
      })
      .addCase(fetchMessages.rejected, (state) => {
        state.messagesLoading = false;
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.messages.push(action.payload);
      })
      .addCase(updateConversationStatus.fulfilled, (state, action) => {
        const idx = state.conversations.findIndex(
          (c) => c.id === action.payload.id
        );
        if (idx !== -1) state.conversations[idx] = action.payload;
        if (state.activeConversation?.id === action.payload.id) {
          state.activeConversation = action.payload;
        }
      });
  },
});

export const {
  setActiveConversation,
  addIncomingMessage,
  clearMessages,
  updateConversationInList,
} = conversationSlice.actions;
export default conversationSlice.reducer;
