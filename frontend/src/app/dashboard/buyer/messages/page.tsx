'use client';

import { useState } from 'react';
import { Send, ShieldCheck } from 'lucide-react';

interface ThreadMessage {
  seq: number;
  sender: 'buyer' | 'seller';
  body: string;
  time: string;
}

const INITIAL_THREADS = [
  {
    id: 'conv-1',
    supplier: 'Bengal Hide & Craft Workshop',
    city: 'Dhaka',
    product: 'Full-Grain Leather Weekender Duffel',
    messages: [
      {
        seq: 1,
        sender: 'buyer' as const,
        body: 'Hi! Can you deboss our US brand crest on the front patch for a 150-unit FOB Dhaka order?',
        time: '10:14 AM',
      },
      {
        seq: 2,
        sender: 'seller' as const,
        body: 'Hello! Yes, blind debossing is included at $38.00 FOB Dhaka for 150 pcs. Air sample ships in 5 days for $68.',
        time: '10:42 AM',
      },
    ],
  },
  {
    id: 'conv-2',
    supplier: 'Dhamrai Studio Ceramics',
    city: 'Savar, Dhaka',
    product: 'Minimalist Matte Stoneware Mug Set',
    messages: [
      {
        seq: 1,
        sender: 'buyer' as const,
        body: 'Do you provide FDA lead-free lab test sheets for Amazon FBA compliance?',
        time: 'Yesterday',
      },
      {
        seq: 2,
        sender: 'seller' as const,
        body: 'Yes! All stoneware batches include SGS/FDA lead & cadmium compliance certificates.',
        time: 'Yesterday',
      },
    ],
  },
];

export default function BuyerMessagesPage() {
  const [threads, setThreads] = useState(INITIAL_THREADS);
  const [activeId, setActiveId] = useState(INITIAL_THREADS[0].id);
  const [draft, setDraft] = useState('');

  const active = threads.find((t) => t.id === activeId) ?? threads[0];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    const msg: ThreadMessage = {
      seq: active.messages.length + 1,
      sender: 'buyer',
      body: draft.trim(),
      time: 'Just now',
    };
    setThreads((prev) =>
      prev.map((t) => (t.id === active.id ? { ...t, messages: [...t.messages, msg] } : t))
    );
    setDraft('');
  };

  return (
    <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8">
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Supplier Inbox</h1>
        <p className="text-xs sm:text-sm text-[var(--text-muted)]">
          Direct B2B messaging with verified factories · Live polling with read receipts.
        </p>
      </div>

      <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-white md:grid-cols-12 min-h-[520px]">
        {/* Thread List */}
        <aside className="border-b border-[var(--border-soft)] md:col-span-4 md:border-b-0 md:border-r">
          <div className="divide-y divide-[var(--border-soft)]">
            {threads.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveId(t.id)}
                className={`w-full p-4 text-left transition-colors ${
                  t.id === active.id ? 'bg-[var(--bg-sage-tint)]/70' : 'hover:bg-[var(--bg-surface)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-bold text-[var(--text-primary)]">
                    {t.supplier}
                  </span>
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                </div>
                <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">{t.product}</p>
              </button>
            ))}
          </div>
        </aside>

        {/* Active Conversation */}
        <div className="flex flex-col md:col-span-8">
          <div className="border-b border-[var(--border-soft)] px-5 py-3.5">
            <p className="text-sm font-bold text-[var(--text-primary)]">{active.supplier}</p>
            <p className="text-xs text-[var(--text-muted)]">
              {active.city}, Bangladesh · {active.product}
            </p>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-[var(--bg-surface)] p-5">
            {active.messages.map((m) => (
              <div
                key={m.seq}
                className={`flex ${m.sender === 'buyer' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm ${
                    m.sender === 'buyer'
                      ? 'text-white'
                      : 'border border-[var(--border-soft)] bg-white text-[var(--text-primary)]'
                  }`}
                  style={
                    m.sender === 'buyer' ? { backgroundColor: 'var(--brand-primary)' } : undefined
                  }
                >
                  <p>{m.body}</p>
                  <p
                    className={`mt-1 text-[10px] ${
                      m.sender === 'buyer' ? 'text-emerald-100' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {m.time}
                  </p>
                </div>
              </div>
            ))}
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
              aria-label="Send message"
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
