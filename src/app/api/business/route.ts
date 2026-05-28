import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

// GET /api/business - Get business configuration
export async function GET() {
  try {
    const business = await db.business.findFirst();
    if (!business) {
      return NextResponse.json({ error: 'Business not configured' }, { status: 404 });
    }
    return NextResponse.json(business);
  } catch (error) {
    console.error('Error fetching business:', error);
    return NextResponse.json({ error: 'Failed to fetch business' }, { status: 500 });
  }
}

// PUT /api/business - Update business configuration
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const business = await db.business.findFirst();

    if (!business) {
      // Create if doesn't exist
      const newBusiness = await db.business.create({ data: body });
      return NextResponse.json(newBusiness);
    }

    const updated = await db.business.update({
      where: { id: business.id },
      data: body,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Error updating business:', error);
    return NextResponse.json({ error: 'Failed to update business' }, { status: 500 });
  }
}
