import { fetchCategories, fetchProducts } from '@/lib/api';
import { CatalogClient } from '@/components/products/CatalogClient';

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const str = (key: string) => (typeof sp[key] === 'string' ? sp[key] : '');

  const [products, categories] = await Promise.all([fetchProducts(), fetchCategories()]);

  return (
    <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Verified Wholesale Catalog
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Filter factory-direct Bangladesh SKUs by verification tier, MOQ, Incoterms, and private-label readiness.
        </p>
      </div>

      <CatalogClient
        initialProducts={products}
        categories={categories}
        initialCategory={str('category')}
        initialQuery={str('q')}
        initialSupplierType={str('supplierType')}
        initialOrderMode={str('orderMode')}
        initialMinLevel={Number(str('minVerificationLevel') || 1)}
        initialSampleOnly={str('sampleAvailable') === 'true'}
        initialCustomBranding={str('customBranding') === 'true'}
        initialSort={str('sort') || 'newest'}
      />
    </div>
  );
}
