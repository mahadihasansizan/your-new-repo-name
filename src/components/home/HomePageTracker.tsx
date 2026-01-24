'use client';

import { useEffect } from 'react';
import { trackViewPage } from '@/lib/facebook-pixel';

/**
 * Client component to track Facebook Pixel ViewPage event on homepage
 */
const HomePageTracker = () => {
  useEffect(() => {
    // Only track on client side to avoid hydration mismatches
    if (typeof window === 'undefined') return;
    
    // Track ViewPage event when homepage loads
    trackViewPage();
  }, []);

  return null;
};

export default HomePageTracker;

