import { useState } from "react";
import { Receipt, Eye, Calendar, CreditCard } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  useListSales,
  useGetSale,
  getGetSaleQueryKey,
} from "@workspace/api-client-react";

function SaleDetailModal({ saleId, onClose }: { saleId: number | null; onClose: () => void }) {
  const { data: sale, isLoading } = useGetSale(saleId ?? 0, {
    query: { enabled: saleId != null, queryKey: getGetSaleQueryKey(saleId ?? 0) },
  });

  return (
    <Dialog open={saleId != null} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-primary" />
            Invoice Details
          </DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}
          </div>
        ) : sale ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Invoice No.</p>
                <p className="font-mono font-medium">{sale.invoiceNumber}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Date</p>
                <p className="font-medium">{new Date(sale.createdAt).toLocaleDateString("en-IN")}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Customer</p>
                <p className="font-medium">{sale.customerName ?? "Walk-in"}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Payment</p>
                <Badge variant="secondary" className="capitalize">{sale.paymentMethod}</Badge>
              </div>
            </div>
            <Separator />
            <div className="space-y-2">
              {sale.items.map(item => (
                <div key={item.id} data-testid={`sale-item-${item.id}`} className="flex justify-between text-sm">
                  <div>
                    <p className="font-medium">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.quantity} x ₹{item.unitPrice.toFixed(2)} | GST: {item.gstRate}%
                    </p>
                  </div>
                  <p className="font-medium">₹{item.total.toFixed(2)}</p>
                </div>
              ))}
            </div>
            <Separator />
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span><span>₹{sale.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>GST</span><span>₹{sale.gstAmount.toFixed(2)}</span>
              </div>
              {sale.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Discount</span><span>-₹{sale.discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-base text-primary">
                <span>Total</span><span>₹{sale.totalAmount.toFixed(2)}</span>
              </div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

const paymentColors: Record<string, string> = {
  cash: "bg-emerald-500/20 text-emerald-400",
  card: "bg-blue-500/20 text-blue-400",
  upi: "bg-purple-500/20 text-purple-400",
  qr: "bg-amber-500/20 text-amber-400",
};

export default function Sales() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedSaleId, setSelectedSaleId] = useState<number | null>(null);

  const { data: sales, isLoading } = useListSales({
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  const totalRevenue = sales?.reduce((s, sale) => s + sale.totalAmount, 0) ?? 0;

  return (
    <div className="space-y-5" data-testid="sales-page">
      {/* Summary Card */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Orders</p>
            <p className="text-2xl font-bold">{isLoading ? "—" : (sales?.length ?? 0)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Revenue</p>
            <p className="text-2xl font-bold text-primary">
              {isLoading ? "—" : `₹${totalRevenue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Avg Order Value</p>
            <p className="text-2xl font-bold">
              {isLoading || !sales?.length ? "—" : `₹${(totalRevenue / sales.length).toFixed(0)}`}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-muted-foreground" />
          <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-40 h-9 text-sm" data-testid="filter-start-date" />
          <span className="text-muted-foreground text-sm">to</span>
          <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-40 h-9 text-sm" data-testid="filter-end-date" />
        </div>
        {(startDate || endDate) && (
          <Button variant="ghost" size="sm" onClick={() => { setStartDate(""); setEndDate(""); }}>Clear</Button>
        )}
      </div>

      {/* Sales Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Invoice</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Customer</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Date</th>
                  <th className="text-center px-4 py-3 text-muted-foreground font-medium">Payment</th>
                  <th className="text-right px-4 py-3 text-muted-foreground font-medium">GST</th>
                  <th className="text-right px-4 py-3 text-muted-foreground font-medium">Total</th>
                  <th className="text-right px-4 py-3 text-muted-foreground font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b border-border/50">
                      {Array.from({ length: 7 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-full" /></td>
                      ))}
                    </tr>
                  ))
                  : sales?.map(sale => (
                    <tr key={sale.id} data-testid={`sale-row-${sale.id}`} className="border-b border-border/50 hover:bg-secondary/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Receipt className="w-4 h-4 text-primary shrink-0" />
                          <span className="font-mono text-xs font-medium">{sale.invoiceNumber}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{sale.customerName ?? "Walk-in"}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(sale.createdAt).toLocaleDateString("en-IN")}
                        <br />
                        <span className="text-xs opacity-70">{new Date(sale.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${paymentColors[sale.paymentMethod] ?? "bg-secondary text-muted-foreground"}`}>
                          {sale.paymentMethod}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground text-xs">₹{sale.gstAmount.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right font-bold text-primary">₹{sale.totalAmount.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="icon" onClick={() => setSelectedSaleId(sale.id)} data-testid={`view-sale-${sale.id}`}>
                          <Eye className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {!isLoading && (sales?.length ?? 0) === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <CreditCard className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No sales yet. Start billing from the POS page.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <SaleDetailModal saleId={selectedSaleId} onClose={() => setSelectedSaleId(null)} />
    </div>
  );
}
