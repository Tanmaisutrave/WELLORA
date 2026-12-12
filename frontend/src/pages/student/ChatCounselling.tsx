import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, MessageSquare, Circle, Plus, Wifi, WifiOff } from 'lucide-react';
import { format } from 'date-fns';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { Modal } from '../../components/common/Modal';
import { useAuthStore } from '../../store/authStore';
import { useApi } from '../../hooks/useApi';
import { useChatSocket } from '../../hooks/useChatSocket';
import { chatService } from '../../services/chatService';
import { counsellorService } from '../../services/counsellorService';
import { getApiErrorMessage } from '../../services/apiClient';
import { toast } from '../../store/toastStore';
import type { ChatConversation, ChatMessage, Counsellor } from '../../types';

type SocketStatus = 'connecting' | 'open' | 'closed' | 'error';

export const ChatCounselling: React.FC = () => {
  const { user } = useAuthStore();
  const [activeConvId, setActiveConvId]   = useState<number | null>(null);
  const [messages, setMessages]           = useState<ChatMessage[]>([]);
  const [input, setInput]                 = useState('');
  const [sending, setSending]             = useState(false);
  const [socketStatus, setSocketStatus]   = useState<SocketStatus>('closed');
  const [newConvModal, setNewConvModal]   = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: conversations = [], isLoading, error, refetch } =
    useApi<ChatConversation[]>(() => chatService.listConversations(), [user?.id]);

  const { data: counsellors = [] } =
    useApi<Counsellor[]>(() => counsellorService.listAll(), [], { enabled: newConvModal });

  const activeConv = conversations.find(c => Number(c.id) === activeConvId) ?? null;

  // Load message history when conversation changes
  useEffect(() => {
    if (!activeConvId) return;
    setMessages([]);
    chatService.getMessages(activeConvId)
      .then(msgs => setMessages(msgs))
      .catch(() => toast.error('Could not load messages', 'Please try selecting the conversation again.'));
  }, [activeConvId]);

  // Scroll to bottom on new message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle incoming WebSocket message (replace matching optimistic entry if present)
  const handleWsMessage = useCallback((msg: ChatMessage) => {
    setMessages(prev => {
      if (prev.find(m => m.id === msg.id)) return prev;
      const optIdx = prev.findIndex(
        m => m.id.startsWith('opt-') && m.senderId === msg.senderId && m.content === msg.content
      );
      if (optIdx !== -1) {
        const next = [...prev];
        next[optIdx] = msg;
        return next;
      }
      return [...prev, msg];
    });
  }, []);

  const { sendMessage: wsSend } = useChatSocket({
    conversationId: activeConvId,
    onMessage: handleWsMessage,
    onStatusChange: setSocketStatus,
  });

  const sendMessage = async () => {
    if (!input.trim() || !activeConvId || !user) return;
    const content = input.trim();
    setInput('');
    setSending(true);

    // Try WebSocket first; fall back to REST
    const sentViaWs = wsSend(content);
    if (!sentViaWs) {
      try {
        const msg = await chatService.sendMessage(activeConvId, content);
        setMessages(prev => [...prev, msg]);
        refetch();
      } catch {
        toast.error('Send failed', 'Could not send your message. Please try again.');
        setInput(content);
      }
    } else {
      // Optimistic local append (WS echo will confirm)
      const optimistic: ChatMessage = {
        id: `opt-${Date.now()}`,
        conversationId: String(activeConvId),
        senderId: user.id,
        senderName: user.name,
        senderRole: 'student',
        content,
        timestamp: new Date().toISOString(),
        isRead: false,
      };
      setMessages(prev => [...prev, optimistic]);
      refetch();
    }
    setSending(false);
  };

  const startNewConversation = async (counsellorId: string) => {
    try {
      const conv = await chatService.startConversation(counsellorId);
      setNewConvModal(false);
      await refetch();
      setActiveConvId(Number(conv.id));
      toast.success('Conversation started', 'You can now chat with your counsellor.');
    } catch (err: unknown) {
      toast.error('Failed', getApiErrorMessage(err, 'Please try again.'));
    }
  };

  if (isLoading) return (
    <div>
      <div className="page-header"><h1 className="page-title">Chat Counselling</h1></div>
      <LoadingSkeleton rows={5} />
    </div>
  );

  if (error) return (
    <div>
      <div className="page-header"><h1 className="page-title">Chat Counselling</h1></div>
      <ApiErrorState error={error} onRetry={refetch} />
    </div>
  );

  const wsStatusIcon = socketStatus === 'open'
    ? <Wifi size={12} className="text-success" />
    : <WifiOff size={12} className="text-secondary-text" />;

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-title">Chat Counselling</h1>
            <p className="page-subtitle">Private, text-based counselling sessions</p>
          </div>
          <button className="btn-primary btn-sm" onClick={() => setNewConvModal(true)}>
            <Plus size={15} />New Chat
          </button>
        </div>
      </div>

      <div className="flex gap-4 h-[calc(100vh-220px)] min-h-[500px]">
        {/* Conversation list */}
        <div className="w-72 flex-shrink-0 card overflow-hidden flex flex-col">
          <div className="p-4 border-b border-border">
            <p className="text-sm font-heading font-semibold text-main-text">Conversations</p>
          </div>
          <div className="flex-1 overflow-y-auto scrollbar-thin">
            {conversations.length === 0 ? (
              <div className="p-4 text-center">
                <p className="text-sm text-secondary-text mb-3">No conversations yet</p>
                <button onClick={() => setNewConvModal(true)} className="btn-primary btn-sm w-full">
                  <Plus size={14} />Start a Chat
                </button>
              </div>
            ) : conversations.map(conv => (
              <button key={conv.id} onClick={() => setActiveConvId(Number(conv.id))}
                className={`w-full text-left p-4 border-b border-border/60 hover:bg-ivory transition-colors ${Number(conv.id) === activeConvId ? 'bg-mint/30' : ''}`}>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white text-xs font-bold">
                    {conv.counsellorName.split(' ').map(n => n[0]).join('').substring(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-main-text truncate">{conv.counsellorName}</p>
                    <StatusBadge status={conv.status} size="sm" />
                  </div>
                  {conv.unreadCount > 0 && (
                    <span className="w-4 h-4 bg-primary rounded-full text-white text-[9px] flex items-center justify-center font-bold">
                      {conv.unreadCount}
                    </span>
                  )}
                </div>
                {conv.lastMessage && (
                  <p className="text-xs text-secondary-text truncate pl-10">{conv.lastMessage}</p>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Chat area */}
        <div className="flex-1 card overflow-hidden flex flex-col">
          {!activeConv ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <MessageSquare size={40} className="text-secondary-text mx-auto mb-3" />
                <p className="font-semibold text-main-text">Select a conversation</p>
                <p className="text-sm text-secondary-text mt-1">Or start a new chat with a counsellor</p>
              </div>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="px-5 py-4 border-b border-border flex items-center gap-3">
                <div className="w-9 h-9 bg-primary rounded-full flex items-center justify-center text-white text-xs font-bold">
                  {activeConv.counsellorName.split(' ').map(n => n[0]).join('').substring(0, 2)}
                </div>
                <div>
                  <p className="text-sm font-semibold text-main-text">{activeConv.counsellorName}</p>
                  <div className="flex items-center gap-1.5">
                    <Circle size={8} className={activeConv.status === 'active' ? 'text-success fill-success' : 'text-secondary-text fill-secondary-text'} />
                    <span className="text-xs text-secondary-text capitalize">{activeConv.status}</span>
                    <span className="ml-2 flex items-center gap-1 text-xs text-secondary-text">
                      {wsStatusIcon}
                      {socketStatus === 'open'
                        ? 'Live'
                        : socketStatus === 'connecting'
                        ? 'Connecting…'
                        : socketStatus === 'error'
                        ? 'Connection error'
                        : 'Disconnected'}
                    </span>
                  </div>
                </div>
                <div className="ml-auto">
                  <StatusBadge status={activeConv.status} />
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-4">
                {messages.map(msg => {
                  const isMe = msg.senderRole === 'student';
                  return (
                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] flex flex-col gap-1 ${isMe ? 'items-end' : 'items-start'}`}>
                        {!isMe && <span className="text-xs text-secondary-text px-1">{msg.senderName}</span>}
                        <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                          isMe ? 'bg-primary text-white rounded-br-sm' : 'bg-ivory border border-border text-main-text rounded-bl-sm'
                        }`}>
                          {msg.content}
                        </div>
                        <span className="text-[10px] text-secondary-text px-1">
                          {format(new Date(msg.timestamp), 'h:mm a')}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <div className="p-4 border-t border-border">
                {activeConv.status !== 'closed' ? (
                  <div className="flex items-center gap-3">
                    <input type="text" value={input}
                      onChange={e => setInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && !e.shiftKey && !sending && sendMessage()}
                      placeholder="Type your message…" className="form-input flex-1" />
                    <button onClick={sendMessage} disabled={!input.trim() || sending}
                      className="btn-primary p-2.5 disabled:opacity-50">
                      <Send size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="text-center py-2">
                    <p className="text-xs text-secondary-text">
                      This session is closed.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* New conversation modal */}
      <Modal isOpen={newConvModal} onClose={() => setNewConvModal(false)} title="Start New Chat Session" size="lg">
        <div className="p-6">
          <p className="text-sm text-secondary-text mb-4">Select a counsellor to start a chat session:</p>
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {counsellors.map(c => (
              <div key={c.id} className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-primary/30 hover:bg-mint/20 transition-all">
                <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  {c.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-main-text">{c.name}</p>
                  <p className="text-xs text-secondary-text">{c.title}</p>
                  <StatusBadge status={c.availabilityStatus} size="sm" />
                </div>
                <button onClick={() => startNewConversation(c.id)} className="btn-primary btn-sm flex-shrink-0">
                  Chat
                </button>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
};
