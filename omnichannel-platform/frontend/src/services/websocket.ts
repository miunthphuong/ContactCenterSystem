import { Client, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { Message } from '../types';

type MessageCallback = (message: Message) => void;
type TypingCallback = (data: { conversationId: string; agentName: string }) => void;
type NotificationCallback = (data: Record<string, unknown>) => void;

class WebSocketService {
  private client: Client | null = null;
  private subscriptions: Map<string, StompSubscription> = new Map();
  private messageCallbacks: MessageCallback[] = [];
  private typingCallbacks: TypingCallback[] = [];
  private notificationCallbacks: NotificationCallback[] = [];
  private connected = false;

  connect(token: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.client = new Client({
        webSocketFactory: () => new SockJS('/api/ws'),
        connectHeaders: { Authorization: `Bearer ${token}` },
        reconnectDelay: 5000,
        onConnect: () => {
          this.connected = true;
          console.log('[WS] Connected');
          resolve();
        },
        onStompError: (frame) => {
          console.error('[WS] STOMP error', frame);
          reject(new Error(frame.body));
        },
        onDisconnect: () => {
          this.connected = false;
          console.log('[WS] Disconnected');
        },
      });
      this.client.activate();
    });
  }

  disconnect(): void {
    this.subscriptions.forEach((sub) => sub.unsubscribe());
    this.subscriptions.clear();
    this.client?.deactivate();
    this.connected = false;
  }

  subscribeToConversation(conversationId: string): void {
    if (!this.client || !this.connected) return;
    const key = `conv-${conversationId}`;
    if (this.subscriptions.has(key)) return;
    const sub = this.client.subscribe(
      `/topic/conversations/${conversationId}`,
      (stompMsg) => {
        try {
          const message: Message = JSON.parse(stompMsg.body);
          this.messageCallbacks.forEach((cb) => cb(message));
        } catch (e) {
          console.error('[WS] Failed to parse message', e);
        }
      }
    );
    this.subscriptions.set(key, sub);
  }

  unsubscribeFromConversation(conversationId: string): void {
    const key = `conv-${conversationId}`;
    this.subscriptions.get(key)?.unsubscribe();
    this.subscriptions.delete(key);
  }

  subscribeToTyping(conversationId: string): void {
    if (!this.client || !this.connected) return;
    const key = `typing-${conversationId}`;
    if (this.subscriptions.has(key)) return;
    const sub = this.client.subscribe(
      `/topic/conversations/${conversationId}/typing`,
      (stompMsg) => {
        try {
          const data = JSON.parse(stompMsg.body);
          this.typingCallbacks.forEach((cb) => cb(data));
        } catch (e) {
          console.error('[WS] Failed to parse typing event', e);
        }
      }
    );
    this.subscriptions.set(key, sub);
  }

  subscribeToNotifications(userId: string): void {
    if (!this.client || !this.connected) return;
    const key = `notif-${userId}`;
    if (this.subscriptions.has(key)) return;
    const sub = this.client.subscribe(
      `/queue/notifications/${userId}`,
      (stompMsg) => {
        try {
          const data = JSON.parse(stompMsg.body);
          this.notificationCallbacks.forEach((cb) => cb(data));
        } catch (e) {
          console.error('[WS] Failed to parse notification', e);
        }
      }
    );
    this.subscriptions.set(key, sub);
  }

  subscribeToAgentBroadcast(): void {
    if (!this.client || !this.connected) return;
    const key = 'agent-broadcast';
    if (this.subscriptions.has(key)) return;
    const sub = this.client.subscribe(
      '/topic/agent-notifications',
      (stompMsg) => {
        try {
          const data = JSON.parse(stompMsg.body);
          this.notificationCallbacks.forEach((cb) => cb(data));
        } catch (e) {
          console.error('[WS] Failed to parse agent-broadcast notification', e);
        }
      }
    );
    this.subscriptions.set(key, sub);
  }

  sendTypingIndicator(conversationId: string, agentName: string): void {
    if (!this.client || !this.connected) return;
    this.client.publish({
      destination: '/app/chat.typing',
      body: JSON.stringify({ conversationId, agentName }),
    });
  }

  onMessage(callback: MessageCallback): () => void {
    this.messageCallbacks.push(callback);
    return () => {
      this.messageCallbacks = this.messageCallbacks.filter(
        (cb) => cb !== callback
      );
    };
  }

  onTyping(callback: TypingCallback): () => void {
    this.typingCallbacks.push(callback);
    return () => {
      this.typingCallbacks = this.typingCallbacks.filter(
        (cb) => cb !== callback
      );
    };
  }

  onNotification(callback: NotificationCallback): () => void {
    this.notificationCallbacks.push(callback);
    return () => {
      this.notificationCallbacks = this.notificationCallbacks.filter(
        (cb) => cb !== callback
      );
    };
  }

  isConnected(): boolean {
    return this.connected;
  }
}

export const wsService = new WebSocketService();
export default wsService;
