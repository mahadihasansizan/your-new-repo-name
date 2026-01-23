'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { getProducts, WooProduct } from '@/lib/woocommerce';
import ProductCard from '@/components/product/ProductCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface AllProductsProps {
  initialProducts?: WooProduct[];
}

const AllProducts = ({ initialProducts }: AllProductsProps) => {
  const [products, setProducts] = useState<WooProduct[]>(initialProducts || []);
  const [loading, setLoading] = useState(!initialProducts);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(!initialProducts || initialProducts.length === 10);
  const [loadingMore, setLoadingMore] = useState(false);
  const observerTarget = useRef<HTMLDivElement>(null);
  const pageRef = useRef(1);
  const hasMoreRef = useRef(!initialProducts || initialProducts.length === 10);
  const loadingMoreRef = useRef(false);
  const loadingRef = useRef(!initialProducts);

  const loadProducts = useCallback(async (pageNum = 1, append = false) => {
    try {
      if (pageNum === 1) {
        setLoading(true);
        loadingRef.current = true;
      } else {
        setLoadingMore(true);
        loadingMoreRef.current = true;
      }

      const params = {
        page: pageNum,
        per_page: 10, // Show 10 products per page
        status: 'publish',
        orderby: 'date',
        order: 'desc' as const
      };

      const newProducts = await getProducts(params);

      if (append) {
        setProducts(prev => [...prev, ...newProducts]);
      } else {
        setProducts(newProducts);
      }

      // Check if there are more products to load
      setHasMore(newProducts.length === 10);
      hasMoreRef.current = newProducts.length === 10;
      setPage(pageNum);
      pageRef.current = pageNum;
    } catch (err) {
      console.error('Error loading products:', err);
      setError('Failed to load products');
    } finally {
      setLoading(false);
      setLoadingMore(false);
      loadingRef.current = false;
      loadingMoreRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (initialProducts && initialProducts.length > 0) {
      setLoading(false);
      loadingRef.current = false;
      setHasMore(initialProducts.length === 10);
      hasMoreRef.current = initialProducts.length === 10;
      pageRef.current = 1;
      return;
    }
    loadProducts(1, false);
  }, [initialProducts]);

  // Infinite scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMoreRef.current && !loadingMoreRef.current && !loadingRef.current) {
          const nextPage = pageRef.current + 1;
          pageRef.current = nextPage;
          
          // Load products directly without using the callback
          (async () => {
            try {
              setLoadingMore(true);
              loadingMoreRef.current = true;

              const params = {
                page: nextPage,
                per_page: 10,
                status: 'publish',
                orderby: 'date',
                order: 'desc' as const
              };

              const newProducts = await getProducts(params);
              setProducts(prev => [...prev, ...newProducts]);
              setHasMore(newProducts.length === 10);
              hasMoreRef.current = newProducts.length === 10;
              setPage(nextPage);
            } catch (err) {
              console.error('Error loading products:', err);
              setError('Failed to load products');
            } finally {
              setLoadingMore(false);
              loadingMoreRef.current = false;
            }
          })();
        }
      },
      {
        threshold: 0.1,
        rootMargin: '100px', // Start loading 100px before reaching the bottom
      }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, []); // Empty dependency array - using refs for latest values

  // Skeleton component for loading state
  const SkeletonProductCard = () => (
    <div className="bg-white border border-gray-300 rounded-lg p-2 md:p-3 animate-pulse">
      <div className="relative overflow-hidden rounded-lg mb-2 aspect-square">
        <Skeleton className="w-full h-full" />
      </div>
      <div className="space-y-1">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-16 mt-1" />
        <Skeleton className="h-8 w-full mt-2" />
      </div>
    </div>
  );

  if (error) {
    return (
      <section className="py-16 lg:py-24">
        <div className="container mx-auto px-4 text-center">
          <div className="text-6xl mb-4">😔</div>
          <h2 className="text-2xl font-bold mb-2">Oops! Something went wrong</h2>
          <p className="text-muted-foreground mb-6">Failed to load products</p>
          <Button onClick={() => window.location.reload()}>
            Try Again
          </Button>
        </div>
      </section>
    );
  }

  return (
    <>
      <style>{`
        .all-products-grid {
          display: grid !important;
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          gap: 1rem !important;
        }
        @media (min-width: 1024px) {
          .all-products-grid {
            grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
          }
        }
      `}</style>
      <section className=" py-4 bg-muted/20">
        <div className="container mx-auto px-1">
          {/* Section Header */}
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
           Our  <span className="text-gradient">Products </span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            A cozy corner of elegance, joy, and moments of style.
Thoughtfully curated to celebrate beauty, femininity, and the little moments that matter every day.
 </p>
          </div>

          {/* Products Grid */}
          {loading ? (
            <div className="all-products-grid mb-12">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={`skeleton-${index}`} className="w-full">
                  <SkeletonProductCard />
                </div>
              ))}
            </div>
          ) : products.length > 0 ? (
            <>
              <div className="all-products-grid mb-12">
                {products.map((product, index) => (
                  <div key={product.id} className="w-full">
                    <ProductCard
                      product={product}
                      className="animate-slide-up"
                      priority={index === 0}
                    />
                  </div>
                ))}
              </div>

              {/* Infinite scroll sentinel and loading indicator */}
              {hasMore && (
                <div ref={observerTarget} className="py-4">
                  {loadingMore && (
                    <div className="all-products-grid">
                      {Array.from({ length: 5 }).map((_, index) => (
                        <div key={`skeleton-more-${index}`} className="w-full">
                          <SkeletonProductCard />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🏪</div>
            <h3 className="text-xl font-bold mb-2">No Products Yet</h3>
            <p className="text-muted-foreground mb-6">
              Our awesome products will appear here soon!
            </p>
            <Link href="/all-products">
              <Button className="btn-anime">
                Browse All Products
              </Button>
            </Link>
          </div>
        )}
        </div>
      </section>
    </>
  );
};

export default AllProducts;
