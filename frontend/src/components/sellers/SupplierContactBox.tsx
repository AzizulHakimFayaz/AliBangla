'use client';

import { useState } from 'react';
import { Check, Copy, MessageCircle, Phone } from 'lucide-react';

interface SupplierContactBoxProps {
  businessName: string;
  phoneNumber?: string | null;
  whatsappNumber?: string | null;
  contextLabel?: string;
  compact?: boolean;
}

function toWaDigits(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}

export function SupplierContactBox({
  businessName,
  phoneNumber,
  whatsappNumber,
  contextLabel,
  compact = false,
}: SupplierContactBoxProps) {
  const [copied, setCopied] = useState(false);

  if (!phoneNumber && !whatsappNumber) return null;

  const waHref = whatsappNumber
    ? `https://wa.me/${toWaDigits(whatsappNumber)}?text=${encodeURIComponent(
        contextLabel
          ? `Hi ${businessName}, I saw "${contextLabel}" on AliBangla and would like wholesale pricing & sample details.`
          : `Hi ${businessName}, I found your verified supplier profile on AliBangla and would like to inquire about wholesale sourcing.`
      )}`
    : null;

  const copyPhone = async () => {
    if (!phoneNumber) return;
    try {
      await navigator.clipboard.writeText(phoneNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (compact) {
    return (
      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--border-soft)] pt-2.5 text-[11px] sm:flex sm:flex-wrap sm:items-center">
        {phoneNumber && (
          <a
            href={`tel:${phoneNumber.replace(/\s+/g, '')}`}
            className="inline-flex items-center justify-center gap-1.5 truncate rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-medium text-[var(--text-primary)] hover:border-[var(--brand-primary)] transition-colors"
          >
            <Phone className="h-3 w-3 text-[var(--brand-primary)] shrink-0" />
            <span className="truncate tabular-nums">{phoneNumber}</span>
          </a>
        )}
        {waHref && (
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#E8F8EE] px-2.5 py-1.5 font-semibold text-[#047857] hover:bg-[#D5F2E0] transition-colors"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
            WhatsApp
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
          Direct Factory Contact
        </p>
        <span className="text-[11px] font-medium text-[var(--brand-accent-emerald)]">
          Verified BD Line
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {phoneNumber && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-soft)] bg-white px-3 py-2.5">
            <a
              href={`tel:${phoneNumber.replace(/\s+/g, '')}`}
              className="flex items-center gap-2 min-w-0 hover:text-[var(--brand-primary)]"
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                style={{ backgroundColor: 'var(--bg-sage-tint)', color: 'var(--brand-primary)' }}
              >
                <Phone className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <span className="block text-[10px] font-medium text-[var(--text-muted)]">
                  Phone Number
                </span>
                <span className="block truncate tabular-nums text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                  {phoneNumber}
                </span>
              </div>
            </a>
            <button
              type="button"
              onClick={copyPhone}
              aria-label="Copy phone number"
              className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] shrink-0"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
        )}

        {waHref && whatsappNumber && (
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-2 rounded-lg border border-[#BCE5C9] bg-[#EEFBF2] px-3 py-2.5 transition-colors hover:bg-[#DFF6E6]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#16A34A] text-white">
                <MessageCircle className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold text-[#15803D]">
                  WhatsApp Business
                </span>
                <span className="block truncate tabular-nums text-xs sm:text-sm font-bold text-[#14532D]">
                  {whatsappNumber}
                </span>
              </div>
            </div>
            <span className="shrink-0 rounded-md bg-[#16A34A] px-2.5 py-1 text-[11px] font-semibold text-white">
              Chat
            </span>
          </a>
        )}
      </div>
    </div>
  );
}
