"use client";

import { Download, Alert } from "@/components/icons/definitions";
import type { Asset } from "@/lib/types";
import { ThinkingShimmer } from "@/components/agents/loading-states/thinking-shimmer";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Pill } from "@/components/ui/card";

type CopyData = { platform: string } & Record<string, unknown>;

function CopyBlock({ data }: { data: CopyData }) {
  const { platform, ...rest } = data;
  const sections = Object.entries(rest);
  return (
    <div className="flex flex-col gap-3 p-4 text-[13px] leading-5">
      <Pill className="self-start">{platform.replace("_", " ")}</Pill>
      {sections.map(([key, value]) => (
        <div key={key} className="flex flex-col gap-2">
          <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            {key.replaceAll("_", " ")}
          </p>
          <CopyValue value={value} />
        </div>
      ))}
    </div>
  );
}

function CopyValue({ value }: { value: unknown }) {
  if (Array.isArray(value)) {
    if (value.every((v) => typeof v === "string"))
      return (
        <div className="flex flex-wrap gap-1.5">
          {value.map((v, i) => (
            <span key={i} className="rounded-chip bg-inset px-2 py-1 shadow-inset">
              {v as string}
            </span>
          ))}
        </div>
      );
    return (
      <div className="flex flex-col gap-2">
        {value.map((v, i) => (
          <div key={i} className="rounded-chip bg-inset p-3 shadow-inset">
            <CopyValue value={v} />
          </div>
        ))}
      </div>
    );
  }
  if (value && typeof value === "object")
    return (
      <dl className="flex flex-col gap-1.5">
        {Object.entries(value).map(([k, v]) => (
          <div key={k}>
            <dt className="text-[11px] text-muted-foreground">{k.replaceAll("_", " ")}</dt>
            <dd className="whitespace-pre-wrap text-foreground">
              {typeof v === "string" ? v : <CopyValue value={v} />}
            </dd>
          </div>
        ))}
      </dl>
    );
  return <p className="whitespace-pre-wrap text-foreground">{String(value)}</p>;
}

export function AssetView({ asset, className }: { asset: Asset; className?: string }) {
  const out = asset.output;
  return (
    <figure className={cn("overflow-hidden rounded-control bg-surface shadow-raised", className)}>
      {asset.status === "generating" && !out && (
        <div className="relative flex aspect-square max-h-72 w-full items-center justify-center">
          <Skeleton className="absolute inset-0 rounded-none" />
          <ThinkingShimmer className="relative text-xs">Making {asset.type}…</ThinkingShimmer>
        </div>
      )}
      {asset.status === "failed" && !out && (
        <div className="flex items-center gap-2 p-4 text-[13px] text-muted-foreground">
          <Alert className="size-4 text-danger" />
          {asset.failure_reason ?? "It failed"} — credits refunded.
        </div>
      )}
      {out?.url && (asset.type === "image" || asset.type === "graphic") && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={out.url}
          alt={asset.name}
          width={out.width ?? undefined}
          height={out.height ?? undefined}
          className="block h-auto max-h-[28rem] w-full bg-[repeating-conic-gradient(var(--inset)_0_25%,var(--card)_0_50%)] bg-[length:16px_16px] object-contain"
        />
      )}
      {out?.url && asset.type === "voiceover" && (
        <div className="p-4">
          <audio controls src={out.url} className="w-full" />
        </div>
      )}
      {asset.type === "copy" && Boolean(out?.data) && <CopyBlock data={out!.data as CopyData} />}
      <figcaption className="flex items-center justify-between gap-3 border-t border-line px-3 py-2">
        <span className="truncate text-xs text-muted-foreground">{asset.name}</span>
        <span className="flex shrink-0 items-center gap-2">
          {asset.status === "generating" && out && (
            <ThinkingShimmer className="text-xs">Updating…</ThinkingShimmer>
          )}
          {asset.versions > 1 && <Pill>v{asset.versions}</Pill>}
          {out?.url && (
            <a
              href={out.url}
              download
              className="text-muted-foreground hover:text-foreground"
              aria-label="Download"
            >
              <Download className="size-3.5" />
            </a>
          )}
        </span>
      </figcaption>
    </figure>
  );
}
