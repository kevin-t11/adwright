"use client";

import { ThinkingShimmer } from "@/components/agents/loading-states/thinking-shimmer";
import { useChat } from "@ai-sdk/react";
import { useQueryClient } from "@tanstack/react-query";
import { DefaultChatTransport, type UIMessage } from "ai";
import { ArrowUp, Check, Loader, Stop } from "@/components/icons/definitions";
import { useEffect, useRef, useState } from "react";
import { Streamdown } from "streamdown";
import { AssetView } from "@/components/app/asset-view";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/use-api";
import type { Asset } from "@/lib/types";

const STORAGE_KEY = "adwright-chat";

const suggestions = [
  "Save my brand from my website",
  "Make an Instagram post announcing our weekend sale, 20% off",
  "Write Google search ads for our main product",
  "A product photo on a marble counter in morning light",
];

const toolLabels: Record<string, string> = {
  list_brands: "Checked your brands",
  create_brand_from_url: "Read your website",
  create_brand: "Saved the brand",
  list_products: "Checked your products",
  create_product: "Saved the product",
  add_reference_from_url: "Added the file",
  get_upload_link: "Made an upload link",
  check_uploads: "Checked uploads",
  list_uploads: "Searched your library",
  list_voices: "Listed voices",
  check_credits: "Checked credits",
  list_assets: "Looked through your library",
  check_asset: "Checked on it",
};

type ToolPart = {
  type: string;
  state: string;
  output?: unknown;
  errorText?: string;
  toolCallId: string;
};

function isAsset(v: unknown): v is Asset {
  return !!v && typeof v === "object" && (v as { object?: string }).object === "asset";
}

function LiveAsset({ initial }: { initial: Asset }) {
  const { data } = useApi<Asset>(`/assets/${initial.id}`, {
    refetchInterval: (d) => ((d ?? initial).status === "generating" ? 3000 : false),
  });
  return <AssetView asset={data ?? initial} className="max-w-md" />;
}

function ToolPartView({ part }: { part: ToolPart }) {
  const name = part.type.slice(5);
  const done = part.state === "output-available";
  if (done && isAsset(part.output) && name !== "check_asset")
    return <LiveAsset initial={part.output} />;
  const output = part.output as { url?: string; error?: string } | undefined;
  return (
    <div className="flex flex-col gap-2">
      <span className="inline-flex h-7 items-center gap-2 self-start rounded-chip bg-surface px-2.5 font-mono text-[11px] text-muted-foreground shadow-raised">
        {done ? (
          <Check className="size-3.5 text-glow" />
        ) : (
          <Loader className="size-3.5 motion-safe:animate-spin" />
        )}
        {done ? (toolLabels[name] ?? name.replaceAll("_", " ")) : `${name.replaceAll("_", " ")}…`}
      </span>
      {name === "get_upload_link" && output?.url && (
        <a
          href={output.url}
          target="_blank"
          className="text-sm text-glow-foreground underline underline-offset-4"
        >
          Open the upload page
        </a>
      )}
      {(output?.error || part.errorText) && (
        <p className="text-xs text-danger">{output?.error ?? part.errorText}</p>
      )}
    </div>
  );
}

function Message({ message }: { message: UIMessage }) {
  if (message.role === "user")
    return (
      <div className="max-w-[85%] self-end rounded-card bg-surface px-4 py-2.5 text-sm leading-6 whitespace-pre-wrap text-foreground shadow-raised">
        {message.parts.map((p, i) => (p.type === "text" ? <span key={i}>{p.text}</span> : null))}
      </div>
    );
  return (
    <div className="flex flex-col gap-3 text-sm leading-6 text-foreground">
      {message.parts.map((part, i) => {
        if (part.type === "text") return <Streamdown key={i}>{part.text}</Streamdown>;
        if (part.type.startsWith("tool-"))
          return <ToolPartView key={i} part={part as unknown as ToolPart} />;
        return null;
      })}
    </div>
  );
}

export function Chat() {
  const queryClient = useQueryClient();
  const [input, setInput] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const { messages, sendMessage, status, stop, setMessages, error } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
    onFinish: () => {
      queryClient.invalidateQueries();
    },
  });

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) setMessages(JSON.parse(saved));
  }, [setMessages]);

  useEffect(() => {
    if (messages.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status]);

  const busy = status === "submitted" || status === "streaming";
  const send = (text: string) => {
    if (!text.trim() || busy) return;
    sendMessage({ text });
    setInput("");
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 sm:px-6">
      <div className="flex flex-1 flex-col gap-6 py-8">
        {messages.length === 0 ? (
          <div className="my-auto flex flex-col items-center text-center">
            <p className="text-sm font-medium text-brand">Ask Adwright</p>
            <h1 className="mt-3 text-display text-balance">What should we make today?</h1>
            <p className="mt-3 max-w-md text-sm leading-6 text-pretty text-muted-foreground">
              Images, graphics with exact text, voiceovers and ad copy, all on brand.
            </p>
            <div className="mt-8 grid w-full gap-2 sm:grid-cols-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="rounded-control bg-card p-4 text-left text-[13px] leading-5 text-muted-foreground shadow-card transition-colors hover:text-foreground"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => <Message key={m.id} message={m} />)
        )}
        {status === "submitted" && <ThinkingShimmer className="text-sm">Thinking…</ThinkingShimmer>}
        {error && <p className="text-sm text-danger">{error.message}</p>}
        <div ref={bottom} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="sticky bottom-0 bg-background pb-4"
      >
        <div className="flex items-end gap-2 rounded-card bg-card p-2 shadow-card">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            rows={1}
            placeholder="Describe what you want to make…"
            className="field-sizing-content max-h-40 min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm leading-6 text-foreground outline-none placeholder:text-muted-foreground/70"
          />
          {busy ? (
            <Button
              type="button"
              size="icon"
              variant="secondary"
              onClick={() => stop()}
              aria-label="Stop"
            >
              <Stop className="size-3.5" />
            </Button>
          ) : (
            <Button type="submit" size="icon" disabled={!input.trim()} aria-label="Send">
              <ArrowUp />
            </Button>
          )}
        </div>
        {messages.length > 0 && !busy && (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              localStorage.removeItem(STORAGE_KEY);
            }}
            className="mt-2 text-xs text-muted-foreground hover:text-foreground"
          >
            New chat
          </button>
        )}
      </form>
    </div>
  );
}
