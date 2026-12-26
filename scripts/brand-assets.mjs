// Draws every logo file from the mark's two shapes: the site's icons, and the masters for the studio's brand kit.
//
//   node scripts/brand-assets.mjs                  the site's own files (icons, the article sidebar's picture, public/brand)
//   node scripts/brand-assets.mjs --kit <folder>   also the masters: SVG and PNG, into that folder
//
// The shapes are the ones in src/components/layout/brand-mark.tsx; this script stops if the two differ.
// scripts/brand/wordmark.json is «حلول أونلاين» as outlines (Alexandria ExtraBold, the header's face), so the
// lockups need no font installed.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const SEVEN = "M18 17.5H84.01L52.96 54.2 43.04 45.8 55.99 30.5H18Z";
const BOWL = "M43.04 45.8A26.5 26.5 0 1 0 89.37 67.52L76.56 65.26A13.5 13.5 0 1 1 52.96 54.2Z";
const BOX = { x: 17.7, y: 17.5, size: 72 }; // the mark with no space around it
const INK = "#F2F4EC", LIME = "#C8F031", CHARCOAL = "#14161A", MAUVE = "#7453DB";

const component = readFileSync("src/components/layout/brand-mark.tsx", "utf8");
if (!component.includes(SEVEN) || !component.includes(BOWL)) throw new Error("brand-mark.tsx has other shapes than this script: bring them together first.");
const word = JSON.parse(readFileSync("scripts/brand/wordmark.json", "utf8"));

const mark = (ink) => `<path d="${SEVEN}" fill="${ink}"/><path d="${BOWL}" fill="${LIME}"/>`;
const svg = (viewBox, body, size) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${size ? ` width="${size}" height="${size}"` : ""}>${body}</svg>\n`;

/** The mark alone, no background: for dark surfaces. */
const markSvg = svg(`${BOX.x} ${BOX.y} ${BOX.size} ${BOX.size}`, mark(INK));
/** The mark on a square: `fill` is the mark's share of the square's width, `radius` the corner as a share of it. */
function tile(background, fill, radius, size) {
  const s = (100 * fill) / BOX.size, at = 50 - (BOX.x + BOX.size / 2) * s, top = 50 - (BOX.y + BOX.size / 2) * s;
  return svg("0 0 100 100", `<rect width="100" height="100" rx="${radius * 100}" fill="${background}"/><g transform="translate(${at.toFixed(3)} ${top.toFixed(3)}) scale(${s.toFixed(4)})">${mark(INK)}</g>`, size);
}
/** The mark beside the name. The name reads from the right, so the mark sits on the right. */
function lockup(textColour, tiled) {
  const b = word.box, markSize = 124, gap = 44, middle = -40; // the letters' body sits around y = -40
  const mx = b.x2 + gap, my = middle - markSize / 2, pad = 30;
  const s = markSize / BOX.size;
  const theMark = tiled
    ? `<g transform="translate(${mx} ${my}) scale(${markSize / 100})"><rect width="100" height="100" rx="22" fill="${CHARCOAL}"/><g transform="translate(${(50 - (BOX.x + BOX.size / 2) * 0.86).toFixed(3)} ${(50 - (BOX.y + BOX.size / 2) * 0.86).toFixed(3)}) scale(0.86)">${mark(INK)}</g></g>`
    : `<g transform="translate(${mx} ${my}) scale(${s.toFixed(4)}) translate(${-BOX.x} ${-BOX.y})">${mark(textColour)}</g>`;
  const x1 = b.x1 - pad, y1 = Math.min(b.y1, my) - pad, x2 = mx + markSize + pad, y2 = Math.max(b.y2, my + markSize) + pad;
  return svg(`${x1} ${y1.toFixed(1)} ${(x2 - x1).toFixed(1)} ${(y2 - y1).toFixed(1)}`, `<path d="${word.d}" fill="${textColour}"/>${theMark}`);
}

const png = (source, size) => sharp(Buffer.from(source), { density: 600 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();
/** A .ico file holding PNG pictures, which every browser reads. */
function ico(pictures) {
  const head = Buffer.alloc(6 + 16 * pictures.length);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(pictures.length, 4);
  let offset = head.length;
  pictures.forEach(({ size, data }, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size >= 256 ? 0 : size, at); head.writeUInt8(size >= 256 ? 0 : size, at + 1);
    head.writeUInt16LE(1, at + 4); head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(data.length, at + 8); head.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...pictures.map((p) => p.data)]);
}

const rounded = tile(CHARCOAL, 0.62, 0.22);   // a browser tab, an app icon
const square = tile(CHARCOAL, 0.56, 0);       // iOS and profile pictures round the corners themselves
const squareMauve = tile(MAUVE, 0.56, 0);

// the site's own files
writeFileSync("src/app/icon.png", await png(rounded, 192));
writeFileSync("src/app/apple-icon.png", await png(square, 180));
writeFileSync("src/app/favicon.ico", ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(tile(CHARCOAL, size === 16 ? 0.74 : 0.66, 0.2), size) })))));
writeFileSync("public/7lol-monogram.png", await png(rounded, 1024));
await sharp(await png(rounded, 256)).resize(128, 128).webp({ quality: 90 }).toFile("public/7lol-monogram.webp");
mkdirSync("public/brand", { recursive: true });
writeFileSync("public/brand/mark.svg", markSvg);
writeFileSync("public/brand/lockup.svg", lockup(INK, false));
console.log("site: icon.png, apple-icon.png, favicon.ico, 7lol-monogram.png/.webp, public/brand/mark.svg, lockup.svg");

// the masters
const kitAt = process.argv.indexOf("--kit");
if (kitAt > -1) {
  const kit = process.argv[kitAt + 1];
  mkdirSync(kit, { recursive: true });
  const out = (name, data) => writeFileSync(join(kit, name), data);
  out("7lol-mark.svg", markSvg);
  out("7lol-mark-tile.svg", rounded);
  out("7lol-mark-tile-mauve.svg", tile(MAUVE, 0.62, 0.22));
  out("7lol-lockup-on-dark.svg", lockup(INK, false));
  out("7lol-lockup-on-light.svg", lockup(CHARCOAL, true));
  out("7lol-mark-transparent-2048.png", await sharp(Buffer.from(markSvg), { density: 1200 }).resize(2048, 2048).png().toBuffer());
  out("7lol-profile-charcoal-1024.png", await png(square, 1024));
  out("7lol-profile-mauve-1024.png", await png(squareMauve, 1024));
  for (const [name, source] of [["7lol-lockup-on-dark-2400.png", lockup(INK, false)], ["7lol-lockup-on-light-2400.png", lockup(CHARCOAL, true)]])
    out(name, await sharp(Buffer.from(source), { density: 600 }).resize({ width: 2400 }).png().toBuffer());
  console.log("kit:", kit);
}
