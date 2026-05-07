import { Router, type IRouter } from "express";
import { eq, sum } from "drizzle-orm";
import { db, customersTable, salesTable } from "@workspace/db";
import {
  ListCustomersQueryParams,
  ListCustomersResponse,
  CreateCustomerBody,
  GetCustomerParams,
  GetCustomerResponse,
  UpdateCustomerParams,
  UpdateCustomerBody,
  UpdateCustomerResponse,
  DeleteCustomerParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/customers", async (req, res): Promise<void> => {
  const query = ListCustomersQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const allCustomers = await db.select().from(customersTable).orderBy(customersTable.name);

  const salesAgg = await db
    .select({ customerId: salesTable.customerId, total: sum(salesTable.totalAmount) })
    .from(salesTable)
    .groupBy(salesTable.customerId);

  const salesMap = new Map(salesAgg.map(s => [s.customerId, Number(s.total ?? 0)]));

  const ordersAgg = await db
    .select({ customerId: salesTable.customerId, cnt: sum(salesTable.id) })
    .from(salesTable)
    .groupBy(salesTable.customerId);

  // Count orders per customer
  const ordersCountMap = new Map<number, number>();
  for (const s of ordersAgg) {
    if (s.customerId) ordersCountMap.set(s.customerId, (ordersCountMap.get(s.customerId) ?? 0) + 1);
  }

  let filtered = allCustomers;
  if (query.data.search) {
    const s = query.data.search.toLowerCase();
    filtered = allCustomers.filter(c => c.name.toLowerCase().includes(s) || (c.phone ?? "").includes(s) || (c.email ?? "").toLowerCase().includes(s));
  }

  const result = filtered.map(c => ({
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email,
    address: c.address,
    loyaltyPoints: c.loyaltyPoints,
    totalPurchases: salesMap.get(c.id) ?? 0,
    totalOrders: ordersCountMap.get(c.id) ?? 0,
    createdAt: c.createdAt.toISOString(),
  }));

  res.json(ListCustomersResponse.parse(result));
});

router.post("/customers", async (req, res): Promise<void> => {
  const parsed = CreateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [customer] = await db.insert(customersTable).values(parsed.data).returning();

  res.status(201).json(GetCustomerResponse.parse({
    ...customer,
    totalPurchases: 0,
    totalOrders: 0,
    createdAt: customer.createdAt.toISOString(),
  }));
});

router.get("/customers/:id", async (req, res): Promise<void> => {
  const params = GetCustomerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, params.data.id));

  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  const [salesAgg] = await db
    .select({ total: sum(salesTable.totalAmount) })
    .from(salesTable)
    .where(eq(salesTable.customerId, customer.id));

  const orderCount = await db.select().from(salesTable).where(eq(salesTable.customerId, customer.id));

  res.json(GetCustomerResponse.parse({
    ...customer,
    totalPurchases: Number(salesAgg?.total ?? 0),
    totalOrders: orderCount.length,
    createdAt: customer.createdAt.toISOString(),
  }));
});

router.patch("/customers/:id", async (req, res): Promise<void> => {
  const params = UpdateCustomerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [customer] = await db
    .update(customersTable)
    .set(parsed.data as object)
    .where(eq(customersTable.id, params.data.id))
    .returning();

  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  res.json(UpdateCustomerResponse.parse({
    ...customer,
    totalPurchases: 0,
    totalOrders: 0,
    createdAt: customer.createdAt.toISOString(),
  }));
});

router.delete("/customers/:id", async (req, res): Promise<void> => {
  const params = DeleteCustomerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [customer] = await db.delete(customersTable).where(eq(customersTable.id, params.data.id)).returning();

  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
