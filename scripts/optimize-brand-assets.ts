/**
 * Generate web-sized variants of the brand assets in /public/brand.
 *
 *   npm run brand:optimize
 *
 * The source files are print-resolution masters (1563×1563 crest, 1200×556
 * wordmark) that were being served to browsers verbatim. On a phone that cost
 * ~560KB of PNG for logos that render at 120–450px — and because the boot
 * overlay waited on `window.load`, every one of those bytes sat directly in
 * front of the page's Largest Contentful Paint.
 *
 * Masters stay in the repo untouched; this only adds derived files next to
 * them. Re-run it whenever a master changes.
 */
import sharp from "sharp";
import { statSync, writeFileSync } from "node:fs";

type Job = {
  src: string;
  out: string;
  width: number;
  /** Why this width — printed in the summary so the choice stays auditable. */
  note: string;
};

const JOBS: Job[] = [
  // The crest renders at most 320px (boot overlay) / ~300px (hero). 512 covers
  // both at 1.6×; it is only ever used as a CSS mask, so only alpha matters.
  {
    src: "public/brand/sc-white.png",
    out: "public/brand/sc-crest.webp",
    width: 512,
    note: "crest mask · displayed ≤320px",
  },
  // Footer wordmark: max-w-md = 448px, so 896 is a clean 2× for retina.
  {
    src: "public/brand/woxsen-university-white.png",
    out: "public/brand/woxsen-university-white.webp",
    width: 896,
    note: "footer wordmark · displayed ≤448px",
  },
  {
    src: "public/brand/woxsen-university-color.png",
    out: "public/brand/woxsen-university-color.webp",
    width: 896,
    note: "footer wordmark (light theme) · displayed ≤448px",
  },
];

const kb = (path: string) => Math.round(statSync(path).size / 1024);

const ICON_SOURCE = "public/brand/sc-white.png";
const ICON_BACKGROUND = "#0b0b0b";
const ICON_CREST_SCALE = 0.78;
const ICON_SIZES: { out: string; size: number }[] = [
  { out: "public/favicon-48.png", size: 48 },
  { out: "public/favicon-96.png", size: 96 },
  { out: "public/icon-180.png", size: 180 },
  { out: "public/icon-192.png", size: 192 },
  { out: "public/icon.png", size: 512 },
];
const ICO_SIZES = [16, 32, 48];

async function solidIcon(size: number): Promise<Buffer> {
  const inner = Math.round(size * ICON_CREST_SCALE);
  const crest = await sharp(ICON_SOURCE)
    .trim()
    .resize({ width: inner, height: inner, fit: "inside" })
    .toBuffer();
  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: ICON_BACKGROUND,
    },
  })
    .composite([{ input: crest, gravity: "centre" }])
    .flatten({ background: ICON_BACKGROUND })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

function ico(images: { size: number; png: Buffer }[]): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, png }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size, 0);
    entry.writeUInt8(size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map((i) => i.png)]);
}

async function buildIcons() {
  for (const { out, size } of ICON_SIZES) {
    writeFileSync(out, await solidIcon(size));
    console.log(`  ${out.padEnd(46)} ${size}×${size} solid icon`);
  }
  const images = await Promise.all(
    ICO_SIZES.map(async (size) => ({ size, png: await solidIcon(size) })),
  );
  writeFileSync("public/favicon.ico", ico(images));
  console.log(`  ${"public/favicon.ico".padEnd(46)} ${ICO_SIZES.join(", ")}`);
}

async function main() {
  let before = 0;
  let after = 0;

  await buildIcons();

  for (const job of JOBS) {
    const src = kb(job.src);
    const pipeline = sharp(job.src).resize({
      width: job.width,
      withoutEnlargement: true,
    });

    if (job.out.endsWith(".webp")) {
      await pipeline.webp({ quality: 90, effort: 6 }).toFile(job.out);
    } else {
      await pipeline.png({ compressionLevel: 9, palette: true }).toFile(job.out);
    }

    const dst = kb(job.out);
    before += src;
    after += dst;
    console.log(
      `  ${job.out.padEnd(46)} ${String(src + "KB").padStart(7)} → ${String(
        dst + "KB",
      ).padStart(6)}   ${job.note}`,
    );
  }

  console.log(
    `\n  ${before}KB → ${after}KB  (${Math.round((1 - after / before) * 100)}% smaller)`,
  );
}

main().catch((err) => {
  console.error("Brand asset optimization failed:", err);
  process.exit(1);
});
