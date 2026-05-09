import { useEffect, useCallback } from 'react';
import { wsService } from '../services/websocket';
import { useAppDispatch } from './useAppDispatch';
import { useAppSelector } from './useAppSelector';
import { addIncomingMessage } from '../store/slices/conversationSlice';
import { addNotification } from '../store/slices/uiSlice';
import { Message } from '../types';

// ---------- Notification preference helpers ----------
const NOTIF_PREFS_KEY = 'notif_prefs';

export interface NotifPrefs {
  newConversation: boolean;
  newMessage: boolean;
  customerReply: boolean;
  ticketAssigned: boolean;
  ticketOverdue: boolean;
  dailyReport: boolean;
  weeklyReport: boolean;
  emailNotifications: boolean;
  browserNotifications: boolean;
  soundNotifications: boolean;
}

export const DEFAULT_NOTIF_PREFS: NotifPrefs = {
  newConversation: true,
  newMessage: true,
  customerReply: true,
  ticketAssigned: true,
  ticketOverdue: true,
  dailyReport: false,
  weeklyReport: true,
  emailNotifications: true,
  browserNotifications: true,
  soundNotifications: false,
};

export function loadNotifPrefs(): NotifPrefs {
  try {
    const raw = localStorage.getItem(NOTIF_PREFS_KEY);
    if (raw) return { ...DEFAULT_NOTIF_PREFS, ...JSON.parse(raw) };
  } catch {/* ignore */}
  return DEFAULT_NOTIF_PREFS;
}

export function saveNotifPrefs(prefs: NotifPrefs): void {
  try {
    localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(prefs));
  } catch {/* ignore */}
}

// ---------- Browser push notification ----------
function showBrowserNotification(title: string, body: string): void {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    new Notification(title, { body, icon: '/favicon.ico' });
  } else if (Notification.permission !== 'denied') {
    Notification.requestPermission().then((perm) => {
      if (perm === 'granted') {
        new Notification(title, { body, icon: '/favicon.ico' });
      }
    });
  }
}

// ---------- Sound alert ----------
let audioCtx: AudioContext | null = null;

function playNotificationSound(): void {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + 0.4);
  } catch {/* ignore */}
}

// ---------- Type guard helper ----------
function isNotifEnabled(prefs: NotifPrefs, notifType: string): boolean {
  switch (notifType) {
    case 'NEW_CONVERSATION': return prefs.newConversation;
    case 'NEW_TICKET':       return prefs.ticketAssigned;
    case 'NEW_MESSAGE':      return prefs.newMessage;
    case 'CUSTOMER_REPLY':   return prefs.customerReply;
    default:                 return true;
  }
}

// ---------- Hook ----------
export function useWebSocket() {
  const dispatch = useAppDispatch();
  const token = useAppSelector((s) => s.auth.accessToken);
  const user = useAppSelector((s) => s.auth.user);

  useEffect(() => {
    if (!token) return;

    wsService.connect(token).then(() => {
      if (user?.id) {
        wsService.subscribeToNotifications(user.id);
      }
      wsService.subscribeToAgentBroadcast();
    }).catch((err) => {
      console.error('[WS] Connection failed', err);
    });

    const unsubMsg = wsService.onMessage((message: Message) => {
      dispatch(addIncomingMessage(message));
    });

    const unsubNotif = wsService.onNotification((data) => {
      const prefs = loadNotifPrefs();
      const notifType = (data.type as string) || 'info';
      const message = (data.message as string) || 'New notification';

      if (!isNotifEnabled(prefs, notifType)) return;

      dispatch(
        addNotification({
          type: 'info',
          notifType: notifType as import('../store/slices/uiSlice').NotifType,
          message,
          conversationId: data.conversationId as string | undefined,
          ticketId: data.ticketId as string | undefined,
        })
      );

      if (prefs.browserNotifications) {
        const titleMap: Record<string, string> = {
          NEW_CONVERSATION: 'New Conversation Assigned',
          NEW_TICKET:       'New Ticket Assigned',
          NEW_MESSAGE:      'New Message',
          CUSTOMER_REPLY:   'Customer Replied',
        };
        const title = titleMap[notifType] || 'Notification';
        showBrowserNotification(title, message);
      }

      if (prefs.soundNotifications) {
        playNotificationSound();
      }
    });

    return () => {
      unsubMsg();
      unsubNotif();
      wsService.disconnect();
    };
  }, [token, user?.id, dispatch]);
}

export function useConversationSocket(conversationId: string | undefined) {
  useEffect(() => {
    if (!conversationId) return;
    wsService.subscribeToConversation(conversationId);
    wsService.subscribeToTyping(conversationId);
    return () => {
      wsService.unsubscribeFromConversation(conversationId);
    };
  }, [conversationId]);
}

export function useSendTyping() {
  return useCallback((conversationId: string, agentName: string) => {
    wsService.sendTypingIndicator(conversationId, agentName);
  }, []);
}
