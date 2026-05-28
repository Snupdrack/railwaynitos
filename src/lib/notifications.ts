/**
 * Emit a new-order event to the POS notification system
 * In production (Railway): uses the internal /api/internal/emit-order endpoint on the same server
 * In development: uses the mini-service on port 3003
 */
export async function emitNewOrder(orderData: {
  id: string;
  orderNumber: number;
  customerName: string;
  total: number;
  status: string;
  source: string;
  deliveryType: string;
  items: { name: string; quantity: number; price: number }[];
}) {
  try {
    // In production (Railway), emit to the same server's internal endpoint
    // In development, emit to the mini-service on port 3003
    const isProduction = process.env.NODE_ENV === 'production';
    const baseUrl = isProduction
      ? `http://localhost:${process.env.PORT || '3000'}`
      : 'http://localhost:3003';
    const endpoint = isProduction
      ? '/api/internal/emit-order'
      : '/emit-new-order';

    const response = await fetch(`${baseUrl}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData),
    });

    if (!response.ok) {
      console.error('[emitNewOrder] Failed to emit new-order event');
    }
  } catch (error) {
    // Don't throw - this is a non-critical notification
    console.error('[emitNewOrder] Error emitting new-order event:', error);
  }
}
