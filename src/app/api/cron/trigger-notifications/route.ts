// src/app/api/cron/trigger-notifications/route.ts
import { NextResponse } from 'next/server';

/**
 * Manual trigger endpoint for testing email notifications.
 * This calls the check-expiration cron job immediately.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { secret } = body;

    // Simple security check
    const cronSecret = process.env.CRON_SECRET || 'dev-secret-key';
    if (secret !== cronSecret) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    // Call the check-expiration endpoint
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:9002';
    const response = await fetch(`${baseUrl}/api/cron/check-expiration`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${cronSecret}`
      }
    });

    const result = await response.json();

    return NextResponse.json({
      success: true,
      message: 'Notification check triggered',
      result
    });

  } catch (error) {
    console.error('Error triggering notifications:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to trigger notifications',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
