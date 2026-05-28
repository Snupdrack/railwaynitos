import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

// Helper: Get user role from session cookie
async function getUserRole(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get('nitopos-session');
    if (!session) return null;
    const data = JSON.parse(Buffer.from(session.value, 'base64').toString());
    return data.role || null;
  } catch {
    return null;
  }
}

// GET /api/orders/[id]
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const order = await db.order.findUnique({
      where: { id },
      include: { items: { include: { product: true } } },
    });
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    return NextResponse.json(order);
  } catch (error) {
    console.error('Error fetching order:', error);
    return NextResponse.json({ error: 'Failed to fetch order' }, { status: 500 });
  }
}

// PUT /api/orders/[id] - Update order status
// PROTECTION: Only admin can change status to "cancelado"
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    // PROTECTION: Only admin can cancel orders
    if (body.status === 'cancelado') {
      const role = await getUserRole();
      if (role !== 'admin') {
        return NextResponse.json(
          { error: 'Solo el administrador puede cancelar comandas' },
          { status: 403 }
        );
      }
    }

    // If marking as delivered, set completedAt
    if (body.status === 'entregado') {
      body.completedAt = new Date();
    }

    const order = await db.order.update({
      where: { id },
      data: body,
      include: { items: { include: { product: true } } },
    });

    return NextResponse.json(order);
  } catch (error) {
    console.error('Error updating order:', error);
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}

// DELETE /api/orders/[id] - Only admin can delete orders
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const role = await getUserRole();
    if (role !== 'admin') {
      return NextResponse.json(
        { error: 'Solo el administrador puede eliminar comandas' },
        { status: 403 }
      );
    }

    const { id } = await params;
    await db.orderItem.deleteMany({ where: { orderId: id } });
    await db.order.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting order:', error);
    return NextResponse.json({ error: 'Failed to delete order' }, { status: 500 });
  }
}
