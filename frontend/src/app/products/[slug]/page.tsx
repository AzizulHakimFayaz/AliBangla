import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { fetchProductBySlug } from '@/lib/api';
import { ProductDetailClient } from '@/components/products/ProductDetailClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);
  if (!product) return { title: 'Product Not Found — AliBangla' };
  return {
    title: `${product.title} — Wholesale from ${product.seller.businessName} | AliBangla`,
    description: `MOQ ${product.moq} pcs, $${product.minPriceUsd.toFixed(2)}–$${product.maxPriceUsd.toFixed(2)} (${product.priceBasis}). Verified Bangladeshi factory in ${product.seller.city}.`,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);
  if (!product) notFound();
  return <ProductDetailClient product={product} />;
}
