import { useState } from "react";
import { Plus, Edit2, Trash2, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
  getListCategoriesQueryKey,
} from "@workspace/api-client-react";
import type { Category } from "@workspace/api-client-react";

const schema = z.object({
  name: z.string().min(1, "Required"),
  description: z.string().optional(),
});

type FormVals = z.infer<typeof schema>;

const CATEGORY_COLORS = [
  "from-blue-500/20 to-blue-600/10 border-blue-500/30",
  "from-purple-500/20 to-purple-600/10 border-purple-500/30",
  "from-emerald-500/20 to-emerald-600/10 border-emerald-500/30",
  "from-amber-500/20 to-amber-600/10 border-amber-500/30",
  "from-pink-500/20 to-pink-600/10 border-pink-500/30",
  "from-teal-500/20 to-teal-600/10 border-teal-500/30",
];

export default function Categories() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editCategory, setEditCategory] = useState<Category | null>(null);

  const qc = useQueryClient();
  const { data: categories, isLoading } = useListCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const form = useForm<FormVals>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", description: "" },
  });

  function openCreate() {
    setEditCategory(null);
    form.reset({ name: "", description: "" });
    setDialogOpen(true);
  }

  function openEdit(c: Category) {
    setEditCategory(c);
    form.reset({ name: c.name, description: c.description ?? "" });
    setDialogOpen(true);
  }

  async function onSubmit(vals: FormVals) {
    const payload = { name: vals.name, description: vals.description || undefined };
    if (editCategory) {
      updateCategory.mutate({ id: editCategory.id, data: payload }, {
        onSuccess: () => { toast.success("Category updated"); qc.invalidateQueries({ queryKey: getListCategoriesQueryKey() }); setDialogOpen(false); },
        onError: () => toast.error("Failed to update"),
      });
    } else {
      createCategory.mutate({ data: payload }, {
        onSuccess: () => { toast.success("Category created"); qc.invalidateQueries({ queryKey: getListCategoriesQueryKey() }); setDialogOpen(false); },
        onError: () => toast.error("Failed to create"),
      });
    }
  }

  function handleDelete(id: number) {
    deleteCategory.mutate({ id }, {
      onSuccess: () => { toast.success("Category deleted"); qc.invalidateQueries({ queryKey: getListCategoriesQueryKey() }); },
      onError: () => toast.error("Failed to delete"),
    });
  }

  return (
    <div className="space-y-5" data-testid="categories-page">
      <div className="flex justify-end">
        <Button onClick={openCreate} className="gap-2" data-testid="add-category">
          <Plus className="w-4 h-4" />
          Add Category
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => <Card key={i}><CardContent className="p-5"><Skeleton className="h-20 w-full" /></CardContent></Card>)
          : categories?.map((c, idx) => (
            <div
              key={c.id}
              data-testid={`category-card-${c.id}`}
              className={`relative p-5 rounded-xl border bg-gradient-to-br ${CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} hover:border-primary/50 transition-all group`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                  <Tag className="w-5 h-5 text-foreground" />
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(c)} data-testid={`edit-category-${c.id}`}><Edit2 className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(c.id)} data-testid={`delete-category-${c.id}`}><Trash2 className="w-3.5 h-3.5" /></Button>
                </div>
              </div>
              <h3 className="font-semibold text-foreground">{c.name}</h3>
              {c.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{c.description}</p>}
              <div className="mt-3 pt-3 border-t border-white/10">
                <p className="text-xs text-muted-foreground">{c.productCount} products</p>
              </div>
            </div>
          ))}
      </div>

      {!isLoading && (categories?.length ?? 0) === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Tag className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>No categories yet. Add your first category.</p>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editCategory ? "Edit Category" : "Add Category"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Category Name</FormLabel>
                  <FormControl><Input {...field} placeholder="e.g. Beverages" data-testid="input-category-name" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (optional)</FormLabel>
                  <FormControl><Input {...field} placeholder="Brief description" data-testid="input-category-desc" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createCategory.isPending || updateCategory.isPending} data-testid="submit-category">
                  {editCategory ? "Update" : "Create"} Category
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
