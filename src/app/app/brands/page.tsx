"use client";

import { Globe, Loader, Store, Trash } from "@/components/icons/definitions";
import { useState } from "react";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle, Pill } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { del, post, useApi, useApiMutation } from "@/hooks/use-api";
import type { Brand, List } from "@/lib/types";

function BrandCard({ brand }: { brand: Brand }) {
  const remove = useApiMutation(() => del(`/brands/${brand.id}`), ["/brands"]);
  const rows: [string, string | null][] = [
    ["Audience", brand.target_audience],
    ["Tone", brand.tone_of_voice],
    ["Promise", brand.value_proposition],
  ];
  return (
    <Card className="flex flex-col gap-5">
      <div className="flex items-start gap-3">
        {brand.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={brand.logo_url}
            alt=""
            className="size-10 rounded-chip bg-surface object-contain p-1 shadow-raised"
          />
        ) : (
          <span className="flex size-10 items-center justify-center rounded-chip bg-surface text-sm font-medium shadow-raised">
            {brand.name[0]}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <CardTitle>{brand.name}</CardTitle>
          <CardDescription className="mt-1">
            {brand.tagline ?? brand.industry ?? brand.website_url}
          </CardDescription>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Delete brand"
          onClick={() => remove.mutate(undefined)}
        >
          <Trash />
        </Button>
      </div>
      <p className="text-[13.5px] leading-5 text-pretty text-muted-foreground">
        {brand.description}
      </p>
      <dl className="flex flex-col">
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div
              key={k}
              className="grid grid-cols-[5.5rem_1fr] gap-3 border-b border-line py-2 text-xs last:border-b-0"
            >
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="text-foreground">{v}</dd>
            </div>
          ))}
      </dl>
      <div className="flex flex-wrap items-center gap-2">
        {brand.colors.map((c) => (
          <Pill key={c}>
            <span className="size-2.5 rounded-tiny" style={{ background: c }} />
            {c}
          </Pill>
        ))}
        <Pill className="ml-auto">{brand.id}</Pill>
      </div>
    </Card>
  );
}

export default function BrandsPage() {
  const { data, isLoading } = useApi<List<Brand>>("/brands");
  const [url, setUrl] = useState("");
  const save = useApiMutation((u: string) => post("/brands", { url: u }), ["/brands"]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6">
      <PageHeader
        title="Brand kit"
        description="Everything Adwright makes uses your brand's tone, audience and colors. Paste a website and it reads the rest."
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (url.trim()) save.mutate(url.trim(), { onSuccess: () => setUrl("") });
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <div className="relative flex-1">
          <Globe className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="yourbusiness.com"
            className="pl-9"
          />
        </div>
        <Button type="submit" size="lg" disabled={save.isPending || !url.trim()}>
          {save.isPending && <Loader className="motion-safe:animate-spin" />}
          {save.isPending ? "Reading the site…" : "Save brand"}
        </Button>
      </form>
      {save.error && <p className="text-sm text-danger">{save.error.message}</p>}
      {isLoading ? (
        <div className="grid gap-2 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="flex flex-col gap-3 rounded-card bg-card p-5 shadow-card">
              <div className="flex items-center gap-3">
                <Skeleton className="size-9 rounded-chip" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-3 w-44" />
                </div>
              </div>
              <div className="flex gap-1.5">
                {[0, 1, 2, 3].map((j) => (
                  <Skeleton key={j} className="size-6 rounded-chip" />
                ))}
              </div>
              <Skeleton className="h-3 w-3/4" />
            </div>
          ))}
        </div>
      ) : data?.data.length ? (
        <div className="grid gap-2 md:grid-cols-2">
          {data.data.map((b) => (
            <BrandCard key={b.id} brand={b} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Store}
          title="No brands yet"
          description="Paste your website above. Adwright pulls your logo, colors, fonts and voice into a brand kit."
        />
      )}
    </div>
  );
}
