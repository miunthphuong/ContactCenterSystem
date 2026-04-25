import { useEffect, useCallback } from 'react';
import { wsService } from '../services/websocket';
import { useAppDispatch } from './useAppDispatch';
import { useAppSelector } from './useAppSelector';
import { addIncomingMessage } from '../store/slices/conversationSlice';
import { addNotification } from '../store/slices/uiSlice';
import { Message } from '../types';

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
    }).catch((err) => {
      console.error('[WS] Connection failed', err);
    });

    const unsubMsg = wsService.onMessage((message: Message) => {
      dispatch(addIncomingMessage(message));
    });

    const unsubNotif = wsService.onNotification((data) => {
      dispatch(
        addNotification({
          type: 'info',
          message: (data.message as string) || 'New notification',
        })
      );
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
