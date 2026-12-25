import { fetchSuppliers } from '@/lib/api';
import { SuppliersClient } from '@/components/sellers/SuppliersClient';

export default async function SuppliersDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const str = (key: string) => (typeof sp[key] === 'string' ? sp[key] : '');
  const suppliers = await fetchSuppliers();

  return (
    <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Verified Bangladeshi Factories & Export Companies
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Search verified suppliers by the products they manufacture, Seller Class (Direct Factory,
          Artisan Workshop, Buying House, or Wholesale Exporter), hub, and certifications.
        </p>
      </div>

      <SuppliersClient
        initialSuppliers={suppliers}
        initialQuery={str('q')}
        initialSupplierType={str('supplierType')}
        initialCity={str('city')}
        initialMinLevel={Number(str('minVerificationLevel') || 1)}
      />
    </div>
  );
}
