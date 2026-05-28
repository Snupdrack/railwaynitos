'use client';

import { useState, useMemo, useEffect } from 'react';
import { useCreatePreference, useCreateWebOrder, useCategories, useProducts, formatPrice as formatPriceAPI, type ApiProduct, type ApiCategory } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  MessageCircle,
  X,
  Star,
  ChevronRight,
  ChevronLeft,
  Flame,
  CreditCard,
  Loader2,
  CheckCircle2,
  User,
  Phone,
  Mail,
  Truck,
  ShoppingBag,
  UtensilsCrossed,
} from 'lucide-react';

type CheckoutStep = 'info' | 'payment';

interface CartItem {
  product: ApiProduct;
  quantity: number;
}

function formatPrice(price: number): string {
  return `$${price}`;
}

export default function DigitalMenuSection() {

  // Fetch data from API
  const { data: categories = [], isLoading: catLoading } = useCategories();
  const { data: allProducts = [], isLoading: prodLoading } = useProducts({ available: true });

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<CheckoutStep>('info');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryType, setDeliveryType] = useState('en_local');
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);

  const createPreference = useCreatePreference();
  const createWebOrder = useCreateWebOrder();

  // Check for payment success on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('payment') === 'success') {
        setTimeout(() => {
          setShowPaymentSuccess(true);
          window.history.replaceState({}, '', '/');
        }, 0);
      }
    }
  }, []);

  // Cart functions
  const addToCart = (product: ApiProduct) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(prev => prev.map(item =>
      item.product.id === productId ? { ...item, quantity } : item
    ));
  };

  const clearCart = () => setCart([]);

  const cartTotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Filter products
  const filteredProducts = useMemo(() => {
    let result = [...allProducts];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        p =>
          p.name.toLowerCase().includes(q) ||
          (p.description && p.description.toLowerCase().includes(q))
      );
    }
    if (activeCategory !== 'all') {
      result = result.filter(p => p.categoryId === activeCategory);
    }
    return result;
  }, [allProducts, activeCategory, searchQuery]);

  const featuredProducts = allProducts.filter(p => p.featured);

  const activeCategories = categories.filter(c => c.active);
  const activeCatsWithProducts = activeCategories.filter(cat =>
    allProducts.some(p => p.categoryId === cat.id)
  );

  const tax = Math.round(cartTotal * 0.16);
  const totalWithTax = cartTotal + tax;

  const handleWhatsAppOrder = () => {
    const items = cart
      .map(item => `${item.quantity}x ${item.product.name} (${formatPrice(item.product.price * item.quantity)})`)
      .join('\n');
    const message = `Hola Nito's Pizza! 🍕\nMe gustaria hacer un pedido:\n\n${items}\n\nTotal: ${formatPrice(cartTotal)}\n\nGracias!`;
    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/5219514618850?text=${encodedMessage}`, '_blank');
  };

  const handleOnlinePayment = () => {
    setShowCart(false);
    setShowCheckout(true);
    setCheckoutStep('info');
  };

  const handleProceedToPayment = async () => {
    const mpItems = cart.map(item => ({
      name: item.product.name,
      price: item.product.price,
      quantity: item.quantity,
      emoji: item.product.emoji,
      productId: item.product.id,
    }));

    try {
      const result = await createPreference.mutateAsync({
        items: mpItems,
        customerInfo: {
          name: customerName || undefined,
          email: customerEmail || undefined,
          phone: customerPhone || undefined,
        },
      });

      if (result.demo) {
        // No MP configured - create order directly and show success
        await createWebOrder.mutateAsync({
          customerName: customerName || 'Cliente web',
          customerPhone: customerPhone || undefined,
          customerEmail: customerEmail || undefined,
          deliveryType,
          paymentMethod: 'tarjeta',
          source: 'menu_web',
          items: cart.map(item => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
        });
        clearCart();
        setShowCheckout(false);
        setShowPaymentSuccess(true);
      } else {
        // First create the order in DB, then redirect to MP
        await createWebOrder.mutateAsync({
          customerName: customerName || 'Cliente web',
          customerPhone: customerPhone || undefined,
          customerEmail: customerEmail || undefined,
          deliveryType,
          paymentMethod: 'tarjeta',
          source: 'menu_web',
          items: cart.map(item => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
        });

        // Redirect to MercadoPago
        const redirectUrl = result.sandbox_init_point || result.init_point;
        if (redirectUrl) {
          window.location.href = redirectUrl;
        }
      }
    } catch (error) {
      console.error('Payment error:', error);
    }
  };

  const isLoading = catLoading || prodLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FFF8F3] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#FE4F04] mx-auto mb-3" />
          <p className="text-muted-foreground">Cargando menú...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF8F3]">
      {/* Header */}
      <div className="bg-white shadow-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0"
                onClick={() => window.location.href = '/'}
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="font-bold text-lg text-[#FE4F04]">Nito&apos;s Pizza</h1>
                <p className="text-xs text-muted-foreground">Menu Digital</p>
              </div>
            </div>
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar en el menu..."
                className="pl-9 bg-gray-50 border-0 rounded-full"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  onClick={() => setSearchQuery('')}
                >
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              )}
            </div>
            <Button
              variant="default"
              className="relative bg-[#FE4F04] hover:bg-[#C73D00] text-white font-bold rounded-full px-4"
              onClick={() => setShowCart(true)}
            >
              <ShoppingCart className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Carrito</span>
              {cartCount > 0 && (
                <Badge className="absolute -top-2 -right-2 w-5 h-5 p-0 flex items-center justify-center bg-yellow-400 text-black text-xs font-bold rounded-full">
                  {cartCount}
                </Badge>
              )}
            </Button>
          </div>
        </div>

        {/* Category tabs */}
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex gap-2 overflow-x-auto pb-3 no-scrollbar">
            <Button
              variant={activeCategory === 'all' ? 'default' : 'outline'}
              size="sm"
              className={`rounded-full whitespace-nowrap flex-shrink-0 ${
                activeCategory === 'all'
                  ? 'bg-[#FE4F04] hover:bg-[#C73D00] text-white'
                  : 'hover:bg-[#FE4F04]/10'
              }`}
              onClick={() => { setActiveCategory('all'); setSearchQuery(''); }}
            >
              🍽️ Todos
            </Button>
            {activeCatsWithProducts.map((cat) => (
              <Button
                key={cat.id}
                variant={activeCategory === cat.id ? 'default' : 'outline'}
                size="sm"
                className={`rounded-full whitespace-nowrap flex-shrink-0 ${
                  activeCategory === cat.id
                    ? 'bg-[#FE4F04] hover:bg-[#C73D00] text-white'
                    : 'hover:bg-[#FE4F04]/10'
                }`}
                onClick={() => { setActiveCategory(cat.id); setSearchQuery(''); }}
              >
                {cat.emoji} {cat.name}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Featured Section */}
        {!searchQuery && activeCategory === 'all' && featuredProducts.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Flame className="w-5 h-5 text-[#FE4F04]" />
              <h2 className="text-xl font-bold">Destacados</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {featuredProducts.slice(0, 8).map((product) => (
                <MenuProductCard key={product.id} product={product} cart={cart} addToCart={addToCart} updateCartQuantity={updateCartQuantity} removeFromCart={removeFromCart} compact />
              ))}
            </div>
          </div>
        )}

        {/* Products by Category or Search Results */}
        {searchQuery ? (
          <div>
            <h2 className="text-xl font-bold mb-4">
              Resultados para &ldquo;{searchQuery}&rdquo; ({filteredProducts.length})
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredProducts.map((product) => (
                <MenuProductCard key={product.id} product={product} cart={cart} addToCart={addToCart} updateCartQuantity={updateCartQuantity} removeFromCart={removeFromCart} />
              ))}
            </div>
            {filteredProducts.length === 0 && (
              <div className="text-center py-16">
                <span className="text-6xl mb-4 block">🔍</span>
                <p className="text-lg text-muted-foreground">No se encontraron productos</p>
              </div>
            )}
          </div>
        ) : activeCategory !== 'all' ? (
          <div>
            <div className="mb-4">
              <h2 className="text-xl font-bold">
                {activeCatsWithProducts.find(c => c.id === activeCategory)?.emoji}{' '}
                {activeCatsWithProducts.find(c => c.id === activeCategory)?.name}
              </h2>
              <p className="text-sm text-muted-foreground">
                {activeCatsWithProducts.find(c => c.id === activeCategory)?.description}
              </p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredProducts.map((product) => (
                <MenuProductCard key={product.id} product={product} cart={cart} addToCart={addToCart} updateCartQuantity={updateCartQuantity} removeFromCart={removeFromCart} />
              ))}
            </div>
          </div>
        ) : (
          // All categories view
          <div className="space-y-10">
            {activeCatsWithProducts.map((cat) => {
              const catProducts = allProducts.filter(p => p.categoryId === cat.id && p.available);
              if (catProducts.length === 0) return null;
              return (
                <div key={cat.id}>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-xl font-bold flex items-center gap-2">
                        <span className="text-2xl">{cat.emoji}</span>
                        {cat.name}
                      </h2>
                      {cat.description && (
                        <p className="text-sm text-muted-foreground">{cat.description}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-[#FE4F04] hover:text-[#C73D00]"
                      onClick={() => setActiveCategory(cat.id)}
                    >
                      Ver todos
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {catProducts.slice(0, 4).map((product) => (
                      <MenuProductCard key={product.id} product={product} cart={cart} addToCart={addToCart} updateCartQuantity={updateCartQuantity} removeFromCart={removeFromCart} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Cart Bottom Bar (Mobile) */}
      {cartCount > 0 && !showCart && (
        <div className="fixed bottom-0 left-0 right-0 z-30 p-4 md:bottom-4 md:left-1/2 md:-translate-x-1/2 md:max-w-md">
          <Button
            className="w-full bg-[#FE4F04] hover:bg-[#C73D00] text-white font-bold rounded-2xl py-6 text-lg shadow-xl"
            onClick={() => setShowCart(true)}
          >
            <ShoppingCart className="w-5 h-5 mr-2" />
            Ver Carrito - {cartCount} items - {formatPrice(cartTotal)}
            <ChevronRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      )}

      {/* Cart Sidebar */}
      {showCart && (
        <>
          <div
            className="fixed inset-0 bg-black/50 z-40"
            onClick={() => setShowCart(false)}
          />
          <div className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white z-50 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-[#FE4F04]" />
                Tu Pedido
              </h2>
              <Button variant="ghost" size="icon" onClick={() => setShowCart(false)}>
                <X className="w-5 h-5" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cart.length === 0 ? (
                <div className="text-center py-16">
                  <span className="text-6xl mb-4 block">🛒</span>
                  <p className="text-muted-foreground">Tu carrito esta vacio</p>
                  <p className="text-sm text-muted-foreground">Agrega productos del menu</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.product.id} className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                    <span className="text-2xl">{item.product.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{item.product.name}</p>
                      <p className="text-[#FE4F04] font-bold text-sm">
                        {formatPrice(item.product.price * item.quantity)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className="w-7 h-7 rounded-full"
                        onClick={() =>
                          item.quantity === 1
                            ? removeFromCart(item.product.id)
                            : updateCartQuantity(item.product.id, item.quantity - 1)
                        }
                      >
                        {item.quantity === 1 ? (
                          <Trash2 className="w-3 h-3 text-red-500" />
                        ) : (
                          <Minus className="w-3 h-3" />
                        )}
                      </Button>
                      <span className="font-bold text-sm w-5 text-center">{item.quantity}</span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="w-7 h-7 rounded-full"
                        onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t p-4 space-y-3 bg-white">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-semibold">{formatPrice(cartTotal)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">IVA (16%)</span>
                  <span className="font-semibold">{formatPrice(tax)}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between font-bold text-lg">
                  <span>Total</span>
                  <span className="text-[#FE4F04]">{formatPrice(totalWithTax)}</span>
                </div>

                <Button
                  className="w-full bg-[#FE4F04] hover:bg-[#C73D00] text-white font-bold rounded-xl py-6"
                  onClick={handleOnlinePayment}
                >
                  <CreditCard className="w-5 h-5 mr-2" />
                  Pagar en línea
                </Button>

                <Button
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl py-5"
                  onClick={handleWhatsAppOrder}
                >
                  <MessageCircle className="w-5 h-5 mr-2" />
                  Pedir por WhatsApp
                </Button>

                <Button
                  variant="outline"
                  className="w-full rounded-xl text-red-500 hover:text-red-600 hover:bg-red-50"
                  onClick={clearCart}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Vaciar Carrito
                </Button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Checkout Dialog */}
      <Dialog open={showCheckout} onOpenChange={setShowCheckout}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#FE4F04]">
              <CreditCard className="w-5 h-5" />
              {checkoutStep === 'info' ? 'Datos de Entrega' : 'Confirmar Pago'}
            </DialogTitle>
          </DialogHeader>

          {checkoutStep === 'info' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="customer-name" className="flex items-center gap-1">
                  <User className="w-3.5 h-3.5" /> Nombre
                </Label>
                <Input
                  id="customer-name"
                  placeholder="Tu nombre"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="customer-phone" className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" /> Teléfono
                </Label>
                <Input
                  id="customer-phone"
                  placeholder="951 123 4567"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="customer-email" className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" /> Email (para comprobante)
                </Label>
                <Input
                  id="customer-email"
                  type="email"
                  placeholder="tu@email.com"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Tipo de Entrega</Label>
                <Select value={deliveryType} onValueChange={setDeliveryType}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en_local">
                      <span className="flex items-center gap-2">
                        <UtensilsCrossed className="w-4 h-4" /> En local
                      </span>
                    </SelectItem>
                    <SelectItem value="para_llevar">
                      <span className="flex items-center gap-2">
                        <ShoppingBag className="w-4 h-4" /> Para llevar
                      </span>
                    </SelectItem>
                    <SelectItem value="domicilio">
                      <span className="flex items-center gap-2">
                        <Truck className="w-4 h-4" /> Domicilio
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Order summary */}
              <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                <p className="font-semibold text-sm mb-2">Resumen del pedido:</p>
                {cart.map((item) => (
                  <div key={item.product.id} className="flex justify-between text-sm">
                    <span>{item.quantity}x {item.product.emoji} {item.product.name}</span>
                    <span className="font-medium">{formatPrice(item.product.price * item.quantity)}</span>
                  </div>
                ))}
                <Separator />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Subtotal</span>
                  <span>{formatPrice(cartTotal)}</span>
                </div>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>IVA (16%)</span>
                  <span>{formatPrice(tax)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold">
                  <span>Total</span>
                  <span className="text-[#FE4F04]">{formatPrice(totalWithTax)}</span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="ghost"
              onClick={() => setShowCheckout(false)}
            >
              Cancelar
            </Button>
            <Button
              className="bg-[#FE4F04] hover:bg-[#C73D00] text-white font-bold rounded-xl"
              onClick={handleProceedToPayment}
              disabled={createPreference.isPending || createWebOrder.isPending}
            >
              {(createPreference.isPending || createWebOrder.isPending) ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Procesando...
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 mr-2" />
                  Pagar {formatPrice(totalWithTax)}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Success Dialog */}
      <Dialog open={showPaymentSuccess} onOpenChange={setShowPaymentSuccess}>
        <DialogContent className="sm:max-w-sm text-center">
          <div className="py-6">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold mb-2">¡Pedido Confirmado!</h2>
            <p className="text-muted-foreground mb-1">
              Tu pedido ha sido recibido exitosamente.
            </p>
            <p className="text-sm text-muted-foreground">
              Recibirás confirmación pronto. ¡Gracias por tu preferencia! 🍕
            </p>
          </div>
          <DialogFooter>
            <Button
              className="w-full bg-[#FE4F04] hover:bg-[#C73D00] text-white font-bold rounded-xl"
              onClick={() => setShowPaymentSuccess(false)}
            >
              Aceptar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bottom spacing for cart button */}
      {cartCount > 0 && <div className="h-20" />}
    </div>
  );
}

// Menu Product Card - now receives data as props
function MenuProductCard({ product, cart, addToCart, updateCartQuantity, removeFromCart, compact = false }: {
  product: ApiProduct;
  cart: CartItem[];
  addToCart: (p: ApiProduct) => void;
  updateCartQuantity: (id: string, q: number) => void;
  removeFromCart: (id: string) => void;
  compact?: boolean;
}) {
  const cartItem = cart.find(item => item.product.id === product.id);

  return (
    <Card className="group hover:shadow-md transition-all duration-200 border-0 bg-white overflow-hidden">
      <CardContent className={compact ? 'p-3' : 'p-4'}>
        <div className={`${compact ? 'w-10 h-10 text-2xl' : 'w-14 h-14 text-3xl'} rounded-xl bg-[#FFF6ED] flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
          {product.emoji}
        </div>
        <h3 className={`font-bold ${compact ? 'text-xs' : 'text-sm'} leading-tight mb-1 line-clamp-2`}>
          {product.name}
        </h3>
        {!compact && product.description && (
          <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{product.description}</p>
        )}
        <div className="flex items-center justify-between mt-2">
          <span className={`font-bold ${compact ? 'text-sm' : 'text-lg'} text-[#FE4F04]`}>
            {formatPrice(product.price)}
          </span>
          {cartItem ? (
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="w-7 h-7 rounded-full border-[#FE4F04] text-[#FE4F04]"
                onClick={() =>
                  cartItem.quantity === 1
                    ? removeFromCart(product.id)
                    : updateCartQuantity(product.id, cartItem.quantity - 1)
                }
              >
                {cartItem.quantity === 1 ? <Trash2 className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
              </Button>
              <span className="font-bold text-sm w-5 text-center">{cartItem.quantity}</span>
              <Button
                size="icon"
                className="w-7 h-7 rounded-full bg-[#FE4F04] hover:bg-[#C73D00] text-white"
                onClick={() => addToCart(product)}
              >
                <Plus className="w-3 h-3" />
              </Button>
            </div>
          ) : (
            <Button
              size="icon"
              className={`${compact ? 'w-7 h-7' : 'w-8 h-8'} rounded-full bg-[#FE4F04] hover:bg-[#C73D00] text-white`}
              onClick={() => addToCart(product)}
            >
              <Plus className={compact ? 'w-3 h-3' : 'w-4 h-4'} />
            </Button>
          )}
        </div>
        {product.featured && (
          <Badge className="mt-2 bg-yellow-100 text-yellow-700 text-[10px] border-0">
            <Star className="w-3 h-3 mr-1 fill-yellow-500 text-yellow-500" />
            Destacado
          </Badge>
        )}
      </CardContent>
    </Card>
  );
}
