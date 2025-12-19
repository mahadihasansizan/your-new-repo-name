'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import ProductCard from '@/components/product/ProductCard';
import { WooCategory, WooProduct } from '@/lib/woocommerce';
import { fetchProducts } from '@/app/actions/products';
import { mapMetaToProduct } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from '@/components/ui/sheet';

const SORT_OPTIONS = [
  { value: 'date', label: 'Newest Arrivals' },
  { value: 'popularity', label: 'Top Sellers' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
];

const sortMap: Record<string, { orderby: string; order: 'asc' | 'desc' }> = {
  'price-asc': { orderby: 'price', order: 'asc' },
  'price-desc': { orderby: 'price', order: 'desc' },
  popularity: { orderby: 'popularity', order: 'desc' },
  rating: { orderby: 'rating', order: 'desc' },
  date: { orderby: 'date', order: 'desc' },
};

interface AllProductsClientProps {
  products: WooProduct[];
  total: number;
  categories: WooCategory[];
  activeCategory?: string;
  initialSort?: string;
}

const buildCategoryParam = (slug: string, categories: WooCategory[]) => {
  if (slug === 'all') return undefined;
  return categories.find((cat) => cat.slug === slug)?.id.toString();
};

const AllProductsClient = ({
  products: initialProducts,
  categories,
  total: initialTotal,
  activeCategory = 'all',
  initialSort = 'date',
}: AllProductsClientProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentCategory = searchParams.get('category') || activeCategory;
  const currentSort = searchParams.get('orderby') || initialSort;

  const [products, setProducts] = useState(initialProducts);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(initialProducts.length < initialTotal);
  const [categoryFilter, setCategoryFilter] = useState(currentCategory);
  const [sortFilter, setSortFilter] = useState(currentSort);
  const [minPrice, setMinPrice] = useState(searchParams.get('min_price') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('max_price') || '');
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const observerTarget = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setProducts(initialProducts);
    setPage(1);
    setHasMore(initialProducts.length < initialTotal);
  }, [initialProducts, initialTotal]);

  useEffect(() => {
    setCategoryFilter(currentCategory);
    setSortFilter(currentSort);
    setMinPrice(searchParams.get('min_price') || '');
    setMaxPrice(searchParams.get('max_price') || '');
  }, [currentCategory, currentSort, searchParams]);

  const [isPending, startTransition] = useTransition();

  const updateQuery = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null) {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      });
      const query = params.toString();
      router.push(query ? `/all-products?${query}` : '/all-products');
    },
    [router, searchParams]
  );

  const applyFilters = useCallback(() => {
    startTransition(() => {
      updateQuery({
        category: categoryFilter === 'all' ? null : categoryFilter,
        orderby: sortFilter === initialSort ? null : sortFilter,
        min_price: minPrice.trim() ? minPrice.trim() : null,
        max_price: maxPrice.trim() ? maxPrice.trim() : null,
      });
    });
    setIsSheetOpen(false);
  }, [categoryFilter, sortFilter, minPrice, maxPrice, updateQuery, initialSort, startTransition]);

  const resetFilters = useCallback(() => {
    setCategoryFilter('all');
    setSortFilter(initialSort);
    setMinPrice('');
    setMaxPrice('');
    startTransition(() => {
      updateQuery({ category: null, orderby: null, min_price: null, max_price: null });
    });
    setIsSheetOpen(false);
  }, [initialSort, updateQuery, startTransition]);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    const nextPage = page + 1;
    try {
      const { products: nextProducts = [], total: serverTotal = 0 } = await fetchProducts(nextPage, {
        orderby: sortMap[currentSort]?.orderby ?? 'date',
        order: sortMap[currentSort]?.order ?? 'desc',
        category: buildCategoryParam(currentCategory, categories),
        per_page: 8,
      });

      const normalized = nextProducts.map(mapMetaToProduct);

      if (!normalized.length || normalized.length + products.length >= serverTotal) {
        setHasMore(false);
      }

      setProducts((prev) => [...prev, ...normalized]);
      setPage(nextPage);
    } catch (error) {
      console.error('Failed to fetch more products', error);
    } finally {
      setLoading(false);
    }
  }, [loading, hasMore, page, currentSort, currentCategory, categories, products.length]);

  useEffect(() => {
    const target = observerTarget.current;
    if (!target) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [loadMore]);

  const headerTitle = useMemo(() => {
    if (currentCategory && currentCategory !== 'all') {
      const matched = categories.find((c) => c.slug === currentCategory);
      return matched ? matched.name : 'Filtered Products';
    }
    return 'All Products';
  }, [categories, currentCategory]);

  const showScrollHint = useMemo(() => hasMore && !loading, [hasMore, loading]);
  const showingTotal = Math.min(products.length, initialTotal || products.length);

  const FilterForm = (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-semibold text-slate-700">Categories</p>
        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-400"
        >
          <option value="all">All Categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <p className="text-sm font-semibold text-slate-700">Price Range</p>
        <div className="mt-2 grid gap-3 md:grid-cols-2">
          <input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(event) => setMinPrice(event.target.value)}
            className="rounded-xl border border-border bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-400"
          />
          <input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(event) => setMaxPrice(event.target.value)}
            className="rounded-xl border border-border bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-400"
          />
        </div>
      </div>

      <div>
        <p className="text-sm font-semibold text-slate-700">Sort By</p>
        <select
          value={sortFilter}
          onChange={(event) => setSortFilter(event.target.value)}
          className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-400"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={resetFilters}
          className="flex-1 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400"
        >
          Reset
        </button>
        <Button className="flex-1" onClick={applyFilters}>
          Apply
        </Button>
      </div>
    </div>
  );

  return (
    <section className="bg-slate-50/70 py-10 min-h-screen">
      <div className="container mx-auto px-4">
        <div className="flex flex-col gap-8 lg:flex-row">
          <div className="hidden md:block w-full lg:w-72">
            <div className="space-y-3 rounded-2xl border border-border bg-white p-5 shadow-sm">
              <div>
                <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">Filters</p>
                <h3 className="text-xl font-semibold text-slate-900">Refine search</h3>
              </div>
              {FilterForm}
            </div>
          </div>

          <div className="flex-1 space-y-6">
            <div className="flex flex-wrap items-baseline gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Catalog</p>
                <h1 className="text-3xl font-semibold text-slate-900">{headerTitle}</h1>
                <p className="text-sm text-muted-foreground">
                  Showing {showingTotal} {showingTotal === 1 ? 'product' : 'products'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSheetOpen(true)}
                className="ml-auto rounded-full border border-border bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow transition hover:border-slate-300 md:hidden"
              >
                Filter
              </button>
            </div>

            <div className="relative">
              <div
                className={`grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 transition-opacity duration-200 ${
                  isPending ? 'opacity-40' : 'opacity-100'
                }`}
              >
                {products.map((product, index) => (
                  <ProductCard key={`${product.id}-${index}`} product={product} priority={index === 0} />
                ))}
              </div>
              {isPending && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/80">
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-sm font-semibold text-slate-700">Updating products...</span>
                    <span className="h-2 w-32 animate-pulse rounded-full bg-primary" />
                  </div>
                </div>
              )}
            </div>

            <div ref={observerTarget} className="py-6 text-center text-sm text-muted-foreground">
              {loading && 'Loading more products...'}
              {!loading && showScrollHint && 'Scroll to load the next batch.'}
              {!hasMore && !loading && 'All products are displayed.'}
            </div>
          </div>
        </div>
      </div>

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent side="right" className="max-w-sm">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
            <button
              type="button"
              onClick={() => setIsSheetOpen(false)}
              className="text-sm font-semibold text-slate-500"
            >
              Close
            </button>
          </SheetHeader>
          <div className="space-y-6 py-4">{FilterForm}</div>
          <SheetFooter className="pt-2" />
        </SheetContent>
      </Sheet>
    </section>
  );
};

export default AllProductsClient;
