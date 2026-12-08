"use client";

import { Check, Loader, Upload } from "@/components/icons/definitions";
import { useState } from "react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

type Item = { name: string; state: "uploading" | "done" | "failed"; error?: string };

export function UploadDrop({ linkId }: { linkId: string }) {
  const [items, setItems] = useState<Item[]>([]);
  const [over, setOver] = useState(false);

  async function send(files: File[]) {
    for (const file of files) {
      setItems((prev) => [...prev, { name: file.name, state: "uploading" }]);
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`/api/upload-links/${linkId}`, { method: "POST", body: form });
      const json = await res.json().catch(() => null);
      setItems((prev) =>
        prev.map((it) =>
          it.name === file.name && it.state === "uploading"
            ? json?.success
              ? { ...it, state: "done" }
              : { ...it, state: "failed", error: json?.error?.message ?? "Upload failed" }
            : it,
        ),
      );
    }
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <Logo />
      <div>
        <h1 className="text-display">Add your files</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Up to 10 photos, videos or audio files. When you&apos;re done, go back to your assistant
          and say so.
        </p>
      </div>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          send(Array.from(e.dataTransfer.files));
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-3 rounded-card bg-inset px-6 py-12 text-center shadow-inset transition-shadow",
          over && "glow-ring",
        )}
      >
        <span className="flex size-10 items-center justify-center rounded-control bg-surface shadow-raised">
          <Upload className="size-4 text-muted-foreground" />
        </span>
        <span className="text-sm text-foreground">Drop files or tap to choose</span>
        <input
          type="file"
          multiple
          accept="image/*,video/*,audio/*"
          className="hidden"
          onChange={(e) => e.target.files && send(Array.from(e.target.files))}
        />
      </label>
      <ul className="flex flex-col gap-2">
        {items.map((it, i) => (
          <li
            key={i}
            className="flex h-10 items-center gap-2.5 rounded-chip bg-surface px-3.5 font-mono text-xs text-muted-foreground shadow-raised"
          >
            {it.state === "uploading" && <Loader className="size-3.5 motion-safe:animate-spin" />}
            {it.state === "done" && <Check className="size-3.5 text-glow" />}
            <span className="flex-1 truncate">{it.name}</span>
            {it.error && <span className="text-danger">{it.error}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
