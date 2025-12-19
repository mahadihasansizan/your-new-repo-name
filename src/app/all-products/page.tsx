import AllProductsClient from './AllProductsClient';
import { loadProductsPageData, loadAllProductsPageSeoData } from '@/ssr/loaders';
import { generateOrganizationSchema, generateWebsiteSchema } from '@/lib/schema-generator';
import type { Metadata } from 'next';
import { getSiteUrl } from '@/lib/utils';
import { HSEOHeadData } from '@/lib/hseo';
import { normalizeOpenGraphType, normalizeTwitterCard } from '@/lib/metadata-utils';

const buildMetadataFromSeo = (seoData: HSEOHeadData | null): Metadata => {
  const siteUrl = getSiteUrl();
  const title = seoData?.title || 'All Products - KitchenHero';
  const description = seoData?.description || 'Explore every product from our curated WooCommerce catalog.';
  const canonical = seoData?.canonical || `${siteUrl}/all-products`;
  const ogImage = seoData?.og_image || `${siteUrl}/favicon.ico`;

  return {
    title,
    description,
    alternates: {
      canonical,
    },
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

const normalizeSearchParams = (searchParams?: Record<string, string | string[] | undefined>): URLSearchParams => {
  const params = new URLSearchParams();
  if (!searchParams) return params;

  Object.entries(searchParams).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((v) => v && params.append(key, v));
    } else if (typeof value !== 'undefined') {
      params.append(key, value);
    }
  });

  return params;
};

const buildUrl = (searchParams: URLSearchParams) => {
  const path = '/all-products';
  const url = new URL('http://localhost' + path);
  searchParams.forEach((value, key) => {
    if (value) {
      url.searchParams.set(key, value);
    }
  });
  return url.toString();
};

export async function generateMetadata(): Promise<Metadata> {
  const seoData = await loadAllProductsPageSeoData();
  return buildMetadataFromSeo(seoData || null);
}

const AllProductsPage = async (props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) => {
  const searchParams = await props.searchParams;
  const params = normalizeSearchParams(searchParams);
  const data = await loadProductsPageData(buildUrl(params));
  const list = data['products:list'];
  if (!list) {
    return <div className="p-8 text-center">No products available right now.</div>;
  }

  return (
    <>
      <AllProductsClient
        products={list.products}
        total={list.total}
        categories={list.categories}
        activeCategory={list.categorySlug}
        initialSort={list.sortBy}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([generateWebsiteSchema(), generateOrganizationSchema()]),
        }}
      />
    </>
  );
};

export default AllProductsPage;
