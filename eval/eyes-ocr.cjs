#!/usr/bin/env node
// eval/eyes-ocr.cjs <dir of PDFs> <out.json> [--dpi 80,65] [--pages 6]
// SEVERAL EYES ON ONE PAGE (the owner, 2026-11-28: unreliable OCR must be readable without losing the first reading). Alhazen's rule is that a reading is a hypothesis and that eyes are reconciled into agreement
// and NAMED dissent, never averaged. This script makes the eyes for a page of text: the same low-resolution grey render, seen four ways, each handed to the same outside OCR engine (tesseract; Alhazen has none):
//   raw       the render as it is
//   otsu      Alhazen.binarizeData (grayscale + Otsu), the optics this repo already measured on a faded form
//   up3       the render enlarged 3x (bilinear): the README's measured upscale ("John Davi" -> "John David")
//   up3otsu   enlarged, then binarized
// It writes each eye's text beside the page's own text layer (the answer key, where the PDF is born digital). It does NOT reconcile the texts: reading text is khora's (CLAUDE.md, "Doesn't include"), so the
// token-level agreement and dissent are computed there (khora eval/ocr-reread), from this file. Pixels and their variants are this repo's; nothing of khora is imported.
// tesseract runs with OMP_THREAD_LIMIT=1: its own threads stall on a shared machine.
// Output is third parties' text and is not committed. Needs pdftoppm, pdftotext, pdfinfo and tesseract on PATH; a missing one is an error naming it, never a silent skip.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), { execFileSync } = require("node:child_process"), A = require("../alhazen.js");
const [dir, out] = process.argv.slice(2), arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; }, DPIS = arg("dpi", "80,65").split(",").map(Number), PAGES = Number(arg("pages", 6));
const run = (cmd, args, enc = "utf8") => { try { const b = execFileSync(cmd, args, { maxBuffer: 256e6, stdio: ["ignore", "pipe", "ignore"], env: { ...process.env, OMP_THREAD_LIMIT: "1" } }); return enc ? b.toString(enc) : b; } catch (e) { if (e.code === "ENOENT") throw new Error(`${cmd} is not on PATH`); throw e; } };
function readPgm(buf) {   // binary P5, maxval 255: a file format
  let p = 0; const word = () => { while (buf[p] === 10 || buf[p] === 32 || buf[p] === 13 || buf[p] === 9) p++; if (buf[p] === 35) { while (buf[p] !== 10) p++; return word(); } let s = ""; while (buf[p] > 32) s += String.fromCharCode(buf[p++]); return s; };
  if (word() !== "P5") throw new Error("not a binary PGM"); const w = Number(word()), h = Number(word()); word(); p++; return { w, h, g: buf.subarray(p, p + w * h) };
}
const writePgm = (f, { w, h, g }) => fs.writeFileSync(f, Buffer.concat([Buffer.from(`P5\n${w} ${h}\n255\n`), Buffer.from(g)]));
function otsu({ w, h, g }) { const d = new Uint8ClampedArray(w * h * 4); for (let j = 0; j < w * h; j++) { d[j * 4] = d[j * 4 + 1] = d[j * 4 + 2] = g[j]; d[j * 4 + 3] = 255; } A.binarizeData(d, w, h); const o = new Uint8Array(w * h); for (let j = 0; j < w * h; j++) o[j] = d[j * 4]; return { w, h, g: o }; }
function up({ w, h, g }, k) { const W = w * k, H = h * k, o = new Uint8Array(W * H); for (let y = 0; y < H; y++) { const fy = Math.min(h - 1, (y + 0.5) / k - 0.5), y0 = Math.max(0, Math.floor(fy)), y1 = Math.min(h - 1, y0 + 1), ty = Math.max(0, fy - y0);
    for (let x = 0; x < W; x++) { const fx = Math.min(w - 1, (x + 0.5) / k - 0.5), x0 = Math.max(0, Math.floor(fx)), x1 = Math.min(w - 1, x0 + 1), tx = Math.max(0, fx - x0); o[y * W + x] = (g[y0 * w + x0] * (1 - tx) + g[y0 * w + x1] * tx) * (1 - ty) + (g[y1 * w + x0] * (1 - tx) + g[y1 * w + x1] * tx) * ty; } } return { w: W, h: H, g: o }; }
const EYES = { raw: (im) => im, otsu, up3: (im) => up(im, 3), up3otsu: (im) => otsu(up(im, 3)) }, rows = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".pdf")).sort()) {
  const pdf = path.join(dir, f), n = Number((run("pdfinfo", [pdf]).split("\n").find((l) => l.startsWith("Pages")) || ":0").split(":")[1]), take = Math.min(PAGES, n);
  for (const p of Array.from({ length: take }, (_, i) => 1 + Math.floor((i * n) / take))) { const gold = run("pdftotext", ["-f", String(p), "-l", String(p), pdf, "-"]);
    for (const dpi of DPIS) { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "eyes-")), im = readPgm(run("pdftoppm", ["-r", String(dpi), "-gray", "-f", String(p), "-l", String(p), pdf], null)), eyes = {};
      for (const [name, see] of Object.entries(EYES)) { const pg = path.join(tmp, `${name}.pgm`); writePgm(pg, see(im)); eyes[name] = run("tesseract", [pg, "stdout", "-l", "eng"]); }
      rows.push({ doc: f, page: p, dpi, gold, eyes }); fs.rmSync(tmp, { recursive: true }); } }
  console.log(f, take, "pages");
}
fs.writeFileSync(out, JSON.stringify(rows)); console.log(rows.length, "pages x", Object.keys(EYES).length, "eyes ->", out);
