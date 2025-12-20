import ProductDetailClient from './ProductDetailClient';
import { loadProductPageData } from '@/ssr/loaders';
import type { Metadata } from 'next';
import { getSiteUrl, stripHtml } from '@/lib/utils';
import { HSEOHeadData } from '@/lib/hseo';
import { generateProductSchema, generateOrganizationSchema } from '@/lib/schema-generator';
import { normalizeOpenGraphType, normalizeTwitterCard } from '@/lib/metadata-utils';
import { getStoreContext } from '@/lib/woocommerce';
import type { WooVariation } from '@/lib/woocommerce';
import { decodeHtmlEntities } from '@/lib/utils';

const parseRobots = (robots?: string): Metadata['robots'] | undefined => {
  if (!robots) return undefined;
  const value = robots.toLowerCase();
  return {
    index: !value.includes('noindex'),
    follow: !value.includes('nofollow'),
  };
};

const buildMetadataFromSeo = (
  seoData: HSEOHeadData | null,
  slug: string,
  product?: { name?: string; short_description?: string; description?: string; images?: Array<{ src?: string }> }
): Metadata => {
  const siteUrl = getSiteUrl();
  const productName = product?.name ? decodeHtmlEntities(product.name) : '';
  const fallbackTitle = productName.trim() || 'Product Detail';

  const rawDescription =
    product?.short_description ||
    product?.description ||
    '';
  const fallbackDescription = stripHtml(rawDescription).trim() || 'Discover this product from our WooCommerce catalog.';

  const fallbackOgImage = product?.images?.[0]?.src || `${siteUrl}/favicon.ico`;

  const title = seoData?.title || fallbackTitle;
  const description = seoData?.description || fallbackDescription;
  const canonical = seoData?.canonical || `${siteUrl}/product/${slug}`;
  const ogImage = seoData?.og_image || fallbackOgImage;

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    robots: parseRobots(seoData?.robots),
    openGraph: {
      title,
      description,
      url: seoData?.og_url || canonical,
      images: ogImage ? [{ url: ogImage }] : undefined,
      siteName: seoData?.og_site_name || 'KitchenHero',
      type: normalizeOpenGraphType(seoData?.og_type) ?? 'website',
    },
    twitter: {
      card: normalizeTwitterCard(seoData?.twitter_card) ?? 'summary_large_image',
      title,
      description,
      images: seoData?.twitter_image || ogImage,
    },
  };
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const resolvedParams = await params;
  const data = await loadProductPageData({ slug: resolvedParams.slug });
  const seo = data[`seo:/product/${resolvedParams.slug}`] || null;
  const entry = data[`product:${resolvedParams.slug}`];
  return buildMetadataFromSeo(seo, resolvedParams.slug, entry?.product);
}

const ProductPage = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const resolvedParams = await params;
  const data = await loadProductPageData({ slug: resolvedParams.slug });
  const entry = data[`product:${resolvedParams.slug}`];
  if (!entry?.product) {
    return <div className="p-8 text-center">Product not found.</div>;
  }

  const seo = data[`seo:/product/${resolvedParams.slug}`] || null;
  const storeContext = await getStoreContext().catch(() => null);
  const variations: WooVariation[] = Array.isArray(entry.variations) ? entry.variations : [];
  const structuredData = [
    generateProductSchema(entry.product, resolvedParams.slug, storeContext?.currency, variations),
    generateOrganizationSchema(),
    ...(seo?.json_ld ?? []),
  ];

  return (
    <>
      <ProductDetailClient product={entry.product} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
    </>
  );
};

export default ProductPage;
