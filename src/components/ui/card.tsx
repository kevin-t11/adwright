import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("rounded-card bg-card p-6 shadow-card", className)} {...props} />;
}

export function CardTitle({ className, ...props }: ComponentProps<"h2">) {
  return (
    <h2
      className={cn("font-heading text-[15px] leading-5 font-bold text-foreground", className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      className={cn("mt-2 text-[13.5px] leading-5 text-pretty text-muted-foreground", className)}
      {...props}
    />
  );
}

export function Pill({
  className,
  active,
  ...props
}: ComponentProps<"span"> & { active?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-chip bg-surface px-2 font-mono text-[11px] text-muted-foreground shadow-raised",
        active && "text-glow-foreground glow-ring",
        className,
      )}
      {...props}
    />
  );
}
