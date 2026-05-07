import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, employeesTable, attendanceTable } from "@workspace/db";
import {
  ListEmployeesResponse,
  CreateEmployeeBody,
  UpdateEmployeeParams,
  UpdateEmployeeBody,
  UpdateEmployeeResponse,
  DeleteEmployeeParams,
  RecordAttendanceParams,
  RecordAttendanceBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/employees", async (_req, res): Promise<void> => {
  const employees = await db.select().from(employeesTable).orderBy(employeesTable.name);

  const result = employees.map(e => ({
    id: e.id,
    name: e.name,
    role: e.role,
    phone: e.phone,
    email: e.email,
    salary: Number(e.salary),
    joiningDate: e.joiningDate,
    isActive: e.isActive,
    attendanceSummary: null,
    createdAt: e.createdAt.toISOString(),
  }));

  res.json(ListEmployeesResponse.parse(result));
});

router.post("/employees", async (req, res): Promise<void> => {
  const parsed = CreateEmployeeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [employee] = await db.insert(employeesTable).values({
    ...parsed.data,
    salary: String(parsed.data.salary),
  }).returning();

  res.status(201).json({
    ...employee,
    salary: Number(employee.salary),
    attendanceSummary: null,
    createdAt: employee.createdAt.toISOString(),
  });
});

router.patch("/employees/:id", async (req, res): Promise<void> => {
  const params = UpdateEmployeeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateEmployeeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.salary != null) updateData.salary = String(parsed.data.salary);

  const [employee] = await db
    .update(employeesTable)
    .set(updateData as object)
    .where(eq(employeesTable.id, params.data.id))
    .returning();

  if (!employee) {
    res.status(404).json({ error: "Employee not found" });
    return;
  }

  res.json(UpdateEmployeeResponse.parse({
    ...employee,
    salary: Number(employee.salary),
    attendanceSummary: null,
    createdAt: employee.createdAt.toISOString(),
  }));
});

router.delete("/employees/:id", async (req, res): Promise<void> => {
  const params = DeleteEmployeeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [employee] = await db.delete(employeesTable).where(eq(employeesTable.id, params.data.id)).returning();

  if (!employee) {
    res.status(404).json({ error: "Employee not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/employees/:id/attendance", async (req, res): Promise<void> => {
  const params = RecordAttendanceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = RecordAttendanceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [attendance] = await db.insert(attendanceTable).values({
    employeeId: params.data.id,
    ...parsed.data,
  }).returning();

  res.status(201).json({
    ...attendance,
    createdAt: attendance.createdAt.toISOString(),
  });
});

export default router;
