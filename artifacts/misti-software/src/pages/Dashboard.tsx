import { useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  ShoppingCart,
  AlertTriangle,
  Users,
  Package,
  DollarSign,
  Activity,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  useGetDashboardSummary,
  useGetSalesChart,
  useGetLowStockAlerts,
  useGetTopProducts,
} from "@workspace/api-client-react";

type Period = "daily" | "weekly" | "monthly";

function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  color,
  loading,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
  trend?: number;
  color: string;
  loading: boolean;
}) {
  return (
    <Card data-testid={`stat-card-${title.toLowerCase().replace(/\s/g, "-")}`}>
      <CardContent className="p-5">
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-32" />
          </div>
        ) : (
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">{title}</p>
              <p className="text-2xl font-bold text-foreground">{value}</p>
              {trend !== undefined && (
                <div className={`flex items-center gap-1 mt-1 text-xs font-medium ${trend >= 0 ? "text-emerald-500" : "text-destructive"}`}>
                  {trend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  <span>{Math.abs(trend).toFixed(1)}% vs last period</span>
                </div>
              )}
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
              <Icon className="w-5 h-5 text-white" />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const [period, setPeriod] = useState<Period>("weekly");

  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary({ period });
  const { data: chartData, isLoading: chartLoading } = useGetSalesChart({ period });
  const { data: lowStock, isLoading: lowStockLoading } = useGetLowStockAlerts();
  const { data: topProducts, isLoading: topLoading } = useGetTopProducts({ limit: 5 });

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  return (
    <div className="space-y-6" data-testid="dashboard-page">
      {/* Period Selector */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Overview</h2>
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

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Sales"
          value={summaryLoading ? "—" : fmt(summary?.totalSales ?? 0)}
          icon={DollarSign}
          trend={summary?.salesGrowth}
          color="bg-primary"
          loading={summaryLoading}
        />
        <StatCard
          title="Net Profit"
          value={summaryLoading ? "—" : fmt(summary?.totalProfit ?? 0)}
          icon={TrendingUp}
          trend={summary?.profitGrowth}
          color="bg-emerald-600"
          loading={summaryLoading}
        />
        <StatCard
          title="Total Expenses"
          value={summaryLoading ? "—" : fmt(summary?.totalExpenses ?? 0)}
          icon={TrendingDown}
          color="bg-destructive"
          loading={summaryLoading}
        />
        <StatCard
          title="Total Orders"
          value={summaryLoading ? "—" : (summary?.totalOrders ?? 0).toString()}
          icon={ShoppingCart}
          color="bg-purple-600"
          loading={summaryLoading}
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Customers</p>
              {summaryLoading ? <Skeleton className="h-6 w-12" /> : <p className="text-xl font-bold">{summary?.totalCustomers ?? 0}</p>}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
              <Package className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Products</p>
              {summaryLoading ? <Skeleton className="h-6 w-12" /> : <p className="text-xl font-bold">{summary?.totalProducts ?? 0}</p>}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Low Stock</p>
              {summaryLoading ? <Skeleton className="h-6 w-12" /> : (
                <p className={`text-xl font-bold ${(summary?.lowStockCount ?? 0) > 0 ? "text-amber-400" : "text-foreground"}`}>
                  {summary?.lowStockCount ?? 0}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Sales Chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              Sales vs Expenses
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {chartLoading ? (
              <Skeleton className="h-56 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={224}>
                <AreaChart data={chartData ?? []} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(230 100% 65%)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(230 100% 65%)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(270 100% 65%)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(270 100% 65%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(230 40% 15%)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(220 20% 60%)" }} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(220 20% 60%)" }} />
                  <Tooltip
                    contentStyle={{ background: "hsl(230 40% 8%)", border: "1px solid hsl(230 40% 18%)", borderRadius: 8 }}
                    labelStyle={{ color: "hsl(220 20% 90%)" }}
                    formatter={(v: number) => [`₹${v.toLocaleString("en-IN")}`, ""]}
                  />
                  <Area type="monotone" dataKey="sales" name="Sales" stroke="hsl(230 100% 65%)" fill="url(#salesGrad)" strokeWidth={2} />
                  <Area type="monotone" dataKey="expenses" name="Expenses" stroke="hsl(270 100% 65%)" fill="url(#expGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Low Stock Alerts */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Low Stock Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {lowStockLoading ? (
              Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)
            ) : (lowStock?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">All stock levels are healthy</p>
            ) : (
              lowStock?.slice(0, 6).map(p => (
                <div key={p.id} data-testid={`low-stock-item-${p.id}`} className="flex items-center justify-between p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                  <div>
                    <p className="text-xs font-medium text-foreground truncate max-w-[140px]">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.unit}</p>
                  </div>
                  <Badge variant="destructive" className="text-xs shrink-0">
                    {p.quantity} left
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Products */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Top Selling Products</CardTitle>
        </CardHeader>
        <CardContent>
          {topLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : (topProducts?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No sales data yet. Start billing to see top products.</p>
          ) : (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={topProducts ?? []} layout="vertical" margin={{ left: 0, right: 20, top: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(230 40% 15%)" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "hsl(220 20% 60%)" }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: "hsl(220 20% 60%)" }} width={120} />
                <Tooltip
                  contentStyle={{ background: "hsl(230 40% 8%)", border: "1px solid hsl(230 40% 18%)", borderRadius: 8 }}
                  formatter={(v: number) => [`₹${v.toLocaleString("en-IN")}`, "Revenue"]}
                />
                <Bar dataKey="revenue" fill="hsl(230 100% 65%)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
