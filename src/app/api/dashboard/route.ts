import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

// GET /api/dashboard - Get dashboard statistics
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'today'; // today, week, month, all

    const now = new Date();
    let startDate: Date;

    switch (period) {
      case 'today':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      default:
        startDate = new Date(0);
    }

    // Orders in period
    const orders = await db.order.findMany({
      where: { createdAt: { gte: startDate } },
      include: { items: { include: { product: true } } },
    });

    const validOrders = orders.filter(o => o.status !== 'cancelado');
    const cancelledOrders = orders.filter(o => o.status === 'cancelado');

    const totalRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);
    const totalOrders = orders.length;
    const avgTicket = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;

    // Active orders
    const activeOrders = await db.order.count({
      where: { status: { in: ['pendiente', 'preparando', 'listo'] } },
    });

    // Revenue by day (last 7 days)
    const revenueByDay = [];
    const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const nextDate = new Date(date.getTime() + 24 * 60 * 60 * 1000);
      const dayOrders = await db.order.findMany({
        where: {
          createdAt: { gte: date, lt: nextDate },
          status: { not: 'cancelado' },
        },
      });
      revenueByDay.push({
        day: dayNames[date.getDay()],
        date: date.toISOString().split('T')[0],
        revenue: dayOrders.reduce((sum, o) => sum + o.total, 0),
        orders: dayOrders.length,
      });
    }

    // Top products
    const productCounts: Record<string, { name: string; count: number; revenue: number }> = {};
    for (const order of validOrders) {
      for (const item of order.items) {
        if (!productCounts[item.product.id]) {
          productCounts[item.product.id] = { name: item.product.name, count: 0, revenue: 0 };
        }
        productCounts[item.product.id].count += item.quantity;
        productCounts[item.product.id].revenue += item.total;
      }
    }
    const topProducts = Object.values(productCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Orders by delivery type
    const deliveryBreakdown = {
      en_local: validOrders.filter(o => o.deliveryType === 'en_local').length,
      para_llevar: validOrders.filter(o => o.deliveryType === 'para_llevar').length,
      domicilio: validOrders.filter(o => o.deliveryType === 'domicilio').length,
    };

    // Payment method breakdown
    const paymentBreakdown = {
      efectivo: validOrders.filter(o => o.paymentMethod === 'efectivo').length,
      tarjeta: validOrders.filter(o => o.paymentMethod === 'tarjeta').length,
      transferencia: validOrders.filter(o => o.paymentMethod === 'transferencia').length,
    };

    return NextResponse.json({
      period,
      totalRevenue,
      totalOrders,
      validOrders: validOrders.length,
      cancelledOrders: cancelledOrders.length,
      avgTicket,
      activeOrders,
      revenueByDay,
      topProducts,
      deliveryBreakdown,
      paymentBreakdown,
    });
  } catch (error) {
    console.error('Error fetching dashboard:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard data' }, { status: 500 });
  }
}
