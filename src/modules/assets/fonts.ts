import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

type Weight = 400 | 500 | 600 | 700 | 800 | 900;
type FontSpec = { family: string; slug: string; weights: Weight[] };

export const FONT_FAMILIES: FontSpec[] = [
  { family: "Inter", slug: "inter", weights: [400, 500, 700, 900] },
  { family: "Playfair Display", slug: "playfair-display", weights: [400, 700, 900] },
  { family: "Space Grotesk", slug: "space-grotesk", weights: [400, 700] },
  { family: "Bebas Neue", slug: "bebas-neue", weights: [400] },
  { family: "DM Serif Display", slug: "dm-serif-display", weights: [400] },
];

const cacheDir = path.join(tmpdir(), "adwright-fonts");
let loaded: Promise<{ name: string; data: Buffer; weight: Weight; style: "normal" }[]> | null =
  null;

async function loadOne(slug: string, weight: Weight) {
  const file = path.join(cacheDir, `${slug}-${weight}.woff`);
  try {
    return await readFile(file);
  } catch {
    const url = `https://cdn.jsdelivr.net/fontsource/fonts/${slug}@latest/latin-${weight}-normal.woff`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Font download failed: ${url} (${res.status})`);
    const data = Buffer.from(await res.arrayBuffer());
    await mkdir(cacheDir, { recursive: true });
    await writeFile(file, data);
    return data;
  }
}

export function loadFonts() {
  loaded ??= Promise.all(
    FONT_FAMILIES.flatMap((f) =>
      f.weights.map(async (weight) => ({
        name: f.family,
        data: await loadOne(f.slug, weight),
        weight,
        style: "normal" as const,
      })),
    ),
  ).catch((error) => {
    loaded = null;
    throw error;
  });
  return loaded;
}
