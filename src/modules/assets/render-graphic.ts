import "server-only";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";
import { html as toReactTree } from "satori-html";
import { loadFonts } from "./fonts";

const borderBox = (markup: string) =>
  markup.replace(/style=(["'])/g, (_, quote: string) => `style=${quote}box-sizing:border-box;`);

async function toSvg(
  markup: string,
  width: number,
  height: number,
  canvasW: number,
  canvasH: number,
) {
  const fonts = await loadFonts();
  const tree = toReactTree(
    `<div style="display:flex;width:${canvasW}px;height:${canvasH}px;"><div style="display:flex;width:${width}px;height:${height}px;flex-shrink:0;">${borderBox(markup)}</div></div>`,
  );
  return satori(tree as Parameters<typeof satori>[0], { width: canvasW, height: canvasH, fonts });
}

export async function renderGraphic(
  markup: string,
  width: number,
  height: number,
  transparent: boolean,
) {
  const svg = await toSvg(markup, width, height, width, height);
  const png = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    background: transparent ? undefined : "#ffffff",
  })
    .render()
    .asPng();
  return new Uint8Array(png);
}

export async function measureOverflow(markup: string, width: number, height: number) {
  const scale = 0.25;
  const svg = await toSvg(markup, width, height, width * 1.5, height * 1.5);
  const image = new Resvg(svg, {
    fitTo: { mode: "width", value: Math.round(width * 1.5 * scale) },
  }).render();
  const { pixels, width: w, height: h } = image;
  const limitX = Math.round(width * scale);
  const limitY = Math.round(height * scale);
  let bottom = 0;
  let right = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (x < limitX && y < limitY) continue;
      if (pixels[(y * w + x) * 4 + 3] > 16) {
        if (y >= limitY) bottom = Math.max(bottom, y - limitY + 1);
        if (x >= limitX) right = Math.max(right, x - limitX + 1);
      }
    }
  return { bottom: Math.round(bottom / scale), right: Math.round(right / scale) };
}
