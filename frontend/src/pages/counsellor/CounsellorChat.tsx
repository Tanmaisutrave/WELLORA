import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, MessageSquare, Circle, CheckCircle, Wifi, WifiOff } from 'lucide-react';
import { format } from 'date-fns';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { useAuthStore } from '../../store/authStore';
import { useApi } from '../../hooks/useApi';
import { useChatSocket } from '../../hooks/useChatSocket';
import { chatService } from '../../services/chatService';
import { toast } from '../../store/toastStore';
import type { ChatConversation, ChatMessage } from '../../types';

type SocketStatus = 'connecting' | 'open' | 'closed' | 'error';

export const CounsellorChat: React.FC = () => {
  const { user } = useAuthStore();
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [messages, setMessages]         = useState<ChatMessage[]>([]);
  const [input, setInput]               = useState('');
  const [sending, setSending]           = useState(false);
  const [socketStatus, setSocketStatus] = useState<SocketStatus>('closed');
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: conversations = [], isLoading, error, refetch } =
    useApi<ChatConversation[]>(() => chatService.listConversations(), [user?.id]);

  const activeConv = conversations.find(c => Number(c.id) === activeConvId) ?? null;

  useEffect(() => {
    if (!activeConvId) return;
    setMessages([]);
    chatService.getMessages(activeConvId)
      .then(setMessages)
      .catch(() => toast.error('Could not load messages', 'Please try selecting the conversation again.'));
  }, [activeConvId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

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

    const sentViaWs = wsSend(content);
    if (!sentViaWs) {
      try {
        const msg = await chatService.sendMessage(activeConvId, content);
        setMessages(prev => [...prev, msg]);
        refetch();
      } catch {
        toast.error('Send failed', 'Could not send your message.');
        setInput(content);
      }
    } else {
      const optimistic: ChatMessage = {
        id: `opt-${Date.now()}`,
        conversationId: String(activeConvId),
        senderId: user.id,
        senderName: user.name,
        senderRole: 'counsellor',
        content,
        timestamp: new Date().toISOString(),
        isRead: false,
      };
      setMessages(prev => [...prev, optimistic]);
      refetch();
    }
    setSending(false);
  };

  const closeSession = async () => {
    if (!activeConvId) return;
    try {
      await chatService.closeConversation(activeConvId);
      toast.success('Session closed', 'The session has been marked as closed.');
      refetch();
    } catch {
      toast.error('Failed', 'Could not close the session.');
    }
  };

  if (isLoading) return (
    <div>
      <div className="page-header"><h1 className="page-title">Chat Workspace</h1></div>
      <LoadingSkeleton rows={5} />
    </div>
  );
  if (error) return (
    <div>
      <div className="page-header"><h1 className="page-title">Chat Workspace</h1></div>
      <ApiErrorState error={error} onRetry={refetch} />
    </div>
  );

  const wsIcon = socketStatus === 'open'
    ? <Wifi size={12} className="text-success" />
    : <WifiOff size={12} className="text-secondary-text" />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Chat Workspace</h1>
        <p className="page-subtitle">Manage chat-based counselling sessions with students</p>
      </div>

      <div className="flex gap-4 h-[calc(100vh-220px)] min-h-[500px]">
        {/* Conversation list */}
        <div className="w-72 flex-shrink-0 card overflow-hidden flex flex-col">
          <div className="p-4 border-b border-border">
            <p className="text-sm font-heading font-semibold text-main-text">Student Conversations</p>
          </div>
          <div className="flex-1 overflow-y-auto scrollbar-thin">
            {conversations.length === 0 ? (
              <div className="p-4 text-center text-sm text-secondary-text">No conversations yet</div>
            ) : conversations.map(conv => (
              <button key={conv.id} onClick={() => setActiveConvId(Number(conv.id))}
                className={`w-full text-left p-4 border-b border-border/60 hover:bg-ivory transition-colors ${Number(conv.id) === activeConvId ? 'bg-mint/30' : ''}`}>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-8 h-8 bg-teal/20 rounded-full flex items-center justify-center text-teal text-xs font-bold">
                    {conv.studentName.split(' ').map(n => n[0]).join('').substring(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-main-text truncate">{conv.studentName}</p>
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
              </div>
            </div>
          ) : (
            <>
              <div className="px-5 py-4 border-b border-border flex items-center gap-3">
                <div className="w-9 h-9 bg-teal/20 rounded-full flex items-center justify-center text-teal text-xs font-bold">
                  {activeConv.studentName.split(' ').map(n => n[0]).join('').substring(0, 2)}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-main-text">{activeConv.studentName}</p>
                  <div className="flex items-center gap-1.5">
                    <Circle size={8} className={activeConv.status === 'active' ? 'text-success fill-success' : 'text-secondary-text fill-secondary-text'} />
                    <span className="text-xs text-secondary-text capitalize">{activeConv.status}</span>
                    <span className="ml-2 flex items-center gap-1 text-xs text-secondary-text">
                      {wsIcon}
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
                {activeConv.status !== 'closed' && (
                  <button onClick={closeSession} className="btn-secondary btn-sm">
                    <CheckCircle size={14} />Close Session
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-4">
                {messages.map(msg => {
                  const isMe = msg.senderRole === 'counsellor';
                  return (
                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] flex flex-col gap-1 ${isMe ? 'items-end' : 'items-start'}`}>
                        {!isMe && <span className="text-xs text-secondary-text px-1">{msg.senderName}</span>}
                        <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${isMe ? 'bg-primary text-white rounded-br-sm' : 'bg-ivory border border-border text-main-text rounded-bl-sm'}`}>
                          {msg.content}
                        </div>
                        <span className="text-[10px] text-secondary-text px-1">{format(new Date(msg.timestamp), 'h:mm a')}</span>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <div className="p-4 border-t border-border">
                {activeConv.status !== 'closed' ? (
                  <div className="flex items-center gap-3">
                    <input type="text" value={input}
                      onChange={e => setInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && !sending && sendMessage()}
                      placeholder="Type your response…" className="form-input flex-1" />
                    <button onClick={sendMessage} disabled={!input.trim() || sending}
                      className="btn-primary p-2.5 disabled:opacity-50">
                      <Send size={16} />
                    </button>
                  </div>
                ) : (
                  <p className="text-center text-xs text-secondary-text">Session closed</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
