"use client";

import { Check, Copy, Key, Trash } from "@/components/icons/definitions";
import { useState } from "react";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle, Pill } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { del, post, useApi, useApiMutation } from "@/hooks/use-api";
import type { ApiKey, List } from "@/lib/types";

function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="relative mt-4 rounded-control bg-inset shadow-inset">
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-5 text-foreground">{code}</pre>
      <Button
        variant="ghost"
        size="icon-sm"
        className="absolute top-2 right-2"
        aria-label="Copy"
        onClick={() => {
          navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? <Check className="text-glow" /> : <Copy />}
      </Button>
    </div>
  );
}

export default function DevelopersPage() {
  const keys = useApi<List<ApiKey>>("/keys");
  const [name, setName] = useState("");
  const [created, setCreated] = useState<string | null>(null);
  const create = useApiMutation(
    (n: string) => post<{ key: string }>("/keys", { name: n }),
    ["/keys"],
  );
  const revoke = useApiMutation((id: string) => del(`/keys/${id}`), ["/keys"]);
  const origin = typeof window === "undefined" ? "http://localhost:3000" : window.location.origin;
  const key = created ?? "aw_live_...";

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-8 sm:px-6">
      <PageHeader
        title="API & MCP"
        description="Use Adwright from Claude, ChatGPT, Cursor or your own code. A key spends your credits, so treat it like a password."
      />

      <Card>
        <CardTitle>API keys</CardTitle>
        <CardDescription>Shown once when created. The server stores only a hash.</CardDescription>
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate(name || "Default", {
              onSuccess: (r) => {
                setCreated(r.key);
                setName("");
              },
            });
          }}
        >
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Key name, e.g. Claude Desktop"
          />
          <Button type="submit" size="lg" disabled={create.isPending}>
            <Key />
            Create key
          </Button>
        </form>
        {created && (
          <div className="mt-4 rounded-control p-3 glow-ring">
            <p className="text-xs text-glow-foreground">
              Copy it now — it won&apos;t be shown again.
            </p>
            <CodeBlock code={created} />
          </div>
        )}
        {keys.isLoading ? (
          <div className="mt-4 flex flex-col gap-3">
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center gap-3 py-1">
                <Skeleton className="h-3.5 flex-1" />
                <Skeleton className="h-5 w-20 rounded-chip" />
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
        ) : !keys.data?.data.length ? (
          <EmptyState
            icon={Key}
            title="No API keys yet"
            description="Create a key to call Adwright from your code or connect an AI assistant."
            className="mt-4 py-8"
          />
        ) : (
          <ul className="mt-4 flex flex-col">
            {keys.data.data.map((k) => (
              <li
                key={k.id}
                className="flex items-center gap-3 border-b border-line py-2.5 text-sm last:border-b-0"
              >
                <span className="flex-1 truncate text-foreground">{k.name}</span>
                <Pill>{k.prefix}…</Pill>
                <span className="hidden text-xs text-muted-foreground sm:inline">
                  {k.revoked_at
                    ? "Revoked"
                    : k.last_used_at
                      ? `Used ${new Date(k.last_used_at).toLocaleDateString()}`
                      : "Never used"}
                </span>
                {!k.revoked_at && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Revoke"
                    onClick={() => revoke.mutate(k.id)}
                  >
                    <Trash />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardTitle>Connect an AI assistant (MCP)</CardTitle>
        <CardDescription>
          Streamable HTTP at <span className="font-mono text-foreground">{origin}/api/mcp</span>.
          Add it to Cursor, Claude Code, VS Code or any client that accepts a header.
        </CardDescription>
        <CodeBlock
          code={JSON.stringify(
            {
              mcpServers: {
                adwright: { url: `${origin}/api/mcp`, headers: { Authorization: `Bearer ${key}` } },
              },
            },
            null,
            2,
          )}
        />
        <CodeBlock
          code={`claude mcp add --transport http adwright ${origin}/api/mcp --header "Authorization: Bearer ${key}"`}
        />
      </Card>

      <Card>
        <CardTitle>REST API</CardTitle>
        <CardDescription>
          Every response is <span className="font-mono">{"{ success, data }"}</span>. The full spec
          is at{" "}
          <a
            href="/api/v1/openapi.json"
            className="text-glow-foreground underline underline-offset-4"
          >
            /api/v1/openapi.json
          </a>
          .
        </CardDescription>
        <CodeBlock
          code={`curl -X POST "${origin}/api/v1/assets?wait=true" \\
  -H "Authorization: Bearer ${key}" \\
  -H "Content-Type: application/json" \\
  -H "Idempotency-Key: $(uuidgen)" \\
  -d '{
    "type": "graphic",
    "prompt": "Weekend sale. 20% off everything. Ends Sunday.",
    "aspect_ratio": "4:5"
  }'`}
        />
      </Card>
    </div>
  );
}
