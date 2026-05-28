'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useCategories, useProducts, useOrders, useCreateOrder, useUpdateOrderStatus, formatPrice, type ApiProduct, type ApiCategory } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Banknote,
  Smartphone,
  ShoppingBag,
  Truck,
  UtensilsCrossed,
  Receipt,
  CheckCircle2,
  Clock,
  ChefHat,
  CalendarCheck,
  ChevronLeft,
  Bell,
  BellRing,
  X,
  Volume2,
  Loader2,
} from 'lucide-react';

type DeliveryType = 'domicilio' | 'para_llevar' | 'en_local';
type PaymentMethod = 'efectivo' | 'tarjeta' | 'transferencia';
type PosTab = 'new-order' | 'orders' | 'reservations';

interface LocalCartItem {
  product: ApiProduct;
  quantity: number;
}

interface NewOrderNotification {
  id: string;
  orderNumber: number;
  customerName: string;
  total: number;
  status: string;
  source: string;
  deliveryType: string;
  items: { name: string; quantity: number; price: number }[];
}

export default function PossSystemSection({ userRole, userName }: { userRole: string; userName: string }) {
  const isAdmin = userRole === 'admin';
  const { data: categories = [], isLoading: catLoading } = useCategories();
  const { data: allProducts = [], isLoading: prodLoading } = useProducts();
  const { data: ordersData, isLoading: ordersLoading } = useOrders({ limit: 100 });
  const createOrderMutation = useCreateOrder();
  const updateOrderStatusMutation = useUpdateOrderStatus();

  const orders = ordersData?.orders || [];

  const [activeTab, setActiveTab] = useState<PosTab>('new-order');
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [currentOrder, setCurrentOrder] = useState<LocalCartItem[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('en_local');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [lastOrderNumber, setLastOrderNumber] = useState(0);

  // Real-time notification state
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [notifications, setNotifications] = useState<NewOrderNotification[]>([]);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [hasNewNotif, setHasNewNotif] = useState(false);

  // Set initial active category (using useMemo to avoid setState in effect)
  const effectiveCategory = activeCategory || (categories.length > 0 ? categories[0].id : '');

  // Connect to socket.io
  useEffect(() => {
    // In production (Railway): Socket.io is integrated in the same server at /api/socket.io
    // In development sandbox: use XTransformPort to reach the mini-service
    const isDevSandbox = typeof window !== 'undefined' && window.location.hostname !== 'localhost' && !window.location.hostname.includes('railway');
    const socketPath = isDevSandbox ? '/?XTransformPort=3003' : '/api/socket.io';

    const socketInstance = io({
      path: socketPath,
      transports: ['websocket', 'polling'],
      forceNew: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
      timeout: 10000,
    });

    socketRef.current = socketInstance;

    socketInstance.on('connect', () => {
      console.log('[POS] Connected to notification server');
      setIsConnected(true);
      socketInstance.emit('join-pos');
    });

    socketInstance.on('disconnect', () => {
      console.log('[POS] Disconnected from notification server');
      setIsConnected(false);
    });

    socketInstance.on('new-order', (orderData: NewOrderNotification) => {
      console.log('[POS] New order notification received:', orderData);
      setNotifications(prev => [orderData, ...prev]);
      setHasNewNotif(true);

      // Play notification sound using Web Audio API
      try {
        const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.frequency.value = 880;
        oscillator.type = 'sine';
        gainNode.gain.value = 0.3;
        oscillator.start();
        setTimeout(() => {
          oscillator.stop();
          const osc2 = audioCtx.createOscillator();
          const gain2 = audioCtx.createGain();
          osc2.connect(gain2);
          gain2.connect(audioCtx.destination);
          osc2.frequency.value = 1100;
          osc2.type = 'sine';
          gain2.gain.value = 0.3;
          osc2.start();
          setTimeout(() => osc2.stop(), 200);
        }, 200);
      } catch {
        // Audio not available, that's ok
      }
    });

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  const dismissNotification = useCallback((orderId: string) => {
    setNotifications(prev => prev.filter(n => n.id !== orderId));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
    setHasNewNotif(false);
  }, []);

  const activeCategories = categories.filter(c => c.active);
  const categoryProducts = allProducts.filter(p => p.categoryId === effectiveCategory && p.available);

  const subtotal = currentOrder.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const tax = Math.round(subtotal * 0.16);
  const total = subtotal + tax;

  const addToOrder = (product: ApiProduct) => {
    setCurrentOrder(prev => {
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

  const updateOrderQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCurrentOrder(prev => prev.filter(item => item.product.id !== productId));
    } else {
      setCurrentOrder(prev =>
        prev.map(item =>
          item.product.id === productId ? { ...item, quantity } : item
        )
      );
    }
  };

  const removeFromOrder = (productId: string) => {
    setCurrentOrder(prev => prev.filter(item => item.product.id !== productId));
  };

  const newOrder = () => {
    setCurrentOrder([]);
    setCustomerName('');
    setCustomerPhone('');
    setDeliveryType('en_local');
    setPaymentMethod('efectivo');
  };

  const handleCharge = () => {
    if (currentOrder.length === 0) return;
    setShowPaymentDialog(true);
  };

  const confirmOrder = async () => {
    try {
      const result = await createOrderMutation.mutateAsync({
        customerName: customerName || 'Cliente walk-in',
        customerPhone: customerPhone || undefined,
        deliveryType,
        paymentMethod,
        source: 'pos',
        items: currentOrder.map(item => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
      });
      setLastOrderNumber(result.orderNumber);
      setShowPaymentDialog(false);
      setShowSuccessDialog(true);
      newOrder();
    } catch (error) {
      console.error('Error creating order:', error);
    }
  };

  const handleUpdateOrderStatus = (orderId: string, status: string) => {
    updateOrderStatusMutation.mutate({ id: orderId, status });
  };

  const activeOrders = orders.filter(o => ['pendiente', 'preparando', 'listo'].includes(o.status));

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pendiente': return 'bg-yellow-100 text-yellow-700';
      case 'preparando': return 'bg-blue-100 text-blue-700';
      case 'listo': return 'bg-green-100 text-green-700';
      case 'entregado': return 'bg-gray-100 text-gray-600';
      case 'cancelado': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pendiente': return <Clock className="w-3 h-3" />;
      case 'preparando': return <ChefHat className="w-3 h-3" />;
      case 'listo': return <CheckCircle2 className="w-3 h-3" />;
      default: return null;
    }
  };

  const isLoading = catLoading || prodLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#1a1a2e] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#FE4F04] mx-auto mb-3" />
          <p className="text-gray-400">Cargando POS...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#1a1a2e] text-gray-100 flex flex-col h-screen">
      {/* POS Header */}
      <div className="bg-[#16213e] border-b border-white/10 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/nitos-logo.png" alt="Nito's Pizza" className="w-8 h-8 rounded-lg" />
          <div>
            <h1 className="font-bold text-white text-lg">Nito&apos;s Pizza</h1>
            <p className="text-xs text-gray-400">Punto de Venta</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-xs text-gray-400">Ordenes Activas</p>
            <p className="font-bold text-[#FE4F04]">{activeOrders.length}</p>
          </div>

          {/* Notification Bell */}
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              className={`relative ${hasNewNotif ? 'text-yellow-400 animate-pulse' : 'text-gray-400 hover:text-white'} hover:bg-white/10 rounded-xl`}
              onClick={() => { setShowNotifPanel(!showNotifPanel); setHasNewNotif(false); }}
            >
              {hasNewNotif ? <BellRing className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
              {notifications.length > 0 && (
                <Badge className="absolute -top-1 -right-1 w-5 h-5 p-0 flex items-center justify-center bg-[#FE4F04] text-white text-[10px] rounded-full">
                  {notifications.length}
                </Badge>
              )}
            </Button>
            <div className={`absolute bottom-0 right-0 w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
          </div>

          {/* User info & role badge */}
          <div className="hidden sm:flex items-center gap-2 text-sm">
            <span className="text-gray-400">{userName}</span>
            <Badge className={`${isAdmin ? 'bg-purple-500' : 'bg-blue-500'} text-white text-[10px] border-0`}>
              {isAdmin ? 'Admin' : 'Caja'}
            </Badge>
          </div>

          <Button
            variant="ghost"
            className="text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl text-sm"
            onClick={() => {
              localStorage.removeItem('nitopos_user');
              window.location.href = '/login';
            }}
          >
            Salir
          </Button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-[#16213e] border-b border-white/10 px-4 py-2 flex gap-1">
        <Button
          variant="ghost"
          size="sm"
          className={`rounded-xl ${activeTab === 'new-order' ? 'bg-[#FE4F04] text-white hover:bg-[#C73D00]' : 'text-gray-400 hover:text-white hover:bg-white/10'}`}
          onClick={() => setActiveTab('new-order')}
        >
          <Receipt className="w-4 h-4 mr-2" />
          Nueva Orden
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className={`rounded-xl ${activeTab === 'orders' ? 'bg-[#FE4F04] text-white hover:bg-[#C73D00]' : 'text-gray-400 hover:text-white hover:bg-white/10'}`}
          onClick={() => setActiveTab('orders')}
        >
          <ShoppingBag className="w-4 h-4 mr-2" />
          Ordenes
          {activeOrders.length > 0 && (
            <Badge className="ml-2 bg-yellow-400 text-black text-[10px]">{activeOrders.length}</Badge>
          )}
        </Button>
      </div>

      {/* Notification Panel */}
      {showNotifPanel && (
        <div className="bg-[#16213e] border-b border-white/10 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#FE4F04]" />
              Notificaciones en Tiempo Real
              <Badge className={`text-[10px] ${isConnected ? 'bg-green-500' : 'bg-red-500'} text-white border-0`}>
                {isConnected ? 'Conectado' : 'Desconectado'}
              </Badge>
            </h3>
            <div className="flex items-center gap-2">
              {notifications.length > 0 && (
                <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white text-xs" onClick={clearAllNotifications}>
                  Limpiar todo
                </Button>
              )}
              <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white w-6 h-6" onClick={() => setShowNotifPanel(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-4">No hay notificaciones nuevas</p>
            ) : (
              notifications.map((notif) => (
                <div key={notif.id} className="bg-[#1a1a2e] rounded-xl p-3 border border-[#FE4F04]/30 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#FE4F04]/20 flex items-center justify-center">
                      <Volume2 className="w-5 h-5 text-[#FE4F04]" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">¡Nueva Orden #{notif.orderNumber}!</p>
                      <p className="text-xs text-gray-400">
                        {notif.customerName} — {notif.deliveryType === 'domicilio' ? '🚚 Domicilio' : notif.deliveryType === 'para_llevar' ? '🛍️ Para llevar' : '🪑 En local'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {notif.items.map(i => `${i.quantity}x ${i.name}`).join(' • ')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-[#FE4F04]">{formatPrice(notif.total)}</span>
                    <Badge className="bg-yellow-100 text-yellow-700 text-[10px] border-0">Nueva</Badge>
                    <Button variant="ghost" size="icon" className="w-6 h-6 text-gray-400 hover:text-white" onClick={() => dismissNotification(notif.id)}>
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab content */}
      {activeTab === 'new-order' && (
        <div className="flex flex-1 overflow-hidden">
          {/* Left: Product Selection */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Category tabs */}
            <div className="bg-[#16213e] border-b border-white/10 px-4 py-2">
              <div className="flex gap-2 overflow-x-auto no-scrollbar">
                {activeCategories.map((cat) => (
                  <Button
                    key={cat.id}
                    variant="ghost"
                    size="sm"
                    className={`rounded-xl whitespace-nowrap flex-shrink-0 ${
                      effectiveCategory === cat.id
                        ? 'bg-[#FE4F04] text-white hover:bg-[#C73D00]'
                        : 'text-gray-400 hover:text-white hover:bg-white/10'
                    }`}
                    onClick={() => setActiveCategory(cat.id)}
                  >
                    {cat.emoji} {cat.name}
                  </Button>
                ))}
              </div>
            </div>

            {/* Product grid */}
            <div className="flex-1 overflow-y-auto p-4">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                {categoryProducts.map((product) => {
                  const inOrder = currentOrder.find(item => item.product.id === product.id);
                  return (
                    <button
                      key={product.id}
                      className={`relative bg-[#16213e] rounded-xl p-4 text-left hover:bg-[#1a2745] transition-colors border ${
                        inOrder ? 'border-[#FE4F04]' : 'border-white/5'
                      }`}
                      onClick={() => addToOrder(product)}
                    >
                      <div className="text-3xl mb-2">{product.emoji}</div>
                      <h3 className="font-semibold text-sm text-white leading-tight mb-1">{product.name}</h3>
                      <p className="font-bold text-[#FE4F04]">{formatPrice(product.price)}</p>
                      {inOrder && (
                        <Badge className="absolute top-2 right-2 bg-[#FE4F04] text-white text-xs w-6 h-6 p-0 flex items-center justify-center rounded-full">
                          {inOrder.quantity}
                        </Badge>
                      )}
                    </button>
                  );
                })}
                {categoryProducts.length === 0 && (
                  <div className="col-span-full text-center py-8 text-gray-500">
                    No hay productos en esta categoría
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Order Panel */}
          <div className="w-96 bg-[#16213e] border-l border-white/10 flex flex-col overflow-hidden hidden md:flex">
            {/* Customer Info */}
            <div className="p-4 border-b border-white/10 space-y-3">
              <h2 className="font-bold text-white flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#FE4F04]" />
                Nueva Orden
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  placeholder="Nombre del cliente"
                  className="bg-[#1a1a2e] border-white/10 text-white placeholder:text-gray-500 text-sm"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
                <Input
                  placeholder="Telefono"
                  className="bg-[#1a1a2e] border-white/10 text-white placeholder:text-gray-500 text-sm"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                />
              </div>
              <RadioGroup
                value={deliveryType}
                onValueChange={(v) => setDeliveryType(v as DeliveryType)}
                className="flex gap-2"
              >
                <div className="flex items-center space-x-1.5">
                  <RadioGroupItem value="en_local" id="local" className="border-white/20 text-[#FE4F04]" />
                  <Label htmlFor="local" className="text-xs text-gray-300 flex items-center gap-1 cursor-pointer">
                    <UtensilsCrossed className="w-3 h-3" /> En local
                  </Label>
                </div>
                <div className="flex items-center space-x-1.5">
                  <RadioGroupItem value="para_llevar" id="llevar" className="border-white/20 text-[#FE4F04]" />
                  <Label htmlFor="llevar" className="text-xs text-gray-300 flex items-center gap-1 cursor-pointer">
                    <ShoppingBag className="w-3 h-3" /> Para llevar
                  </Label>
                </div>
                <div className="flex items-center space-x-1.5">
                  <RadioGroupItem value="domicilio" id="domicilio" className="border-white/20 text-[#FE4F04]" />
                  <Label htmlFor="domicilio" className="text-xs text-gray-300 flex items-center gap-1 cursor-pointer">
                    <Truck className="w-3 h-3" /> Domicilio
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* Order Items */}
            <div className="flex-1 overflow-y-auto p-4">
              {currentOrder.length === 0 ? (
                <div className="text-center py-16">
                  <Receipt className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                  <p className="text-gray-500">Agrega productos a la orden</p>
                  <p className="text-xs text-gray-600 mt-1">Toca los productos del menu</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {currentOrder.map((item) => (
                    <div key={item.product.id} className="bg-[#1a1a2e] rounded-lg p-3 flex items-center gap-3">
                      <span className="text-lg">{item.product.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white font-medium truncate">{item.product.name}</p>
                        <p className="text-xs text-[#FE4F04]">{formatPrice(item.product.price * item.quantity)}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-6 h-6 rounded-full text-gray-400 hover:text-white hover:bg-white/10"
                          onClick={() => updateOrderQuantity(item.product.id, item.quantity - 1)}
                        >
                          <Minus className="w-3 h-3" />
                        </Button>
                        <span className="text-sm font-bold text-white w-5 text-center">{item.quantity}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-6 h-6 rounded-full text-gray-400 hover:text-white hover:bg-white/10"
                          onClick={() => updateOrderQuantity(item.product.id, item.quantity + 1)}
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-6 h-6 rounded-full text-red-400 hover:text-red-300 hover:bg-red-500/10"
                          onClick={() => removeFromOrder(item.product.id)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Totals and Actions */}
            <div className="border-t border-white/10 p-4 space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-sm text-gray-400">
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-400">
                  <span>IVA (16%)</span>
                  <span>{formatPrice(tax)}</span>
                </div>
                <Separator className="bg-white/10" />
                <div className="flex justify-between font-bold text-lg text-white">
                  <span>Total</span>
                  <span className="text-[#FE4F04]">{formatPrice(total)}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1 border-white/20 text-gray-300 hover:text-white hover:bg-white/10 rounded-xl"
                  onClick={newOrder}
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Limpiar
                </Button>
                <Button
                  className="flex-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl py-5"
                  onClick={handleCharge}
                  disabled={currentOrder.length === 0}
                >
                  <CreditCard className="w-5 h-5 mr-2" />
                  Cobrar {formatPrice(total)}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="flex-1 overflow-y-auto p-4">
          <div className="max-w-4xl mx-auto space-y-4">
            {orders.length === 0 ? (
              <div className="text-center py-16">
                <Receipt className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <p className="text-gray-500">No hay ordenes aun</p>
              </div>
            ) : (
              orders.map((order) => (
                <Card key={order.id} className="bg-[#16213e] border-white/10">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <span className="text-lg font-bold text-white">#{order.orderNumber}</span>
                        <Badge className={`${getStatusColor(order.status)} border-0 flex items-center gap-1`}>
                          {getStatusIcon(order.status)}
                          {order.status}
                        </Badge>
                        <span className="text-xs text-gray-400">
                          {order.deliveryType === 'domicilio' ? '🚚 Domicilio' : order.deliveryType === 'para_llevar' ? '🛍️ Para llevar' : '🪑 En local'}
                        </span>
                        {order.source === 'menu_web' && (
                          <Badge className="bg-purple-100 text-purple-700 border-0 text-[10px]">Web</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#FE4F04]">{formatPrice(order.total)}</span>
                        <select
                          className="bg-[#1a1a2e] text-xs text-gray-300 border border-white/10 rounded-lg px-2 py-1"
                          value={order.status}
                          onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                        >
                          <option value="pendiente">Pendiente</option>
                          <option value="preparando">Preparando</option>
                          <option value="listo">Listo</option>
                          <option value="entregado">Entregado</option>
                          {/* SOLO ADMIN puede cancelar comandas - mesero NO */}
                          {isAdmin && <option value="cancelado">Cancelado</option>}
                        </select>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-300">{order.customerName}</p>
                        <p className="text-xs text-gray-500">
                          {order.items.map(i => `${i.quantity}x ${i.product?.name || 'Producto'}`).join(' • ')}
                        </p>
                      </div>
                      <p className="text-xs text-gray-500">
                        {new Date(order.createdAt).toLocaleString('es-MX', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' })}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {/* Mobile Order Bar */}
      {activeTab === 'new-order' && (
        <div className="md:hidden bg-[#16213e] border-t border-white/10 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-400">
              {currentOrder.length} items
            </span>
            <span className="font-bold text-[#FE4F04]">{formatPrice(total)}</span>
          </div>
          <Button
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl"
            onClick={handleCharge}
            disabled={currentOrder.length === 0}
          >
            <CreditCard className="w-4 h-4 mr-2" />
            Cobrar {formatPrice(total)}
          </Button>
        </div>
      )}

      {/* Payment Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent className="bg-[#16213e] text-white border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">Metodo de Pago</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <RadioGroup
              value={paymentMethod}
              onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
              className="space-y-2"
            >
              <div className="flex items-center space-x-3 bg-[#1a1a2e] rounded-xl p-4 cursor-pointer">
                <RadioGroupItem value="efectivo" id="efectivo" className="border-white/20 text-[#FE4F04]" />
                <Label htmlFor="efectivo" className="flex items-center gap-3 cursor-pointer flex-1">
                  <Banknote className="w-5 h-5 text-green-400" />
                  <div>
                    <p className="text-white font-medium">Efectivo</p>
                    <p className="text-xs text-gray-400">Pago en efectivo</p>
                  </div>
                </Label>
              </div>
              <div className="flex items-center space-x-3 bg-[#1a1a2e] rounded-xl p-4 cursor-pointer">
                <RadioGroupItem value="tarjeta" id="tarjeta" className="border-white/20 text-[#FE4F04]" />
                <Label htmlFor="tarjeta" className="flex items-center gap-3 cursor-pointer flex-1">
                  <CreditCard className="w-5 h-5 text-blue-400" />
                  <div>
                    <p className="text-white font-medium">Tarjeta</p>
                    <p className="text-xs text-gray-400">Pago con tarjeta</p>
                  </div>
                </Label>
              </div>
              <div className="flex items-center space-x-3 bg-[#1a1a2e] rounded-xl p-4 cursor-pointer">
                <RadioGroupItem value="transferencia" id="transferencia" className="border-white/20 text-[#FE4F04]" />
                <Label htmlFor="transferencia" className="flex items-center gap-3 cursor-pointer flex-1">
                  <Smartphone className="w-5 h-5 text-purple-400" />
                  <div>
                    <p className="text-white font-medium">Transferencia</p>
                    <p className="text-xs text-gray-400">Transferencia bancaria</p>
                  </div>
                </Label>
              </div>
            </RadioGroup>

            <div className="bg-[#1a1a2e] rounded-xl p-4">
              <div className="flex justify-between text-sm text-gray-400 mb-1">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-400 mb-2">
                <span>IVA (16%)</span>
                <span>{formatPrice(tax)}</span>
              </div>
              <Separator className="bg-white/10 mb-2" />
              <div className="flex justify-between font-bold text-xl">
                <span>Total</span>
                <span className="text-[#FE4F04]">{formatPrice(total)}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              className="text-gray-400 hover:text-white"
              onClick={() => setShowPaymentDialog(false)}
            >
              Cancelar
            </Button>
            <Button
              className="bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl"
              onClick={confirmOrder}
              disabled={createOrderMutation.isPending}
            >
              {createOrderMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
              Confirmar Pago
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Success Dialog */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="bg-[#16213e] text-white border-white/10 text-center">
          <div className="py-6">
            <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-10 h-10 text-green-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Orden Confirmada!</h2>
            <p className="text-gray-400 mb-1">Orden #{lastOrderNumber}</p>
            <p className="text-sm text-gray-400 mt-2">
              {deliveryType === 'domicilio' ? '🚚 Domicilio' : deliveryType === 'para_llevar' ? '🛍️ Para llevar' : '🪑 En local'} - {paymentMethod === 'efectivo' ? '💵 Efectivo' : paymentMethod === 'tarjeta' ? '💳 Tarjeta' : '📱 Transferencia'}
            </p>
          </div>
          <DialogFooter>
            <Button
              className="w-full bg-[#FE4F04] hover:bg-[#C73D00] text-white font-bold rounded-xl"
              onClick={() => setShowSuccessDialog(false)}
            >
              Aceptar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
