import { Router, type IRouter } from "express";
import { eq, ilike, lte, and } from "drizzle-orm";
import { db, productsTable, categoriesTable } from "@workspace/db";
import {
  ListProductsQueryParams,
  ListProductsResponse,
  CreateProductBody,
  GetProductParams,
  GetProductResponse,
  UpdateProductParams,
  UpdateProductBody,
  UpdateProductResponse,
  DeleteProductParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/products", async (req, res): Promise<void> => {
  const query = ListProductsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { categoryId, search, lowStock } = query.data;

  const conditions: ReturnType<typeof eq>[] = [];
  if (categoryId != null) conditions.push(eq(productsTable.categoryId, categoryId));
  if (lowStock === true) conditions.push(lte(productsTable.quantity, productsTable.minStockLevel));

  let rows = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      sku: productsTable.sku,
      barcode: productsTable.barcode,
      categoryId: productsTable.categoryId,
      categoryName: categoriesTable.name,
      description: productsTable.description,
      costPrice: productsTable.costPrice,
      sellingPrice: productsTable.sellingPrice,
      quantity: productsTable.quantity,
      minStockLevel: productsTable.minStockLevel,
      unit: productsTable.unit,
      imageUrl: productsTable.imageUrl,
      expiryDate: productsTable.expiryDate,
      gstRate: productsTable.gstRate,
      isActive: productsTable.isActive,
      createdAt: productsTable.createdAt,
      updatedAt: productsTable.updatedAt,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(productsTable.name);

  if (search) {
    const s = search.toLowerCase();
    rows = rows.filter(r => r.name.toLowerCase().includes(s) || r.sku.toLowerCase().includes(s));
  }

  const mapped = rows.map(r => ({
    ...r,
    costPrice: Number(r.costPrice),
    sellingPrice: Number(r.sellingPrice),
    gstRate: Number(r.gstRate),
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  res.json(ListProductsResponse.parse(mapped));
});

router.post("/products", async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [product] = await db.insert(productsTable).values({
    ...parsed.data,
    costPrice: String(parsed.data.costPrice),
    sellingPrice: String(parsed.data.sellingPrice),
    gstRate: String(parsed.data.gstRate),
  }).returning();

  const row = await db
    .select({ categoryName: categoriesTable.name })
    .from(categoriesTable)
    .where(product.categoryId ? eq(categoriesTable.id, product.categoryId) : eq(categoriesTable.id, -1));

  res.status(201).json(GetProductResponse.parse({
    ...product,
    categoryName: row[0]?.categoryName ?? null,
    costPrice: Number(product.costPrice),
    sellingPrice: Number(product.sellingPrice),
    gstRate: Number(product.gstRate),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  }));
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const params = GetProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [product] = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      sku: productsTable.sku,
      barcode: productsTable.barcode,
      categoryId: productsTable.categoryId,
      categoryName: categoriesTable.name,
      description: productsTable.description,
      costPrice: productsTable.costPrice,
      sellingPrice: productsTable.sellingPrice,
      quantity: productsTable.quantity,
      minStockLevel: productsTable.minStockLevel,
      unit: productsTable.unit,
      imageUrl: productsTable.imageUrl,
      expiryDate: productsTable.expiryDate,
      gstRate: productsTable.gstRate,
      isActive: productsTable.isActive,
      createdAt: productsTable.createdAt,
      updatedAt: productsTable.updatedAt,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(productsTable.id, params.data.id));

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(GetProductResponse.parse({
    ...product,
    costPrice: Number(product.costPrice),
    sellingPrice: Number(product.sellingPrice),
    gstRate: Number(product.gstRate),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  }));
});

router.patch("/products/:id", async (req, res): Promise<void> => {
  const params = UpdateProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.costPrice != null) updateData.costPrice = String(parsed.data.costPrice);
  if (parsed.data.sellingPrice != null) updateData.sellingPrice = String(parsed.data.sellingPrice);
  if (parsed.data.gstRate != null) updateData.gstRate = String(parsed.data.gstRate);

  const [product] = await db
    .update(productsTable)
    .set(updateData as Parameters<typeof db.update>[0]["$dynamic"])
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(UpdateProductResponse.parse({
    ...product,
    categoryName: null,
    costPrice: Number(product.costPrice),
    sellingPrice: Number(product.sellingPrice),
    gstRate: Number(product.gstRate),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  }));
});

router.delete("/products/:id", async (req, res): Promise<void> => {
  const params = DeleteProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [product] = await db.delete(productsTable).where(eq(productsTable.id, params.data.id)).returning();

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
