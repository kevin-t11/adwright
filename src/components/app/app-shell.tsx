"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  Chat,
  Code,
  Images,
  SidebarClose,
  SidebarOpen,
  Store,
} from "@/components/icons/definitions";
import { CreditsMeter, ProfileMenu } from "@/components/app/profile-menu";
import { useSidebarCollapsed } from "@/components/app/sidebar-state";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/app", label: "Chat", Icon: Chat },
  { href: "/app/brands", label: "Brand kit", Icon: Store },
  { href: "/app/library", label: "Library", Icon: Images },
  { href: "/app/developers", label: "API & MCP", Icon: Code },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useSidebarCollapsed();

  return (
    <div className="flex h-dvh overflow-hidden">
      <aside
        className={cn(
          "flex shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out motion-reduce:transition-none",
          collapsed ? "w-16" : "w-60",
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-3">
          {collapsed ? (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Open sidebar"
              className="group/logo relative mx-auto flex size-9 items-center justify-center rounded-xl transition-colors hover:bg-card hover:shadow-card"
            >
              <Image
                src="/logo.png"
                alt=""
                width={24}
                height={24}
                className="size-6 rounded-[6px] transition-opacity group-hover/logo:opacity-0"
              />
              <SidebarOpen className="absolute size-[18px] text-foreground opacity-0 transition-opacity group-hover/logo:opacity-100" />
            </button>
          ) : (
            <>
              <Link href="/" className="flex items-center gap-2 px-1.5">
                <Image
                  src="/logo.png"
                  alt=""
                  width={24}
                  height={24}
                  className="size-6 rounded-[6px]"
                />
                <span className="font-heading text-[15px] font-bold tracking-[-0.3px]">
                  Adwright
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="Close sidebar"
                className="flex size-9 items-center justify-center rounded-xl bg-card text-soft-foreground shadow-card transition-colors hover:text-foreground"
              >
                <SidebarClose className="size-[18px]" />
              </button>
            </>
          )}
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
          {nav.map(({ href, label, Icon }) => {
            const active = href === "/app" ? pathname === "/app" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-label={collapsed ? label : undefined}
                title={collapsed ? label : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-medium whitespace-nowrap text-foreground transition-colors hover:bg-boulder-100",
                  collapsed && "justify-center px-0",
                  active && "bg-card shadow-card hover:bg-card",
                )}
              >
                <Icon
                  className={cn(
                    "size-[18px] shrink-0",
                    active ? "text-primary" : "text-soft-foreground",
                  )}
                />
                {!collapsed && label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 flex-col gap-2 border-t border-sidebar-border p-3">
          {!collapsed && (
            <div className="rounded-2xl bg-card shadow-card">
              <CreditsMeter />
            </div>
          )}
          <ProfileMenu collapsed={collapsed} />
        </div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">{children}</main>
    </div>
  );
}
