import { Link, useLocation } from "wouter";
import {
  CalendarIcon,
  LayoutDashboardIcon,
  UsersIcon,
  SettingsIcon,
  PlusCircleIcon,
  MenuIcon
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboardIcon },
  { href: "/requests", label: "All Requests", icon: CalendarIcon },
  { href: "/employees", label: "Directory", icon: UsersIcon },
  { href: "/leave-types", label: "Leave Types", icon: SettingsIcon },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const Navigation = () => (
    <nav className="flex flex-col gap-2 p-4">
      <Link href="/apply" className="mb-6">
        <Button className="w-full justify-start gap-2 shadow-sm" size="lg">
          <PlusCircleIcon className="w-5 h-5" />
          <span>Apply for Leave</span>
        </Button>
      </Link>

      <div className="space-y-1">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <Button
                variant={isActive ? "secondary" : "ghost"}
                className={`w-full justify-start gap-3 transition-colors ${
                  isActive ? "bg-primary/10 text-primary hover:bg-primary/15" : "text-muted-foreground hover:text-foreground"
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </Button>
            </Link>
          );
        })}
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-background flex w-full">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r bg-card/50 backdrop-blur-xl sticky top-0 h-screen overflow-y-auto">
        <div className="p-6 border-b border-border/50">
          <div className="flex items-center gap-2 text-primary font-bold text-xl tracking-tight">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground shadow-sm">
              L
            </div>
            LeaveSync
          </div>
        </div>
        <Navigation />
        
        <div className="mt-auto p-4 border-t border-border/50">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center font-medium text-muted-foreground border">
              HR
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold">Admin User</span>
              <span className="text-xs text-muted-foreground">HR Department</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 border-b bg-background flex items-center justify-between px-4 z-50">
        <div className="flex items-center gap-2 text-primary font-bold text-lg">
          <div className="w-6 h-6 rounded bg-primary flex items-center justify-center text-primary-foreground text-xs shadow-sm">
            L
          </div>
          LeaveSync
        </div>
        <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <MenuIcon className="w-5 h-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-72">
            <div className="p-6 border-b">
              <div className="flex items-center gap-2 text-primary font-bold text-xl">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground shadow-sm">
                  L
                </div>
                LeaveSync
              </div>
            </div>
            <Navigation />
          </SheetContent>
        </Sheet>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 pt-16 md:pt-0">
        <div className="flex-1 p-6 md:p-10 max-w-6xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
