import { Router, type IRouter } from "express";
import { eq, gte, lte, and, sql } from "drizzle-orm";
import { db, salesTable, saleItemsTable, productsTable, customersTable } from "@workspace/db";
import {
  ListSalesQueryParams,
  ListSalesResponse,
  CreateSaleBody,
  GetSaleParams,
  GetSaleResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function generateInvoiceNumber(): string {
  const d = new Date();
  return `INV-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${String(Date.now()).slice(-5)}`;
}

router.get("/sales", async (req, res): Promise<void> => {
  const query = ListSalesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const conditions = [];
  if (query.data.customerId != null) conditions.push(eq(salesTable.customerId, query.data.customerId));

  const sales = await db
    .select({
      id: salesTable.id,
      invoiceNumber: salesTable.invoiceNumber,
      customerId: salesTable.customerId,
      customerName: customersTable.name,
      subtotal: salesTable.subtotal,
      discountAmount: salesTable.discountAmount,
      gstAmount: salesTable.gstAmount,
      totalAmount: salesTable.totalAmount,
      paymentMethod: salesTable.paymentMethod,
      paymentStatus: salesTable.paymentStatus,
      createdAt: salesTable.createdAt,
    })
    .from(salesTable)
    .leftJoin(customersTable, eq(salesTable.customerId, customersTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`${salesTable.createdAt} DESC`);

  const result = sales.map(s => ({
    ...s,
    subtotal: Number(s.subtotal),
    discountAmount: Number(s.discountAmount),
    gstAmount: Number(s.gstAmount),
    totalAmount: Number(s.totalAmount),
    items: [],
    createdAt: s.createdAt.toISOString(),
  }));

  res.json(ListSalesResponse.parse(result));
});

router.post("/sales", async (req, res): Promise<void> => {
  const parsed = CreateSaleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Load products for the sale items
  const productIds = parsed.data.items.map(i => i.productId);
  const products = await db
    .select()
    .from(productsTable)
    .where(sql`${productsTable.id} = ANY(${sql`ARRAY[${sql.join(productIds.map(id => sql`${id}`), sql`, `)}]::int[]`})`);

  const productMap = new Map(products.map(p => [p.id, p]));

  let subtotal = 0;
  let gstAmount = 0;
  const saleItems = parsed.data.items.map(item => {
    const product = productMap.get(item.productId);
    if (!product) throw new Error(`Product ${item.productId} not found`);
    const unitPrice = Number(product.sellingPrice);
    const discount = item.discount ?? 0;
    const gstRate = Number(product.gstRate);
    const lineTotal = unitPrice * item.quantity - discount;
    const lineGst = lineTotal * (gstRate / 100);
    subtotal += lineTotal;
    gstAmount += lineGst;
    return {
      productId: item.productId,
      productName: product.name,
      quantity: item.quantity,
      unitPrice,
      gstRate,
      discount,
      total: lineTotal,
    };
  });

  const discountAmount = parsed.data.discountAmount ?? 0;
  const totalAmount = subtotal + gstAmount - discountAmount;

  const [sale] = await db.insert(salesTable).values({
    invoiceNumber: generateInvoiceNumber(),
    customerId: parsed.data.customerId ?? null,
    subtotal: String(subtotal),
    discountAmount: String(discountAmount),
    gstAmount: String(gstAmount),
    totalAmount: String(totalAmount),
    paymentMethod: parsed.data.paymentMethod,
    paymentStatus: "paid",
  }).returning();

  const itemRows = await Promise.all(
    saleItems.map(item =>
      db.insert(saleItemsTable).values({
        saleId: sale.id,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: String(item.unitPrice),
        gstRate: String(item.gstRate),
        discount: String(item.discount),
        total: String(item.total),
      }).returning()
    )
  );

  // Decrement stock
  await Promise.all(
    saleItems.map(item =>
      db.update(productsTable)
        .set({ quantity: sql`${productsTable.quantity} - ${item.quantity}` })
        .where(eq(productsTable.id, item.productId))
    )
  );

  // Award loyalty points if customer
  if (sale.customerId) {
    const pts = Math.floor(totalAmount / 100);
    await db.update(customersTable)
      .set({ loyaltyPoints: sql`${customersTable.loyaltyPoints} + ${pts}` })
      .where(eq(customersTable.id, sale.customerId));
  }

  const customer = sale.customerId
    ? (await db.select().from(customersTable).where(eq(customersTable.id, sale.customerId)))[0]
    : null;

  res.status(201).json(GetSaleResponse.parse({
    id: sale.id,
    invoiceNumber: sale.invoiceNumber,
    customerId: sale.customerId,
    customerName: customer?.name ?? null,
    subtotal: Number(sale.subtotal),
    discountAmount: Number(sale.discountAmount),
    gstAmount: Number(sale.gstAmount),
    totalAmount: Number(sale.totalAmount),
    paymentMethod: sale.paymentMethod,
    paymentStatus: sale.paymentStatus,
    items: itemRows.flat().map((r, i) => ({
      id: r.id,
      productId: r.productId,
      productName: saleItems[i].productName,
      quantity: r.quantity,
      unitPrice: Number(r.unitPrice),
      gstRate: Number(r.gstRate),
      discount: Number(r.discount),
      total: Number(r.total),
    })),
    createdAt: sale.createdAt.toISOString(),
  }));
});

router.get("/sales/:id", async (req, res): Promise<void> => {
  const params = GetSaleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [sale] = await db
    .select({
      id: salesTable.id,
      invoiceNumber: salesTable.invoiceNumber,
      customerId: salesTable.customerId,
      customerName: customersTable.name,
      subtotal: salesTable.subtotal,
      discountAmount: salesTable.discountAmount,
      gstAmount: salesTable.gstAmount,
      totalAmount: salesTable.totalAmount,
      paymentMethod: salesTable.paymentMethod,
      paymentStatus: salesTable.paymentStatus,
      createdAt: salesTable.createdAt,
    })
    .from(salesTable)
    .leftJoin(customersTable, eq(salesTable.customerId, customersTable.id))
    .where(eq(salesTable.id, params.data.id));

  if (!sale) {
    res.status(404).json({ error: "Sale not found" });
    return;
  }

  const itemRows = await db
    .select({
      id: saleItemsTable.id,
      productId: saleItemsTable.productId,
      productName: productsTable.name,
      quantity: saleItemsTable.quantity,
      unitPrice: saleItemsTable.unitPrice,
      gstRate: saleItemsTable.gstRate,
      discount: saleItemsTable.discount,
      total: saleItemsTable.total,
    })
    .from(saleItemsTable)
    .leftJoin(productsTable, eq(saleItemsTable.productId, productsTable.id))
    .where(eq(saleItemsTable.saleId, sale.id));

  res.json(GetSaleResponse.parse({
    ...sale,
    subtotal: Number(sale.subtotal),
    discountAmount: Number(sale.discountAmount),
    gstAmount: Number(sale.gstAmount),
    totalAmount: Number(sale.totalAmount),
    items: itemRows.map(r => ({
      id: r.id,
      productId: r.productId,
      productName: r.productName ?? "Unknown",
      quantity: r.quantity,
      unitPrice: Number(r.unitPrice),
      gstRate: Number(r.gstRate),
      discount: Number(r.discount),
      total: Number(r.total),
    })),
    createdAt: sale.createdAt.toISOString(),
  }));
});

export default router;
