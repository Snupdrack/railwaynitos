import { NextRequest, NextResponse } from 'next/server';

// Handle successful payment redirect from MercadoPago
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const paymentId = searchParams.get('payment_id');
  const status = searchParams.get('status');
  const merchantOrderId = searchParams.get('merchant_order_id');

  // Redirect to menu with success status
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || '';
  const redirectUrl = `${baseUrl}/?payment=success&payment_id=${paymentId}&status=${status}`;

  return NextResponse.redirect(redirectUrl);
}
