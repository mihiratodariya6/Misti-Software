import { useState } from "react";
import { Plus, Edit2, Trash2, UserCheck, Calendar, Check, X } from "lucide-react";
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
  useListEmployees,
  useCreateEmployee,
  useUpdateEmployee,
  useDeleteEmployee,
  useRecordAttendance,
  getListEmployeesQueryKey,
} from "@workspace/api-client-react";
import type { Employee } from "@workspace/api-client-react";

const employeeSchema = z.object({
  name: z.string().min(1, "Required"),
  role: z.string().min(1, "Required"),
  phone: z.string().optional(),
  email: z.string().optional(),
  salary: z.coerce.number().min(0),
  joiningDate: z.string().min(1, "Required"),
});

type EmployeeForm = z.infer<typeof employeeSchema>;

export default function Employees() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editEmployee, setEditEmployee] = useState<Employee | null>(null);

  const qc = useQueryClient();
  const { data: employees, isLoading } = useListEmployees();
  const createEmployee = useCreateEmployee();
  const updateEmployee = useUpdateEmployee();
  const deleteEmployee = useDeleteEmployee();
  const recordAttendance = useRecordAttendance();

  const form = useForm<EmployeeForm>({
    resolver: zodResolver(employeeSchema),
    defaultValues: { name: "", role: "", phone: "", email: "", salary: 0, joiningDate: "" },
  });

  function openCreate() {
    setEditEmployee(null);
    form.reset({ name: "", role: "", phone: "", email: "", salary: 0, joiningDate: new Date().toISOString().slice(0, 10) });
    setDialogOpen(true);
  }

  function openEdit(e: Employee) {
    setEditEmployee(e);
    form.reset({ name: e.name, role: e.role, phone: e.phone ?? "", email: e.email ?? "", salary: e.salary, joiningDate: e.joiningDate });
    setDialogOpen(true);
  }

  async function onSubmit(vals: EmployeeForm) {
    const payload = { ...vals, phone: vals.phone || undefined, email: vals.email || undefined };
    if (editEmployee) {
      updateEmployee.mutate({ id: editEmployee.id, data: payload }, {
        onSuccess: () => { toast.success("Employee updated"); qc.invalidateQueries({ queryKey: getListEmployeesQueryKey() }); setDialogOpen(false); },
        onError: () => toast.error("Failed to update"),
      });
    } else {
      createEmployee.mutate({ data: payload }, {
        onSuccess: () => { toast.success("Employee added"); qc.invalidateQueries({ queryKey: getListEmployeesQueryKey() }); setDialogOpen(false); },
        onError: () => toast.error("Failed to add employee"),
      });
    }
  }

  function handleDelete(id: number) {
    deleteEmployee.mutate({ id }, {
      onSuccess: () => { toast.success("Employee removed"); qc.invalidateQueries({ queryKey: getListEmployeesQueryKey() }); },
      onError: () => toast.error("Failed to delete"),
    });
  }

  function markAttendance(id: number, status: "present" | "absent" | "late" | "half_day") {
    const today = new Date().toISOString().slice(0, 10);
    recordAttendance.mutate({ id, data: { date: today, status } }, {
      onSuccess: () => toast.success(`Attendance marked: ${status}`),
      onError: () => toast.error("Failed to record attendance"),
    });
  }

  const roleColors: Record<string, string> = {
    "Store Manager": "bg-primary/20 text-primary",
    "Cashier": "bg-purple-500/20 text-purple-400",
    "Stock Keeper": "bg-emerald-500/20 text-emerald-400",
    "Sales Assistant": "bg-amber-500/20 text-amber-400",
  };

  return (
    <div className="space-y-5" data-testid="employees-page">
      <div className="flex justify-end">
        <Button onClick={openCreate} className="gap-2" data-testid="add-employee">
          <Plus className="w-4 h-4" />
          Add Employee
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => <Card key={i}><CardContent className="p-5"><Skeleton className="h-32 w-full" /></CardContent></Card>)
          : employees?.map(e => (
            <Card key={e.id} data-testid={`employee-card-${e.id}`} className="hover:border-primary/50 transition-colors">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                    {e.name.charAt(0)}
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(e)} data-testid={`edit-employee-${e.id}`}><Edit2 className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(e.id)} data-testid={`delete-employee-${e.id}`}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
                <h3 className="font-semibold text-foreground">{e.name}</h3>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium mt-1 inline-block ${roleColors[e.role] ?? "bg-secondary text-muted-foreground"}`}>{e.role}</span>
                {e.phone && <p className="text-xs text-muted-foreground mt-2">{e.phone}</p>}
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                  <div>
                    <p className="text-xs text-muted-foreground">Monthly Salary</p>
                    <p className="text-sm font-bold text-foreground">₹{e.salary.toLocaleString("en-IN")}</p>
                  </div>
                  <Badge variant={e.isActive ? "secondary" : "destructive"} className={e.isActive ? "text-emerald-400" : ""}>
                    {e.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                {/* Attendance */}
                <div className="mt-3 flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => markAttendance(e.id, "present")} data-testid={`attendance-present-${e.id}`} className="flex-1 h-7 text-xs gap-1 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10">
                    <Check className="w-3 h-3" />
                    Present
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => markAttendance(e.id, "absent")} data-testid={`attendance-absent-${e.id}`} className="flex-1 h-7 text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/10">
                    <X className="w-3 h-3" />
                    Absent
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => markAttendance(e.id, "late")} data-testid={`attendance-late-${e.id}`} className="flex-1 h-7 text-xs text-amber-400 border-amber-500/30 hover:bg-amber-500/10">
                    Late
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
      </div>

      {!isLoading && (employees?.length ?? 0) === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <UserCheck className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>No employees found. Add your team members.</p>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editEmployee ? "Edit Employee" : "Add Employee"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Full Name</FormLabel>
                    <FormControl><Input {...field} placeholder="Employee name" data-testid="input-employee-name" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="role" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role</FormLabel>
                    <FormControl><Input {...field} placeholder="e.g. Cashier" data-testid="input-employee-role" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="salary" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Monthly Salary (₹)</FormLabel>
                    <FormControl><Input {...field} type="number" data-testid="input-employee-salary" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
                    <FormControl><Input {...field} placeholder="9876543210" data-testid="input-employee-phone" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl><Input {...field} placeholder="email@example.com" data-testid="input-employee-email" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="joiningDate" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Joining Date</FormLabel>
                    <FormControl><Input {...field} type="date" data-testid="input-joining-date" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createEmployee.isPending || updateEmployee.isPending} data-testid="submit-employee">
                  {editEmployee ? "Update" : "Add"} Employee
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
