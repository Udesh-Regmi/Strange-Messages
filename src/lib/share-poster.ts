import QRCode from "qrcode";

import { celebrationTints, type CelebrationPreset } from "@/config/celebrations";
import { copy } from "@/config/copy";

/**
 * Canvas poster engine — the one place shareable PNGs are drawn.
 * (Replaces the old one-off download in DownloadWishImageButton, which used
 * Georgia/Arial, hardcoded hex, silently truncated text, and emitted a
 * dead-end image with no link back.)
 *
 * Client-only: uses document/canvas. Output is always 1080×1350.
 */

export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1350;

const PAPER = "#F7F5F0";
const INK = "#14181F";
const MUTED = "#5B6472";
const LINE = "#E3E0D8";
const ACCENT = "#2F4B7C";

/** Resolve a CSS-token color (e.g. `hsl(var(--primary))`) to a canvas color. */
export function resolveCssColor(value: string): string {
  if (!value.startsWith("hsl(var(") || typeof document === "undefined") {
    return value.startsWith("hsl(var(") ? ACCENT : value;
  }
  const probe = document.createElement("span");
  probe.style.color = value;
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  document.body.appendChild(probe);
  const resolved = getComputedStyle(probe).color;
  probe.remove();
  return resolved || ACCENT;
}

function presetAccent(preset?: CelebrationPreset | null): string {
  const key = preset?.palette[0];
  return key ? resolveCssColor(celebrationTints[key]) : ACCENT;
}

/** Wait for the real display fonts so canvas text matches the site type.
 *  Never throws — poster falls back to serif/sans stacks if fonts fail. */
export async function ensurePosterFonts(): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load('600 84px Fraunces, Georgia, serif'),
      document.fonts.load('400 40px Fraunces, Georgia, serif'),
      document.fonts.load('400 36px Inter, Arial, sans-serif'),
      document.fonts.load('600 30px Inter, Arial, sans-serif'),
    ]);
    await document.fonts.ready;
  } catch {
    // fall back silently — a poster with Georgia beats no poster
  }
}

export function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image failed"));
    img.src = src;
  });
}

async function qrImage(url: string, size: number): Promise<HTMLImageElement | null> {
  try {
    const dataUrl = await QRCode.toDataURL(url, {
      width: size,
      margin: 1,
      color: { dark: INK, light: "#FFFFFF" },
    });
    return await loadImage(dataUrl);
  } catch {
    return null;
  }
}

function frame(ctx: CanvasRenderingContext2D, accent: string) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  roundRectPath(ctx, 56, 56, POSTER_WIDTH - 112, POSTER_HEIGHT - 112, 28);
  ctx.fill();
  ctx.stroke();
  // Accent rule at the top of the card.
  ctx.fillStyle = accent;
  roundRectPath(ctx, 56, 56, POSTER_WIDTH - 112, 10, 5);
  ctx.fill();
}

function centeredLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  startY: number,
  lineHeight: number,
): number {
  let y = startY;
  for (const line of lines) {
    ctx.fillText(line, POSTER_WIDTH / 2, y);
    y += lineHeight;
  }
  return y;
}

function fitUrl(ctx: CanvasRenderingContext2D, url: string, maxWidth: number): string {
  if (ctx.measureText(url).width <= maxWidth) return url;
  const stripped = url.replace(/^https?:\/\//, "");
  if (ctx.measureText(stripped).width <= maxWidth) return stripped;
  let lo = stripped;
  while (lo.length > 8 && ctx.measureText(`${lo}…`).width > maxWidth) {
    lo = lo.slice(0, -1);
  }
  return `${lo}…`;
}

export type SharePosterOptions = {
  url: string;
  headline: string;
  subline?: string;
  eyebrow?: string;
  accentPreset?: CelebrationPreset | null;
  filename?: string;
};

/** Generic share poster: headline + QR + URL. For anon links, vibe cards, profiles. */
export async function drawSharePoster(opts: SharePosterOptions): Promise<HTMLCanvasElement> {
  await ensurePosterFonts();
  const accent = presetAccent(opts.accentPreset);
  const canvas = document.createElement("canvas");
  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  frame(ctx, accent);
  ctx.textAlign = "center";

  let y = 210;
  ctx.fillStyle = accent;
  ctx.font = '600 30px Inter, Arial, sans-serif';
  ctx.fillText((opts.eyebrow ?? copy.brand.name).toUpperCase(), POSTER_WIDTH / 2, y);
  y += 30;

  ctx.fillStyle = INK;
  ctx.font = '600 76px Fraunces, Georgia, serif';
  const headlineLines = wrapText(ctx, opts.headline, POSTER_WIDTH - 280).slice(0, 3);
  y = centeredLines(ctx, headlineLines, y + 90, 92);

  if (opts.subline) {
    ctx.fillStyle = MUTED;
    ctx.font = '400 36px Inter, Arial, sans-serif';
    const subLines = wrapText(ctx, opts.subline, POSTER_WIDTH - 300).slice(0, 3);
    y = centeredLines(ctx, subLines, y + 28, 50);
  }

  // QR plate
  const qrSize = 470;
  const qrX = (POSTER_WIDTH - qrSize) / 2;
  const qrY = Math.min(y + 30, POSTER_HEIGHT - 560);
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  roundRectPath(ctx, qrX - 36, qrY - 36, qrSize + 72, qrSize + 72, 24);
  ctx.fill();
  ctx.stroke();
  const qr = await qrImage(opts.url, qrSize * 2);
  if (qr) ctx.drawImage(qr, qrX, qrY, qrSize, qrSize);

  ctx.fillStyle = MUTED;
  ctx.font = '600 32px Inter, Arial, sans-serif';
  ctx.fillText(fitUrl(ctx, opts.url, POSTER_WIDTH - 260), POSTER_WIDTH / 2, qrY + qrSize + 110);

  ctx.fillStyle = INK;
  ctx.font = '600 30px Inter, Arial, sans-serif';
  ctx.fillText(copy.brand.name, POSTER_WIDTH / 2, POSTER_HEIGHT - 110);

  return canvas;
}

export type WishPosterData = {
  description: string;
  occassionLabel?: string | null;
  imageUrls?: string[] | null;
  celebrationPresetId?: string | null;
};

export type WishPosterOptions = {
  wish: WishPosterData;
  /** Absolute URL the QR points at. Omit → no QR footer (never invent one). */
  url?: string;
  accentPreset?: CelebrationPreset | null;
};

/** Wish poster: photo (when allowed) + message + optional QR footer.
 *  Font size steps down until the text fits instead of silently truncating. */
export async function drawWishPoster(opts: WishPosterOptions): Promise<HTMLCanvasElement> {
  await ensurePosterFonts();
  const accent = presetAccent(opts.accentPreset);
  const canvas = document.createElement("canvas");
  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  frame(ctx, accent);
  ctx.textAlign = "center";

  let y = 190;
  ctx.fillStyle = accent;
  ctx.font = '600 34px Fraunces, Georgia, serif';
  ctx.fillText(opts.wish.occassionLabel ?? "A wish", POSTER_WIDTH / 2, y);
  y += 70;

  const footerTop = POSTER_HEIGHT - 230;
  const photo = opts.wish.imageUrls?.[0];
  if (photo) {
    const img = await loadImage(photo).catch(() => null);
    if (img) {
      const maxW = POSTER_WIDTH - 280;
      const maxH = 520;
      const scale = Math.min(maxW / img.width, maxH / img.height, 1);
      const w = img.width * scale;
      const h = img.height * scale;
      roundRectPath(ctx, (POSTER_WIDTH - w) / 2, y, w, h, 16);
      ctx.save();
      ctx.clip();
      ctx.drawImage(img, (POSTER_WIDTH - w) / 2, y, w, h);
      ctx.restore();
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 2;
      roundRectPath(ctx, (POSTER_WIDTH - w) / 2, y, w, h, 16);
      ctx.stroke();
      y += h + 60;
    }
  }

  // Shrink-to-fit: 40px → 34px → 28px until the message fits above the footer.
  const maxWidth = POSTER_WIDTH - 280;
  let fontSize = 40;
  let lines: string[] = [];
  let lineHeight = 58;
  for (;;) {
    ctx.fillStyle = INK;
    ctx.font = `400 ${fontSize}px Fraunces, Georgia, serif`;
    lines = wrapText(ctx, opts.wish.description, maxWidth);
    lineHeight = Math.round(fontSize * 1.45);
    const fits = y + lines.length * lineHeight <= footerTop - 20;
    if (fits || fontSize <= 28) break;
    fontSize -= 6;
  }
  ctx.fillStyle = INK;
  ctx.font = `400 ${fontSize}px Fraunces, Georgia, serif`;
  const textLines = lines.slice(0, Math.floor((footerTop - 20 - y) / lineHeight));
  y = centeredLines(ctx, textLines, y, lineHeight);
  if (lines.length > textLines.length) {
    ctx.fillStyle = MUTED;
    ctx.fillText("…continued on Strange Messages", POSTER_WIDTH / 2, y + 6);
  }

  // Footer: QR + URL when a URL was supplied, otherwise just the brand.
  if (opts.url) {
    const qr = await qrImage(opts.url, 360);
    if (qr) {
      const size = 170;
      const x = POSTER_WIDTH / 2 - 90 - size / 2;
      const fy = POSTER_HEIGHT - 205;
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 2;
      roundRectPath(ctx, x - 12, fy - 12, size + 24, size + 24, 16);
      ctx.fill();
      ctx.stroke();
      ctx.drawImage(qr, x, fy, size, size);
      ctx.textAlign = "left";
      ctx.fillStyle = MUTED;
      ctx.font = '600 30px Inter, Arial, sans-serif';
      ctx.fillText("Scan to open", POSTER_WIDTH / 2 + 40, fy + 70, POSTER_WIDTH / 2 - 160);
      ctx.font = '400 28px Inter, Arial, sans-serif';
      ctx.fillText(fitUrl(ctx, opts.url, POSTER_WIDTH / 2 - 160), POSTER_WIDTH / 2 + 40, fy + 118, POSTER_WIDTH / 2 - 160);
      ctx.textAlign = "center";
    }
  } else {
    ctx.fillStyle = MUTED;
    ctx.font = '400 28px Inter, Arial, sans-serif';
    ctx.fillText(copy.brand.name, POSTER_WIDTH / 2, POSTER_HEIGHT - 120);
  }

  return canvas;
}

export async function downloadCanvasPng(canvas: HTMLCanvasElement, filename: string): Promise<void> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Could not create image");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
