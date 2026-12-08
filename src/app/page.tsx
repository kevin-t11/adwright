import Link from "next/link";
import { Features } from "@/components/landing/features";
import { Nav } from "@/components/landing/nav";
import { buttonVariants } from "@/components/ui/button";

const prices = [
  ["Designed graphic", "15"],
  ["AI image", "15"],
  ["Voiceover", "5"],
  ["Ad copy set", "2"],
];

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Nav />
      <section className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 pt-20 text-center sm:px-6 md:pt-28">
        <span className="flex h-7 items-center gap-2 rounded-chip bg-surface px-3 font-mono text-[11px] text-muted-foreground shadow-raised">
          <span className="size-1.5 rounded-full bg-glow shadow-[0_0_8px_var(--glow)]" />
          MCP server and REST API included
        </span>
        <h1 className="mt-6 text-display text-balance md:text-[60px] md:leading-[64px] md:tracking-[-1.5px]">
          Your marketing team, in one chat.
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-8 text-pretty text-muted-foreground">
          Adwright makes on-brand graphics, product images, voiceovers and ad copy for Meta, Google
          and TikTok. Ask in plain words, change anything by asking again.
        </p>
        <div className="mt-8 flex gap-2">
          <Link href="/app" className={buttonVariants({ size: "lg" })}>
            Start making
          </Link>
          <Link href="/docs" className={buttonVariants({ size: "lg", variant: "outline" })}>
            Read the API docs
          </Link>
        </div>
      </section>

      <Features />

      <section className="mx-auto grid w-full max-w-[1248px] gap-2 px-4 pt-24 sm:px-6 md:pt-32 lg:grid-cols-2">
        <div className="rounded-card bg-card p-6 shadow-card">
          <h3 className="font-heading text-[15px] font-bold text-foreground">
            Pay for what you make
          </h3>
          <p className="mt-2 text-[13.5px] leading-5 text-muted-foreground">
            Every account starts with 1,000 free credits. A failed job is refunded automatically.
          </p>
          <dl className="mt-6">
            {prices.map(([k, v]) => (
              <div
                key={k}
                className="flex h-10 items-center justify-between border-b border-line text-sm last:border-b-0"
              >
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-mono text-foreground">{v} credits</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="rounded-card bg-card p-6 shadow-card">
          <h3 className="font-heading text-[15px] font-bold text-foreground">
            Built for developers
          </h3>
          <p className="mt-2 text-[13.5px] leading-5 text-muted-foreground">
            One call in, one file out. Webhooks tell you when it&apos;s ready.
          </p>
          <pre className="mt-6 overflow-x-auto rounded-control bg-inset p-4 font-mono text-xs leading-5 text-foreground shadow-inset">{`curl -X POST /api/v1/assets?wait=true \\
  -H "Authorization: Bearer aw_live_..." \\
  -d '{ "type": "graphic",
        "prompt": "Grand opening. Free coffee Saturday.",
        "aspect_ratio": "9:16" }'`}</pre>
        </div>
      </section>

      <footer className="mx-auto mt-24 flex w-full max-w-[1248px] items-center justify-between border-t border-line px-4 py-8 text-xs text-muted-foreground sm:px-6">
        <span>Adwright</span>
        <Link href="/docs" className="hover:text-foreground">
          API & MCP docs
        </Link>
      </footer>
    </div>
  );
}
