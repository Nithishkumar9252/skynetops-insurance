import { Link, useLocation } from "wouter";
import { Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider } from "@/components/ui/sidebar";
import { LayoutDashboard, Users, FileText, FileSearch, ShieldAlert, FileStack, Settings2 } from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/customers", label: "Customers", icon: Users },
    { href: "/policies", label: "Policies", icon: FileText },
    { href: "/claims", label: "Claims", icon: ShieldAlert },
    { href: "/claim-search", label: "Claim Search", icon: FileSearch },
    { href: "/reports", label: "Reports", icon: FileStack },
    { href: "/ai-ops", label: "AI/Ops Sim", icon: Settings2 },
  ];

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <Sidebar className="border-r border-sidebar-border/50">
          <SidebarHeader className="h-16 flex items-center justify-center border-b border-sidebar-border/50 bg-sidebar text-sidebar-foreground">
            <span className="font-bold text-lg tracking-tight">InsuranceSuite</span>
          </SidebarHeader>
          <SidebarContent className="p-4 bg-sidebar">
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={location === item.href}
                    className="w-full text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  >
                    <Link href={item.href} className="flex items-center gap-3 w-full py-2">
                      <item.icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
        </Sidebar>
        <main className="flex-1 overflow-auto bg-background p-8">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
