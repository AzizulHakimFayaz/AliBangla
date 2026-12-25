'use client';

import { useState } from 'react';
import { CheckCircle2, FileUp, ShieldCheck, Video } from 'lucide-react';
import { SupplierContactBox } from '@/components/sellers/SupplierContactBox';

export default function SellerOnboardingPage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [businessName, setBusinessName] = useState('');
  const [supplierType, setSupplierType] = useState('direct_factory');
  const [city, setCity] = useState('Dhaka');
  const [monthlyCapacity, setMonthlyCapacity] = useState('');
  const [phone, setPhone] = useState('+880 1711-284910');
  const [whatsapp, setWhatsapp] = useState('+880 1711-284910');
  const [showContactPublicly, setShowContactPublicly] = useState(true);
  const [submitted, setSubmitted] = useState(false);

  const verificationCode = 'AB-7K4Q2M';

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-10 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          3-Tier Factory Verification Wizard
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Complete all three steps to unlock the emerald Level 3 Video Verified badge for US buyers.
        </p>
      </div>

      {/* Step Indicator */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { n: 1 as const, label: '1. Business Info' },
          { n: 2 as const, label: '2. NID & Licenses' },
          { n: 3 as const, label: '3. 60s Video' },
        ].map((s) => (
          <button
            key={s.n}
            type="button"
            onClick={() => setStep(s.n)}
            className={`rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-semibold transition-colors ${
              step === s.n
                ? 'border-[var(--brand-primary)] bg-[var(--bg-sage-tint)] text-[var(--brand-primary)]'
                : 'border-[var(--border-soft)] bg-white text-[var(--text-secondary)]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {submitted ? (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-8 text-center space-y-3">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--brand-primary)]" />
          <h2 className="text-xl font-bold text-[var(--text-primary)]">
            Verification Submitted for Admin Review
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Our Bangladesh verification team will confirm your WhatsApp number, review your NID &
            Trade License, and audit your 60-second workshop video within 24 hours.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 sm:p-8 space-y-5">
          {step === 1 && (
            <>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Step 1: Factory Profile & Contact (Level 1 Foundation)
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Business / Factory Name *</label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g., Bengal Hide & Craft Workshop"
                    className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">City / Manufacturing Hub *</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-sm"
                  >
                    <option value="Dhaka">Dhaka</option>
                    <option value="Chattogram">Chattogram</option>
                    <option value="Narayanganj">Narayanganj</option>
                    <option value="Gazipur">Gazipur</option>
                    <option value="Savar">Savar</option>
                    <option value="Sylhet">Sylhet</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Supplier Classification (Business Type) *
                  </label>
                  <select
                    value={supplierType}
                    onChange={(e) => setSupplierType(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-sm"
                  >
                    <option value="direct_factory">Direct Factory / Manufacturer (Owns Machinery)</option>
                    <option value="artisan_workshop">Artisan Workshop / Craft Cooperative</option>
                    <option value="buying_house">Buying House / Licensed Sourcing Agent</option>
                    <option value="wholesale_exporter">Wholesale Trader / Ready-Stock Exporter</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Monthly Production / Export Capacity
                  </label>
                  <input
                    type="text"
                    value={monthlyCapacity}
                    onChange={(e) => setMonthlyCapacity(e.target.value)}
                    placeholder="e.g., 10,000 pcs / month"
                    className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Bangladeshi Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+880 17XX-XXXXXX"
                    className="tabular-nums w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    WhatsApp Business Number *
                  </label>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+880 17XX-XXXXXX"
                    className="tabular-nums w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showContactPublicly}
                  onChange={(e) => setShowContactPublicly(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--brand-primary)]"
                />
                Show my Phone &amp; WhatsApp button publicly so US buyers can contact me directly
              </label>

              {showContactPublicly && (phone || whatsapp) && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                    Live Buyer Preview:
                  </p>
                  <SupplierContactBox
                    businessName={businessName || 'Your Factory Name'}
                    phoneNumber={phone || null}
                    whatsappNumber={whatsapp || null}
                  />
                </div>
              )}
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                Save & Continue to Documents →
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Step 2: Private Identity & Business Documents (Level 1 & Level 2)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Stored in encrypted private storage—never publicly visible. PDF, JPG, or PNG (max 10 MB).
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--border-subtle)] p-6 text-center hover:border-[var(--brand-primary)]">
                  <FileUp className="h-6 w-6 text-[var(--brand-primary)]" />
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    National ID (NID) — Required for Level 1
                  </span>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" className="text-xs max-w-full" />
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--border-subtle)] p-6 text-center hover:border-[var(--brand-primary)]">
                  <FileUp className="h-6 w-6 text-[var(--brand-primary)]" />
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    Trade License / BIN / ERC — Required for Level 2
                  </span>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" className="text-xs max-w-full" />
                </label>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-xl border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-semibold"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  Continue to 60s Video →
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Step 3: Raw 60-Second Factory Walkthrough Video (Level 3)
              </h2>

              <div
                className="rounded-xl border border-[#CFE0D6] p-4 space-y-2"
                style={{ backgroundColor: 'var(--bg-sage-tint)' }}
              >
                <p className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[var(--brand-primary)]" />
                  Anti-Fraud On-Camera Verification Code:
                  <span className="tabular-nums rounded bg-white px-2 py-0.5 font-mono text-sm text-[var(--brand-primary)]">
                    {verificationCode}
                  </span>
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Write your business name and code <strong>{verificationCode}</strong> on paper.
                  Hold it up for the first 5 seconds, then pan continuously across your workshop,
                  machines, and sample room. Record at <strong>720p / 30fps</strong> (MP4/MOV, max
                  90 MB).
                </p>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--border-subtle)] p-8 text-center hover:border-[var(--brand-primary)]">
                <Video className="h-7 w-7 text-[var(--brand-primary)]" />
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  Upload 60-Second Walkthrough Video (MP4 / MOV, max 90 MB)
                </span>
                <input type="file" accept="video/mp4,video/quicktime" className="text-xs max-w-full" />
              </label>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-xl border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-semibold"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setSubmitted(true)}
                  className="rounded-xl px-6 py-2.5 text-sm font-semibold text-white"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  Submit for Verification Review
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
