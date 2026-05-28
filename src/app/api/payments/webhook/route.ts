import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// MercadoPago Webhook - receives payment notifications
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // MP sends different types of notifications
    // We only process "payment" type
    if (body.type !== 'payment') {
      return NextResponse.json({ received: true });
    }

    const paymentId = body.data?.id;
    if (!paymentId) {
      return NextResponse.json({ error: 'No payment ID' }, { status: 400 });
    }

    // Fetch payment details from MercadoPago
    const MercadoPago = await import('mercadopago');
    const client = new MercadoPago.default({
      accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN || 'TEST-xxx',
    });

    const payment = await client.payment.get({ id: paymentId });

    if (payment.status === 'approved') {
      // Get the preference metadata
      const preferenceId = payment.order?.id;
      const metadata = payment.metadata || {};

      // Create the order in database
      // Get next order number
      const lastOrder = await db.order.findFirst({
        orderBy: { orderNumber: 'desc' },
        select: { orderNumber: true },
      });
      const nextOrderNumber = (lastOrder?.orderNumber || 1000) + 1;

      // Get items from payment details
      const items = payment.additional_info?.items || [];
      const orderItems = [];

      for (const item of items) {
        // Find product by name
        const product = await db.product.findFirst({
          where: { name: item.title },
        });

        if (product) {
          orderItems.push({
            productId: product.id,
            quantity: Number(item.quantity),
            unitPrice: Number(item.unit_price),
            total: Number(item.quantity) * Number(item.unit_price),
          });
        }
      }

      // Calculate totals
      const subtotal = orderItems.reduce((sum, item) => sum + item.total, 0);
      const tax = Math.round(subtotal * 0.16);
      const total = subtotal + tax;

      // Create order in DB
      const order = await db.order.create({
        data: {
          orderNumber: nextOrderNumber,
          customerName: (metadata.customer_name as string) || 'Cliente web',
          customerPhone: (metadata.customer_phone as string) || '',
          customerEmail: (metadata.customer_email as string) || payment.payer?.email || '',
          deliveryType: (metadata.delivery_type as string) || 'en_local',
          paymentMethod: 'tarjeta',
          subtotal,
          tax,
          total,
          status: 'pendiente',
          source: 'menu_web',
          items: {
            create: orderItems,
          },
        },
      });

      // Notify POS via WebSocket
      try {
        await fetch(`http://localhost:3003/notify-new-order`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: order.id,
            orderNumber: order.orderNumber,
            customerName: order.customerName,
            total: order.total,
            items: orderItems.map(i => ({
              name: items.find(it => it.title)?.title || 'Producto',
              quantity: i.quantity,
              price: i.unitPrice,
            })),
            source: 'menu_web',
            deliveryType: order.deliveryType,
            paymentMethod: 'tarjeta',
            createdAt: order.createdAt.toISOString(),
          }),
        });
      } catch (wsError) {
        console.error('Failed to notify POS:', wsError);
        // Don't fail the webhook if WS notification fails
      }

      console.log(`[PAYMENT] Order #${order.orderNumber} created from web payment`);
    }

    return NextResponse.json({ received: true });
  } catch (error: unknown) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Webhook processing error' }, { status: 500 });
  }
}

// GET handler for MP validation
export async function GET(request: NextRequest) {
  return NextResponse.json({ status: 'ok' });
}
