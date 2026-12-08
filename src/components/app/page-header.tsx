import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-display text-balance">{title}</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-pretty text-muted-foreground">
          {description}
        </p>
      </div>
      {action}
    </header>
  );
}
