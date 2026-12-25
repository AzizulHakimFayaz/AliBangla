'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loader2, Send, ShieldCheck } from 'lucide-react';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';

interface LiveConversation {
  id: string;
  buyerName: string;
  sellerName: string;
  sellerCity: string;
  productTitle: string;
  lastMessageAt: string;
}

interface LiveMessage {
  id: string;
  seq: number;
  senderId: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

function MessagesInboxInner() {
  const { user } = useMarketplace();
  const searchParams = useSearchParams();
  const initialConv = searchParams.get('conv');

  const [conversations, setConversations] = useState<LiveConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(initialConv);
  const [messages, setMessages] = useState<LiveMessage[]>([]);
  const [partnerLastReadSeq, setPartnerLastReadSeq] = useState(0);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const lastSeqRef = useRef(0);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/bff/conversations', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          const list: LiveConversation[] = Array.isArray(data.conversations)
            ? data.conversations
            : [];
          setConversations(list);
          if (!initialConv && list.length > 0) setActiveId(list[0].id);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [initialConv]);

  const pollMessages = useCallback(async (convId: string, reset = false) => {
    const afterSeq = reset ? 0 : lastSeqRef.current;
    const res = await fetch(`/api/bff/conversations/${convId}/messages?afterSeq=${afterSeq}`, {
      cache: 'no-store',
    });
    if (!res.ok) return;
    const data = await res.json();
    const incoming: LiveMessage[] = Array.isArray(data.messages) ? data.messages : [];
    setPartnerLastReadSeq(Number(data.partnerLastReadSeq ?? 0));

    if (reset) {
      setMessages(incoming);
      lastSeqRef.current = incoming.length > 0 ? incoming[incoming.length - 1].seq : 0;
    } else if (incoming.length > 0) {
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        return [...prev, ...incoming.filter((m) => !seen.has(m.id))];
      });
      lastSeqRef.current = incoming[incoming.length - 1].seq;
    }

    if (incoming.some((m) => m.senderId !== user?.id && !m.readAt)) {
      void fetch(`/api/bff/conversations/${convId}/read`, { method: 'POST' });
    }
  }, [user?.id]);

  useEffect(() => {
    if (!activeId) return;
    lastSeqRef.current = 0;
    void pollMessages(activeId, true);

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void pollMessages(activeId, false);
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [activeId, pollMessages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !draft.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch(`/api/bff/conversations/${activeId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: draft.trim() }),
      });
      if (res.ok) {
        setDraft('');
        await pollMessages(activeId, false);
      }
    } finally {
      setSending(false);
    }
  };

  const active = conversations.find((c) => c.id === activeId) ?? null;

  return (
    <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8">
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Supplier Inbox</h1>
        <p className="text-xs sm:text-sm text-[var(--text-muted)]">
          Live MariaDB B2B messaging · Gap-free polling with read receipts.
        </p>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-10 text-center">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-[var(--brand-primary)]" />
        </div>
      ) : conversations.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-10 text-center text-sm text-[var(--text-muted)]">
          No conversations yet. Open any product and click <strong>Message Supplier</strong> to
          start chatting directly with a factory.
        </div>
      ) : (
        <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-white md:grid-cols-12 min-h-[520px]">
          <aside className="border-b border-[var(--border-soft)] md:col-span-4 md:border-b-0 md:border-r">
            <div className="divide-y divide-[var(--border-soft)]">
              {conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveId(c.id)}
                  className={`w-full p-4 text-left transition-colors ${
                    c.id === active?.id
                      ? 'bg-[var(--bg-sage-tint)]/70'
                      : 'hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-bold text-[var(--text-primary)]">
                      {c.sellerName}
                    </span>
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                    {c.productTitle}
                  </p>
                </button>
              ))}
            </div>
          </aside>

          <div className="flex flex-col md:col-span-8">
            {active ? (
              <>
                <div className="border-b border-[var(--border-soft)] px-5 py-3.5">
                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    {active.sellerName}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {active.sellerCity}, Bangladesh · {active.productTitle}
                  </p>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto bg-[var(--bg-surface)] p-5">
                  {messages.length === 0 ? (
                    <p className="text-center text-xs text-[var(--text-muted)] py-8">
                      No messages yet. Ask about MOQ, sample shipping, or FOB lead time below.
                    </p>
                  ) : (
                    messages.map((m) => {
                      const mine = m.senderId === user?.id;
                      return (
                        <div
                          key={m.id}
                          className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm ${
                              mine
                                ? 'text-white'
                                : 'border border-[var(--border-soft)] bg-white text-[var(--text-primary)]'
                            }`}
                            style={
                              mine ? { backgroundColor: 'var(--brand-primary)' } : undefined
                            }
                          >
                            <p>{m.body}</p>
                            <p
                              className={`mt-1 text-[10px] ${
                                mine ? 'text-emerald-100' : 'text-[var(--text-muted)]'
                              }`}
                            >
                              {new Date(m.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                              {mine && m.seq <= partnerLastReadSeq ? ' · Read' : ''}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <form
                  onSubmit={handleSend}
                  className="flex items-center gap-2 border-t border-[var(--border-soft)] p-3.5 bg-white"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Write a message about MOQ, samples, or lead time..."
                    className="flex-1 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    aria-label="Send message"
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  >
                    <Send className="h-4 w-4" />
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </form>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

export default function BuyerMessagesPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-[var(--text-muted)]">Loading inbox...</div>}>
      <MessagesInboxInner />
    </Suspense>
  );
}
