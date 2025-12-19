import { cache } from 'react';
import { getHSEOHeadForRoute } from '@/lib/hseo';
import {
  findCategoryBySlugBatch,
  getCategoryBySlug,
  getCategories,
  getProductBySlug,
  getProductVariations,
  getProducts,
  getProductsWithMeta,
} from '@/lib/woocommerce';
import type { WooVariation } from '@/lib/woocommerce';
import { mapMetaToProduct } from '@/lib/utils';
import { InitialData } from './initial-data';

type LoaderParams = Record<string, string | undefined>;

const HOME_PAGE_SIZE = 10;
const PRODUCT_LIST_PAGE_SIZE = 8;
const CATEGORY_PAGE_SIZE = 20;

const parseUrl = (url: string) => {
  try {
    // Ensure we always get a full URL that URL() can parse
    return new URL(url, 'http://localhost');
  } catch {
    return new URL('http://localhost');
  }
};

const getCachedCategories = cache(async () => {
  return getCategories();
});

export async function loadHomeData(): Promise<InitialData> {
  const [seoData, bestSellers, allProducts] = await Promise.all([
    getHSEOHeadForRoute('/'),
    getProducts({
      per_page: HOME_PAGE_SIZE,
      orderby: 'popularity',
      order: 'desc',
      status: 'publish',
    }),
    getProducts({
      page: 1,
      per_page: HOME_PAGE_SIZE,
      status: 'publish',
      orderby: 'date',
      order: 'desc',
    }),
  ]);

  return {
    'seo:/': seoData,
    'home:bestSellers': (bestSellers || []).slice(0, HOME_PAGE_SIZE),
    'home:allProducts': allProducts || [],
  };
}

export async function loadProductPageData(
  params: LoaderParams
): Promise<InitialData> {
  const slug = params.slug;
  if (!slug) return {};

  const path = `/product/${slug}`;
  const [product, seoData] = await Promise.all([
    getProductBySlug(slug),
    getHSEOHeadForRoute(path),
  ]);

  const normalizedProduct = product ? mapMetaToProduct(product) : null;
  let variations: WooVariation[] = [];
  if (normalizedProduct?.type === 'variable') {
    try {
      variations = await getProductVariations(normalizedProduct.id);
    } catch (err) {
      console.warn('Failed to load variatons for schema:', err);
      variations = [];
    }
  }

  return {
    [`product:${slug}`]: {
      product: normalizedProduct,
      variations,
      seo: seoData,
    },
    [`seo:${path}`]: seoData,
  };
}

const getSortOptions = (sortBy: string) => {
  switch (sortBy) {
    case 'price-asc':
      return { orderby: 'price', order: 'asc' as const };
    case 'price-desc':
      return { orderby: 'price', order: 'desc' as const };
    case 'title-asc':
      return { orderby: 'title', order: 'asc' as const };
    case 'title-desc':
      return { orderby: 'title', order: 'desc' as const };
    case 'popularity':
    case 'rating':
    case 'date':
    default:
      return { orderby: 'date', order: 'desc' as const };
  }
};

export const loadProductsPageData = cache(async (url: string): Promise<InitialData> => {
  const parsed = parseUrl(url);
  const search = parsed.searchParams;
  const categorySlug = search.get('category') || 'all';
  const sortBy = search.get('orderby') || 'date';
  const sortOptions = getSortOptions(sortBy);

  const baseParams: Record<string, string | number> = {
    page: 1,
    per_page: PRODUCT_LIST_PAGE_SIZE,
    status: 'publish',
    ...sortOptions,
  };

  const categories = await getCachedCategories();

  let productResponse: { products: any[]; total?: number };
  if (categorySlug === 'all') {
    productResponse = await getProductsWithMeta(baseParams);
  } else {
    const categoryMatch = categories.find((c) => c.slug === categorySlug);
    if (categoryMatch) {
      productResponse = await getProductsWithMeta({
        ...baseParams,
        category: categoryMatch.id.toString(),
      });
    } else {
      productResponse = await getProductsWithMeta(baseParams);
    }
  }

  return {
    'products:list': {
      products: productResponse?.products || [],
      total: productResponse?.total ?? productResponse?.products?.length ?? 0,
      categories,
      sortBy,
      categorySlug: categorySlug === 'all' || categories.some((c) => c.slug === categorySlug) ? categorySlug : 'all',
    },
  };
});

export const loadProductsPageSeoData = cache(async () => {
  return getHSEOHeadForRoute('/all-products');
});

export const loadAllProductsPageSeoData = cache(async () => {
  return getHSEOHeadForRoute('/all-products');
});

export async function loadCategoriesPageData(): Promise<InitialData> {
  const [seoData, categories] = await Promise.all([
    getHSEOHeadForRoute('/categories'),
    getCachedCategories(),
  ]);

  return {
    'seo:/categories': seoData,
    'categories:list': categories || [],
  };
}

export async function loadSingleCategoryData(
  params: LoaderParams
): Promise<InitialData> {
  const slug = params.slug;
  if (!slug) return {};

  let category = await getCategoryBySlug(slug);
  if (!category) {
    category = await findCategoryBySlugBatch(slug);
  }
  const path = `/categories/${slug}`;

  if (!category) {
    const seoData = await getHSEOHeadForRoute(path);
    return {
      [`seo:${path}`]: seoData,
      [`category:${slug}`]: null,
    };
  }

  const sortOptions = { orderby: 'date', order: 'desc' as const };

  const [productsResponse, seoData] = await Promise.all([
    getProductsWithMeta({
      page: 1,
      per_page: CATEGORY_PAGE_SIZE,
      category: category.id.toString(),
      status: 'publish',
      ...sortOptions,
    }),
    getHSEOHeadForRoute(path),
  ]);

  return {
    [`seo:${path}`]: seoData,
    [`category:${slug}`]: {
      category,
      products: productsResponse.products || [],
      total: productsResponse.total ?? productsResponse.products?.length ?? 0,
    },
  };
}
