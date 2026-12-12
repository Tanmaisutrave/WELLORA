/**
 * useChatSocket – authenticated WebSocket hook for real-time chat.
 *
 * Fetches a short-lived, conversation-scoped WebSocket ticket via POST /chat/ws-ticket
 * rather than passing long-lived JWT access tokens in query strings.
 * Closes the socket cleanly on unmount and reconnects safely on transient drops.
 */
import { useEffect, useRef, useCallback } from 'react';
import { BASE_URL, getAccessToken } from '../services/apiClient';
import { chatService } from '../services/chatService';
import type { ChatMessage } from '../types';

const WS_BASE = BASE_URL.replace(/^https?/, (m: string) => (m === 'https' ? 'wss' : 'ws'));

interface Options {
  conversationId: number | string | null;
  onMessage: (msg: ChatMessage) => void;
  onStatusChange?: (status: 'connecting' | 'open' | 'closed' | 'error') => void;
}

function mapWsMessage(raw: Record<string, unknown>): ChatMessage {
  return {
    id: String(raw.id),
    conversationId: String(raw.conversation_id ?? raw.conversationId ?? ''),
    senderId: String(raw.sender_id ?? raw.senderId ?? ''),
    senderName: (raw.sender_name ?? raw.senderName ?? 'Unknown') as string,
    senderRole: (raw.sender_role ?? raw.senderRole) as ChatMessage['senderRole'],
    content: raw.content as string,
    timestamp: raw.timestamp as string,
    isRead: Boolean(raw.is_read ?? raw.isRead ?? false),
  };
}

export function useChatSocket({ conversationId, onMessage, onStatusChange }: Options) {
  const wsRef        = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef   = useRef(true);
  const attemptsRef  = useRef(0);

  const connect = useCallback(async () => {
    if (!conversationId) return;
    if (!getAccessToken()) return;

    onStatusChange?.('connecting');
    let ticket: string;
    try {
      ticket = await chatService.getWsTicket(conversationId);
    } catch {
      if (!mountedRef.current) return;
      onStatusChange?.('error');
      return;
    }

    if (!mountedRef.current) return;

    const url = `${WS_BASE}/chat/ws/${conversationId}?ticket=${encodeURIComponent(ticket)}`;
    const ws  = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      if (!mountedRef.current) { ws.close(1000); return; }
      attemptsRef.current = 0;
      onStatusChange?.('open');
    };

    ws.onmessage = (event) => {
      if (!mountedRef.current) return;
      try {
        const frame = JSON.parse(event.data as string);
        if (frame.type === 'message' && frame.data) {
          onMessage(mapWsMessage(frame.data as Record<string, unknown>));
        }
      } catch { /* ignore malformed frames */ }
    };

    ws.onerror = () => {
      if (mountedRef.current) onStatusChange?.('error');
    };

    ws.onclose = (evt) => {
      if (!mountedRef.current) return;
      onStatusChange?.('closed');
      // Reconnect with bounded backoff unless deliberate close (1000) or auth failure (4001/4003/4004)
      if (evt.code !== 1000 && ![4001, 4003, 4004].includes(evt.code) && attemptsRef.current < 5) {
        attemptsRef.current += 1;
        const delay = Math.min(3000 * attemptsRef.current, 15000);
        reconnectRef.current = setTimeout(() => { void connect(); }, delay);
      }
    };
  }, [conversationId, onMessage, onStatusChange]);

  useEffect(() => {
    mountedRef.current = true;
    attemptsRef.current = 0;
    void connect();
    return () => {
      mountedRef.current = false;
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      if (wsRef.current && wsRef.current.readyState !== WebSocket.CLOSED) {
        wsRef.current.close(1000, 'component unmounted');
      }
      wsRef.current = null;
    };
  }, [connect]);

  const sendMessage = useCallback((content: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'message', content }));
      return true;
    }
    return false;
  }, []);

  const sendTyping = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'typing' }));
    }
  }, []);

  return { sendMessage, sendTyping };
}
