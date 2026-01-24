/**
 * Facebook Conversions API Utility
 * Sends server-side events to Facebook Conversions API
 */

import { FACEBOOK_PIXEL_ID, FACEBOOK_CONVERSIONS_API_TOKEN } from './config';

export interface FacebookEventData {
  eventName: string;
  eventId?: string;
  eventTime?: number;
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
  customData?: {
    currency?: string;
    value?: number;
    contentName?: string;
    contentCategory?: string;
    contentIds?: string[];
    contents?: Array<{
      id: string;
      quantity: number;
      itemPrice?: number;
    }>;
    numItems?: number;
    orderId?: string;
    searchString?: string;
  };
  actionSource?: 'website' | 'email' | 'app' | 'phone_call' | 'chat' | 'physical_store' | 'system_generated' | 'other';
}

/**
 * Hash user data for privacy (SHA-256)
 */
async function hashData(data: string): Promise<string> {
  if (!data) return '';
  
  // Convert string to ArrayBuffer
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data.toLowerCase().trim());
  
  // Hash using Web Crypto API
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  
  // Convert ArrayBuffer to hex string
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Prepare user data for Facebook Conversions API
 */
async function prepareUserData(userData?: FacebookEventData['userData']) {
  if (!userData) return {};
  
  const prepared: Record<string, string> = {};
  
  if (userData.email) {
    prepared.em = await hashData(userData.email);
  }
  
  if (userData.phone) {
    prepared.ph = await hashData(userData.phone.replace(/\D/g, '')); // Remove non-digits
  }
  
  if (userData.firstName) {
    prepared.fn = await hashData(userData.firstName);
  }
  
  if (userData.lastName) {
    prepared.ln = await hashData(userData.lastName);
  }
  
  if (userData.city) {
    prepared.ct = await hashData(userData.city);
  }
  
  if (userData.state) {
    prepared.st = await hashData(userData.state);
  }
  
  if (userData.zipCode) {
    prepared.zp = await hashData(userData.zipCode);
  }
  
  if (userData.country) {
    prepared.country = await hashData(userData.country);
  }
  
  if (userData.externalId) {
    prepared.external_id = await hashData(userData.externalId);
  }
  
  return prepared;
}

/**
 * Send event to Facebook Conversions API
 */
export async function sendFacebookConversionEvent(
  eventData: FacebookEventData
): Promise<{ success: boolean; error?: string }> {
  // Check if token is configured
  if (!FACEBOOK_CONVERSIONS_API_TOKEN) {
    console.warn('Facebook Conversions API token not configured');
    return { success: false, error: 'Token not configured' };
  }

  if (!FACEBOOK_PIXEL_ID) {
    console.warn('Facebook Pixel ID not configured');
    return { success: false, error: 'Pixel ID not configured' };
  }

  try {
    // Prepare user data with hashing
    const userData = await prepareUserData(eventData.userData);

    // Generate event ID if not provided (for deduplication)
    const eventId = eventData.eventId || `evt_${Date.now()}_${Math.random().toString(36).substring(2)}`;
    
    // Prepare the event payload
    const payload = {
      data: [
        {
          event_name: eventData.eventName,
          event_time: eventData.eventTime || Math.floor(Date.now() / 1000),
          event_id: eventId,
          event_source_url: typeof window !== 'undefined' ? window.location.href : undefined,
          action_source: eventData.actionSource || 'website',
          user_data: userData,
          custom_data: eventData.customData
            ? {
                ...eventData.customData,
                // Ensure contents array is properly formatted
                contents: eventData.customData.contents?.map((content) => ({
                  id: content.id,
                  quantity: content.quantity,
                  ...(content.itemPrice !== undefined && { item_price: content.itemPrice }),
                })),
              }
            : undefined,
        },
      ],
      access_token: FACEBOOK_CONVERSIONS_API_TOKEN,
    };

    // Send to Facebook Conversions API
    const response = await fetch(
      `https://graph.facebook.com/v21.0/${FACEBOOK_PIXEL_ID}/events`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error('Facebook Conversions API error:', result);
      return {
        success: false,
        error: result.error?.message || 'Unknown error',
      };
    }

    return { success: true };
  } catch (error) {
    console.error('Error sending Facebook conversion event:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Helper function to send Purchase event
 */
export async function sendPurchaseEvent(data: {
  orderId: string;
  value: number;
  currency: string;
  eventId?: string;
  userData?: FacebookEventData['userData'];
  items?: Array<{
    id: string;
    quantity: number;
    itemPrice?: number;
  }>;
}): Promise<{ success: boolean; error?: string }> {
  return sendFacebookConversionEvent({
    eventName: 'Purchase',
    eventId: data.eventId || `purchase_${data.orderId}_${Date.now()}`,
    userData: data.userData,
    customData: {
      currency: data.currency,
      value: data.value,
      orderId: data.orderId,
      numItems: data.items?.reduce((sum, item) => sum + item.quantity, 0) || 0,
      contents: data.items?.map((item) => ({
        id: item.id,
        quantity: item.quantity,
        itemPrice: item.itemPrice,
      })),
    },
    actionSource: 'website',
  });
}

/**
 * Helper function to send AddToCart event
 */
export async function sendAddToCartEvent(data: {
  value: number;
  currency: string;
  contentId: string;
  contentName?: string;
  quantity?: number;
  userData?: FacebookEventData['userData'];
}): Promise<{ success: boolean; error?: string }> {
  return sendFacebookConversionEvent({
    eventName: 'AddToCart',
    userData: data.userData,
    customData: {
      currency: data.currency,
      value: data.value,
      contentIds: [data.contentId],
      contentName: data.contentName,
      numItems: data.quantity || 1,
    },
    actionSource: 'website',
  });
}

/**
 * Helper function to send InitiateCheckout event
 */
export async function sendInitiateCheckoutEvent(data: {
  value: number;
  currency: string;
  numItems: number;
  contentIds?: string[];
  userData?: FacebookEventData['userData'];
}): Promise<{ success: boolean; error?: string }> {
  return sendFacebookConversionEvent({
    eventName: 'InitiateCheckout',
    userData: data.userData,
    customData: {
      currency: data.currency,
      value: data.value,
      numItems: data.numItems,
      contentIds: data.contentIds,
    },
    actionSource: 'website',
  });
}

/**
 * Helper function to send ViewContent event
 */
export async function sendViewContentEvent(data: {
  contentId: string;
  contentName?: string;
  contentCategory?: string;
  value?: number;
  currency?: string;
  userData?: FacebookEventData['userData'];
}): Promise<{ success: boolean; error?: string }> {
  return sendFacebookConversionEvent({
    eventName: 'ViewContent',
    userData: data.userData,
    customData: {
      contentIds: [data.contentId],
      contentName: data.contentName,
      contentCategory: data.contentCategory,
      ...(data.value !== undefined && { value: data.value }),
      ...(data.currency && { currency: data.currency }),
    },
    actionSource: 'website',
  });
}

