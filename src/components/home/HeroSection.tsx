'use client';

import Image from 'next/image';
import Link from 'next/link';
import { WP_BASE_URL } from '@/lib/config';
import { useSiteName } from '@/hooks/useSiteInfo';

const HeroSection = () => {
  const siteName = useSiteName();
  return (
    <section className="relative">
      <div className="relative w-full mx-auto rounded-2xl overflow-hidden aspect-[14/5]">
        <Link
          href="/all-products"
          aria-label="Shop now"
          className="group block w-full h-full"
        >
          <Image
            src="https://honeydew-cod-572934.hostingersite.com/wp-content/uploads/2025/12/homepagebanner-scaled.jpg"
            alt={`${siteName} banner`}
            className="w-full h-full object-cover transition-transform duration-700 px-2 py-8"
            fill
            sizes="(max-width: 768px) 100vw, 1400px"
            unoptimized
          />
          <span className="sr-only">Go to shop page</span>
        </Link>
      </div>
    </section>
  );
};

export default HeroSection;
