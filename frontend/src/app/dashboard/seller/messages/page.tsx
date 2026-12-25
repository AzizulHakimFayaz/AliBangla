'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { SellerShell } from '@/components/dashboard/SellerShell';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';

interface ConversationRow {
  id: string;
  buyerName: string;
  buyerCompany: string | null;
  productTitle: string | null;
  lastMessageAt: string;
  unreadCount: number;
}

interface MessageRow {
  id: string;
  seq: number;
  senderId: string;
  body: string;
  createdAt: string;
}

export default function SellerMessagesPage() {
  const { user } = useMarketplace();
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const lastSeqRef = useRef(0);

  const loadConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/bff/conversations', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const list: ConversationRow[] = Array.isArray(data.conversations) ? data.conversations : [];
      setConversations(list);
      if (list.length > 0 && !activeId) {
        setActiveId(list[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [activeId]);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!activeId) return;
    let cancelled = false;
    lastSeqRef.current = 0;

    const loadInitial = async () => {
      const res = await fetch(`/api/bff/conversations/${activeId}/messages`, { cache: 'no-store' });
      if (!res.ok || cancelled) return;
      const data = await res.json();
      const rows: MessageRow[] = Array.isArray(data.messages) ? data.messages : [];
      setMessages(rows);
      if (rows.length > 0) lastSeqRef.current = rows[rows.length - 1].seq;
      void fetch(`/api/bff/conversations/${activeId}/read`, { method: 'POST' });
    };

    void loadInitial();

    const interval = setInterval(async () => {
      if (document.visibilityState !== 'visible') return;
      const res = await fetch(
        `/api/bff/conversations/${activeId}/messages?afterSeq=${lastSeqRef.current}`,
        { cache: 'no-store' }
      );
      if (!res.ok || cancelled) return;
      const data = await res.json();
      const incoming: MessageRow[] = Array.isArray(data.messages) ? data.messages : [];
      if (incoming.length > 0) {
        lastSeqRef.current = incoming[incoming.length - 1].seq;
        setMessages((prev) => {
          const seen = new Set(prev.map((m) => m.id));
          return [...prev, ...incoming.filter((m) => !seen.has(m.id))];
        });
        void fetch(`/api/bff/conversations/${activeId}/read`, { method: 'POST' });
      }
    }, 4000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [activeId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`/api/bff/conversations/${activeId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: draft.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.message) {
          lastSeqRef.current = Math.max(lastSeqRef.current, data.message.seq);
          setMessages((prev) => [...prev, data.message]);
        }
        setDraft('');
      }
    } finally {
      setSending(false);
    }
  };

  const activeConv = conversations.find((c) => c.id === activeId);

  return (
    <SellerShell title="Buyer Inbox" breadcrumbs={['Messages']}>
      <div className="grid min-h-[540px] grid-cols-1 overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)] md:grid-cols-12">
        {/* Conversation List */}
        <aside className="border-b border-slate-100 md:col-span-4 md:border-b-0 md:border-r">
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
              Buyer Conversations ({conversations.length})
            </p>
          </div>
          {loading ? (
            <p className="p-4 text-xs text-slate-400">Loading inbox...</p>
          ) : conversations.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              <MessageSquare className="mx-auto mb-2 h-7 w-7 text-slate-300" />
              No buyer messages yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveId(c.id)}
                  className={`w-full px-4 py-3 text-left transition-colors ${
                    activeId === c.id ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {c.buyerName || 'US Buyer'}
                    </p>
                    {c.unreadCount > 0 && (
                      <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        {c.unreadCount}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                    {c.buyerCompany || c.productTitle || 'Wholesale Inquiry'}
                  </p>
                </button>
              ))}
            </div>
          )}
        </aside>

        {/* Active Thread */}
        <section className="flex flex-col md:col-span-8">
          {activeConv ? (
            <>
              <div className="border-b border-slate-100 px-5 py-3.5">
                <p className="text-sm font-bold text-slate-900">{activeConv.buyerName}</p>
                <p className="text-[11px] text-slate-500">
                  {activeConv.buyerCompany || activeConv.productTitle || 'Direct Inquiry'}
                </p>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {messages.length === 0 ? (
                  <p className="text-center text-xs text-slate-400">No messages in this thread yet.</p>
                ) : (
                  messages.map((m) => {
                    const isMine = m.senderId === user?.id;
                    return (
                      <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                            isMine
                              ? 'text-white'
                              : 'border border-slate-200 bg-slate-50 text-slate-800'
                          }`}
                          style={isMine ? { backgroundColor: 'var(--brand-primary)' } : undefined}
                        >
                          <p>{m.body}</p>
                          <p
                            className={`mt-1 text-[10px] ${
                              isMine ? 'text-emerald-100' : 'text-slate-400'
                            }`}
                          >
                            {new Date(m.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-slate-100 p-4"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a reply to the buyer..."
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-600 focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-8 text-xs text-slate-400">
              Select a buyer conversation on the left to view messages.
            </div>
          )}
        </section>
      </div>
    </SellerShell>
  );
}
