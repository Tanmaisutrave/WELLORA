import apiClient from './apiClient';
import type { ChatConversation, ChatMessage } from '../types';

function mapMessage(raw: Record<string, unknown>): ChatMessage {
  return {
    id: String(raw.id),
    conversationId: String(raw.conversation_id),
    senderId: String(raw.sender_id),
    senderName: raw.sender_name as string,
    senderRole: raw.sender_role as ChatMessage['senderRole'],
    content: raw.content as string,
    timestamp: raw.timestamp as string,
    isRead: raw.is_read as boolean,
  };
}

function mapConversation(raw: Record<string, unknown>): ChatConversation {
  return {
    id: String(raw.id),
    studentId: String(raw.student_id),
    counsellorId: String(raw.counsellor_id),
    studentName: raw.student_name as string,
    counsellorName: raw.counsellor_name as string,
    status: raw.status as ChatConversation['status'],
    lastMessage: raw.last_message as string | undefined,
    lastMessageTime: raw.last_message_time as string | undefined,
    unreadCount: raw.unread_count as number,
    messages: ((raw.messages as Record<string, unknown>[]) ?? []).map(mapMessage),
    createdAt: raw.created_at as string,
  };
}

export const chatService = {
  async listConversations(): Promise<ChatConversation[]> {
    const res = await apiClient.get('/chat/conversations');
    return (res.data as Record<string, unknown>[]).map(mapConversation);
  },

  async getConversation(id: number | string): Promise<ChatConversation> {
    const res = await apiClient.get(`/chat/conversations/${id}`);
    return mapConversation(res.data);
  },

  async startConversation(counsellorId: number | string): Promise<ChatConversation> {
    const res = await apiClient.post('/chat/conversations', {
      counsellor_id: Number(counsellorId),
    });
    return mapConversation(res.data);
  },

  async getMessages(conversationId: number | string): Promise<ChatMessage[]> {
    const res = await apiClient.get(`/chat/conversations/${conversationId}/messages`);
    return (res.data as Record<string, unknown>[]).map(mapMessage);
  },

  async sendMessage(
    conversationId: number | string,
    content: string
  ): Promise<ChatMessage> {
    const res = await apiClient.post(
      `/chat/conversations/${conversationId}/messages`,
      { content }
    );
    return mapMessage(res.data);
  },

  async closeConversation(conversationId: number | string): Promise<void> {
    await apiClient.patch(`/chat/conversations/${conversationId}/status`, {
      status: 'closed',
    });
  },

  async getWsTicket(conversationId: number | string): Promise<string> {
    const res = await apiClient.post('/chat/ws-ticket', {
      conversation_id: Number(conversationId),
    });
    return res.data.ticket as string;
  },
};
