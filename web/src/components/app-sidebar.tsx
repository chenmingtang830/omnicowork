"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  CheckCircle2,
  FileText,
  Home,
  LayoutGrid,
  Plus,
  Sparkles,
} from "lucide-react";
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
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useStore } from "@/lib/store";

export function AppSidebar() {
  const path = usePathname();
  const { projects, tasks, reviewsWaiting } = useStore();

  const nav = [
    { href: "/", label: "Home", icon: Home },
    { href: "/projects/acme-research", label: "Projects", icon: LayoutGrid },
    { href: "/docs", label: "Docs", icon: FileText },
    { href: "/reviews", label: "Reviews", icon: CheckCircle2, badge: reviewsWaiting },
    { href: "/agents", label: "Agents", icon: Bot },
    { href: "/skills", label: "Skills", icon: Sparkles },
  ];

  return (
    <Sidebar>
      <SidebarHeader className="px-3 pt-3">
        <div className="flex items-center gap-2 px-1 pb-1 text-sm font-semibold tracking-tight">
          <span className="grid size-5 place-items-center rounded-md bg-foreground text-[10px] font-bold text-background">
            OC
          </span>
          OmniCowork
        </div>
        <Link
          href="/"
          className="flex items-center gap-2 rounded-lg border bg-muted/60 px-3 py-2 text-[13px] font-medium hover:bg-muted"
        >
          <Plus className="size-3.5" /> New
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
                  {n.badge ? <SidebarMenuBadge className="bg-primary/10 text-primary">{n.badge}</SidebarMenuBadge> : null}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Pinned</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {projects.map((p) => (
                <SidebarMenuItem key={p.id}>
                  <SidebarMenuButton asChild isActive={path === `/projects/${p.id}`}>
                    <Link href={`/projects/${p.id}`}>
                      <LayoutGrid /> <span>{p.name}</span>
                    </Link>
                  </SidebarMenuButton>
                  <SidebarMenuSub>
                    {tasks
                      .filter((t) => t.projectId === p.id)
                      .slice(0, 4)
                      .map((t) => {
                        const href = t.reviewId ? `/reviews/${t.reviewId}` : `/projects/${p.id}`;
                        return (
                          <SidebarMenuSubItem key={t.id}>
                            <SidebarMenuSubButton asChild isActive={t.reviewId ? path === `/reviews/${t.reviewId}` : false}>
                              <Link href={href}>
                                <span className="truncate">{t.title}</span>
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        );
                      })}
                  </SidebarMenuSub>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t">
        <div className="flex items-center gap-2 px-2 py-1 text-[13px]">
          <Avatar className="size-6">
            <AvatarFallback className="bg-primary text-[10px] font-semibold text-primary-foreground">R</AvatarFallback>
          </Avatar>
          richard
          <span className="ml-auto font-mono text-[10px] text-muted-foreground">self-hosted</span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
