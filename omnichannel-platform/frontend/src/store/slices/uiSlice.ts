import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type NotifType = 'NEW_CONVERSATION' | 'NEW_TICKET' | 'NEW_MESSAGE' | 'CUSTOMER_REPLY' | 'info' | 'success' | 'warning' | 'error';

interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  notifType?: NotifType;
  message: string;
  read: boolean;
  createdAt: string;
  conversationId?: string;
  ticketId?: string;
}

interface UiState {
  sidebarCollapsed: boolean;
  notifications: Notification[];
}

const initialState: UiState = {
  sidebarCollapsed: false,
  notifications: [],
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setSidebarCollapsed(state, action: PayloadAction<boolean>) {
      state.sidebarCollapsed = action.payload;
    },
    addNotification(
      state,
      action: PayloadAction<Omit<Notification, 'id' | 'read' | 'createdAt'>>
    ) {
      state.notifications.unshift({
        id: Date.now().toString(),
        read: false,
        createdAt: new Date().toISOString(),
        ...action.payload,
      });
      if (state.notifications.length > 50) {
        state.notifications = state.notifications.slice(0, 50);
      }
    },
    markNotificationRead(state, action: PayloadAction<string>) {
      const n = state.notifications.find((n) => n.id === action.payload);
      if (n) n.read = true;
    },
    markAllNotificationsRead(state) {
      state.notifications.forEach((n) => (n.read = true));
    },
    clearNotifications(state) {
      state.notifications = [];
    },
  },
});

export const {
  toggleSidebar,
  setSidebarCollapsed,
  addNotification,
  markNotificationRead,
  markAllNotificationsRead,
  clearNotifications,
} = uiSlice.actions;
export default uiSlice.reducer;
