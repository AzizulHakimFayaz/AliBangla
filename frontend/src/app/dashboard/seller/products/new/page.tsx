'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Facebook,
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { CATEGORIES } from '@/lib/catalog-data';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';
import { uploadViaTicket } from '@/lib/upload';
import { SellerShell } from '@/components/dashboard/SellerShell';

const BDT_PER_USD = 120;

function parseFacebookPost(raw: string) {
  const cleanText = raw.replace(/[🔥✅✨💯👉📩📞]/g, '').replace(/\s+/g, ' ').trim();
  const lower = cleanText.toLowerCase();

  let category = 'leather-goods';
  if (/jute|seagrass|hogla|eco\s*bag|tote/.test(lower)) category = 'jute-eco';
  else if (/hoodie|t-?shirt|tee|cotton|knit|apparel|garment|fleece|gsm/.test(lower))
    category = 'knitwear-apparel';
  else if (/ceramic|mug|stoneware|terracotta|vase|pottery|clay/.test(lower)) category = 'ceramics';
  else if (/bamboo|cane|rattan|lamp|handicraft|basket|decor/.test(lower)) category = 'handicrafts';

  const moqMatch = lower.match(/(?:moq|minimum\s*order|min)\s*[:\-]?\s*(\d{2,5})/);
  const moq = moqMatch ? Math.max(10, Number(moqMatch[1])) : 50;

  let baseUsd = 18.0;
  const usdMatch = raw.match(/\$\s*(\d+(?:\.\d{1,2})?)/);
  const bdtMatch = lower.match(/(\d{3,6})\s*(?:tk|taka|bdt|৳)/);
  if (usdMatch) baseUsd = Math.max(1, Number(usdMatch[1]));
  else if (bdtMatch) baseUsd = Math.max(1.5, Number((Number(bdtMatch[1]) / BDT_PER_USD).toFixed(2)));

  const materialHits: string[] = [];
  if (/full\s*grain|leather|cowhide|buffalo/.test(lower)) materialHits.push('Full-grain leather');
  if (/organic\s*cotton|400\s*gsm|cotton|fleece/.test(lower))
    materialHits.push('Organic combed cotton (400 GSM)');
  if (/jute/.test(lower)) materialHits.push('100% natural Bangladeshi jute');
  if (/ceramic|stoneware|terracotta/.test(lower)) materialHits.push('High-fired stoneware / clay');
  if (/bamboo|cane|rattan/.test(lower)) materialHits.push('Natural bamboo & rattan cane');

  const firstSentence = cleanText.split(/[.!\n]/)[0]?.trim() || 'Wholesale Export Product';
  const title = firstSentence.replace(/^export quality\s*/i, '').slice(0, 110);

  return {
    title: title.charAt(0).toUpperCase() + title.slice(1),
    category,
    materials: materialHits.join(', ') || 'Export-grade Bangladeshi materials',
    description: cleanText,
    moq,
    customBranding: /custom|logo|brand|oem|label|embroidery|deboss/.test(lower),
    sampleAvailable: /sample/.test(lower),
    orderMode: /ready\s*stock|ready\s*to\s*ship|in\s*stock/.test(lower)
      ? 'ready_to_ship'
      : 'made_to_order',
    tiers: [
      { minQty: moq, maxQty: String(moq * 3 - 1), unitPriceUsd: baseUsd.toFixed(2) },
      { minQty: moq * 3, maxQty: '', unitPriceUsd: (baseUsd * 0.88).toFixed(2) },
    ],
  };
}

export default function NewProductPage() {
  const { sellerProfile } = useMarketplace();
  const [mode, setMode] = useState<'manual' | 'facebook'>('manual');
  const [fbRaw, setFbRaw] = useState('');
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('leather-goods');
  const [materials, setMaterials] = useState('');
  const [description, setDescription] = useState('');
  const [priceBasis, setPriceBasis] = useState('FOB');
  const [orderMode, setOrderMode] = useState('made_to_order');
  const [moq, setMoq] = useState(50);
  const [leadTimeDays, setLeadTimeDays] = useState(21);
  const [sampleAvailable, setSampleAvailable] = useState(true);
  const [samplePriceUsd, setSamplePriceUsd] = useState('25');
  const [customBranding, setCustomBranding] = useState(true);
  const [imageFileIds, setImageFileIds] = useState<string[]>([]);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [tiers, setTiers] = useState([
    { minQty: 50, maxQty: '149', unitPriceUsd: '28.00' },
    { minQty: 150, maxQty: '', unitPriceUsd: '24.50' },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleUploadImage = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setUploadingImg(true);
    try {
      const uploadedIds: string[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadViaTicket(file, 'product_image');
        uploadedIds.push(res.fileId);
      }
      setImageFileIds((prev) => [...prev, ...uploadedIds]);
    } catch (err: any) {
      setError(err?.message || 'Image upload failed');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const canPublish = (sellerProfile?.verificationLevel ?? 0) >= 1;
      const res = await fetch('/api/bff/seller/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          categorySlug: category,
          description: description.trim(),
          materials: materials.trim(),
          moq: Number(moq),
          priceBasis,
          leadTimeDays: Number(leadTimeDays),
          sampleAvailable,
          samplePriceUsd: sampleAvailable && samplePriceUsd ? Number(samplePriceUsd) : null,
          customBranding,
          orderMode,
          status: canPublish ? 'active' : 'draft',
          imageFileIds,
          priceTiers: tiers.map((t) => ({
            minQty: Number(t.minQty),
            maxQty: t.maxQty ? Number(t.maxQty) : null,
            unitPriceUsd: Number(t.unitPriceUsd),
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not save product to MariaDB.');
        setSaving(false);
        return;
      }
      setSaved(true);
    } catch {
      setError('Backend API unreachable.');
    } finally {
      setSaving(false);
    }
  };

  const addTier = () => {
    const last = tiers[tiers.length - 1];
    const nextMin = (Number(last?.maxQty) || last?.minQty || moq) + 1;
    setTiers([...tiers, { minQty: nextMin, maxQty: '', unitPriceUsd: '20.00' }]);
  };

  return (
    <SellerShell title="Add Wholesale Product" breadcrumbs={['Products', 'New']}>
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Add Structured Wholesale Product
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)]">
            Saves directly into your MariaDB `products` and `product_price_tiers` tables.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-white p-1 self-start">
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
              mode === 'manual' ? 'bg-[var(--brand-primary)] text-white' : 'text-[var(--text-secondary)]'
            }`}
          >
            Listing Form
          </button>
          <button
            type="button"
            onClick={() => setMode('facebook')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
              mode === 'facebook' ? 'bg-[#1877F2] text-white' : 'text-[var(--text-secondary)]'
            }`}
          >
            <Facebook className="h-3.5 w-3.5" />
            Paste Facebook Post
          </button>
        </div>
      </div>

      {saved ? (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-8 text-center space-y-3">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--brand-primary)]" />
          <h2 className="text-lg font-bold">Product Saved to MariaDB</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            {(sellerProfile?.verificationLevel ?? 0) >= 1
              ? 'Your listing is now live in the wholesale catalog.'
              : 'Saved as a Draft (will go live once your Level 1 verification is approved).'}
          </p>
          <Link
            href="/dashboard/seller"
            className="inline-block rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            View Seller Portal
          </Link>
        </div>
      ) : mode === 'facebook' ? (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 sm:p-8 space-y-5">
          <div className="flex flex-col gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-700">
              Paste your Facebook post caption to pre-fill the form below, or connect your real
              Facebook Page for automatic sync.
            </p>
            <Link
              href="/dashboard/seller/facebook"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-[#1877F2] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Facebook className="h-3.5 w-3.5" />
              Connect Real Facebook Page →
            </Link>
          </div>
          <textarea
            rows={6}
            value={fbRaw}
            onChange={(e) => setFbRaw(e.target.value)}
            placeholder="Paste your Facebook product post text here..."
            className="w-full rounded-xl border border-[var(--border-subtle)] px-3.5 py-3 text-sm"
          />
          <button
            type="button"
            disabled={!fbRaw.trim()}
            onClick={() => {
              const p = parseFacebookPost(fbRaw);
              setTitle(p.title);
              setCategory(p.category);
              setMaterials(p.materials);
              setDescription(p.description);
              setMoq(p.moq);
              setOrderMode(p.orderMode);
              setCustomBranding(p.customBranding);
              setSampleAvailable(p.sampleAvailable);
              setTiers(p.tiers);
              setImportNotice('Extracted fields from your post—review and save below.');
              setMode('manual');
            }}
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <Wand2 className="h-4 w-4" />
            Parse &amp; Pre-Fill Form
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 sm:p-8 space-y-5"
        >
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {importNotice && (
            <div
              className="flex items-start gap-2 rounded-xl border border-[#CFE0D6] p-3 text-xs"
              style={{ backgroundColor: 'var(--bg-sage-tint)' }}
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
              <span>{importNotice}</span>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold">Product Title *</label>
            <input
              type="text"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Order Mode *</label>
              <select
                value={orderMode}
                onChange={(e) => setOrderMode(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-sm"
              >
                <option value="made_to_order">Made to Order (OEM)</option>
                <option value="ready_to_ship">Ready to Ship (Stock)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">MOQ (units) *</label>
              <input
                type="number"
                min={1}
                value={moq}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setMoq(val);
                  setTiers((prev) =>
                    prev.map((t, i) => (i === 0 ? { ...t, minQty: val } : t))
                  );
                }}
                className="tabular-nums w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Price Basis *</label>
              <select
                value={priceBasis}
                onChange={(e) => setPriceBasis(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-sm"
              >
                <option value="FOB">FOB</option>
                <option value="EXW">EXW</option>
                <option value="CNF">CNF</option>
                <option value="DDP">DDP</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">Materials *</label>
              <input
                type="text"
                required
                minLength={2}
                value={materials}
                onChange={(e) => setMaterials(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Lead Time (days) *</label>
              <input
                type="number"
                min={1}
                value={leadTimeDays}
                onChange={(e) => setLeadTimeDays(Number(e.target.value))}
                className="tabular-nums w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Product Description (min 20 chars) *
            </label>
            <textarea
              rows={4}
              required
              minLength={20}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-center">
            <div className="flex flex-wrap gap-4 text-xs font-medium">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sampleAvailable}
                  onChange={(e) => setSampleAvailable(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--brand-primary)]"
                />
                Sample Available
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={customBranding}
                  onChange={(e) => setCustomBranding(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--brand-primary)]"
                />
                Private Label Ready
              </label>
            </div>
            {sampleAvailable && (
              <div>
                <label className="mb-1 block text-xs font-semibold">Sample Price (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={samplePriceUsd}
                  onChange={(e) => setSamplePriceUsd(e.target.value)}
                  className="tabular-nums w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
                />
              </div>
            )}
          </div>

          {/* Product Photos Upload */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              Product Photos (JPG / PNG / WebP, max 5 MB each)
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-[var(--border-subtle)] px-4 py-4 hover:border-[var(--brand-primary)]">
              {uploadingImg ? (
                <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-primary)]" />
              ) : (
                <ImagePlus className="h-5 w-5 text-[var(--brand-primary)]" />
              )}
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {imageFileIds.length > 0
                  ? `${imageFileIds.length} photo(s) uploaded to backend/uploads/public`
                  : 'Click to upload product photos'}
              </span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleUploadImage(e.target.files)}
                className="hidden"
              />
            </label>
          </div>

          {/* Price Tiers */}
          <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--text-primary)]">
                Volume USD Price Tiers ({priceBasis})
              </h2>
              <button
                type="button"
                onClick={addTier}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-primary)]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Tier
              </button>
            </div>
            {tiers.map((tier, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="number"
                  value={tier.minQty}
                  onChange={(e) => {
                    const copy = [...tiers];
                    copy[idx].minQty = Number(e.target.value);
                    setTiers(copy);
                  }}
                  className="col-span-4 tabular-nums rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  value={tier.maxQty}
                  onChange={(e) => {
                    const copy = [...tiers];
                    copy[idx].maxQty = e.target.value;
                    setTiers(copy);
                  }}
                  placeholder="Max (blank = +)"
                  className="col-span-4 tabular-nums rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  step="0.01"
                  value={tier.unitPriceUsd}
                  onChange={(e) => {
                    const copy = [...tiers];
                    copy[idx].unitPriceUsd = e.target.value;
                    setTiers(copy);
                  }}
                  className="col-span-3 tabular-nums rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={tiers.length <= 1}
                  onClick={() => setTiers(tiers.filter((_, i) => i !== idx))}
                  className="col-span-1 flex justify-center text-[var(--text-muted)] hover:text-red-600 disabled:opacity-30"
                  aria-label="Remove tier"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            {saving ? 'Saving to MariaDB...' : 'Save Wholesale Product'}
          </button>
        </form>
      )}
    </div>
    </SellerShell>
  );
}
