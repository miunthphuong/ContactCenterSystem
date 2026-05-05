import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { customerApi } from '../../services/api';
import { Customer } from '../../types';

interface CustomerState {
  customers: Customer[];
  selectedCustomer: Customer | null;
  loading: boolean;
  totalPages: number;
  totalElements: number;
}

const initialState: CustomerState = {
  customers: [],
  selectedCustomer: null,
  loading: false,
  totalPages: 0,
  totalElements: 0,
};

export const fetchCustomers = createAsyncThunk(
  'customers/fetchAll',
  async ({ page = 0, size = 10 }: { page?: number; size?: number }, { rejectWithValue }) => {
    try {
      const res = await customerApi.getAll(page, size);
      return res.data.data;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed');
    }
  }
);

export const fetchCustomerById = createAsyncThunk(
  'customers/fetchById',
  async (id: string, { rejectWithValue }) => {
    try {
      const res = await customerApi.getById(id);
      return res.data.data as Customer;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed');
    }
  }
);

export const searchCustomers = createAsyncThunk(
  'customers/search',
  async ({ q, page = 0, size = 10 }: { q: string; page?: number; size?: number }, { rejectWithValue }) => {
    try {
      const res = await customerApi.search(q, page, size);
      return res.data.data;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed');
    }
  }
);

export const createCustomer = createAsyncThunk(
  'customers/create',
  async (data: Record<string, unknown>, { rejectWithValue }) => {
    try {
      const res = await customerApi.create(data);
      return res.data.data as Customer;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed');
    }
  }
);

export const updateCustomer = createAsyncThunk(
  'customers/update',
  async (
    { id, data }: { id: string; data: Record<string, unknown> },
    { rejectWithValue }
  ) => {
    try {
      const res = await customerApi.update(id, data);
      return res.data.data as Customer;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed');
    }
  }
);

const customerSlice = createSlice({
  name: 'customers',
  initialState,
  reducers: {
    setSelectedCustomer(state, action) {
      state.selectedCustomer = action.payload;
    },
    clearSelectedCustomer(state) {
      state.selectedCustomer = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCustomers.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCustomers.fulfilled, (state, action) => {
        state.loading = false;
        state.customers = action.payload.content;
        state.totalPages = action.payload.totalPages;
        state.totalElements = action.payload.totalElements;
      })
      .addCase(fetchCustomers.rejected, (state) => {
        state.loading = false;
      })
      .addCase(searchCustomers.pending, (state) => {
        state.loading = true;
      })
      .addCase(searchCustomers.fulfilled, (state, action) => {
        state.loading = false;
        state.customers = action.payload.content;
        state.totalPages = action.payload.totalPages;
        state.totalElements = action.payload.totalElements;
      })
      .addCase(searchCustomers.rejected, (state) => {
        state.loading = false;
      })
      .addCase(fetchCustomerById.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCustomerById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedCustomer = action.payload;
      })
      .addCase(fetchCustomerById.rejected, (state) => {
        state.loading = false;
      })
      .addCase(createCustomer.fulfilled, (state, action) => {
        state.customers.unshift(action.payload);
        state.totalElements += 1;
      })
      .addCase(updateCustomer.fulfilled, (state, action) => {
        const idx = state.customers.findIndex(
          (c) => c.id === action.payload.id
        );
        if (idx !== -1) state.customers[idx] = action.payload;
        if (state.selectedCustomer?.id === action.payload.id) {
          state.selectedCustomer = action.payload;
        }
      });
  },
});

export const { setSelectedCustomer, clearSelectedCustomer } =
  customerSlice.actions;
export default customerSlice.reducer;
