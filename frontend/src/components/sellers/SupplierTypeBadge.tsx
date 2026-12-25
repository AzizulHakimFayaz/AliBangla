import { BriefcaseBusiness, Factory, Hammer, Ship } from 'lucide-react';
import { SUPPLIER_TYPE_META } from '@/lib/catalog-data';
import type { SupplierType } from '@/lib/types';

const ICONS: Record<SupplierType, typeof Factory> = {
  direct_factory: Factory,
  artisan_workshop: Hammer,
  buying_house: BriefcaseBusiness,
  wholesale_exporter: Ship,
};

interface SupplierTypeBadgeProps {
  type: SupplierType;
  short?: boolean;
}

export function SupplierTypeBadge({ type, short = true }: SupplierTypeBadgeProps) {
  const meta = SUPPLIER_TYPE_META[type] || SUPPLIER_TYPE_META.direct_factory;
  const Icon = ICONS[type] || Factory;

  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
      style={{ backgroundColor: meta.badgeBg, color: meta.badgeText }}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{short ? meta.shortLabel : meta.label}</span>
    </span>
  );
}
