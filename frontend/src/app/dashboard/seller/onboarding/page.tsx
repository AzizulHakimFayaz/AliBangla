'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, Loader2, ShieldCheck, Video } from 'lucide-react';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';
import { SupplierContactBox } from '@/components/sellers/SupplierContactBox';
import { uploadViaTicket } from '@/lib/upload';
import { SellerShell } from '@/components/dashboard/SellerShell';

interface SubmittedDoc {
  id: string;
  docType: string;
  status: string;
  reviewerNotes: string | null;
  createdAt: string;
}

export default function SellerOnboardingPage() {
  const { sellerProfile, refreshAuth } = useMarketplace();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [businessName, setBusinessName] = useState('');
  const [supplierType, setSupplierType] = useState('direct_factory');
  const [city, setCity] = useState('Dhaka');
  const [monthlyCapacity, setMonthlyCapacity] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [showContactPublicly, setShowContactPublicly] = useState(true);

  const [docs, setDocs] = useState<SubmittedDoc[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploadingType, setUploadingType] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (sellerProfile) {
      setBusinessName(sellerProfile.businessName || '');
      setSupplierType(sellerProfile.supplierType || 'direct_factory');
      setCity(sellerProfile.city || 'Dhaka');
      setMonthlyCapacity(sellerProfile.monthlyCapacity || '');
      setPhone(sellerProfile.phoneNumber || '');
      setWhatsapp(sellerProfile.whatsappNumber || '');
      setShowContactPublicly(Boolean(sellerProfile.showContactPublicly));
    }
  }, [sellerProfile]);

  const loadDocs = async () => {
    try {
      const res = await fetch('/api/bff/verifications/docs', { cache: 'no-store' });
      if (res.ok) {
        const d = await res.json();
        setDocs(Array.isArray(d.docs) ? d.docs : []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadDocs();
  }, []);

  const saveStep1 = async () => {
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const res = await fetch('/api/bff/sellers/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: businessName.trim(),
          supplierType,
          city,
          monthlyCapacity: monthlyCapacity.trim() || undefined,
          phoneNumber: phone.trim() || undefined,
          whatsappNumber: whatsapp.trim() || undefined,
          showContactPublicly,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not save factory profile.');
        return;
      }
      await refreshAuth();
      setNotice('Factory profile saved to MariaDB.');
      setStep(2);
    } catch {
      setError('Backend API unreachable.');
    } finally {
      setSaving(false);
    }
  };

  const handleDocUpload = async (
    file: File | undefined,
    docType: 'nid' | 'trade_license' | 'walkthrough_video'
  ) => {
    if (!file) return;
    setError(null);
    setNotice(null);
    setUploadingType(docType);
    try {
      const purpose = docType === 'walkthrough_video' ? 'walkthrough_video' : 'verification_doc';
      const uploaded = await uploadViaTicket(file, purpose);
      const res = await fetch('/api/bff/verifications/docs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ docType, fileId: uploaded.fileId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not register document');
      await loadDocs();
      setNotice(`Uploaded ${docType.replace('_', ' ')} for Admin review!`);
    } catch (err: any) {
      setError(err?.message || 'Upload failed');
    } finally {
      setUploadingType(null);
    }
  };

  const verificationCode = sellerProfile?.verificationCode || 'Save Step 1 to generate code';

  return (
    <SellerShell title="Factory Profile & Verification" breadcrumbs={['Onboarding & Docs']}>
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          3-Tier Factory Verification Wizard
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Complete all three steps to unlock verified supplier badges in MariaDB.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div
          className="flex items-start gap-2 rounded-xl border border-[#CFE0D6] p-3.5 text-xs text-[var(--text-primary)]"
          style={{ backgroundColor: 'var(--bg-sage-tint)' }}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand-primary)] mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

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

      <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 sm:p-8 space-y-5">
        {step === 1 && (
          <>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Step 1: Factory Profile &amp; Contact (Level 1 Foundation)
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Business / Factory Name *</label>
                <input
                  type="text"
                  required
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
                <label className="mb-1 block text-xs font-semibold">Bangladeshi Phone Number *</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+880 17XX-XXXXXX"
                  className="tabular-nums w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">WhatsApp Business Number *</label>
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
              disabled={saving || !businessName.trim()}
              onClick={saveStep1}
              className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              {saving ? 'Saving to MariaDB...' : 'Save & Continue to Documents →'}
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Step 2: Private Identity &amp; Business Documents (Level 1 &amp; Level 2)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Uploaded directly to private backend storage (`uploads/private`) via single-use
              tickets. PDF, JPG, PNG, or WebP (max 10 MB).
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--border-subtle)] p-6 text-center hover:border-[var(--brand-primary)]">
                {uploadingType === 'nid' ? (
                  <Loader2 className="h-6 w-6 animate-spin text-[var(--brand-primary)]" />
                ) : (
                  <FileUp className="h-6 w-6 text-[var(--brand-primary)]" />
                )}
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  National ID (NID) — Level 1
                </span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(e) => void handleDocUpload(e.target.files?.[0], 'nid')}
                  className="text-xs max-w-full"
                />
              </label>

              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--border-subtle)] p-6 text-center hover:border-[var(--brand-primary)]">
                {uploadingType === 'trade_license' ? (
                  <Loader2 className="h-6 w-6 animate-spin text-[var(--brand-primary)]" />
                ) : (
                  <FileUp className="h-6 w-6 text-[var(--brand-primary)]" />
                )}
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  Trade License / BIN / ERC — Level 2
                </span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(e) => void handleDocUpload(e.target.files?.[0], 'trade_license')}
                  className="text-xs max-w-full"
                />
              </label>
            </div>

            {docs.length > 0 && (
              <div className="rounded-xl bg-[var(--bg-surface)] p-4 space-y-2">
                <p className="text-xs font-bold text-[var(--text-primary)]">Submitted Documents</p>
                {docs.map((d) => (
                  <div key={d.id} className="flex items-center justify-between text-xs">
                    <span className="font-medium uppercase">{d.docType.replace('_', ' ')}</span>
                    <span className="font-semibold uppercase text-[var(--brand-primary)]">
                      {d.status}
                    </span>
                  </div>
                ))}
              </div>
            )}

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
                Your Unique Anti-Fraud Verification Code:
                <span className="tabular-nums rounded bg-white px-2 py-0.5 font-mono text-sm text-[var(--brand-primary)]">
                  {verificationCode}
                </span>
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Write your business name and code <strong>{verificationCode}</strong> on paper. Hold
                it up for the first 5 seconds, then pan continuously across your workshop. Record at{' '}
                <strong>720p / 30fps</strong> (MP4/MOV, max 90 MB).
              </p>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--border-subtle)] p-8 text-center hover:border-[var(--brand-primary)]">
              {uploadingType === 'walkthrough_video' ? (
                <Loader2 className="h-7 w-7 animate-spin text-[var(--brand-primary)]" />
              ) : (
                <Video className="h-7 w-7 text-[var(--brand-primary)]" />
              )}
              <span className="text-sm font-bold text-[var(--text-primary)]">
                Upload 60-Second Walkthrough Video (MP4 / MOV, max 90 MB)
              </span>
              <input
                type="file"
                accept="video/mp4,video/quicktime"
                onChange={(e) => void handleDocUpload(e.target.files?.[0], 'walkthrough_video')}
                className="text-xs max-w-full"
              />
            </label>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="rounded-xl border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-semibold"
            >
              Back
            </button>
          </>
        )}
      </div>
    </div>
    </SellerShell>
  );
}
