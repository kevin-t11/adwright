import type { ReactNode } from "react";
import { Nav } from "@/components/landing/nav";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-20 flex-col gap-4 border-t border-line pt-10">
      <h2 className="text-[28px] leading-8 font-bold tracking-[-0.5px]">{title}</h2>
      <div className="flex flex-col gap-4 text-sm leading-7 text-pretty text-muted-foreground">
        {children}
      </div>
    </section>
  );
}

function Code({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-control bg-inset p-4 font-mono text-xs leading-5 text-foreground shadow-inset">
      {children}
    </pre>
  );
}

const endpoints = [
  ["POST", "/brands", "Create a brand, or { url } to read it from a website"],
  ["GET", "/brands", "List brands"],
  ["GET · DELETE", "/brands/{id}", "Fetch or delete a brand"],
  ["POST · GET", "/products", "Create or list products"],
  ["POST · GET", "/uploads", "Upload (multipart or { url }) or list your library"],
  ["POST", "/assets", "Make an image, graphic, voiceover or ad copy"],
  ["GET", "/assets", "List assets"],
  ["GET", "/assets/{id}", "Fetch an asset (?wait=true waits up to 40 s)"],
  ["POST", "/assets/{id}/revise", "Change an asset in plain words"],
  ["POST · GET", "/webhooks", "Register or list webhook endpoints"],
  ["GET · DELETE", "/webhooks/{id}", "Fetch with recent deliveries, or delete"],
  ["GET", "/voices", "Narration voices"],
  ["GET", "/credits", "Balance, prices and recent spend"],
];

const tools = [
  "list_brands",
  "create_brand_from_url",
  "create_brand",
  "list_products",
  "create_product",
  "add_reference_from_url",
  "get_upload_link",
  "check_uploads",
  "list_uploads",
  "list_voices",
  "check_credits",
  "create_image",
  "create_graphic",
  "create_voiceover",
  "write_ad_copy",
  "check_asset",
  "revise_asset",
  "list_assets",
];

export default function DocsPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Nav />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-12 px-4 py-16 sm:px-6">
        <header>
          <p className="text-sm font-medium text-brand">API & MCP</p>
          <h1 className="mt-3 text-display text-balance">Adwright, from anywhere.</h1>
          <p className="mt-4 text-base leading-7 text-pretty text-muted-foreground">
            Everything the chat can do, an AI assistant or your own code can do: save a brand, make
            graphics, images, voiceovers and ad copy, and get told when they&apos;re ready.
          </p>
        </header>

        <Section id="mcp" title="Connect an AI assistant (MCP)">
          <p>
            Adwright is a Model Context Protocol server over Streamable HTTP. Make a key on the API
            & MCP page, then add the server to your client.
          </p>
          <Code>{`{
  "mcpServers": {
    "adwright": {
      "url": "https://YOUR_DOMAIN/api/mcp",
      "headers": { "Authorization": "Bearer aw_live_..." }
    }
  }
}`}</Code>
          <p>The assistant gets {tools.length} tools:</p>
          <div className="flex flex-wrap gap-1.5">
            {tools.map((t) => (
              <span
                key={t}
                className="rounded-chip bg-surface px-2 py-0.5 font-mono text-[11px] text-foreground shadow-raised"
              >
                {t}
              </span>
            ))}
          </div>
        </Section>

        <Section id="rest" title="REST API">
          <p>
            Base URL <span className="font-mono text-foreground">/api/v1</span>. Every request
            carries{" "}
            <span className="font-mono text-foreground">Authorization: Bearer aw_live_…</span>.
            Every response is{" "}
            <span className="font-mono text-foreground">{"{ success: true, data }"}</span> or{" "}
            <span className="font-mono text-foreground">
              {"{ success: false, error: { code, message } }"}
            </span>
            . Creates accept an <span className="font-mono text-foreground">Idempotency-Key</span>{" "}
            header. The machine-readable spec is at{" "}
            <a
              href="/api/v1/openapi.json"
              className="text-glow-foreground underline underline-offset-4"
            >
              /api/v1/openapi.json
            </a>
            .
          </p>
          <div className="overflow-x-auto rounded-control bg-card shadow-card">
            <table className="w-full text-left text-xs">
              <tbody>
                {endpoints.map(([m, p, d]) => (
                  <tr key={m + p} className="border-b border-line last:border-b-0">
                    <td className="px-4 py-2.5 font-mono whitespace-nowrap text-glow-foreground">
                      {m}
                    </td>
                    <td className="px-4 py-2.5 font-mono whitespace-nowrap text-foreground">{p}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{d}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Code>{`# 1. Save the brand once
curl -X POST /api/v1/brands -H "Authorization: Bearer $KEY" \\
  -H "Content-Type: application/json" -d '{ "url": "acme.com" }'

# 2. Make a graphic and wait for it
curl -X POST "/api/v1/assets?wait=true" -H "Authorization: Bearer $KEY" \\
  -H "Content-Type: application/json" \\
  -d '{ "type": "graphic", "brand_id": "brand_...", "aspect_ratio": "4:5",
        "prompt": "Grand opening Saturday. Free coffee 8-10am." }'

# 3. Ad copy for Google search
curl -X POST "/api/v1/assets?wait=true" -H "Authorization: Bearer $KEY" \\
  -H "Content-Type: application/json" \\
  -d '{ "type": "copy", "platform": "google_search", "brand_id": "brand_...",
        "prompt": "Same-day crown appointments, open until 8pm" }'`}</Code>
        </Section>

        <Section id="webhooks" title="Webhooks">
          <p>
            Register an endpoint for <span className="font-mono text-foreground">asset.ready</span>{" "}
            and <span className="font-mono text-foreground">asset.failed</span>. Each delivery is
            signed: verify <span className="font-mono text-foreground">x-adwright-signature</span>{" "}
            as{" "}
            <span className="font-mono text-foreground">
              v1=HMAC_SHA256(secret, timestamp + &quot;.&quot; + body)
            </span>{" "}
            with the timestamp from{" "}
            <span className="font-mono text-foreground">x-adwright-timestamp</span>.
          </p>
        </Section>

        <Section id="credits" title="Credits">
          <p>
            A graphic or image is 15 credits, a voiceover 5, a set of ad copy 2. A revision costs
            the same as a new one. Failed jobs are refunded automatically.
          </p>
        </Section>
      </main>
    </div>
  );
}
