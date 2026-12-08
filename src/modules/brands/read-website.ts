import "server-only";
import { AppError } from "@/modules/core/errors";

const MAX_TEXT = 14000;

const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");

const meta = (html: string, key: string) =>
  html.match(
    new RegExp(`<meta[^>]+(?:name|property)=["']${key}["'][^>]*content=["']([^"']*)["']`, "i"),
  )?.[1] ??
  html.match(
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${key}["']`, "i"),
  )?.[1];

const BROWSER_HEADERS = {
  "user-agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "accept-language": "en-US,en;q=0.9",
};

async function fetchPage(url: string): Promise<{ html: string; url: string }> {
  try {
    const res = await fetch(url, {
      headers: BROWSER_HEADERS,
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
    });
    if (res.ok) return { html: await res.text(), url: res.url || url };
  } catch {}
  try {
    const res = await fetch(`https://r.jina.ai/${url}`, {
      headers: { "x-return-format": "html" },
      signal: AbortSignal.timeout(30000),
    });
    if (res.ok) return { html: await res.text(), url };
  } catch {}
  throw new AppError("invalid_request", `Could not read ${url}. Save the brand by hand instead.`);
}

export async function readWebsite(url: string) {
  const page = await fetchPage(url);
  const html = page.html;
  const base = page.url;
  const abs = (u: string) => {
    try {
      return new URL(decode(u), base).toString();
    } catch {
      return null;
    }
  };

  const title = decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? "");
  const description = decode(meta(html, "description") ?? meta(html, "og:description") ?? "");

  const colorCounts = new Map<string, number>();
  for (const m of html.matchAll(/#([0-9a-fA-F]{6})\b/g)) {
    const c = `#${m[1].toUpperCase()}`;
    if (["#FFFFFF", "#000000"].includes(c)) continue;
    colorCounts.set(c, (colorCounts.get(c) ?? 0) + 1);
  }
  const theme = meta(html, "theme-color");
  if (theme?.match(/^#[0-9a-fA-F]{6}$/)) colorCounts.set(theme.toUpperCase(), 1e6);
  const colors = [...colorCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([c]) => c)
    .slice(0, 12);

  const images = [
    ...new Set(
      [
        meta(html, "og:image"),
        ...[...html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]),
      ]
        .filter((u): u is string => !!u && !u.startsWith("data:"))
        .map(abs)
        .filter((u): u is string => !!u),
    ),
  ];

  const iconHref =
    html.match(
      /<link[^>]+rel=["'][^"']*apple-touch-icon[^"']*["'][^>]*href=["']([^"']+)["']/i,
    )?.[1] ??
    html.match(
      /<img[^>]+(?:class|id|alt|src)=["'][^"']*logo[^"']*["'][^>]*src=["']([^"']+)["']/i,
    )?.[1] ??
    html.match(/<img[^>]+src=["']([^"']*logo[^"']*)["']/i)?.[1];
  const logo = iconHref ? abs(iconHref) : null;

  const text = decode(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_TEXT);

  return { url: base, title, description, colors, images, logo, text };
}
