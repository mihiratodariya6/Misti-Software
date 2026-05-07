import { useState } from "react";
import { Search, Plus, Minus, Trash2, ShoppingCart, CreditCard, Banknote, Smartphone, QrCode, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListProducts,
  useListCustomers,
  useCreateSale,
  getListProductsQueryKey,
} from "@workspace/api-client-react";
import type { Product } from "@workspace/api-client-react";

interface CartItem {
  product: Product;
  quantity: number;
  discount: number;
}

const paymentMethods = [
  { value: "cash", label: "Cash", icon: Banknote },
  { value: "card", label: "Card", icon: CreditCard },
  { value: "upi", label: "UPI", icon: Smartphone },
  { value: "qr", label: "QR Code", icon: QrCode },
];

export default function POS() {
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "card" | "upi" | "qr">("cash");
  const [customerId, setCustomerId] = useState<string>("walkin");
  const [globalDiscount, setGlobalDiscount] = useState(0);
  const [success, setSuccess] = useState<{ invoiceNumber: string; total: number } | null>(null);

  const qc = useQueryClient();
  const { data: products } = useListProducts({ search: search || undefined });
  const { data: customers } = useListCustomers();
  const createSale = useCreateSale();

  function addToCart(product: Product) {
    setCart(prev => {
      const existing = prev.find(i => i.product.id === product.id);
      if (existing) {
        return prev.map(i =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1, discount: 0 }];
    });
  }

  function updateQty(productId: number, delta: number) {
    setCart(prev =>
      prev
        .map(i => i.product.id === productId ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i)
        .filter(i => i.quantity > 0)
    );
  }

  function removeItem(productId: number) {
    setCart(prev => prev.filter(i => i.product.id !== productId));
  }

  const subtotal = cart.reduce((sum, i) => sum + i.product.sellingPrice * i.quantity - i.discount, 0);
  const gstAmount = cart.reduce((sum, i) => {
    const lineTotal = i.product.sellingPrice * i.quantity - i.discount;
    return sum + lineTotal * (i.product.gstRate / 100);
  }, 0);
  const totalAmount = subtotal + gstAmount - globalDiscount;

  async function checkout() {
    if (cart.length === 0) {
      toast.error("Cart is empty");
      return;
    }

    createSale.mutate(
      {
        data: {
          customerId: customerId !== "walkin" ? parseInt(customerId) : undefined,
          discountAmount: globalDiscount,
          paymentMethod,
          items: cart.map(i => ({
            productId: i.product.id,
            quantity: i.quantity,
            discount: i.discount,
          })),
        },
      },
      {
        onSuccess: (sale) => {
          toast.success(`Sale completed! Invoice: ${sale.invoiceNumber}`);
          setSuccess({ invoiceNumber: sale.invoiceNumber, total: sale.totalAmount });
          setCart([]);
          setGlobalDiscount(0);
          setCustomerId("walkin");
          qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
        },
        onError: () => toast.error("Failed to process sale"),
      }
    );
  }

  if (success) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" data-testid="pos-success">
        <Card className="max-w-sm w-full text-center p-8">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-emerald-400" />
          </div>
          <h2 className="text-xl font-bold mb-2">Sale Complete!</h2>
          <p className="text-muted-foreground text-sm mb-1">Invoice: {success.invoiceNumber}</p>
          <p className="text-2xl font-bold text-primary mb-6">₹{success.total.toFixed(2)}</p>
          <Button onClick={() => setSuccess(null)} className="w-full" data-testid="new-sale">
            New Sale
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 h-[calc(100vh-9rem)]" data-testid="pos-page">
      {/* Products Panel */}
      <div className="lg:col-span-3 flex flex-col gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search products by name or SKU..."
            className="pl-9"
            data-testid="pos-search"
          />
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {products?.map(p => (
              <button
                key={p.id}
                onClick={() => addToCart(p)}
                data-testid={`pos-product-${p.id}`}
                disabled={p.quantity === 0}
                className="text-left p-3 rounded-xl border border-border bg-card hover:border-primary/50 hover:bg-primary/5 transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                  <ShoppingCart className="w-4 h-4 text-primary" />
                </div>
                <p className="text-sm font-medium text-foreground leading-tight line-clamp-2">{p.name}</p>
                <p className="text-xs text-muted-foreground mt-1">{p.sku}</p>
                <div className="flex items-center justify-between mt-2">
                  <p className="text-sm font-bold text-primary">₹{p.sellingPrice.toFixed(2)}</p>
                  <Badge variant={p.quantity === 0 ? "destructive" : "secondary"} className="text-xs">
                    {p.quantity} {p.unit}
                  </Badge>
                </div>
              </button>
            ))}
          </div>
          {(products?.length ?? 0) === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <ShoppingCart className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No products found</p>
            </div>
          )}
        </div>
      </div>

      {/* Cart Panel */}
      <div className="lg:col-span-2 flex flex-col gap-3">
        <Card className="flex-1 flex flex-col overflow-hidden">
          <CardHeader className="pb-3 shrink-0">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-primary" />
              Cart ({cart.length} items)
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-3 space-y-2">
            {cart.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">Add items to cart</p>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.product.id} data-testid={`cart-item-${item.product.id}`} className="flex items-center gap-2 p-2 rounded-lg bg-secondary/40">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.product.name}</p>
                    <p className="text-xs text-muted-foreground">₹{item.product.sellingPrice.toFixed(2)} each</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => updateQty(item.product.id, -1)}>
                      <Minus className="w-3 h-3" />
                    </Button>
                    <span className="text-sm font-bold w-6 text-center">{item.quantity}</span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => updateQty(item.product.id, 1)}>
                      <Plus className="w-3 h-3" />
                    </Button>
                  </div>
                  <p className="text-sm font-bold w-16 text-right shrink-0">₹{(item.product.sellingPrice * item.quantity).toFixed(2)}</p>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive shrink-0" onClick={() => removeItem(item.product.id)}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Checkout Card */}
        <Card className="shrink-0">
          <CardContent className="p-4 space-y-3">
            {/* Customer */}
            <Select value={customerId} onValueChange={setCustomerId}>
              <SelectTrigger className="h-8 text-xs" data-testid="select-customer">
                <SelectValue placeholder="Select customer (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="walkin">Walk-in Customer</SelectItem>
                {customers?.map(c => (
                  <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Discount */}
            <div className="flex items-center gap-2">
              <label className="text-xs text-muted-foreground w-20 shrink-0">Discount (₹)</label>
              <Input
                type="number"
                value={globalDiscount}
                onChange={e => setGlobalDiscount(Number(e.target.value))}
                className="h-8 text-xs"
                min="0"
                data-testid="input-discount"
              />
            </div>

            <Separator />

            {/* Totals */}
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>GST</span><span>₹{gstAmount.toFixed(2)}</span>
              </div>
              {globalDiscount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Discount</span><span>-₹{globalDiscount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-foreground text-base pt-1">
                <span>Total</span><span className="text-primary">₹{totalAmount.toFixed(2)}</span>
              </div>
            </div>

            <Separator />

            {/* Payment Method */}
            <div className="grid grid-cols-4 gap-1">
              {paymentMethods.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => setPaymentMethod(value as typeof paymentMethod)}
                  data-testid={`payment-${value}`}
                  className={`flex flex-col items-center gap-1 p-2 rounded-lg text-xs font-medium transition-all border ${
                    paymentMethod === value
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:border-primary/50"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>

            <Button
              onClick={checkout}
              disabled={cart.length === 0 || createSale.isPending}
              className="w-full"
              size="lg"
              data-testid="checkout-button"
            >
              <Check className="w-4 h-4 mr-2" />
              {createSale.isPending ? "Processing..." : `Checkout ₹${totalAmount.toFixed(2)}`}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
