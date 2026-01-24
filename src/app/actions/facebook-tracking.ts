'use server';

/**
 * Server Actions for Facebook Conversions API
 * These can be called from client components
 */

import {
  sendPurchaseEvent,
  sendAddToCartEvent,
  sendInitiateCheckoutEvent,
  sendViewContentEvent,
} from '@/lib/facebook-conversions-api';

export async function trackPurchase(data: {
  orderId: string;
  value: number;
  currency: string;
  eventId?: string;
  userData?: {
    email?: string;
    phone?: string;
    firstName?: string;
    lastName?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
    externalId?: string;
  };
  items?: Array<{
    id: string;
    quantity: number;
    itemPrice?: number;
  }>;
}) {
  return await sendPurchaseEvent(data);
}

export async function trackAddToCart(data: {
  value: number;
  currency: string;
  contentId: string;
  contentName?: string;
  quantity?: number;
  userData?: {
    email?: string;
    phone?: string;
    firstName?: string;
    lastName?: string;
  };
}) {
  return await sendAddToCartEvent(data);
}

export async function trackInitiateCheckout(data: {
  value: number;
  currency: string;
  numItems: number;
  contentIds?: string[];
  userData?: {
    email?: string;
    phone?: string;
    firstName?: string;
    lastName?: string;
  };
}) {
  return await sendInitiateCheckoutEvent(data);
}

export async function trackViewContent(data: {
  contentId: string;
  contentName?: string;
  contentCategory?: string;
  value?: number;
  currency?: string;
  userData?: {
    email?: string;
    phone?: string;
  };
}) {
  return await sendViewContentEvent(data);
}

