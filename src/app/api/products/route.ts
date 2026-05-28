import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

// GET /api/products - Get all products, optionally filtered by category or availability
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('categoryId');
    const available = searchParams.get('available');
    const featured = searchParams.get('featured');
    const search = searchParams.get('search');

    const where: any = {};
    if (categoryId) where.categoryId = categoryId;
    if (available !== null) where.available = available === 'true';
    if (featured !== null) where.featured = featured === 'true';
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const products = await db.product.findMany({
      where,
      orderBy: { sortOrder: 'asc' },
      include: { category: true },
    });

    return NextResponse.json(products);
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
  }
}

// POST /api/products - Create a new product
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, price, description, emoji, featured, available, imageUrl, sortOrder, categoryId } = body;

    if (!name || price === undefined || !categoryId) {
      return NextResponse.json({ error: 'Name, price, and categoryId are required' }, { status: 400 });
    }

    const product = await db.product.create({
      data: {
        name,
        price: parseFloat(price),
        description,
        emoji: emoji || '🍽️',
        featured: featured || false,
        available: available !== false,
        imageUrl,
        sortOrder: sortOrder || 0,
        categoryId,
      },
      include: { category: true },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
  }
}
