# Misti Software

AI-powered supermarket management ERP with a premium dark glassmorphism UI, built on React + Vite + Express 5 + PostgreSQL.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/misti-software run dev` — run the frontend (port 19499, proxied at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY`, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 18 + Vite 7 + TailwindCSS v4 + Shadcn/ui + Recharts
- API: Express 5 + Pino logging
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- AI: OpenAI via Replit AI Integration (SSE streaming chat)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all API contracts)
- `lib/db/src/schema/` — Drizzle ORM schemas (products, categories, customers, employees, sales, expenses)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/misti-software/src/pages/` — React page components (Dashboard, Inventory, POS, Sales, Expenses, Customers, Employees, Reports, Categories)
- `artifacts/misti-software/src/components/layout/` — Layout with sidebar, MistiChat AI panel
- `lib/api-client-react/src/generated/` — Auto-generated React Query hooks + Zod schemas

## Architecture decisions

- Contract-first API design: OpenAPI spec → Orval codegen → React Query hooks + Zod validation
- All dashboard and chart endpoints use raw SQL aggregations for performance
- POS creates sales transactions atomically — stock is decremented server-side on sale creation
- Misti AI uses SSE streaming from OpenAI so responses stream token-by-token
- Dark mode is force-applied via `document.documentElement.classList.add("dark")` in main.tsx

## Product

- **Dashboard** — KPI cards (sales, profit, expenses, orders), sales vs expenses chart, low stock alerts, top products
- **Inventory** — Full product CRUD with category filtering, low stock highlighting, GST rate management
- **POS / Billing** — Touch-friendly POS with cart, customer selection, discount, GST calc, payment methods
- **Sales** — Invoice list with customer details, payment breakdown, and drill-down invoice view
- **Expenses** — Expense tracking with categories (Utilities, Payroll, Rent, etc.) and date filtering
- **Customers** — Customer CRM with loyalty points and purchase history
- **Employees** — Employee management with one-click attendance marking (Present/Absent/Late)
- **Reports** — Charts: Sales trend, expense breakdown (pie), top products bar chart
- **Categories** — Product category management
- **Misti AI** — Floating chat assistant powered by OpenAI, streams responses, context-aware

## User preferences

- Indian locale: currency in ₹ (INR), date formats dd/mm/yyyy
- Premium dark glassmorphism UI as the default (force dark mode)
- Recharts for all data visualization

## Gotchas

- Always run codegen after editing `lib/api-spec/openapi.yaml`: `pnpm --filter @workspace/api-spec run codegen`
- The `lib/api-zod/src/index.ts` must only export from `./generated/api` — orval may regenerate it with stale exports
- POS checkout decrements product stock server-side; no client-side stock tracking
- AI integration requires the Replit OpenAI AI Integration to be provisioned (sets env vars automatically)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See `lib/api-spec/openapi.yaml` for all endpoint definitions
