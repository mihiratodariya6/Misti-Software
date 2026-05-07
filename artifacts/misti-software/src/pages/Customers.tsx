import { useState } from "react";
import { Plus, Edit2, Trash2, Search, Users, Star, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListCustomers,
  useCreateCustomer,
  useUpdateCustomer,
  useDeleteCustomer,
  getListCustomersQueryKey,
} from "@workspace/api-client-react";
import type { Customer } from "@workspace/api-client-react";

const customerSchema = z.object({
  name: z.string().min(1, "Required"),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().optional(),
});

type CustomerForm = z.infer<typeof customerSchema>;

export default function Customers() {
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);

  const qc = useQueryClient();
  const { data: customers, isLoading } = useListCustomers({ search: search || undefined });
  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer();
  const deleteCustomer = useDeleteCustomer();

  const form = useForm<CustomerForm>({
    resolver: zodResolver(customerSchema),
    defaultValues: { name: "", phone: "", email: "", address: "" },
  });

  function openCreate() {
    setEditCustomer(null);
    form.reset({ name: "", phone: "", email: "", address: "" });
    setDialogOpen(true);
  }

  function openEdit(c: Customer) {
    setEditCustomer(c);
    form.reset({ name: c.name, phone: c.phone ?? "", email: c.email ?? "", address: c.address ?? "" });
    setDialogOpen(true);
  }

  async function onSubmit(vals: CustomerForm) {
    const payload = {
      name: vals.name,
      phone: vals.phone || undefined,
      email: vals.email || undefined,
      address: vals.address || undefined,
    };
    if (editCustomer) {
      updateCustomer.mutate({ id: editCustomer.id, data: payload }, {
        onSuccess: () => { toast.success("Customer updated"); qc.invalidateQueries({ queryKey: getListCustomersQueryKey() }); setDialogOpen(false); },
        onError: () => toast.error("Failed to update"),
      });
    } else {
      createCustomer.mutate({ data: payload }, {
        onSuccess: () => { toast.success("Customer added"); qc.invalidateQueries({ queryKey: getListCustomersQueryKey() }); setDialogOpen(false); },
        onError: () => toast.error("Failed to add customer"),
      });
    }
  }

  function handleDelete(id: number) {
    deleteCustomer.mutate({ id }, {
      onSuccess: () => { toast.success("Customer deleted"); qc.invalidateQueries({ queryKey: getListCustomersQueryKey() }); },
      onError: () => toast.error("Failed to delete"),
    });
  }

  return (
    <div className="space-y-5" data-testid="customers-page">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search customers..." className="pl-9" data-testid="search-customers" />
        </div>
        <Button onClick={openCreate} className="gap-2" data-testid="add-customer">
          <Plus className="w-4 h-4" />
          Add Customer
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => <Card key={i}><CardContent className="p-5"><Skeleton className="h-24 w-full" /></CardContent></Card>)
          : customers?.map(c => (
            <Card key={c.id} data-testid={`customer-card-${c.id}`} className="hover:border-primary/50 transition-colors">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(c)} data-testid={`edit-customer-${c.id}`}><Edit2 className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(c.id)} data-testid={`delete-customer-${c.id}`}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
                <h3 className="font-semibold text-foreground mb-1">{c.name}</h3>
                {c.phone && <p className="text-xs text-muted-foreground">{c.phone}</p>}
                {c.email && <p className="text-xs text-muted-foreground truncate">{c.email}</p>}
                <div className="flex items-center gap-3 mt-3 pt-3 border-t border-border">
                  <div className="flex items-center gap-1 text-xs text-amber-400">
                    <Star className="w-3.5 h-3.5" />
                    <span className="font-medium">{c.loyaltyPoints} pts</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>{c.totalOrders} orders</span>
                  </div>
                  <span className="text-xs font-medium text-primary ml-auto">₹{c.totalPurchases.toFixed(0)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
      </div>

      {!isLoading && (customers?.length ?? 0) === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>No customers yet. Add your first customer.</p>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editCustomer ? "Edit Customer" : "Add Customer"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl><Input {...field} placeholder="Customer name" data-testid="input-customer-name" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="phone" render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone</FormLabel>
                  <FormControl><Input {...field} placeholder="9876543210" data-testid="input-customer-phone" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="email" render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl><Input {...field} placeholder="email@example.com" data-testid="input-customer-email" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="address" render={({ field }) => (
                <FormItem>
                  <FormLabel>Address</FormLabel>
                  <FormControl><Input {...field} placeholder="Full address" data-testid="input-customer-address" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createCustomer.isPending || updateCustomer.isPending} data-testid="submit-customer">
                  {editCustomer ? "Update" : "Add"} Customer
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
