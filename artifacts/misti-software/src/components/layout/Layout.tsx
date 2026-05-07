import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Receipt,
  TrendingDown,
  Users,
  UserCheck,
  BarChart3,
  Tag,
  Menu,
  X,
  Sun,
  Moon,
  Bell,
  Bot,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MistiChat } from "@/components/layout/MistiChat";
import { cn } from "@/lib/utils";

const navItems = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/inventory", label: "Inventory", icon: Package },
  { path: "/pos", label: "POS / Billing", icon: ShoppingCart },
  { path: "/sales", label: "Sales", icon: Receipt },
  { path: "/expenses", label: "Expenses", icon: TrendingDown },
  { path: "/customers", label: "Customers", icon: Users },
  { path: "/employees", label: "Employees", icon: UserCheck },
  { path: "/reports", label: "Reports", icon: BarChart3 },
  { path: "/categories", label: "Categories", icon: Tag },
];

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle("dark");
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside
        className={cn(
          "flex flex-col border-r border-border bg-sidebar transition-all duration-300 ease-in-out shrink-0",
          sidebarOpen ? "w-60" : "w-16"
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-sidebar-border h-16">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
            <span className="text-white font-bold text-sm">M</span>
          </div>
          {sidebarOpen && (
            <div className="overflow-hidden">
              <p className="font-bold text-sidebar-foreground text-sm leading-tight">Misti Software</p>
              <p className="text-xs text-muted-foreground leading-tight">Supermarket ERP</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
          {navItems.map(({ path, label, icon: Icon }) => {
            const active = path === "/" ? location === "/" : location.startsWith(path);
            return (
              <Link key={path} href={path}>
                <button
                  data-testid={`nav-${label.toLowerCase().replace(/[\s/]/g, "-")}`}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150",
                    active
                      ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                      : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {sidebarOpen && <span className="truncate">{label}</span>}
                </button>
              </Link>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="p-2 border-t border-sidebar-border">
          {sidebarOpen && (
            <div className="px-3 py-2 rounded-lg bg-sidebar-accent/50 mb-2">
              <p className="text-xs text-muted-foreground">Misti Software v1.0</p>
            </div>
          )}
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 flex items-center justify-between px-4 border-b border-border bg-background/80 backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              data-testid="toggle-sidebar"
            >
              {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </Button>
            <h1 className="font-semibold text-foreground text-sm">
              {navItems.find(n => n.path === "/" ? location === "/" : location.startsWith(n.path))?.label ?? "Misti Software"}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" data-testid="notifications">
              <Bell className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={toggleDarkMode} data-testid="toggle-theme">
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>

      {/* Misti AI Float Button */}
      <button
        onClick={() => setChatOpen(!chatOpen)}
        data-testid="misti-ai-button"
        className={cn(
          "fixed bottom-6 right-6 w-14 h-14 rounded-full flex items-center justify-center shadow-lg z-50 transition-all duration-200",
          "bg-primary text-primary-foreground hover:scale-110",
          chatOpen && "scale-110 ring-2 ring-primary/50"
        )}
        style={{ boxShadow: "0 0 20px hsl(230 100% 65% / 0.4)" }}
      >
        <Bot className="w-6 h-6" />
      </button>

      {/* Misti AI Chat Panel */}
      {chatOpen && (
        <MistiChat onClose={() => setChatOpen(false)} />
      )}
    </div>
  );
}
