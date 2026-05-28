'use client';

import { useState, useMemo } from 'react';
import { useCategories, useProducts, useOrders, useDashboard, useToggleProductAvailability, useUpdateOrderStatus, useCreateProduct, useUpdateProduct, useDeleteProduct, useCreateCategory, useUpdateCategory, useDeleteCategory, formatPrice, type ApiProduct, type ApiCategory } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Clock,
  Package,
  Star,
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  ChefHat,
  Truck,
  Search,
  Loader2,
  Plus,
  Pencil,
  Trash2,
  FolderPlus,
} from 'lucide-react';

type AdminTab = 'overview' | 'orders' | 'products' | 'categories';

interface ProductFormData {
  name: string;
  price: string;
  description: string;
  emoji: string;
  categoryId: string;
  imageUrl: string;
  available: boolean;
  featured: boolean;
  sortOrder: string;
}

interface CategoryFormData {
  name: string;
  emoji: string;
  description: string;
  sortOrder: string;
  active: boolean;
}

const emptyProductForm: ProductFormData = {
  name: '',
  price: '',
  description: '',
  emoji: '🍕',
  categoryId: '',
  imageUrl: '',
  available: true,
  featured: false,
  sortOrder: '0',
};

const emptyCategoryForm: CategoryFormData = {
  name: '',
  emoji: '🍽️',
  description: '',
  sortOrder: '0',
  active: true,
};

export default function AdminDashboardSection({ userName }: { userName: string }) {
  const { data: categories = [], isLoading: catLoading } = useCategories();
  const { data: productsData = [], isLoading: prodLoading } = useProducts();
  const { data: ordersData, isLoading: ordersLoading } = useOrders({ limit: 100 });
  const { data: dashboard, isLoading: dashLoading } = useDashboard('today');
  const toggleAvailability = useToggleProductAvailability();
  const updateOrderStatus = useUpdateOrderStatus();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const orders = ordersData?.orders || [];
  const managedProducts = productsData;

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [dashPeriod, setDashPeriod] = useState<string>('today');

  // Product CRUD state
  const [showProductDialog, setShowProductDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ApiProduct | null>(null);
  const [productForm, setProductForm] = useState<ProductFormData>(emptyProductForm);
  const [deleteProductId, setDeleteProductId] = useState<string | null>(null);

  // Category CRUD state
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ApiCategory | null>(null);
  const [categoryForm, setCategoryForm] = useState<CategoryFormData>(emptyCategoryForm);
  const [deleteCategoryId, setDeleteCategoryId] = useState<string | null>(null);

  // Use dashboard API data
  const stats = dashboard;

  // Filtered orders
  const filteredOrders = useMemo(() => {
    let result = [...orders];
    if (orderFilter !== 'all') {
      result = result.filter(o => o.status === orderFilter);
    }
    if (orderSearch) {
      const q = orderSearch.toLowerCase();
      result = result.filter(
        o =>
          o.customerName.toLowerCase().includes(q) ||
          o.orderNumber.toString().includes(q) ||
          (o.customerPhone && o.customerPhone.includes(q))
      );
    }
    return result;
  }, [orders, orderFilter, orderSearch]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pendiente': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'preparando': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'listo': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'entregado': return 'bg-gray-100 text-gray-600 border-gray-200';
      case 'cancelado': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-600 border-gray-200';
    }
  };

  const getDeliveryIcon = (type: string) => {
    switch (type) {
      case 'domicilio': return <Truck className="w-3 h-3" />;
      case 'para_llevar': return <ShoppingBag className="w-3 h-3" />;
      default: return <ChefHat className="w-3 h-3" />;
    }
  };

  // Product CRUD handlers
  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setProductForm(emptyProductForm);
    setShowProductDialog(true);
  };

  const handleOpenEditProduct = (product: ApiProduct) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      price: String(product.price),
      description: product.description || '',
      emoji: product.emoji,
      categoryId: product.categoryId,
      imageUrl: product.imageUrl || '',
      available: product.available,
      featured: product.featured,
      sortOrder: String(product.sortOrder),
    });
    setShowProductDialog(true);
  };

  const handleSaveProduct = async () => {
    if (!productForm.name || !productForm.price || !productForm.categoryId) return;

    const data = {
      name: productForm.name,
      price: parseFloat(productForm.price),
      description: productForm.description || undefined,
      emoji: productForm.emoji,
      categoryId: productForm.categoryId,
      imageUrl: productForm.imageUrl || undefined,
      available: productForm.available,
      featured: productForm.featured,
      sortOrder: parseInt(productForm.sortOrder) || 0,
    };

    if (editingProduct) {
      await updateProduct.mutateAsync({ id: editingProduct.id, ...data });
    } else {
      await createProduct.mutateAsync(data);
    }
    setShowProductDialog(false);
  };

  const handleDeleteProduct = async () => {
    if (!deleteProductId) return;
    await deleteProduct.mutateAsync(deleteProductId);
    setDeleteProductId(null);
  };

  // Category CRUD handlers
  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setCategoryForm(emptyCategoryForm);
    setShowCategoryDialog(true);
  };

  const handleOpenEditCategory = (cat: ApiCategory) => {
    setEditingCategory(cat);
    setCategoryForm({
      name: cat.name,
      emoji: cat.emoji,
      description: cat.description || '',
      sortOrder: String(cat.sortOrder),
      active: cat.active,
    });
    setShowCategoryDialog(true);
  };

  const handleSaveCategory = async () => {
    if (!categoryForm.name) return;

    const data = {
      name: categoryForm.name,
      emoji: categoryForm.emoji,
      description: categoryForm.description || undefined,
      sortOrder: parseInt(categoryForm.sortOrder) || 0,
      active: categoryForm.active,
    };

    if (editingCategory) {
      await updateCategory.mutateAsync({ id: editingCategory.id, ...data });
    } else {
      await createCategory.mutateAsync(data);
    }
    setShowCategoryDialog(false);
  };

  const handleDeleteCategory = async () => {
    if (!deleteCategoryId) return;
    await deleteCategory.mutateAsync(deleteCategoryId);
    setDeleteCategoryId(null);
  };

  const isLoading = catLoading || prodLoading || ordersLoading || dashLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#FE4F04] mx-auto mb-3" />
          <p className="text-muted-foreground">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Dashboard Header */}
      <div className="bg-white border-b px-4 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#FE4F04]" />
              Dashboard Admin
            </h1>
            <p className="text-sm text-muted-foreground">Nito&apos;s Pizza — Tlacolula de Matamoros</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:inline">{userName}</span>
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl text-red-500 hover:text-red-700 hover:bg-red-50"
              onClick={() => {
                localStorage.removeItem('nitopos_user');
                window.location.href = '/login';
              }}
            >
              Salir
            </Button>
          </div>
          <div className="flex gap-2 flex-wrap">
            {(['overview', 'orders', 'products', 'categories'] as const).map((tab) => (
              <Button
                key={tab}
                variant={activeTab === tab ? 'default' : 'outline'}
                size="sm"
                className={`rounded-xl ${
                  activeTab === tab ? 'bg-[#FE4F04] hover:bg-[#C73D00]' : ''
                }`}
                onClick={() => setActiveTab(tab)}
              >
                {tab === 'overview' && <TrendingUp className="w-4 h-4 mr-1" />}
                {tab === 'orders' && <ShoppingBag className="w-4 h-4 mr-1" />}
                {tab === 'products' && <Package className="w-4 h-4 mr-1" />}
                {tab === 'categories' && <FolderPlus className="w-4 h-4 mr-1" />}
                {tab === 'overview' ? 'Resumen' : tab === 'orders' ? 'Órdenes' : tab === 'products' ? 'Productos' : 'Categorías'}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-4">
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && stats && (
          <div className="space-y-6">
            {/* Period selector */}
            <div className="flex gap-2">
              {['today', 'week', 'month'].map((p) => (
                <Button
                  key={p}
                  variant={dashPeriod === p ? 'default' : 'outline'}
                  size="sm"
                  className={`rounded-xl ${dashPeriod === p ? 'bg-[#FE4F04] hover:bg-[#C73D00]' : ''}`}
                  onClick={() => setDashPeriod(p)}
                >
                  {p === 'today' ? 'Hoy' : p === 'week' ? 'Semana' : 'Mes'}
                </Button>
              ))}
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
                      <DollarSign className="w-5 h-5 text-orange-600" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold">${stats.totalRevenue.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Ventas {dashPeriod === 'today' ? 'hoy' : dashPeriod === 'week' ? 'semana' : 'mes'}</p>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                      <ShoppingBag className="w-5 h-5 text-emerald-600" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold">{stats.totalOrders}</p>
                  <p className="text-xs text-muted-foreground">Órdenes {dashPeriod === 'today' ? 'hoy' : dashPeriod === 'week' ? 'semana' : 'mes'}</p>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                      <Clock className="w-5 h-5 text-blue-600" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold">${stats.avgTicket}</p>
                  <p className="text-xs text-muted-foreground">Ticket promedio</p>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-purple-600" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold">{stats.activeOrders}</p>
                  <p className="text-xs text-muted-foreground">Órdenes activas</p>
                </CardContent>
              </Card>
            </div>

            {/* Revenue Chart + Top Products */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="md:col-span-2 border-0 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-semibold">Ventas de la Semana</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-end gap-2 h-48">
                    {stats.revenueByDay.map((day, i) => {
                      const maxRevenue = Math.max(...stats.revenueByDay.map(d => d.revenue), 1);
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1">
                          <span className="text-xs text-muted-foreground font-medium">
                            ${day.revenue > 0 ? day.revenue.toLocaleString() : '0'}
                          </span>
                          <div
                            className="w-full rounded-t-lg bg-gradient-to-t from-[#FE4F04] to-[#FF6B35] transition-all duration-500 min-h-[4px]"
                            style={{ height: `${Math.max((day.revenue / maxRevenue) * 160, 4)}px` }}
                          />
                          <span className="text-xs text-muted-foreground">{day.day}</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                    Top Productos
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {stats.topProducts.map((product, i) => (
                      <div key={product.name} className="flex items-center gap-3">
                        <span className="text-sm font-bold text-muted-foreground w-5">
                          {i + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{product.name}</p>
                          <div className="w-full bg-gray-100 rounded-full h-1.5 mt-1">
                            <div
                              className="bg-[#FE4F04] h-1.5 rounded-full"
                              style={{
                                width: `${stats.topProducts[0] ? (product.count / stats.topProducts[0].count) * 100 : 0}%`,
                              }}
                            />
                          </div>
                        </div>
                        <span className="text-sm font-bold text-[#FE4F04]">{product.count}</span>
                      </div>
                    ))}
                    {stats.topProducts.length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-4">Sin datos aún</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Orders Quick View */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold">Órdenes Recientes</CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[#FE4F04]"
                    onClick={() => setActiveTab('orders')}
                  >
                    Ver todas <ArrowUpRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {orders.slice(0, 8).map((order) => (
                    <div
                      key={order.id}
                      className="flex items-center justify-between bg-gray-50 rounded-xl p-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-sm">
                          {getDeliveryIcon(order.deliveryType)}
                        </div>
                        <div>
                          <p className="text-sm font-medium">#{order.orderNumber} — {order.customerName}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(order.createdAt).toLocaleString('es-MX', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={`${getStatusColor(order.status)} text-[10px] border`}>
                          {order.status}
                        </Badge>
                        <span className="font-bold text-sm">${order.total}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nombre, número o teléfono..."
                  className="pl-9 rounded-xl"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                />
              </div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar">
                {['all', 'pendiente', 'preparando', 'listo', 'entregado', 'cancelado'].map((status) => (
                  <Button
                    key={status}
                    variant={orderFilter === status ? 'default' : 'outline'}
                    size="sm"
                    className={`rounded-xl whitespace-nowrap ${
                      orderFilter === status ? 'bg-[#FE4F04] hover:bg-[#C73D00]' : ''
                    }`}
                    onClick={() => setOrderFilter(status)}
                  >
                    {status === 'all' ? 'Todos' : status.charAt(0).toUpperCase() + status.slice(1)}
                  </Button>
                ))}
              </div>
            </div>

            <Card className="border-0 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Orden</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Items</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredOrders.slice(0, 20).map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-bold">#{order.orderNumber}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-sm">{order.customerName}</p>
                            <p className="text-xs text-muted-foreground">{order.customerPhone || 'N/A'}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-xs">
                            {getDeliveryIcon(order.deliveryType)}
                            {order.deliveryType === 'domicilio' ? 'Domicilio' : order.deliveryType === 'para_llevar' ? 'Para llevar' : 'En local'}
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="text-sm">{order.items.length} items</p>
                        </TableCell>
                        <TableCell className="font-bold">${order.total}</TableCell>
                        <TableCell>
                          <Badge className={`${getStatusColor(order.status)} text-xs border`}>
                            {order.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(order.createdAt).toLocaleString('es-MX', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </TableCell>
                        <TableCell>
                          <select
                            className="text-xs bg-white border rounded-lg px-2 py-1"
                            value={order.status}
                            onChange={(e) => updateOrderStatus.mutate({ id: order.id, status: e.target.value })}
                          >
                            <option value="pendiente">Pendiente</option>
                            <option value="preparando">Preparando</option>
                            <option value="listo">Listo</option>
                            <option value="entregado">Entregado</option>
                            <option value="cancelado">Cancelado</option>
                          </select>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Productos ({managedProducts.length})</h2>
              <Button
                className="bg-[#FE4F04] hover:bg-[#C73D00] text-white font-bold rounded-xl"
                onClick={handleOpenAddProduct}
              >
                <Plus className="w-4 h-4 mr-2" />
                Agregar Producto
              </Button>
            </div>

            <Card className="border-0 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Producto</TableHead>
                      <TableHead>Categoría</TableHead>
                      <TableHead>Precio</TableHead>
                      <TableHead>Destacado</TableHead>
                      <TableHead>Disponible</TableHead>
                      <TableHead>Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {managedProducts.map((product) => {
                      const cat = categories.find(c => c.id === product.categoryId);
                      return (
                        <TableRow key={product.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="text-xl">{product.emoji}</span>
                              <div>
                                <p className="font-medium text-sm">{product.name}</p>
                                {product.description && (
                                  <p className="text-xs text-muted-foreground line-clamp-1">{product.description}</p>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-xs">
                              {cat?.emoji} {cat?.name || 'Sin categoría'}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-bold text-[#FE4F04]">
                            {formatPrice(product.price)}
                          </TableCell>
                          <TableCell>
                            {product.featured ? (
                              <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={product.available}
                                onCheckedChange={() => toggleAvailability.mutate({ id: product.id, available: !product.available })}
                              />
                              {product.available ? (
                                <CheckCircle2 className="w-4 h-4 text-green-500" />
                              ) : (
                                <XCircle className="w-4 h-4 text-red-400" />
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-8 h-8 text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                                onClick={() => handleOpenEditProduct(product)}
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-8 h-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                                onClick={() => setDeleteProductId(product.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </div>
        )}

        {/* CATEGORIES TAB */}
        {activeTab === 'categories' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Categorías ({categories.length})</h2>
              <Button
                className="bg-[#FE4F04] hover:bg-[#C73D00] text-white font-bold rounded-xl"
                onClick={handleOpenAddCategory}
              >
                <Plus className="w-4 h-4 mr-2" />
                Agregar Categoría
              </Button>
            </div>

            <Card className="border-0 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Categoría</TableHead>
                      <TableHead>Descripción</TableHead>
                      <TableHead>Productos</TableHead>
                      <TableHead>Orden</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {categories.map((cat) => (
                      <TableRow key={cat.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="text-xl">{cat.emoji}</span>
                            <span className="font-medium">{cat.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {cat.description || '—'}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs">
                            {cat._count?.products || 0}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{cat.sortOrder}</TableCell>
                        <TableCell>
                          <Badge className={cat.active ? 'bg-emerald-100 text-emerald-700 border-0' : 'bg-red-100 text-red-700 border-0'}>
                            {cat.active ? 'Activa' : 'Inactiva'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="w-8 h-8 text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                              onClick={() => handleOpenEditCategory(cat)}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="w-8 h-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                              onClick={() => setDeleteCategoryId(cat.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* Product Create/Edit Dialog */}
      <Dialog open={showProductDialog} onOpenChange={setShowProductDialog}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="w-5 h-5 text-[#FE4F04]" />
              {editingProduct ? 'Editar Producto' : 'Agregar Producto'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label htmlFor="prod-name">Nombre *</Label>
                <Input
                  id="prod-name"
                  placeholder="Nombre del producto"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="prod-price">Precio *</Label>
                <Input
                  id="prod-price"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={productForm.price}
                  onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="prod-emoji">Emoji</Label>
                <Input
                  id="prod-emoji"
                  placeholder="🍕"
                  value={productForm.emoji}
                  onChange={(e) => setProductForm({ ...productForm, emoji: e.target.value })}
                />
              </div>

              <div className="space-y-2 col-span-2">
                <Label htmlFor="prod-category">Categoría *</Label>
                <Select
                  value={productForm.categoryId}
                  onValueChange={(value) => setProductForm({ ...productForm, categoryId: value })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Seleccionar categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.emoji} {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 col-span-2">
                <Label htmlFor="prod-desc">Descripción</Label>
                <Textarea
                  id="prod-desc"
                  placeholder="Descripción del producto"
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  rows={2}
                />
              </div>

              <div className="space-y-2 col-span-2">
                <Label htmlFor="prod-image">URL de Imagen</Label>
                <Input
                  id="prod-image"
                  placeholder="https://..."
                  value={productForm.imageUrl}
                  onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="prod-sort">Orden</Label>
                <Input
                  id="prod-sort"
                  type="number"
                  placeholder="0"
                  value={productForm.sortOrder}
                  onChange={(e) => setProductForm({ ...productForm, sortOrder: e.target.value })}
                />
              </div>

              <div className="space-y-3 flex items-end gap-6 pt-2">
                <div className="flex items-center gap-2">
                  <Switch
                    id="prod-available"
                    checked={productForm.available}
                    onCheckedChange={(checked) => setProductForm({ ...productForm, available: checked })}
                  />
                  <Label htmlFor="prod-available">Disponible</Label>
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    id="prod-featured"
                    checked={productForm.featured}
                    onCheckedChange={(checked) => setProductForm({ ...productForm, featured: checked })}
                  />
                  <Label htmlFor="prod-featured">Destacado</Label>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" onClick={() => setShowProductDialog(false)}>
              Cancelar
            </Button>
            <Button
              className="bg-[#FE4F04] hover:bg-[#C73D00] text-white font-bold rounded-xl"
              onClick={handleSaveProduct}
              disabled={!productForm.name || !productForm.price || !productForm.categoryId || createProduct.isPending || updateProduct.isPending}
            >
              {(createProduct.isPending || updateProduct.isPending) ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : null}
              {editingProduct ? 'Guardar Cambios' : 'Crear Producto'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Product Delete Confirmation */}
      <AlertDialog open={!!deleteProductId} onOpenChange={() => setDeleteProductId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar producto?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. El producto será eliminado permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={handleDeleteProduct}
              disabled={deleteProduct.isPending}
            >
              {deleteProduct.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Category Create/Edit Dialog */}
      <Dialog open={showCategoryDialog} onOpenChange={setShowCategoryDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderPlus className="w-5 h-5 text-[#FE4F04]" />
              {editingCategory ? 'Editar Categoría' : 'Agregar Categoría'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cat-name">Nombre *</Label>
              <Input
                id="cat-name"
                placeholder="Nombre de la categoría"
                value={categoryForm.name}
                onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cat-emoji">Emoji</Label>
                <Input
                  id="cat-emoji"
                  placeholder="🍽️"
                  value={categoryForm.emoji}
                  onChange={(e) => setCategoryForm({ ...categoryForm, emoji: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="cat-sort">Orden</Label>
                <Input
                  id="cat-sort"
                  type="number"
                  placeholder="0"
                  value={categoryForm.sortOrder}
                  onChange={(e) => setCategoryForm({ ...categoryForm, sortOrder: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="cat-desc">Descripción</Label>
              <Textarea
                id="cat-desc"
                placeholder="Descripción de la categoría"
                value={categoryForm.description}
                onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                rows={2}
              />
            </div>

            <div className="flex items-center gap-2">
              <Switch
                id="cat-active"
                checked={categoryForm.active}
                onCheckedChange={(checked) => setCategoryForm({ ...categoryForm, active: checked })}
              />
              <Label htmlFor="cat-active">Activa</Label>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" onClick={() => setShowCategoryDialog(false)}>
              Cancelar
            </Button>
            <Button
              className="bg-[#FE4F04] hover:bg-[#C73D00] text-white font-bold rounded-xl"
              onClick={handleSaveCategory}
              disabled={!categoryForm.name || createCategory.isPending || updateCategory.isPending}
            >
              {(createCategory.isPending || updateCategory.isPending) ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : null}
              {editingCategory ? 'Guardar Cambios' : 'Crear Categoría'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Category Delete Confirmation */}
      <AlertDialog open={!!deleteCategoryId} onOpenChange={() => setDeleteCategoryId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar categoría?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. La categoría y todos sus productos serán eliminados permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={handleDeleteCategory}
              disabled={deleteCategory.isPending}
            >
              {deleteCategory.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
