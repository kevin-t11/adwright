"use client";

import { Check, Globe, Image as ImageIcon, Loader } from "@/components/icons/definitions";
import { BentoCard } from "@/components/bento/bento-card";

function BrandVisual() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 pb-24">
      <div className="flex h-10 w-64 items-center gap-2.5 rounded-chip bg-inset px-3 font-mono text-xs text-muted-foreground shadow-inset card-active:glow-ring">
        <Globe className="size-3.5" />
        sunbeamcoffee.com
      </div>
      <div className="flex gap-2">
        {["#C2410C", "#FDE68A", "#1C1917"].map((c) => (
          <span
            key={c}
            className="flex h-7 items-center gap-1.5 rounded-chip bg-surface px-2 font-mono text-[11px] text-muted-foreground shadow-raised transition-transform duration-500 card-active:-translate-y-0.5"
          >
            <span className="size-2.5 rounded-tiny" style={{ background: c }} />
            {c}
          </span>
        ))}
      </div>
      <span className="flex h-7 items-center gap-1.5 rounded-chip bg-surface px-2.5 font-mono text-[11px] text-muted-foreground shadow-raised card-active:text-glow-foreground">
        <Check className="size-3" /> Tone: warm, neighbourly
      </span>
    </div>
  );
}

function GraphicVisual() {
  return (
    <div className="flex h-full items-start justify-center pt-10">
      <div className="flex w-56 flex-col gap-2 rounded-control bg-surface p-4 shadow-raised transition-transform duration-500 card-active:scale-[1.03]">
        <span className="font-mono text-[10px] tracking-[0.08em] text-muted-foreground uppercase">
          Weekend only
        </span>
        <span className="text-3xl font-semibold tracking-tight text-foreground">20% off</span>
        <span className="text-xs text-muted-foreground">Every bag of beans, Sat–Sun</span>
        <span className="mt-1 h-7 w-24 rounded-chip bg-glow/20 text-center font-mono text-[11px] leading-7 text-glow-foreground">
          Order now
        </span>
      </div>
    </div>
  );
}

function CopyVisual() {
  const lines = [
    "Office coffee, delivered by 9",
    "Fresh pastries for teams of 10–50",
    "Order by 4 pm, delivered tomorrow",
  ];
  return (
    <div className="flex h-full flex-col items-center gap-2 pt-10">
      {lines.map((l, i) => (
        <div
          key={l}
          className="flex h-9 w-72 items-center justify-between gap-2 rounded-chip bg-surface px-3 text-xs text-foreground shadow-raised transition-all duration-500 card-active:translate-x-1"
          style={{ transitionDelay: `${i * 80}ms` }}
        >
          <span className="truncate">{l}</span>
          <span className="font-mono text-[10px] text-muted-foreground card-active:text-glow-foreground">
            {l.length}/30
          </span>
        </div>
      ))}
    </div>
  );
}

function ImageVisual() {
  return (
    <div className="flex h-full items-start justify-center pt-10">
      <div className="relative size-40 overflow-hidden rounded-control bg-inset shadow-inset">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,color-mix(in_oklab,var(--glow)_35%,transparent),transparent_60%)] opacity-40 transition-opacity duration-700 card-active:opacity-100" />
        <ImageIcon
          className="absolute top-1/2 left-1/2 size-8 -translate-1/2 text-muted-foreground/50 card-active:text-glow card-active:glow-drop"
          strokeWidth={1.25}
        />
      </div>
    </div>
  );
}

function VoiceVisual() {
  const bars = [6, 14, 22, 12, 28, 18, 9, 24, 16, 8, 20, 12];
  return (
    <div className="flex h-full items-start justify-center gap-1 pt-16">
      {bars.map((h, i) => (
        <span
          key={i}
          className="w-1.5 rounded-full bg-muted-foreground/30 transition-all duration-500 card-active:bg-glow"
          style={{ height: h * 2, transitionDelay: `${i * 30}ms` }}
        />
      ))}
    </div>
  );
}

function McpVisual() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 pb-20 font-mono text-[11px]">
      {["Claude", "ChatGPT", "Cursor"].map((c) => (
        <div
          key={c}
          className="flex h-8 w-64 items-center gap-2 rounded-chip bg-surface px-3 text-muted-foreground shadow-raised"
        >
          <span className="size-1.5 rounded-full bg-muted-foreground/40 card-active:bg-glow card-active:shadow-[0_0_8px_var(--glow)]" />
          {c}
          <span className="ml-auto flex items-center gap-1 card-active:text-glow-foreground">
            <Loader className="size-3 motion-safe:animate-[spin_2.4s_linear_infinite]" />{" "}
            create_graphic
          </span>
        </div>
      ))}
    </div>
  );
}

export function Features() {
  return (
    <section className="mx-auto w-full max-w-[1248px] px-4 pt-24 sm:px-6 md:pt-32">
      <header className="mx-auto max-w-xl text-center">
        <p className="text-sm font-medium text-brand">One agent, every format</p>
        <h2 className="mt-3 text-display text-balance md:text-[48px] md:leading-[52px]">
          A creative team in a chat box
        </h2>
        <p className="mt-4 text-base leading-7 text-pretty text-muted-foreground">
          Describe it once. Adwright keeps your brand, writes the words and makes the files.
        </p>
      </header>
      <div className="mt-16 grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
        <BentoCard
          title="Brand kit from a URL"
          description="Paste your website. Adwright reads your tone, audience, colors and products, then uses them everywhere."
        >
          <BrandVisual />
        </BentoCard>
        <BentoCard
          title="Graphics with exact text"
          description="Offer cards, posts and flyers where every word is spelled the way you wrote it. Transparent overlays too."
        >
          <GraphicVisual />
        </BentoCard>
        <BentoCard
          title="Ad copy that fits"
          description="Meta, Google search, TikTok, social captions and cold email, inside every character limit."
        >
          <CopyVisual />
        </BentoCard>
        <BentoCard
          title="Product images"
          description="Lifestyle and product shots that keep your real product from the photo you upload."
        >
          <ImageVisual />
        </BentoCard>
        <BentoCard
          title="Voiceovers"
          description="Thirteen natural voices, directed in plain words: warm, calm, upbeat."
        >
          <VoiceVisual />
        </BentoCard>
        <BentoCard
          title="Works inside your assistant"
          description="An MCP server for Claude, ChatGPT and Cursor, and a REST API with webhooks for your own code."
        >
          <McpVisual />
        </BentoCard>
      </div>
    </section>
  );
}
