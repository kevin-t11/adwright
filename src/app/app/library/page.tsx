"use client";

import Link from "next/link";
import {
  CloudUpload,
  Loader,
  Sparkles,
  Upload as UploadIcon,
} from "@/components/icons/definitions";
import { useRef } from "react";
import { AssetView } from "@/components/app/asset-view";
import { PageHeader } from "@/components/app/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Pill } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { post, useApi, useApiMutation } from "@/hooks/use-api";
import type { Asset, List, Upload } from "@/lib/types";

export default function LibraryPage() {
  const assets = useApi<List<Asset>>("/assets?limit=60", {
    refetchInterval: (d) => (d?.data.some((a) => a.status === "generating") ? 3000 : false),
  });
  const uploads = useApi<List<Upload>>("/uploads?limit=60");
  const fileInput = useRef<HTMLInputElement>(null);
  const upload = useApiMutation(
    async (files: FileList) => {
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append("file", file);
        await post("/uploads", form);
      }
    },
    ["/uploads?limit=60"],
  );
  const generating = assets.data?.data.some((a) => a.status === "generating");

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6">
      <PageHeader
        title="Library"
        description="Everything you've made, and the photos, videos and audio you've uploaded."
      />
      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <h2 className="font-heading text-[15px] font-bold text-foreground">Made with Adwright</h2>
          {generating && (
            <span className="text-xs font-medium text-primary motion-safe:animate-pulse">
              Generating…
            </span>
          )}
        </div>
        {assets.isLoading ? (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="overflow-hidden rounded-card bg-card shadow-card">
                <Skeleton className="aspect-square w-full rounded-none" />
                <div className="flex items-center justify-between p-3">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-6 w-16 rounded-chip" />
                </div>
              </div>
            ))}
          </div>
        ) : assets.data?.data.length ? (
          <div className="columns-1 gap-2 sm:columns-2 lg:columns-3 [&>*]:mb-2 [&>*]:break-inside-avoid">
            {assets.data.data.map((a) => (
              <AssetView key={a.id} asset={a} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Sparkles}
            title="Nothing made yet"
            description="Ask for an image, graphic, voiceover or ad copy in Chat and it lands here."
            action={
              <Link href="/app" className={buttonVariants({ size: "sm" })}>
                Open Chat
              </Link>
            }
          />
        )}
      </section>
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-[15px] font-bold text-foreground">Uploads</h2>
          <Button
            variant="outline"
            onClick={() => fileInput.current?.click()}
            disabled={upload.isPending}
          >
            {upload.isPending ? <Loader className="motion-safe:animate-spin" /> : <UploadIcon />}
            Upload
          </Button>
          <input
            ref={fileInput}
            type="file"
            multiple
            accept="image/*,video/*,audio/*"
            className="hidden"
            onChange={(e) => e.target.files?.length && upload.mutate(e.target.files)}
          />
        </div>
        {upload.error && <p className="text-sm text-danger">{upload.error.message}</p>}
        {uploads.isLoading ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="aspect-square rounded-control" />
            ))}
          </div>
        ) : !uploads.data?.data.length ? (
          <EmptyState
            icon={CloudUpload}
            title="No uploads yet"
            description="Upload product photos, videos or audio and use them in anything you make."
          />
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {uploads.data.data.map((u) => (
              <figure
                key={u.id}
                className="overflow-hidden rounded-control bg-surface shadow-raised"
              >
                {u.type === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={u.url}
                    alt={u.file_name}
                    className="aspect-square w-full object-cover"
                  />
                ) : u.type === "video" ? (
                  <video src={u.url} className="aspect-square w-full object-cover" muted />
                ) : (
                  <div className="flex aspect-square items-center p-3">
                    <audio src={u.url} controls className="w-full" />
                  </div>
                )}
                <figcaption className="flex flex-col gap-1 border-t border-line p-2">
                  <span className="truncate text-xs text-foreground">{u.file_name}</span>
                  <Pill className="self-start">{u.id}</Pill>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
