'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  CheckCircle2,
  Facebook,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { CATEGORIES } from '@/lib/catalog-data';

const BDT_PER_USD = 120;

const SAMPLE_FB_POSTS = [
  {
    label: 'Example: Leather Bag Post (BDT)',
    text: `🔥 Export quality 100% pure full grain leather weekender travel bag! Direct Hazaribagh factory price 4200 tk per pcs. Wholesale MOQ 50 pcs. Custom brand logo debossing available. Sample ready in 5 days. Inbox or WhatsApp for bulk order!`,
  },
  {
    label: 'Example: Organic Hoodie Post (BDT)',
    text: `400GSM heavy organic cotton pullover hoodie for US/EU export. Made in our Gazipur knitwear factory. Wholesale rate 1550 taka, minimum order 100 pcs. Custom neck label & embroidery possible. Ready for FOB Dhaka shipment.`,
  },
];

function parseFacebookPost(raw: string) {
  const cleanText = raw.replace(/[🔥✅✨💯👉📩📞]/g, '').replace(/\s+/g, ' ').trim();
  const lower = cleanText.toLowerCase();

  // Detect Category
  let category = 'leather-goods';
  if (/jute|seagrass|hogla|eco\s*bag|tote/.test(lower)) category = 'jute-eco';
  else if (/hoodie|t-?shirt|tee|cotton|knit|apparel|garment|fleece|gsm/.test(lower))
    category = 'knitwear-apparel';
  else if (/ceramic|mug|stoneware|terracotta|vase|pottery|clay/.test(lower)) category = 'ceramics';
  else if (/bamboo|cane|rattan|lamp|handicraft|basket|decor/.test(lower)) category = 'handicrafts';

  // Detect MOQ
  const moqMatch = lower.match(/(?:moq|minimum\s*order|min)\s*[:\-]?\s*(\d{2,5})/);
  const moq = moqMatch ? Math.max(10, Number(moqMatch[1])) : 50;

  // Detect Price (USD or BDT)
  let baseUsd = 18.0;
  const usdMatch = raw.match(/\$\s*(\d+(?:\.\d{1,2})?)/);
  const bdtMatch = lower.match(/(\d{3,6})\s*(?:tk|taka|bdt|৳)/);
  if (usdMatch) {
    baseUsd = Math.max(1, Number(usdMatch[1]));
  } else if (bdtMatch) {
    baseUsd = Math.max(1.5, Number((Number(bdtMatch[1]) / BDT_PER_USD).toFixed(2)));
  }

  // Detect Materials
  const materialHits: string[] = [];
  if (/full\s*grain|leather|cowhide|buffalo/.test(lower)) materialHits.push('Full-grain leather');
  if (/organic\s*cotton|400\s*gsm|cotton|fleece/.test(lower))
    materialHits.push('Organic combed cotton (400 GSM)');
  if (/jute/.test(lower)) materialHits.push('100% natural Bangladeshi jute');
  if (/ceramic|stoneware|terracotta/.test(lower)) materialHits.push('High-fired stoneware / clay');
  if (/bamboo|cane|rattan/.test(lower)) materialHits.push('Natural bamboo & rattan cane');
  const materials =
    materialHits.length > 0 ? materialHits.join(', ') : 'Export-grade Bangladeshi materials';

  // Extract clean first sentence as Title
  const firstSentence = cleanText.split(/[.!\n]/)[0]?.trim() || 'Wholesale Export Product';
  const title = firstSentence
    .replace(/^export quality\s*/i, '')
    .replace(/^\d+%\s*/i, '')
    .slice(0, 110);

  const customBranding = /custom|logo|brand|oem|label|embroidery|deboss/.test(lower);
  const sampleAvailable = /sample/.test(lower);
  const orderMode = /ready\s*stock|ready\s*to\s*ship|in\s*stock/.test(lower)
    ? 'ready_to_ship'
    : 'made_to_order';

  return {
    title: title.charAt(0).toUpperCase() + title.slice(1),
    category,
    materials,
    description: cleanText,
    moq,
    customBranding,
    sampleAvailable,
    orderMode,
    tiers: [
      { minQty: moq, maxQty: String(moq * 3 - 1), unitPriceUsd: baseUsd.toFixed(2) },
      {
        minQty: moq * 3,
        maxQty: String(moq * 10 - 1),
        unitPriceUsd: (baseUsd * 0.9).toFixed(2),
      },
      { minQty: moq * 10, maxQty: '', unitPriceUsd: (baseUsd * 0.82).toFixed(2) },
    ],
    detectedBdt: bdtMatch ? Number(bdtMatch[1]) : null,
  };
}

export default function NewProductPage() {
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
  const [customBranding, setCustomBranding] = useState(true);
  const [tiers, setTiers] = useState([
    { minQty: 50, maxQty: '149', unitPriceUsd: '28.00' },
    { minQty: 150, maxQty: '', unitPriceUsd: '24.50' },
  ]);
  const [saved, setSaved] = useState(false);

  const handleImportFacebook = () => {
    if (!fbRaw.trim()) return;
    const parsed = parseFacebookPost(fbRaw);
    setTitle(parsed.title);
    setCategory(parsed.category);
    setMaterials(parsed.materials);
    setDescription(parsed.description);
    setMoq(parsed.moq);
    setOrderMode(parsed.orderMode);
    setCustomBranding(parsed.customBranding);
    setSampleAvailable(parsed.sampleAvailable);
    setTiers(parsed.tiers);
    setImportNotice(
      parsed.detectedBdt
        ? `Imported as Draft! Converted ৳${parsed.detectedBdt} BDT (~$${(parsed.detectedBdt / BDT_PER_USD).toFixed(2)} USD at 120 BDT/USD) into 3 wholesale tiers. Review and adjust before publishing.`
        : 'Imported as Draft! Review the extracted English fields, MOQ, and USD price tiers below before publishing.'
    );
    setMode('manual');
  };

  const addTier = () => {
    const last = tiers[tiers.length - 1];
    const nextMin = (Number(last?.maxQty) || last?.minQty || moq) + 1;
    setTiers([...tiers, { minQty: nextMin, maxQty: '', unitPriceUsd: '20.00' }]);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Add Structured Wholesale Product
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)]">
            Fill out manually or paste a Facebook / WhatsApp sales post to auto-extract USD tiers.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-white p-1 self-start">
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              mode === 'manual'
                ? 'bg-[var(--brand-primary)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Listing Form
          </button>
          <button
            type="button"
            onClick={() => setMode('facebook')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              mode === 'facebook'
                ? 'bg-[#1877F2] text-white'
                : 'text-[var(--text-secondary)] hover:text-[#1877F2]'
            }`}
          >
            <Facebook className="h-3.5 w-3.5" />
            Import from Facebook Post
          </button>
        </div>
      </div>

      {saved ? (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-8 text-center space-y-3">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--brand-primary)]" />
          <h2 className="text-lg font-bold">Wholesale Product Saved</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Your structured listing and USD price tiers are ready for US buyer discovery.
          </p>
          <button
            type="button"
            onClick={() => {
              setSaved(false);
              setImportNotice(null);
            }}
            className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
          >
            Add Another Product
          </button>
        </div>
      ) : mode === 'facebook' ? (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 sm:p-8 space-y-5">
          <div className="flex flex-col gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1877F2] text-white">
                <Facebook className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Quick Import from Facebook Page / WhatsApp Post
                </p>
                <p className="text-xs text-slate-600">
                  Paste your existing Bangla, Banglish, or English post below. We automatically
                  extract the title, category, materials, MOQ, and convert BDT prices to estimated
                  USD wholesale tiers as a draft.
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/seller/facebook"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-[#1877F2] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#166FE5]"
            >
              <Facebook className="h-3.5 w-3.5" />
              Auto-Connect Facebook Page →
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[var(--text-muted)]">Try a sample post:</span>
            {SAMPLE_FB_POSTS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setFbRaw(s.text)}
                className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--brand-primary)]"
              >
                {s.label}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
              Paste Facebook Page Post Caption
            </label>
            <textarea
              rows={6}
              value={fbRaw}
              onChange={(e) => setFbRaw(e.target.value)}
              placeholder="Paste your Facebook product post text here (including BDT or USD price, MOQ, materials)..."
              className="w-full rounded-xl border border-[var(--border-subtle)] px-3.5 py-3 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--text-muted)]">
              Always imported as an editable draft—nothing publishes to US buyers without your review.
            </p>
            <button
              type="button"
              onClick={handleImportFacebook}
              disabled={!fbRaw.trim()}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-50"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <Wand2 className="h-4 w-4" />
              Parse &amp; Auto-Fill Listing
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSaved(true);
          }}
          className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 sm:p-8 space-y-5"
        >
          {importNotice && (
            <div
              className="flex items-start gap-2.5 rounded-xl border border-[#CFE0D6] p-3.5 text-xs text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-sage-tint)' }}
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[var(--brand-primary)] mt-0.5" />
              <span>{importNotice}</span>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold">Product Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Full-Grain Vegetable-Tanned Leather Weekender Bag"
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
                onChange={(e) => setMoq(Number(e.target.value))}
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Materials *</label>
              <input
                type="text"
                required
                value={materials}
                onChange={(e) => setMaterials(e.target.value)}
                placeholder="e.g., Full-grain cowhide leather, YKK brass zippers"
                className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Production Lead Time (days) *</label>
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
              US Buyer Product Description *
            </label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe dimensions, weight/GSM, packaging, and private label options..."
              className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-5 text-xs font-medium text-[var(--text-primary)]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={sampleAvailable}
                onChange={(e) => setSampleAvailable(e.target.checked)}
                className="h-4 w-4 rounded accent-[var(--brand-primary)]"
              />
              Paid Sample Available
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={customBranding}
                onChange={(e) => setCustomBranding(e.target.checked)}
                className="h-4 w-4 rounded accent-[var(--brand-primary)]"
              />
              Private Label / Custom Logo Ready
            </label>
          </div>

          {/* Dynamic USD Price Tiers */}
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
                  placeholder="Min Qty"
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
                  placeholder="USD"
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
            className="rounded-xl px-6 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            Publish Wholesale Product
          </button>
        </form>
      )}
    </div>
  );
}
