import { useState } from "react";
import { Plus, Edit2, Trash2, TrendingDown, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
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
  useListExpenses,
  useCreateExpense,
  useUpdateExpense,
  useDeleteExpense,
  getListExpensesQueryKey,
} from "@workspace/api-client-react";
import type { Expense } from "@workspace/api-client-react";

const CATEGORIES = ["Utilities", "Payroll", "Rent", "Operations", "Maintenance", "Marketing", "Supplies", "Other"];

const expenseSchema = z.object({
  title: z.string().min(1, "Required"),
  category: z.string().min(1, "Required"),
  amount: z.coerce.number().min(0),
  date: z.string().min(1, "Required"),
  description: z.string().optional(),
});

type ExpenseForm = z.infer<typeof expenseSchema>;

const catColors: Record<string, string> = {
  Utilities: "bg-blue-500/20 text-blue-400",
  Payroll: "bg-purple-500/20 text-purple-400",
  Rent: "bg-amber-500/20 text-amber-400",
  Operations: "bg-emerald-500/20 text-emerald-400",
  Maintenance: "bg-orange-500/20 text-orange-400",
  Marketing: "bg-pink-500/20 text-pink-400",
  Supplies: "bg-teal-500/20 text-teal-400",
  Other: "bg-secondary text-muted-foreground",
};

export default function Expenses() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editExpense, setEditExpense] = useState<Expense | null>(null);

  const qc = useQueryClient();
  const { data: expenses, isLoading } = useListExpenses({
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });
  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense();
  const deleteExpense = useDeleteExpense();

  const total = expenses?.reduce((s, e) => s + e.amount, 0) ?? 0;

  const byCategory = expenses?.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] ?? 0) + e.amount;
    return acc;
  }, {} as Record<string, number>);

  const form = useForm<ExpenseForm>({
    resolver: zodResolver(expenseSchema),
    defaultValues: { title: "", category: "", amount: 0, date: new Date().toISOString().slice(0, 10), description: "" },
  });

  function openCreate() {
    setEditExpense(null);
    form.reset({ title: "", category: "", amount: 0, date: new Date().toISOString().slice(0, 10), description: "" });
    setDialogOpen(true);
  }

  function openEdit(e: Expense) {
    setEditExpense(e);
    form.reset({ title: e.title, category: e.category, amount: e.amount, date: e.date, description: e.description ?? "" });
    setDialogOpen(true);
  }

  async function onSubmit(vals: ExpenseForm) {
    const payload = { ...vals, description: vals.description || undefined, amount: vals.amount };
    if (editExpense) {
      updateExpense.mutate({ id: editExpense.id, data: payload }, {
        onSuccess: () => { toast.success("Expense updated"); qc.invalidateQueries({ queryKey: getListExpensesQueryKey() }); setDialogOpen(false); },
        onError: () => toast.error("Failed to update"),
      });
    } else {
      createExpense.mutate({ data: payload }, {
        onSuccess: () => { toast.success("Expense added"); qc.invalidateQueries({ queryKey: getListExpensesQueryKey() }); setDialogOpen(false); },
        onError: () => toast.error("Failed to add expense"),
      });
    }
  }

  function handleDelete(id: number) {
    deleteExpense.mutate({ id }, {
      onSuccess: () => { toast.success("Expense deleted"); qc.invalidateQueries({ queryKey: getListExpensesQueryKey() }); },
      onError: () => toast.error("Failed to delete"),
    });
  }

  return (
    <div className="space-y-5" data-testid="expenses-page">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="lg:col-span-2">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-destructive/20 flex items-center justify-center">
              <TrendingDown className="w-6 h-6 text-destructive" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Expenses</p>
              <p className="text-2xl font-bold text-destructive">₹{total.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</p>
            </div>
          </CardContent>
        </Card>
        {Object.entries(byCategory ?? {}).slice(0, 2).map(([cat, amt]) => (
          <Card key={cat}>
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground">{cat}</p>
              <p className="text-xl font-bold">₹{amt.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-muted-foreground" />
          <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-40 h-9 text-sm" data-testid="filter-start-date" />
          <span className="text-muted-foreground text-sm">to</span>
          <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-40 h-9 text-sm" data-testid="filter-end-date" />
        </div>
        <div className="ml-auto">
          <Button onClick={openCreate} className="gap-2" data-testid="add-expense">
            <Plus className="w-4 h-4" />
            Add Expense
          </Button>
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Title</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Category</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Date</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Description</th>
                  <th className="text-right px-4 py-3 text-muted-foreground font-medium">Amount</th>
                  <th className="text-right px-4 py-3 text-muted-foreground font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i} className="border-b border-border/50">
                      {Array.from({ length: 6 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-full" /></td>
                      ))}
                    </tr>
                  ))
                  : expenses?.map(e => (
                    <tr key={e.id} data-testid={`expense-row-${e.id}`} className="border-b border-border/50 hover:bg-secondary/30">
                      <td className="px-4 py-3 font-medium">{e.title}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${catColors[e.category] ?? catColors.Other}`}>{e.category}</span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{e.date}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs max-w-40 truncate">{e.description ?? "—"}</td>
                      <td className="px-4 py-3 text-right font-bold text-destructive">₹{e.amount.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(e)} data-testid={`edit-expense-${e.id}`}><Edit2 className="w-4 h-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(e.id)} data-testid={`delete-expense-${e.id}`} className="text-destructive hover:text-destructive"><Trash2 className="w-4 h-4" /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {!isLoading && (expenses?.length ?? 0) === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <TrendingDown className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No expenses recorded yet.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editExpense ? "Edit Expense" : "Add Expense"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="title" render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl><Input {...field} placeholder="e.g. Electricity Bill" data-testid="input-expense-title" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="category" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl><SelectTrigger data-testid="input-expense-category"><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="amount" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount (₹)</FormLabel>
                    <FormControl><Input {...field} type="number" step="0.01" data-testid="input-expense-amount" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <FormField control={form.control} name="date" render={({ field }) => (
                <FormItem>
                  <FormLabel>Date</FormLabel>
                  <FormControl><Input {...field} type="date" data-testid="input-expense-date" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (optional)</FormLabel>
                  <FormControl><Input {...field} placeholder="Additional notes" data-testid="input-expense-desc" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createExpense.isPending || updateExpense.isPending} data-testid="submit-expense">
                  {editExpense ? "Update" : "Add"} Expense
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
