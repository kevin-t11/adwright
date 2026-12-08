"use client";

import { Popover } from "@base-ui/react/popover";
import { useClerk, useUser } from "@clerk/nextjs";
import { Logout, Settings, Unfold } from "@/components/icons/definitions";
import { Skeleton } from "@/components/ui/skeleton";
import { useApi } from "@/hooks/use-api";
import type { Credits } from "@/lib/types";
import { cn } from "@/lib/utils";

function Avatar({ src, name }: { src?: string; name: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="size-8 shrink-0 rounded-full object-cover" />
  ) : (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function CreditsMeter() {
  const { data } = useApi<Credits>("/credits", { refetchInterval: 15_000 });
  if (!data)
    return (
      <div className="space-y-2 px-3 py-3">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-1.5 w-full" />
        <Skeleton className="h-3 w-28" />
      </div>
    );
  const pct = data.granted ? Math.min(100, (data.credits / data.granted) * 100) : 0;
  return (
    <div className="space-y-2 px-3 py-3">
      <p className="text-xs font-semibold text-primary">Credits</p>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs text-muted-foreground">
        <span className="font-semibold text-primary tabular-nums">
          {data.credits.toLocaleString()}
        </span>{" "}
        / {data.granted.toLocaleString()} credits left
      </p>
    </div>
  );
}

export function ProfileMenu({ collapsed }: { collapsed: boolean }) {
  const { user, isLoaded } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const name = user?.fullName || user?.username || "Account";
  const email = user?.primaryEmailAddress?.emailAddress ?? "";

  if (!isLoaded)
    return (
      <div className="flex items-center gap-2.5 rounded-card bg-card p-2 shadow-card">
        <Skeleton className="size-8 rounded-full" />
        {!collapsed && (
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-2.5 w-28" />
          </div>
        )}
      </div>
    );

  const item =
    "flex h-10 items-center gap-2.5 rounded-control px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label="Account menu"
        className={cn(
          "flex w-full items-center gap-2.5 rounded-card bg-card p-2 text-left shadow-card transition-shadow outline-none hover:shadow-raised focus-visible:ring-2 focus-visible:ring-ring/40 data-[popup-open]:shadow-raised",
          collapsed && "justify-center p-1",
        )}
      >
        <Avatar src={user?.imageUrl} name={name} />
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-foreground">{name}</span>
              <span className="block truncate text-xs text-muted-foreground">{email}</span>
            </span>
            <Unfold className="size-4 text-soft-foreground" />
          </>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" align="start" sideOffset={8} className="z-50">
          <Popover.Popup className="flex w-(--anchor-width) min-w-52 origin-(--transform-origin) flex-col rounded-card bg-popover p-1.5 shadow-raised transition-[opacity,scale] duration-150 outline-none data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
            <button type="button" onClick={() => openUserProfile()} className={item}>
              <Settings className="size-[18px] text-soft-foreground" /> Settings
            </button>
            <button type="button" onClick={() => signOut({ redirectUrl: "/" })} className={item}>
              <Logout className="size-[18px] text-destructive" /> Sign out
            </button>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
