import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { ticketApi } from '../../services/api';
import { Ticket } from '../../types';

interface TicketState {
  tickets: Ticket[];
  selectedTicket: Ticket | null;
  loading: boolean;
  totalPages: number;
  totalElements: number;
}

const initialState: TicketState = {
  tickets: [],
  selectedTicket: null,
  loading: false,
  totalPages: 0,
  totalElements: 0,
};

export const fetchTickets = createAsyncThunk(
  'tickets/fetchAll',
  async (
    { page = 0, size = 20, status }: { page?: number; size?: number; status?: string },
    { rejectWithValue }
  ) => {
    try {
      const res = await ticketApi.getAll({ page, size, status });
      return res.data.data;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed');
    }
  }
);

export const fetchTicketById = createAsyncThunk(
  'tickets/fetchById',
  async (id: string, { rejectWithValue }) => {
    try {
      const res = await ticketApi.getById(id);
      return res.data.data as Ticket;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed');
    }
  }
);

export const createTicket = createAsyncThunk(
  'tickets/create',
  async (data: Record<string, unknown>, { rejectWithValue }) => {
    try {
      const res = await ticketApi.create(data);
      return res.data.data as Ticket;
    } catch (err: unknown) {
      const error = err as {
        response?: {
          data?: {
            message?: string;
            errors?: Record<string, string>;
          };
        };
      };
      const validationMessage = error.response?.data?.errors
        ? Object.values(error.response.data.errors)[0]
        : undefined;
      return rejectWithValue(validationMessage || error.response?.data?.message || 'Failed');
    }
  }
);

export const updateTicketStatus = createAsyncThunk(
  'tickets/updateStatus',
  async (
    { id, status }: { id: string; status: string },
    { rejectWithValue }
  ) => {
    try {
      const res = await ticketApi.updateStatus(id, status);
      return res.data.data as Ticket;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed');
    }
  }
);

export const addTicketComment = createAsyncThunk(
  'tickets/addComment',
  async (
    {
      ticketId,
      content,
      isInternal = false,
    }: { ticketId: string; content: string; isInternal?: boolean },
    { rejectWithValue }
  ) => {
    try {
      const res = await ticketApi.addComment(ticketId, { content, isInternal });
      return res.data.data as Ticket;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed');
    }
  }
);

const ticketSlice = createSlice({
  name: 'tickets',
  initialState,
  reducers: {
    setSelectedTicket(state, action) {
      state.selectedTicket = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTickets.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchTickets.fulfilled, (state, action) => {
        state.loading = false;
        state.tickets = action.payload.content;
        state.totalPages = action.payload.totalPages;
        state.totalElements = action.payload.totalElements;
      })
      .addCase(fetchTickets.rejected, (state) => {
        state.loading = false;
      })
      .addCase(fetchTicketById.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchTicketById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedTicket = action.payload;
      })
      .addCase(fetchTicketById.rejected, (state) => {
        state.loading = false;
      })
      .addCase(createTicket.fulfilled, (state, action) => {
        state.tickets.unshift(action.payload);
        state.totalElements += 1;
      })
      .addCase(updateTicketStatus.fulfilled, (state, action) => {
        const idx = state.tickets.findIndex((t) => t.id === action.payload.id);
        if (idx !== -1) state.tickets[idx] = action.payload;
        if (state.selectedTicket?.id === action.payload.id) {
          state.selectedTicket = action.payload;
        }
      })
      .addCase(addTicketComment.fulfilled, (state, action) => {
        if (state.selectedTicket?.id === action.payload.id) {
          state.selectedTicket = action.payload;
        }
        const idx = state.tickets.findIndex((t) => t.id === action.payload.id);
        if (idx !== -1) {
          state.tickets[idx] = action.payload;
        }
      });
  },
});

export const { setSelectedTicket } = ticketSlice.actions;
export default ticketSlice.reducer;
