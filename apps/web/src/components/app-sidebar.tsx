"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Inbox, LayoutGrid, Plus, Settings } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useStore } from "@/lib/store";

export function AppSidebar() {
  const path = usePathname();
  const { connected, runtimeStatus, workspaces, waitingCount } = useStore();
  const serviceState = !connected
    ? { label: "API offline", tone: "bg-red-500" }
    : runtimeStatus === "offline"
      ? { label: "runtime offline", tone: "bg-amber-500" }
      : runtimeStatus === "checking"
        ? { label: "checking", tone: "bg-slate-400" }
        : { label: runtimeStatus === "demo" ? "demo" : "ready", tone: "bg-emerald-500" };
  const activeWorkspaces = workspaces.filter((workspace) => !workspace.archived);

  const nav = [
    { href: "/", label: "Home", icon: Home },
    { href: "/inbox", label: "Needs your input", icon: Inbox, badge: waitingCount },
    { href: "/workspaces", label: "Workspaces", icon: LayoutGrid },
  ];

  return (
    <Sidebar>
      <SidebarHeader className="border-b border-sidebar-border/70 px-3 pb-3 pt-4">
        <div className="flex items-center gap-2.5 px-1 pb-2 text-sm font-bold tracking-tight">
          <span className="grid size-7 place-items-center rounded-lg bg-sidebar-primary text-[10px] font-bold tracking-tight text-sidebar-primary-foreground shadow-[0_6px_16px_hsl(var(--primary)/0.2)]">
            OC
          </span>
          <span>
            OmniCowork
            <span className="block font-mono text-[8px] font-medium uppercase tracking-[0.18em] text-primary">
              Work ledger
            </span>
          </span>
        </div>
        <Link
          href={activeWorkspaces[0] ? "/" : "/workspaces"}
          className="flex items-center gap-2 rounded-lg bg-sidebar-primary px-3 py-2.5 text-[13px] font-semibold text-sidebar-primary-foreground shadow-[0_8px_20px_hsl(var(--primary)/0.18)] transition-colors hover:bg-sidebar-primary/90"
        >
          <Plus className="size-3.5" /> Start work
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.map((n) => (
                <SidebarMenuItem key={n.href}>
                  <SidebarMenuButton asChild isActive={path === n.href || (n.href !== "/" && path.startsWith(n.href))}>
                    <Link href={n.href}>
                      <n.icon /> <span>{n.label}</span>
                    </Link>
                  </SidebarMenuButton>
                  {n.badge ? <SidebarMenuBadge className="bg-primary text-primary-foreground">{n.badge}</SidebarMenuBadge> : null}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Pinned</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {activeWorkspaces.map((workspace) => (
                <SidebarMenuItem key={workspace.id}>
                  <SidebarMenuButton asChild isActive={path === `/workspaces/${workspace.id}`}>
                    <Link href={`/workspaces/${workspace.id}`}>
                      <LayoutGrid /> <span>{workspace.name}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Advanced</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={path.startsWith("/skills")}>
                  <Link href="/skills">
                    <Settings /> <span>Setup</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/70 bg-sidebar-accent/20">
        <div className="flex items-center gap-2 px-2 py-1 text-[13px]">
          <Avatar className="size-6 ring-1 ring-primary/20">
            <AvatarFallback className="bg-primary text-[10px] font-semibold text-primary-foreground">R</AvatarFallback>
          </Avatar>
          richard
          <span className="ml-auto inline-flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <span
              className={`size-1.5 rounded-full ${serviceState.tone}`}
            />
            {serviceState.label}
          </span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
