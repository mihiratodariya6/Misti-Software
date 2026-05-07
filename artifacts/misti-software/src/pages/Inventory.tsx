import { useState } from "react";
import { Plus, Search, Edit2, Trash2, Package, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListProducts,
  useListCategories,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
  getListProductsQueryKey,
} from "@workspace/api-client-react";
import type { Product } from "@workspace/api-client-react";

const productSchema = z.object({
  name: z.string().min(1, "Required"),
  sku: z.string().min(1, "Required"),
  barcode: z.string().optional(),
  categoryId: z.string().optional(),
  description: z.string().optional(),
  costPrice: z.coerce.number().min(0),
  sellingPrice: z.coerce.number().min(0),
  quantity: z.coerce.number().int().min(0),
  minStockLevel: z.coerce.number().int().min(0),
  unit: z.string().min(1, "Required"),
  gstRate: z.coerce.number().min(0),
  expiryDate: z.string().optional(),
});

type ProductForm = z.infer<typeof productSchema>;

export default function Inventory() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [showLowStock, setShowLowStock] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);

  const qc = useQueryClient();

  const params = {
    search: search || undefined,
    categoryId: categoryFilter !== "all" ? parseInt(categoryFilter) : undefined,
    lowStock: showLowStock || undefined,
  };

  const { data: products, isLoading } = useListProducts(params);
  const { data: categories } = useListCategories();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const form = useForm<ProductForm>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      sku: "",
      barcode: "",
      categoryId: "",
      description: "",
      costPrice: 0,
      sellingPrice: 0,
      quantity: 0,
      minStockLevel: 10,
      unit: "pcs",
      gstRate: 18,
      expiryDate: "",
    },
  });

  function openCreate() {
    setEditProduct(null);
    form.reset({
      name: "", sku: "", barcode: "", categoryId: "", description: "",
      costPrice: 0, sellingPrice: 0, quantity: 0, minStockLevel: 10,
      unit: "pcs", gstRate: 18, expiryDate: "",
    });
    setDialogOpen(true);
  }

  function openEdit(p: Product) {
    setEditProduct(p);
    form.reset({
      name: p.name,
      sku: p.sku,
      barcode: p.barcode ?? "",
      categoryId: p.categoryId ? String(p.categoryId) : "",
      description: p.description ?? "",
      costPrice: p.costPrice,
      sellingPrice: p.sellingPrice,
      quantity: p.quantity,
      minStockLevel: p.minStockLevel,
      unit: p.unit,
      gstRate: p.gstRate,
      expiryDate: p.expiryDate ?? "",
    });
    setDialogOpen(true);
  }

  async function onSubmit(vals: ProductForm) {
    const payload = {
      ...vals,
      categoryId: vals.categoryId ? parseInt(vals.categoryId) : undefined,
      barcode: vals.barcode || undefined,
      description: vals.description || undefined,
      expiryDate: vals.expiryDate || undefined,
    };

    if (editProduct) {
      updateProduct.mutate(
        { id: editProduct.id, data: payload },
        {
          onSuccess: () => {
            toast.success("Product updated");
            qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
            setDialogOpen(false);
          },
          onError: () => toast.error("Failed to update product"),
        }
      );
    } else {
      createProduct.mutate(
        { data: payload },
        {
          onSuccess: () => {
            toast.success("Product created");
            qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
            setDialogOpen(false);
          },
          onError: () => toast.error("Failed to create product"),
        }
      );
    }
  }

  function handleDelete(id: number) {
    deleteProduct.mutate(
      { id },
      {
        onSuccess: () => {
          toast.success("Product deleted");
          qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
        },
        onError: () => toast.error("Failed to delete product"),
      }
    );
  }

  const isLow = (p: Product) => p.quantity <= p.minStockLevel;

  return (
    <div className="space-y-5" data-testid="inventory-page">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search products..."
            className="pl-9"
            data-testid="search-products"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-44" data-testid="filter-category">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories?.map(c => (
              <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant={showLowStock ? "default" : "outline"}
          size="sm"
          onClick={() => setShowLowStock(!showLowStock)}
          data-testid="toggle-low-stock"
          className="gap-2"
        >
          <AlertTriangle className="w-4 h-4" />
          Low Stock
        </Button>
        <Button onClick={openCreate} className="gap-2" data-testid="add-product">
          <Plus className="w-4 h-4" />
          Add Product
        </Button>
      </div>

      {/* Products Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Product</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">SKU</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Category</th>
                  <th className="text-right px-4 py-3 text-muted-foreground font-medium">Cost</th>
                  <th className="text-right px-4 py-3 text-muted-foreground font-medium">Price</th>
                  <th className="text-right px-4 py-3 text-muted-foreground font-medium">Stock</th>
                  <th className="text-center px-4 py-3 text-muted-foreground font-medium">GST</th>
                  <th className="text-center px-4 py-3 text-muted-foreground font-medium">Status</th>
                  <th className="text-right px-4 py-3 text-muted-foreground font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b border-border/50">
                      {Array.from({ length: 9 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-full" /></td>
                      ))}
                    </tr>
                  ))
                  : products?.map(p => (
                    <tr key={p.id} data-testid={`product-row-${p.id}`} className={`border-b border-border/50 hover:bg-secondary/30 transition-colors ${isLow(p) ? "bg-amber-500/5" : ""}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                            <Package className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{p.name}</p>
                            {p.barcode && <p className="text-xs text-muted-foreground">{p.barcode}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{p.sku}</td>
                      <td className="px-4 py-3 text-muted-foreground">{p.categoryName ?? "—"}</td>
                      <td className="px-4 py-3 text-right text-muted-foreground">₹{p.costPrice.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right font-medium text-foreground">₹{p.sellingPrice.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={`font-medium ${isLow(p) ? "text-amber-400" : "text-foreground"}`}>
                          {p.quantity} {p.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-muted-foreground">{p.gstRate}%</td>
                      <td className="px-4 py-3 text-center">
                        {isLow(p)
                          ? <Badge variant="destructive" className="text-xs">Low Stock</Badge>
                          : <Badge variant="secondary" className="text-xs text-emerald-400">In Stock</Badge>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(p)} data-testid={`edit-product-${p.id}`}>
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(p.id)} data-testid={`delete-product-${p.id}`} className="text-destructive hover:text-destructive">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {!isLoading && (products?.length ?? 0) === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No products found. Add your first product.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Product Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editProduct ? "Edit Product" : "Add Product"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Product Name</FormLabel>
                    <FormControl><Input {...field} placeholder="e.g. Amul Milk 1L" data-testid="input-product-name" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="sku" render={({ field }) => (
                  <FormItem>
                    <FormLabel>SKU</FormLabel>
                    <FormControl><Input {...field} placeholder="MLK-001" data-testid="input-sku" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="barcode" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Barcode</FormLabel>
                    <FormControl><Input {...field} placeholder="8901234567890" data-testid="input-barcode" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="categoryId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="input-category">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories?.map(c => (
                          <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="unit" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unit</FormLabel>
                    <FormControl><Input {...field} placeholder="pcs" data-testid="input-unit" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="costPrice" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cost Price (₹)</FormLabel>
                    <FormControl><Input {...field} type="number" step="0.01" data-testid="input-cost-price" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="sellingPrice" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Selling Price (₹)</FormLabel>
                    <FormControl><Input {...field} type="number" step="0.01" data-testid="input-selling-price" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="quantity" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stock Quantity</FormLabel>
                    <FormControl><Input {...field} type="number" data-testid="input-quantity" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="minStockLevel" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Min Stock Level</FormLabel>
                    <FormControl><Input {...field} type="number" data-testid="input-min-stock" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="gstRate" render={({ field }) => (
                  <FormItem>
                    <FormLabel>GST Rate (%)</FormLabel>
                    <FormControl><Input {...field} type="number" step="0.5" data-testid="input-gst-rate" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="expiryDate" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Expiry Date</FormLabel>
                    <FormControl><Input {...field} type="date" data-testid="input-expiry-date" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createProduct.isPending || updateProduct.isPending} data-testid="submit-product">
                  {editProduct ? "Update" : "Create"} Product
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
