import { useState } from "react";
import { BarChart3, TrendingUp, TrendingDown, DollarSign } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  useGetDashboardSummary,
  useGetSalesChart,
  useGetTopProducts,
  useListExpenses,
} from "@workspace/api-client-react";

type Period = "daily" | "weekly" | "monthly";

const CHART_COLORS = [
  "hsl(230 100% 65%)",
  "hsl(270 100% 65%)",
  "hsl(190 100% 55%)",
  "hsl(150 100% 45%)",
  "hsl(30 100% 65%)",
];

export default function Reports() {
  const [period, setPeriod] = useState<Period>("weekly");

  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary({ period });
  const { data: chartData, isLoading: chartLoading } = useGetSalesChart({ period });
  const { data: topProducts, isLoading: topLoading } = useGetTopProducts({ limit: 8 });
  const { data: expenses, isLoading: expLoading } = useListExpenses();

  // Expense by category for pie chart
  const expByCategory = expenses?.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] ?? 0) + e.amount;
    return acc;
  }, {} as Record<string, number>);

  const pieData = Object.entries(expByCategory ?? {}).map(([name, value]) => ({ name, value }));

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  const tooltipStyle = {
    contentStyle: { background: "hsl(230 40% 8%)", border: "1px solid hsl(230 40% 18%)", borderRadius: 8 },
    labelStyle: { color: "hsl(220 20% 90%)" },
  };

  return (
    <div className="space-y-6" data-testid="reports-page">
      {/* Period Toggle */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Analytics & Reports</h2>
        <div className="flex items-center gap-1 bg-secondary rounded-lg p-1">
          {(["daily", "weekly", "monthly"] as Period[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              data-testid={`period-${p}`}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-all ${
                period === p ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Revenue", value: summary?.totalSales, icon: DollarSign, color: "text-primary" },
          { label: "Profit", value: summary?.totalProfit, icon: TrendingUp, color: "text-emerald-400" },
          { label: "Expenses", value: summary?.totalExpenses, icon: TrendingDown, color: "text-destructive" },
          { label: "Orders", value: summary?.totalOrders, icon: BarChart3, color: "text-purple-400", isCnt: true },
        ].map(({ label, value, icon: Icon, color, isCnt }) => (
          <Card key={label}>
            <CardContent className="p-5 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl bg-secondary flex items-center justify-center shrink-0`}>
                <Icon className={`w-5 h-5 ${color}`} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{label}</p>
                {summaryLoading
                  ? <Skeleton className="h-6 w-20" />
                  : <p className={`text-xl font-bold ${color}`}>
                    {isCnt ? (value ?? 0).toString() : fmt(value ?? 0)}
                  </p>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Sales Trend */}
      <Card>
        <CardHeader className="pb-0">
          <CardTitle className="text-sm font-semibold">Sales vs Expenses Trend</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {chartLoading ? <Skeleton className="h-64 w-full" /> : (
            <ResponsiveContainer width="100%" height={256}>
              <AreaChart data={chartData ?? []} margin={{ top: 0, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="rSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(230 100% 65%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(230 100% 65%)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="rExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(0 80% 60%)" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="hsl(0 80% 60%)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="rProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(150 100% 45%)" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="hsl(150 100% 45%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(230 40% 15%)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(220 20% 60%)" }} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(220 20% 60%)" }} />
                <Tooltip {...tooltipStyle} formatter={(v: number) => [`₹${v.toLocaleString("en-IN")}`, ""]} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="sales" name="Sales" stroke="hsl(230 100% 65%)" fill="url(#rSales)" strokeWidth={2} />
                <Area type="monotone" dataKey="expenses" name="Expenses" stroke="hsl(0 80% 60%)" fill="url(#rExp)" strokeWidth={2} />
                <Area type="monotone" dataKey="profit" name="Profit" stroke="hsl(150 100% 45%)" fill="url(#rProfit)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top Products Bar */}
        <Card>
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-semibold">Top Products by Revenue</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {topLoading ? <Skeleton className="h-48 w-full" /> : (topProducts?.length ?? 0) === 0 ? (
              <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">No sales data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={192}>
                <BarChart data={topProducts ?? []} layout="vertical" margin={{ left: 0, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(230 40% 15%)" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 10, fill: "hsl(220 20% 60%)" }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: "hsl(220 20% 60%)" }} width={100} />
                  <Tooltip {...tooltipStyle} formatter={(v: number) => [`₹${v.toLocaleString("en-IN")}`, "Revenue"]} />
                  <Bar dataKey="revenue" fill="hsl(230 100% 65%)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Expense Breakdown Pie */}
        <Card>
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-semibold">Expense Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {expLoading ? <Skeleton className="h-48 w-full" /> : pieData.length === 0 ? (
              <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">No expense data</div>
            ) : (
              <ResponsiveContainer width="100%" height={192}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                    {pieData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip {...tooltipStyle} formatter={(v: number) => [`₹${v.toLocaleString("en-IN")}`, ""]} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
