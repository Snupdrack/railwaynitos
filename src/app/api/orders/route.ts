import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { emitNewOrder } from '@/lib/notifications';

// GET /api/orders - Get all orders with optional filters
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const source = searchParams.get('source');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');
    const fromDate = searchParams.get('from');
    const toDate = searchParams.get('to');

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (source) where.source = source;
    if (fromDate || toDate) {
      where.createdAt = {};
      if (fromDate) (where.createdAt as Record<string, unknown>).gte = new Date(fromDate);
      if (toDate) (where.createdAt as Record<string, unknown>).lte = new Date(toDate);
    }

    const [orders, total] = await Promise.all([
      db.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        include: {
          items: { include: { product: true } },
        },
      }),
      db.order.count({ where }),
    ]);

    return NextResponse.json({ orders, total });
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}

// POST /api/orders - Create a new order
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      customerName,
      customerPhone,
      customerEmail,
      customerAddress,
      deliveryType,
      paymentMethod,
      notes,
      items,
      source,
    } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'Order must have at least one item' }, { status: 400 });
    }

    // Calculate totals
    let subtotal = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await db.product.findUnique({ where: { id: item.productId } });
      if (!product) {
        return NextResponse.json({ error: `Product not found: ${item.productId}` }, { status: 400 });
      }
      const itemTotal = product.price * item.quantity;
      subtotal += itemTotal;
      orderItems.push({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: product.price,
        total: itemTotal,
        notes: item.notes,
      });
    }

    // Get tax rate from business config
    const business = await db.business.findFirst();
    const taxRate = business?.taxRate ?? 0.16;
    const tax = Math.round(subtotal * taxRate);
    const total = subtotal + tax;

    // Get next order number
    const lastOrder = await db.order.findFirst({
      orderBy: { orderNumber: 'desc' },
      select: { orderNumber: true },
    });
    const orderNumber = (lastOrder?.orderNumber ?? 1000) + 1;

    const order = await db.order.create({
      data: {
        orderNumber,
        customerName: customerName || 'Cliente walk-in',
        customerPhone,
        customerEmail,
        customerAddress,
        deliveryType: deliveryType || 'en_local',
        paymentMethod: paymentMethod || 'efectivo',
        notes,
        subtotal,
        tax,
        discount: 0,
        total,
        status: 'pendiente',
        source: source || 'pos',
        items: { create: orderItems },
      },
      include: {
        items: { include: { product: true } },
      },
    });

    // Emit real-time notification to POS
    try {
      await emitNewOrder({
        id: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        total: order.total,
        status: order.status,
        source: order.source,
        deliveryType: order.deliveryType,
        items: order.items.map(item => ({
          name: item.product.name,
          quantity: item.quantity,
          price: item.unitPrice,
        })),
      });
    } catch (notifError) {
      console.error('Failed to emit new-order notification:', notifError);
      // Don't fail the order creation
    }

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error('Error creating order:', error);
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
  }
}
