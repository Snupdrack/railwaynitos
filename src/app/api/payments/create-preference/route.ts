import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// MercadoPago SDK - dynamically imported since it's ESM
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { items, customerInfo, deliveryType } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'No items in cart' }, { status: 400 });
    }

    // Check if MercadoPago is configured
    const mpAccessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
    const isDemo = !mpAccessToken || mpAccessToken === 'TEST-xxx' || mpAccessToken.startsWith('TEST-');

    // Calculate total
    const subtotal = items.reduce((sum: number, item: { price: number; quantity: number }) => sum + item.price * item.quantity, 0);
    const tax = Math.round(subtotal * 0.16);
    const total = subtotal + tax;

    if (isDemo) {
      // Demo mode - no real payment gateway configured
      console.log('[PAYMENTS] ⚠️ Demo mode - MercadoPago not configured');
      return NextResponse.json({
        id: `demo-${Date.now()}`,
        init_point: null,
        sandbox_init_point: null,
        demo: true,
        message: 'Modo demo - No se ha configurado MercadoPago. Configura MERCADOPAGO_ACCESS_TOKEN en las variables de entorno.',
        total,
        subtotal,
        tax,
      });
    }

    // Get business info for the preference
    const business = await db.business.findFirst();

    const MercadoPago = await import('mercadopago');
    const client = new MercadoPago.default({
      accessToken: mpAccessToken,
    });

    // Create MercadoPago preference
    const preference = {
      items: items.map((item: { name: string; price: number; quantity: number; description?: string }) => ({
        title: item.name,
        unit_price: item.price,
        quantity: item.quantity,
        currency_id: 'MXN',
        description: item.description || '',
      })),
      payer: customerInfo ? {
        name: customerInfo.name || '',
        email: customerInfo.email || '',
        phone: customerInfo.phone ? {
          area_code: '52',
          number: customerInfo.phone,
        } : undefined,
      } : undefined,
      back_urls: {
        success: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/payments/success`,
        failure: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}?payment=failure`,
        pending: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}?payment=pending`,
      },
      auto_return: 'approved' as const,
      notification_url: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/payments/webhook`,
      metadata: {
        delivery_type: deliveryType || 'en_local',
        customer_name: customerInfo?.name || 'Cliente web',
        customer_phone: customerInfo?.phone || '',
        customer_email: customerInfo?.email || '',
      },
      statement_descriptor: business?.name || "Nito's Pizza",
    };

    const result = await client.preference.create({ body: preference });

    console.log(`[PAYMENTS] ✅ Preference created: ${result.id}`);

    return NextResponse.json({
      id: result.id,
      init_point: result.init_point,
      sandbox_init_point: result.sandbox_init_point,
      demo: false,
      total,
      subtotal,
      tax,
    });
  } catch (error: unknown) {
    console.error('[PAYMENTS] ❌ Error creating preference:', error);
    const message = error instanceof Error ? error.message : 'Internal error';

    // If MP fails, return demo mode so the user can still place orders
    return NextResponse.json({
      id: `fallback-${Date.now()}`,
      init_point: null,
      sandbox_init_point: null,
      demo: true,
      message: `Error con MercadoPago: ${message}. Orden creada en modo demo.`,
    });
  }
}
