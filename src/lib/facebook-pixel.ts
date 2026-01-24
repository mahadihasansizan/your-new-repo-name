/**
 * Facebook Pixel Client-Side Tracking Utility
 * Provides functions to track events via Facebook Pixel (fbq)
 */

import { FACEBOOK_PIXEL_ID } from './config';

declare global {
  interface Window {
    fbq?: (...args: any[]) => void;
  }
}

/**
 * Check if Facebook Pixel is loaded
 */
export function isPixelLoaded(): boolean {
  return typeof window !== 'undefined' && typeof window.fbq === 'function';
}

/**
 * Generate a unique event ID for deduplication
 * Only call this on the client side to avoid hydration mismatches
 */
export function generateEventId(prefix: string = 'evt'): string {
  if (typeof window === 'undefined') {
    // Return a placeholder during SSR - this should never be used
    return `${prefix}_ssr_placeholder`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Track PageView event
 */
export function trackPageView() {
  if (!isPixelLoaded()) {
    console.warn('Facebook Pixel not loaded');
    return;
  }
  window.fbq!('track', 'PageView');
}

/**
 * Track ViewPage event (for homepage)
 */
export function trackViewPage() {
  if (!isPixelLoaded()) {
    console.warn('Facebook Pixel not loaded');
    return;
  }
  window.fbq!('track', 'ViewPage');
}

/**
 * Track ViewContent event (for product pages)
 */
export function trackViewContent(data: {
  contentIds?: string[];
  contentName?: string;
  contentCategory?: string;
  value?: number;
  currency?: string;
  eventID?: string;
}) {
  if (!isPixelLoaded()) {
    console.warn('Facebook Pixel not loaded');
    return;
  }

  const params: Record<string, any> = {};
  
  if (data.contentIds && data.contentIds.length > 0) {
    params.content_ids = data.contentIds;
  }
  
  if (data.contentName) {
    params.content_name = data.contentName;
  }
  
  if (data.contentCategory) {
    params.content_category = data.contentCategory;
  }
  
  if (data.value !== undefined) {
    params.value = data.value;
  }
  
  if (data.currency) {
    params.currency = data.currency;
  }

  // Use eventID for deduplication with Conversions API
  if (data.eventID) {
    window.fbq!('track', 'ViewContent', params, { eventID: data.eventID });
  } else {
    window.fbq!('track', 'ViewContent', params);
  }
}

/**
 * Track AddToCart event
 */
export function trackAddToCart(data: {
  contentIds: string[];
  contentName?: string;
  value: number;
  currency: string;
  quantity?: number;
  eventID?: string;
}) {
  if (!isPixelLoaded()) {
    console.warn('Facebook Pixel not loaded');
    return;
  }

  const params: Record<string, any> = {
    content_ids: data.contentIds,
    value: data.value,
    currency: data.currency,
  };

  if (data.contentName) {
    params.content_name = data.contentName;
  }

  if (data.quantity !== undefined) {
    params.contents = [{
      id: data.contentIds[0],
      quantity: data.quantity,
    }];
  }

  // Use eventID for deduplication with Conversions API
  if (data.eventID) {
    window.fbq!('track', 'AddToCart', params, { eventID: data.eventID });
  } else {
    window.fbq!('track', 'AddToCart', params);
  }
}

/**
 * Track InitiateCheckout event
 */
export function trackInitiateCheckout(data: {
  value: number;
  currency: string;
  numItems: number;
  contentIds?: string[];
  eventID?: string;
}) {
  if (!isPixelLoaded()) {
    console.warn('Facebook Pixel not loaded');
    return;
  }

  const params: Record<string, any> = {
    value: data.value,
    currency: data.currency,
    num_items: data.numItems,
  };

  if (data.contentIds && data.contentIds.length > 0) {
    params.content_ids = data.contentIds;
  }

  // Use eventID for deduplication with Conversions API
  if (data.eventID) {
    window.fbq!('track', 'InitiateCheckout', params, { eventID: data.eventID });
  } else {
    window.fbq!('track', 'InitiateCheckout', params);
  }
}

/**
 * Track Purchase event
 */
export function trackPurchase(data: {
  value: number;
  currency: string;
  contentIds: string[];
  contents?: Array<{
    id: string;
    quantity: number;
    item_price?: number;
  }>;
  numItems?: number;
  orderId?: string;
  eventID?: string;
}) {
  if (!isPixelLoaded()) {
    console.warn('Facebook Pixel not loaded');
    return;
  }

  const params: Record<string, any> = {
    value: data.value,
    currency: data.currency,
    content_ids: data.contentIds,
  };

  if (data.contents && data.contents.length > 0) {
    params.contents = data.contents.map((item) => ({
      id: item.id,
      quantity: item.quantity,
      ...(item.item_price !== undefined && { item_price: item.item_price }),
    }));
  }

  if (data.numItems !== undefined) {
    params.num_items = data.numItems;
  }

  // Use eventID for deduplication with Conversions API
  if (data.eventID) {
    window.fbq!('track', 'Purchase', params, { eventID: data.eventID });
  } else {
    window.fbq!('track', 'Purchase', params);
  }
}

