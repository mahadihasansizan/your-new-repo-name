'use server';

import { getProductsWithMeta } from '@/lib/woocommerce';

export async function fetchProducts(page: number, params: any) {
  try {
    const { products, total } = await getProductsWithMeta({
      ...params,
      page,
      per_page: params.per_page || 8,
      status: 'publish',
    });
    return { products, total };
  } catch (error) {
    console.error('Error fetching products:', error);
    return { products: [], total: 0 };
  }
}
