import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, MessageSquare, Circle, Plus, Wifi, WifiOff, ArrowLeft } from 'lucide-react';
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
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [socketStatus, setSocketStatus] = useState<SocketStatus>('closed');
  const [newConvModal, setNewConvModal] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: conversations = [], isLoading, error, refetch } =
    useApi<ChatConversation[]>(() => chatService.listConversations(), [user?.id]);

  const { data: counsellors = [] } =
    useApi<Counsellor[]>(() => counsellorService.listAll(), [], { enabled: newConvModal });

  const activeConv = conversations.find(c => Number(c.id) === activeConvId) ?? null;

  useEffect(() => {
    if (!activeConvId) return;
    setMessages([]);
    chatService.getMessages(activeConvId)
      .then(msgs => setMessages(msgs))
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
        toast.error('Send failed', 'Could not send your message. Please try again.');
        setInput(content);
      }
    } else {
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

  if (isLoading) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Chat Counselling</h1></div>
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Chat Counselling</h1></div>
        <ApiErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const wsStatusIcon = socketStatus === 'open'
    ? <Wifi size={12} className="text-success" />
    : <WifiOff size={12} className="text-secondary-text" />;

  return (
    <div className="space-y-5">
      <div className="page-header mb-0 flex items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Chat Counselling</h1>
          <p className="page-subtitle">Private, text-based sessions with campus counsellors</p>
        </div>
        <button className="btn-marigold btn-sm rounded-full" onClick={() => setNewConvModal(true)}>
          <Plus size={15} /> New Chat
        </button>
      </div>

      <div className="flex gap-5 h-[calc(100vh-230px)] min-h-[500px]">
        {/* Conversation list */}
        <div className={`${activeConv ? 'hidden md:flex' : 'flex'} w-full md:w-80 flex-shrink-0 card bg-white overflow-hidden flex-col`}>
          <div className="p-4 border-b border-ice-silver bg-lavender-light/50">
            <p className="text-sm font-ui font-bold text-aubergine">Conversations</p>
          </div>
          <div className="flex-1 overflow-y-auto scrollbar-thin">
            {conversations.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-sm text-secondary-text mb-4">No conversations yet</p>
                <button onClick={() => setNewConvModal(true)} className="btn-primary btn-sm w-full rounded-xl">
                  <Plus size={14} /> Start a Chat
                </button>
              </div>
            ) : (
              conversations.map(conv => {
                const isSelected = Number(conv.id) === activeConvId;
                return (
                  <button
                    key={conv.id}
                    onClick={() => setActiveConvId(Number(conv.id))}
                    className={`w-full text-left p-4 border-b border-ice-silver/60 transition-colors ${
                      isSelected ? 'bg-lavender/70' : 'hover:bg-lavender-light/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-1.5">
                      <div className="w-9 h-9 bg-aubergine rounded-xl flex items-center justify-center text-marigold text-xs font-ui font-bold flex-shrink-0">
                        {conv.counsellorName.split(' ').map(n => n[0]).join('').substring(0, 2)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-ui font-bold text-aubergine truncate">{conv.counsellorName}</p>
                        <StatusBadge status={conv.status} size="sm" />
                      </div>
                      {conv.unreadCount > 0 && (
                        <span className="w-5 h-5 bg-marigold rounded-full text-aubergine-950 text-[10px] flex items-center justify-center font-ui font-bold">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                    {conv.lastMessage && (
                      <p className="text-xs text-secondary-text truncate pl-12">{conv.lastMessage}</p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Chat area */}
        <div className={`${activeConv ? 'flex' : 'hidden md:flex'} flex-1 card bg-white overflow-hidden flex-col`}>
          {!activeConv ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="text-center">
                <div className="w-14 h-14 rounded-2xl bg-lavender text-aubergine flex items-center justify-center mx-auto mb-3">
                  <MessageSquare size={26} />
                </div>
                <p className="font-heading text-lg font-bold text-aubergine">Select a conversation</p>
                <p className="text-sm text-secondary-text mt-1">Or start a new private chat with a counsellor</p>
              </div>
            </div>
          ) : (
            <>
              <div className="px-5 py-4 border-b border-ice-silver bg-lavender-light/35 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveConvId(null)}
                  className="md:hidden p-1.5 rounded-lg text-aubergine hover:bg-lavender"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft size={18} />
                </button>
                <div className="w-9 h-9 bg-aubergine rounded-xl flex items-center justify-center text-marigold text-xs font-ui font-bold">
                  {activeConv.counsellorName.split(' ').map(n => n[0]).join('').substring(0, 2)}
                </div>
                <div>
                  <p className="text-sm font-ui font-bold text-aubergine">{activeConv.counsellorName}</p>
                  <div className="flex items-center gap-1.5">
                    <Circle
                      size={8}
                      className={activeConv.status === 'active' ? 'text-success fill-success' : 'text-secondary-text fill-secondary-text'}
                    />
                    <span className="text-xs font-ui text-secondary-text capitalize">{activeConv.status}</span>
                    <span className="ml-2 flex items-center gap-1 text-xs font-ui text-secondary-text">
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

              <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-4 bg-ivory/40">
                {messages.map(msg => {
                  const isMe = msg.senderRole === 'student';
                  return (
                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[78%] flex flex-col gap-1 ${isMe ? 'items-end' : 'items-start'}`}>
                        {!isMe && <span className="text-[11px] font-ui text-secondary-text px-1">{msg.senderName}</span>}
                        <div
                          className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                            isMe
                              ? 'bg-aubergine text-white rounded-br-sm'
                              : 'bg-white border border-ice-silver text-main-text rounded-bl-sm'
                          }`}
                        >
                          {msg.content}
                        </div>
                        <span className="text-[10px] font-ui text-secondary-text px-1">
                          {format(new Date(msg.timestamp), 'h:mm a')}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <div className="p-4 border-t border-ice-silver bg-white">
                {activeConv.status !== 'closed' ? (
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && !e.shiftKey && !sending && sendMessage()}
                      placeholder="Type your message…"
                      className="form-input flex-1"
                    />
                    <button
                      onClick={sendMessage}
                      disabled={!input.trim() || sending}
                      className="btn-marigold p-3 rounded-xl disabled:opacity-50"
                      aria-label="Send message"
                    >
                      <Send size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="text-center py-2">
                    <p className="text-xs text-secondary-text">This session is closed.</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* New Conversation Modal */}
      <Modal isOpen={newConvModal} onClose={() => setNewConvModal(false)} title="Start New Chat Session" size="lg">
        <div className="p-6">
          <p className="text-sm text-secondary-text mb-4">Select a counsellor to start a private chat session:</p>
          <div className="space-y-3 max-h-80 overflow-y-auto scrollbar-thin">
            {counsellors.map(c => (
              <div
                key={c.id}
                className="flex items-center gap-3 p-3.5 rounded-xl border border-ice-silver hover:border-aubergine/30 hover:bg-lavender-light/50 transition-all"
              >
                <div className="w-10 h-10 bg-aubergine rounded-xl flex items-center justify-center text-marigold text-xs font-ui font-bold flex-shrink-0">
                  {c.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-ui font-bold text-aubergine">{c.name}</p>
                  <p className="text-xs text-secondary-text">{c.title}</p>
                  <StatusBadge status={c.availabilityStatus} size="sm" className="mt-1" />
                </div>
                <button onClick={() => startNewConversation(c.id)} className="btn-primary btn-sm rounded-xl flex-shrink-0">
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
