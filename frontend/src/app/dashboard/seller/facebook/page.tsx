'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Facebook,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { SellerShell } from '@/components/dashboard/SellerShell';

interface RealFbPost {
  id: string;
  fbPostId: string;
  rawMessage: string;
  rawImageUrls: string[];
  status: 'detected' | 'imported' | 'ignored';
  postedAt: string | null;
  extractedData: {
    title: string;
    categorySlug: string;
    materials: string;
    moq: number;
    priceBasis: string;
    priceTiers: Array<{ minQty: number; maxQty: number | null; unitPriceUsd: number }>;
    detectedBdt: number | null;
  };
}

interface FbStatusResponse {
  configured: boolean;
  connection: {
    pageId: string;
    pageName: string;
    autoSyncEnabled: boolean;
    lastSyncedAt: string | null;
  } | null;
  posts: RealFbPost[];
}

export default function SellerFacebookSyncPage() {
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<FbStatusResponse>({
    configured: false,
    connection: null,
    posts: [],
  });

  const loadStatus = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/bff/facebook/status', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not load Facebook connection status from backend.');
      } else {
        setState(data);
      }
    } catch {
      setError('Backend API is unreachable. Start MySQL and `backend/` first.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  const handleRealConnect = async () => {
    setError(null);
    setConnecting(true);
    try {
      const res = await fetch('/api/bff/facebook/connect');
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.oauthUrl) {
        setError(
          data.error ||
            'Facebook OAuth is not configured yet. Add META_APP_ID and META_APP_SECRET to backend/.env and restart the backend.'
        );
        setConnecting(false);
        return;
      }
      window.location.href = data.oauthUrl;
    } catch {
      setError('Backend API is unreachable.');
      setConnecting(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    setError(null);
    try {
      const res = await fetch('/api/bff/facebook/sync', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Failed to sync Facebook Page posts.');
      } else {
        await loadStatus();
      }
    } catch {
      setError('Failed to reach backend during sync.');
    } finally {
      setSyncing(false);
    }
  };

  const handleImportPost = async (id: string) => {
    setError(null);
    try {
      const res = await fetch(`/api/bff/facebook/posts/${id}/import`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not import post.');
        return;
      }
      await loadStatus();
    } catch {
      setError('Failed to reach backend.');
    }
  };

  return (
    <SellerShell title="Facebook Page Auto-Sync" breadcrumbs={['Facebook Auto-Sync']}>
    <div className="mx-auto w-full space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#1877F2]">
            <Facebook className="h-3.5 w-3.5" />
            Official Meta Graph API Auto-Sync
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Connect Facebook Page &amp; Auto-Import Sales Posts
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)]">
            Authorize your real Facebook Page via Meta OAuth to automatically scan your sales posts
            and import them into your AliBangla seller catalog.
          </p>
        </div>

        <Link
          href="/dashboard/seller"
          className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
        >
          Back to Seller Portal
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-xs sm:text-sm text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-10 text-center">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-[var(--brand-primary)]" />
          <p className="mt-2 text-sm text-[var(--text-muted)]">Checking Facebook connection...</p>
        </div>
      ) : !state.connection ? (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 sm:p-10 space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1877F2] text-white">
              <Facebook className="h-7 w-7" />
            </span>
            <h2 className="text-xl font-bold text-[var(--text-primary)]">
              No Facebook Page Connected Yet
            </h2>
            <p className="max-w-xl text-sm text-[var(--text-secondary)]">
              Connect your official Facebook Page via Meta Login. We only request read-only Page
              post access (`pages_show_list`, `pages_read_engagement`) to detect your product sales
              posts.
            </p>

            <button
              type="button"
              onClick={handleRealConnect}
              disabled={connecting || !state.configured}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-6 py-3 text-sm font-semibold text-white shadow-xs hover:bg-[#166FE5] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Facebook className="h-4 w-4" />
              {connecting ? 'Redirecting to Facebook...' : 'Connect Real Facebook Page'}
            </button>
          </div>

          {!state.configured && (
            <div className="mx-auto max-w-2xl rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-2">
              <p className="font-bold">Setup Required in `backend/.env` to Enable Real Facebook OAuth:</p>
              <ol className="list-decimal pl-5 space-y-1">
                <li>
                  Create a Meta App at <strong>developers.facebook.com</strong> and add{' '}
                  <strong>Facebook Login for Business</strong>.
                </li>
                <li>
                  Add Valid OAuth Redirect URI:{' '}
                  <code className="rounded bg-white px-1.5 py-0.5">
                    http://localhost:4000/api/facebook/callback
                  </code>
                </li>
                <li>
                  Set <code className="rounded bg-white px-1.5 py-0.5">META_APP_ID</code> and{' '}
                  <code className="rounded bg-white px-1.5 py-0.5">META_APP_SECRET</code> in{' '}
                  <code className="rounded bg-white px-1.5 py-0.5">backend/.env</code> and restart
                  the backend server.
                </li>
              </ol>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-col gap-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1877F2] text-white">
                <Facebook className="h-6 w-6" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    {state.connection.pageName}
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" />
                    Connected
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  Page ID: {state.connection.pageId}
                  {state.connection.lastSyncedAt
                    ? ` · Last synced ${new Date(state.connection.lastSyncedAt).toLocaleString()}`
                    : ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSyncNow}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1877F2] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#166FE5] disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Scanning Posts...' : 'Scan & Sync Page Posts Now'}
            </button>
          </div>

          {state.posts.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-8 text-center text-sm text-[var(--text-muted)]">
              No product sales posts detected yet. Click <strong>Scan &amp; Sync Page Posts Now</strong> to
              fetch recent posts from your connected Facebook Page.
            </div>
          ) : (
            <div className="space-y-3">
              {state.posts.map((post) => (
                <div
                  key={post.id}
                  className="flex flex-col gap-4 rounded-2xl border border-[var(--border-soft)] bg-white p-5 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-base font-bold text-[var(--text-primary)]">
                      {post.extractedData.title}
                    </p>
                    <p className="line-clamp-2 text-xs text-[var(--text-secondary)]">
                      {post.rawMessage}
                    </p>
                    <p className="tabular-nums text-xs text-[var(--text-muted)]">
                      MOQ {post.extractedData.moq} pcs · From $
                      {post.extractedData.priceTiers[0]?.unitPriceUsd.toFixed(2)} (
                      {post.extractedData.priceBasis})
                    </p>
                  </div>

                  {post.status === 'imported' ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 shrink-0">
                      <ShieldCheck className="h-4 w-4" />
                      Imported to Catalog
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleImportPost(post.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shrink-0"
                      style={{ backgroundColor: 'var(--brand-primary)' }}
                    >
                      <Check className="h-4 w-4" />
                      Add to My Listings
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
    </SellerShell>
  );
}
