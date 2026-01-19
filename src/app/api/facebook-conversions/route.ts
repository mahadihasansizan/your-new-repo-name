/**
 * Facebook Conversions API Route
 * Server-side endpoint to send events to Facebook Conversions API
 */

import { NextRequest, NextResponse } from 'next/server';
import { sendFacebookConversionEvent, FacebookEventData } from '@/lib/facebook-conversions-api';

export async function POST(request: NextRequest) {
  try {
    const body: FacebookEventData = await request.json();

    // Validate required fields
    if (!body.eventName) {
      return NextResponse.json(
        { success: false, error: 'eventName is required' },
        { status: 400 }
      );
    }

    // Send event to Facebook Conversions API
    const result = await sendFacebookConversionEvent(body);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error in Facebook Conversions API route:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

