import { Router, type IRouter } from "express";
import { sum, count, lte } from "drizzle-orm";
import { db, salesTable, expensesTable, productsTable, customersTable } from "@workspace/db";
import { openai } from "@workspace/integrations-openai-ai-server";
import { SendAiMessageBody } from "@workspace/api-zod";

const router: IRouter = Router();

async function getBusinessContext(): Promise<string> {
  const [salesAgg] = await db.select({ total: sum(salesTable.totalAmount) }).from(salesTable);
  const [expenseAgg] = await db.select({ total: sum(expensesTable.amount) }).from(expensesTable);
  const [orderCount] = await db.select({ cnt: count(salesTable.id) }).from(salesTable);
  const [customerCount] = await db.select({ cnt: count(customersTable.id) }).from(customersTable);
  const [productCount] = await db.select({ cnt: count(productsTable.id) }).from(productsTable);

  const lowStock = await db
    .select({ name: productsTable.name, quantity: productsTable.quantity })
    .from(productsTable)
    .where(lte(productsTable.quantity, productsTable.minStockLevel))
    .limit(5);

  const totalSales = Number(salesAgg?.total ?? 0);
  const totalExpenses = Number(expenseAgg?.total ?? 0);
  const totalProfit = totalSales - totalExpenses;

  return `
You are Misti AI, an intelligent business assistant for a supermarket management system called "Misti Software".

Current Business Data:
- Total Sales Revenue: ₹${totalSales.toFixed(2)}
- Total Expenses: ₹${totalExpenses.toFixed(2)}
- Net Profit: ₹${totalProfit.toFixed(2)}
- Total Orders: ${orderCount?.cnt ?? 0}
- Total Customers: ${customerCount?.cnt ?? 0}
- Total Products: ${productCount?.cnt ?? 0}
- Low Stock Items (${lowStock.length}): ${lowStock.map(p => `${p.name} (qty: ${p.quantity})`).join(", ") || "None"}

You can answer questions about sales performance, inventory, customer trends, and business insights.
Be concise, helpful, and professional. Use Indian Rupee (₹) for currency values.
`.trim();
}

router.post("/ai/chat", async (req, res): Promise<void> => {
  const parsed = SendAiMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const systemContext = await getBusinessContext();
  const history = parsed.data.conversationHistory ?? [];

  const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: systemContext },
    ...history.map(h => ({ role: h.role as "user" | "assistant", content: h.content })),
    { role: "user", content: parsed.data.message },
  ];

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const stream = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 8192,
    messages,
    stream: true,
  });

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content;
    if (content) {
      res.write(`data: ${JSON.stringify({ content })}\n\n`);
    }
  }

  res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
  res.end();
});

export default router;
