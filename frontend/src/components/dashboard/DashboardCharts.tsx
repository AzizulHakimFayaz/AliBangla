'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Package } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/media';

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export function DonutChartCard({
  title,
  periodLabel = 'Live Data',
  slices,
  centerLabel = 'Total',
}: {
  title: string;
  periodLabel?: string;
  slices: DonutSlice[];
  centerLabel?: string;
}) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const radius = 62;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>
          <span className="text-xs font-medium text-slate-400">{periodLabel}</span>
        </div>

        {/* Legend Row */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {slices.map((slice) => (
            <div key={slice.label} className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: slice.color }}
              />
              <span>{slice.label}</span>
              <span className="tabular-nums font-semibold text-slate-800">{slice.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* SVG Donut */}
      <div className="relative mx-auto my-4 flex h-[176px] w-[176px] items-center justify-center">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          {/* Track */}
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="#EEF2F6"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            slices.map((slice) => {
              if (slice.value <= 0) return null;
              const pct = slice.value / total;
              const dashLength = pct * circumference;
              const dashOffset = -cumulativePercent * circumference;
              cumulativePercent += pct;
              return (
                <circle
                  key={slice.label}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${Math.max(0, dashLength - 3)} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="butt"
                />
              );
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="tabular-nums text-2xl font-bold text-slate-900">{total}</span>
          <span className="text-[11px] font-medium text-slate-400">{centerLabel}</span>
        </div>
      </div>
    </div>
  );
}

export interface ActivityDayRow {
  label: string;
  [metricKey: string]: string | number;
}

export function SummaryBarChartCard({
  title = 'Summary',
  data,
  series,
}: {
  title?: string;
  data: ActivityDayRow[];
  series: { key: string; label: string }[];
}) {
  const [activeKey, setActiveKey] = useState(series[0]?.key || '');
  const values = data.map((d) => Number(d[activeKey] || 0));
  const rawMax = Math.max(...values, 0);
  const niceMax = rawMax <= 4 ? 4 : Math.ceil(rawMax / 4) * 4;
  const ticks = [niceMax, Math.round(niceMax * 0.75), Math.round(niceMax * 0.5), Math.round(niceMax * 0.25), 0];

  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>
          <select
            value={activeKey}
            onChange={(e) => setActiveKey(e.target.value)}
            aria-label="Select chart metric"
            className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 outline-none focus:ring-2 focus:ring-emerald-600/25"
          >
            {series.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <span className="text-xs font-medium text-slate-400">Last 7 Days</span>
      </div>

      {/* Capsule Bar Chart */}
      <div className="mt-6 flex gap-3 sm:gap-4">
        {/* Y-Axis Ticks */}
        <div className="flex h-48 flex-col justify-between pb-6 text-right text-[11px] font-medium tabular-nums text-slate-400">
          {ticks.map((t, i) => (
            <span key={`${t}-${i}`}>{t}</span>
          ))}
        </div>

        {/* Bars */}
        <div className="grid flex-1 grid-cols-7 gap-2 sm:gap-4">
          {data.map((day) => {
            const val = Number(day[activeKey] || 0);
            const heightPct = niceMax > 0 ? Math.round((val / niceMax) * 100) : 0;
            return (
              <div key={day.label} className="group flex flex-col items-center">
                <div className="relative flex h-42 w-3.5 sm:w-4 items-end overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="w-full rounded-full transition-all duration-300"
                    style={{
                      height: `${val > 0 ? Math.max(heightPct, 10) : 0}%`,
                      backgroundColor: 'var(--brand-primary)',
                    }}
                    title={`${day.label}: ${val}`}
                  />
                </div>
                <span className="mt-2.5 text-[10px] sm:text-[11px] font-medium text-slate-400">
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export interface RecentFeedItem {
  id: string;
  kind: 'rfq' | 'product' | 'verification';
  title: string;
  subtitle: string;
  image: string | null;
  date: string;
  status: string;
  href: string;
}

function statusPillClass(status: string) {
  switch (status.toLowerCase()) {
    case 'active':
    case 'approved':
    case 'quoted':
    case 'accepted':
    case 'completed':
      return 'bg-emerald-50 text-emerald-700';
    case 'pending':
    case 'open':
      return 'bg-amber-50 text-amber-700';
    case 'suspended':
    case 'rejected':
    case 'closed':
      return 'bg-rose-50 text-rose-700';
    default:
      return 'bg-slate-100 text-slate-600';
  }
}

export function RecentActivityCard({
  title,
  items,
  emptyText,
  viewAllHref,
}: {
  title: string;
  items: RecentFeedItem[];
  emptyText: string;
  viewAllHref?: string;
}) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>
        {viewAllHref && (
          <Link
            href={viewAllHref}
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            View All
          </Link>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-12 text-center text-xs text-slate-400">
          <Package className="mb-2 h-8 w-8 text-slate-300" />
          <p>{emptyText}</p>
        </div>
      ) : (
        <div className="mt-4 divide-y divide-slate-100">
          {items.map((item) => {
            const formattedDate = new Date(item.date).toLocaleDateString('en-US', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });
            return (
              <Link
                key={`${item.kind}-${item.id}`}
                href={item.href}
                className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0 transition-colors hover:bg-slate-50/70 -mx-2 px-2 rounded-xl"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                    {item.image ? (
                      <Image
                        src={resolveMediaUrl(item.image)}
                        alt={item.title}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    ) : (
                      <Package className="h-5 w-5 text-emerald-700/70" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-[13px] font-semibold text-slate-900">
                      {item.title}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-[11px] text-slate-400">{formattedDate}</p>
                  <span
                    className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize ${statusPillClass(
                      item.status
                    )}`}
                  >
                    {item.status}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
