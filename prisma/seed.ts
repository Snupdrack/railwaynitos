import { PrismaClient } from '@prisma/client';
import { hash } from 'crypto';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clean existing data
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
  await prisma.business.deleteMany();
  await prisma.dailySummary.deleteMany();

  // ============================================
  // BUSINESS
  // ============================================
  const business = await prisma.business.create({
    data: {
      name: "Nito's Pizza",
      slug: 'nitos-pizza',
      description: 'La mejor pizza artesanal de Tlacolula de Matamoros, Oaxaca',
      phone: '(951) 725-0827',
      whatsapp: '5219514618850',
      address: 'Carretera Cristóbal Colón km 30.1 crucero de Tlacolula antes del semáforo, Tlacolula de Matamoros, Oaxaca, C.P. 70400',
      primaryColor: '#FE4F04',
      currency: 'MXN',
      taxRate: 0.16,
      openHours: 'Lun-Jue 12:00-22:00, Vie-Sab 12:00-23:00, Dom 12:00-22:00',
    },
  });

  // ============================================
  // CATEGORIES
  // ============================================
  const categoriesData = [
    { name: "LAS CLASICAS DE NITO'S", emoji: '🍕', description: 'Nuestras pizzas clásicas favoritas', sortOrder: 1 },
    { name: "LAS VEGETARIANAS NITO'S", emoji: '🥬', description: 'Opciones deliciosas sin carne', sortOrder: 2 },
    { name: "LOS ESPECIALES DE NITO'S", emoji: '⭐', description: 'Creaciones especiales del chef', sortOrder: 3 },
    { name: 'ARMALA CON 4 INGREDIENTES', emoji: '🛠️', description: 'Elige tus ingredientes favoritos', sortOrder: 4 },
    { name: 'HAMBURGUESAS', emoji: '🍔', description: 'Jugosas hamburguesas artesanales', sortOrder: 5 },
    { name: "HOT DOG'S", emoji: '🌭', description: 'Hot dogs estilo Nito', sortOrder: 6 },
    { name: 'SNACKS', emoji: '🍟', description: 'Acompañamientos irresistibles', sortOrder: 7 },
    { name: 'BEBIDAS', emoji: '🥤', description: 'Refrescantes bebidas', sortOrder: 8 },
    { name: 'PAQUETES', emoji: '🎁', description: 'Combos completos para disfrutar', sortOrder: 9 },
    { name: 'PROMOS', emoji: '🔥', description: 'Ofertas especiales por tiempo limitado', sortOrder: 10 },
  ];

  const categories: Record<string, any> = {};
  for (const cat of categoriesData) {
    const record = await prisma.category.create({ data: cat });
    categories[cat.name] = record;
  }

  // ============================================
  // PRODUCTS
  // ============================================
  const productsData = [
    // LAS CLASICAS DE NITO'S
    { name: "Nito's Chica", price: 100, emoji: '🍕', description: 'La pizza insignia de Nito en tamaño individual', featured: true, categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: "Nito's Mediana", price: 119, emoji: '🍕', description: 'La pizza insignia de Nito para compartir', featured: true, categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: "Nito's Mega", price: 290, emoji: '🍕', description: 'La pizza insignia en tamaño mega para toda la familia', categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: 'Clásica Chica', price: 100, emoji: '🍕', description: 'Pizza clásica con los ingredientes tradicionales', categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: 'Clásica Mediana', price: 119, emoji: '🍕', description: 'Pizza clásica mediana para compartir', categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: 'Clásica Grande', price: 170, emoji: '🍕', description: 'Pizza clásica grande, ideal para la familia', categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: 'Clásica Familiar', price: 210, emoji: '🍕', description: 'Pizza clásica tamaño familiar', categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: 'Clásica Mega', price: 290, emoji: '🍕', description: 'La más grande de las clásicas', categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: 'Hawaiana Chica', price: 100, emoji: '🍕', description: 'Piña y jamón, un clásico tropical', featured: true, categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: 'Hawaiana Mediana', price: 119, emoji: '🍕', description: 'Piña y jamón en tamaño mediano', categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: 'Mexicana Familiar', price: 210, emoji: '🍕', description: 'Con chorizo, jalapeño y lo mejor de México', categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: 'Mexicana Mega', price: 290, emoji: '🍕', description: 'Sabores mexicanos en tamaño mega', categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: 'Suprema Chica', price: 100, emoji: '🍕', description: 'Todo lo mejor en una pizza chica', categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: 'Suprema Mediana', price: 119, emoji: '🍕', description: 'La supreme en tamaño mediano', categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: 'Suprema Grande', price: 170, emoji: '🍕', description: 'Suprema con todos los ingredientes', categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: 'Suprema Familiar', price: 210, emoji: '🍕', description: 'La supreme para toda la familia', categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: 'Suprema Mega', price: 290, emoji: '🍕', description: 'La pizza suprema más grande', categoryKey: "LAS CLASICAS DE NITO'S" },
    { name: 'Carnes Frías Chica', price: 100, emoji: '🍕', description: 'Salchicha, jamón y pepperoni', categoryKey: "LAS CLASICAS DE NITO'S" },

    // LAS VEGETARIANAS NITO'S
    { name: 'Vegetariana Chica', price: 100, emoji: '🥬', description: 'Verduras frescas en cada rebanada', categoryKey: "LAS VEGETARIANAS NITO'S" },
    { name: 'Vegetariana Mediana', price: 119, emoji: '🥬', description: 'Pizza vegetariana mediana', categoryKey: "LAS VEGETARIANAS NITO'S" },
    { name: 'Vegetariana Grande', price: 170, emoji: '🥬', description: 'Grande y llena de vegetales frescos', categoryKey: "LAS VEGETARIANAS NITO'S" },
    { name: 'Vegetariana Familiar', price: 210, emoji: '🥬', description: 'Para toda la familia, 100% vegetales', categoryKey: "LAS VEGETARIANAS NITO'S" },

    // LOS ESPECIALES DE NITO'S
    { name: 'Especial Chica', price: 110, emoji: '⭐', description: 'Creación especial del chef', featured: true, categoryKey: "LOS ESPECIALES DE NITO'S" },
    { name: 'Especial Mediana', price: 129, emoji: '⭐', description: 'Especial mediana con ingredientes premium', categoryKey: "LOS ESPECIALES DE NITO'S" },
    { name: 'Especial Grande', price: 180, emoji: '⭐', description: 'Grande y extraordinaria', categoryKey: "LOS ESPECIALES DE NITO'S" },
    { name: 'Especial Familiar', price: 220, emoji: '⭐', description: 'Especial familiar para compartir', categoryKey: "LOS ESPECIALES DE NITO'S" },

    // ARMALA CON 4 INGREDIENTES
    { name: 'Armala Chica', price: 90, emoji: '🛠️', description: 'Elige 4 ingredientes para tu pizza', categoryKey: 'ARMALA CON 4 INGREDIENTES' },
    { name: 'Armala Mediana', price: 109, emoji: '🛠️', description: 'Mediana con tus 4 ingredientes favoritos', categoryKey: 'ARMALA CON 4 INGREDIENTES' },
    { name: 'Armala Grande', price: 160, emoji: '🛠️', description: 'Grande, personalizada a tu gusto', categoryKey: 'ARMALA CON 4 INGREDIENTES' },
    { name: 'Armala Familiar', price: 200, emoji: '🛠️', description: 'Familiar con los ingredientes que tú elijas', categoryKey: 'ARMALA CON 4 INGREDIENTES' },

    // HAMBURGUESAS
    { name: 'Americana', price: 65, emoji: '🍔', description: 'Clásica hamburguesa americana', featured: true, categoryKey: 'HAMBURGUESAS' },
    { name: 'Hawaiana', price: 70, emoji: '🍔', description: 'Con piña y toque tropical', categoryKey: 'HAMBURGUESAS' },
    { name: 'Doble', price: 85, emoji: '🍔', description: 'Doble carne, doble sabor', categoryKey: 'HAMBURGUESAS' },
    { name: 'Con Tocino', price: 75, emoji: '🍔', description: 'Crujiente tocino incluido', categoryKey: 'HAMBURGUESAS' },

    // HOT DOG'S
    { name: 'Clásico', price: 45, emoji: '🌭', description: 'El hot dog de siempre', categoryKey: "HOT DOG'S" },
    { name: 'Con Tocino', price: 55, emoji: '🌭', description: 'Envuelto en tocino crujiente', categoryKey: "HOT DOG'S" },
    { name: 'Especial', price: 60, emoji: '🌭', description: 'Con todos los toppings especiales', categoryKey: "HOT DOG'S" },

    // SNACKS
    { name: 'Papas a la Francesa', price: 60, emoji: '🍟', description: 'Crujientes y doradas', featured: true, categoryKey: 'SNACKS' },
    { name: 'Alitas (6 pcs)', price: 80, emoji: '🍗', description: '6 alitas con salsa especial', categoryKey: 'SNACKS' },
    { name: 'Nuggets (8 pcs)', price: 70, emoji: '🐔', description: '8 piezas crujientes de pollo', categoryKey: 'SNACKS' },
    { name: 'Aros de Cebolla', price: 55, emoji: '🧅', description: 'Crujientes y dorados', categoryKey: 'SNACKS' },

    // BEBIDAS
    { name: 'Refresco 600ml', price: 25, emoji: '🥤', description: 'Coca-Cola, Fanta o Sprite', categoryKey: 'BEBIDAS' },
    { name: 'Agua Natural', price: 20, emoji: '💧', description: 'Agua purificada', categoryKey: 'BEBIDAS' },
    { name: 'Agua de Sabor', price: 25, emoji: '🧃', description: 'Deliciosa agua de sabor del día', categoryKey: 'BEBIDAS' },
    { name: 'Cerveza', price: 35, emoji: '🍺', description: 'Cerveza fría', categoryKey: 'BEBIDAS' },
    { name: 'Jarra', price: 60, emoji: '🍹', description: 'Jarra de agua de sabor o cerveza', categoryKey: 'BEBIDAS' },

    // PAQUETES
    { name: 'Paquete Familiar', price: 399, emoji: '🎁', description: '2 pizzas grandes + papas + refresco', featured: true, categoryKey: 'PAQUETES' },
    { name: 'Paquete Pareja', price: 249, emoji: '🎁', description: '1 pizza mediana + snacks + 2 refrescos', categoryKey: 'PAQUETES' },
    { name: 'Paquete Kids', price: 149, emoji: '🎁', description: 'Pizza chica + nuggets + refresco', categoryKey: 'PAQUETES' },

    // PROMOS
    { name: '2x1 Pizzas Lunes', price: 170, emoji: '🔥', description: 'Todos los lunes, 2 pizzas por el precio de 1', featured: true, categoryKey: 'PROMOS' },
    { name: 'Pizza + Refresco', price: 145, emoji: '🔥', description: 'Pizza chica + refresco 600ml', categoryKey: 'PROMOS' },
    { name: '3 Pizzas Grande', price: 450, emoji: '🔥', description: '3 pizzas grandes a precio especial', categoryKey: 'PROMOS' },
  ];

  for (let i = 0; i < productsData.length; i++) {
    const p = productsData[i];
    const cat = categories[p.categoryKey];
    if (!cat) {
      console.warn(`Category not found: ${p.categoryKey}`);
      continue;
    }
    await prisma.product.create({
      data: {
        name: p.name,
        price: p.price,
        emoji: p.emoji,
        description: p.description,
        featured: p.featured || false,
        available: true,
        sortOrder: i,
        categoryId: cat.id,
      },
    });
  }

  // ============================================
  // ADMIN USER
  // ============================================
  // Default password: admin123 (bcrypt hashed)
  const adminPassword = hashPassword('admin123');
  await prisma.user.create({
    data: {
      email: 'admin@nitopos.com',
      name: 'Administrador',
      password: adminPassword,
      role: 'admin',
    },
  });

  // Cashier user
  const cashierPassword = hashPassword('caja123');
  await prisma.user.create({
    data: {
      email: 'caja@nitopos.com',
      name: 'Cajero',
      password: cashierPassword,
      role: 'cashier',
    },
  });

  // ============================================
  // DEMO ORDERS
  // ============================================
  const allProducts = await prisma.product.findMany();
  const names = ['María García', 'José López', 'Ana Martínez', 'Carlos Sánchez', 'Rosa Hernández', 'Miguel Torres', 'Laura Díaz', 'Pedro Ramírez'];
  const deliveryTypes = ['domicilio', 'para_llevar', 'en_local'];
  const paymentMethods = ['efectivo', 'tarjeta', 'transferencia'];
  const statuses = ['pendiente', 'preparando', 'listo', 'entregado', 'cancelado'];

  const now = new Date();
  for (let i = 0; i < 24; i++) {
    const hoursAgo = Math.floor(Math.random() * 168);
    const date = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000);
    const numItems = Math.floor(Math.random() * 4) + 1;
    const orderItems: { productId: string; quantity: number; unitPrice: number; total: number }[] = [];

    for (let j = 0; j < numItems; j++) {
      const product = allProducts[Math.floor(Math.random() * allProducts.length)];
      const qty = Math.floor(Math.random() * 3) + 1;
      // Avoid duplicate products in same order
      if (orderItems.find(oi => oi.productId === product.id)) continue;
      orderItems.push({
        productId: product.id,
        quantity: qty,
        unitPrice: product.price,
        total: product.price * qty,
      });
    }

    const subtotal = orderItems.reduce((sum, item) => sum + item.total, 0);
    const tax = Math.round(subtotal * 0.16);
    const total = subtotal + tax;
    const status = hoursAgo > 48 ? statuses[Math.floor(Math.random() * statuses.length)] : (Math.random() > 0.3 ? 'entregado' : statuses[Math.floor(Math.random() * 3)]);

    const order = await prisma.order.create({
      data: {
        orderNumber: 1001 + i,
        customerName: names[Math.floor(Math.random() * names.length)],
        customerPhone: `951${Math.floor(Math.random() * 9000000 + 1000000)}`,
        deliveryType: deliveryTypes[Math.floor(Math.random() * deliveryTypes.length)],
        paymentMethod: paymentMethods[Math.floor(Math.random() * paymentMethods.length)],
        subtotal,
        tax,
        discount: 0,
        total,
        status,
        source: 'pos',
        createdAt: date,
        completedAt: status === 'entregado' ? new Date(date.getTime() + 30 * 60 * 1000) : null,
        items: {
          create: orderItems,
        },
      },
    });
  }

  console.log('✅ Database seeded successfully!');
  console.log(`   Business: ${business.name}`);
  console.log(`   Categories: ${categoriesData.length}`);
  console.log(`   Products: ${productsData.length}`);
  console.log(`   Demo orders: 24`);
  console.log(`   Admin user: admin@nitopos.com / admin123`);
  console.log(`   Cashier user: caja@nitopos.com / caja123`);
}

function hashPassword(password: string): string {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const crypto = require('crypto');
  return crypto.createHash('sha256').update(password).digest('hex');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
