import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderQQScreenAt } from "./qq2008-screen.js";
import { createScreenshotEvidence } from "./evidence-manifest.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, "../..");
const [episodePath, deviceId, secondsText, conversationId, outputPath] = process.argv.slice(2);
if (!episodePath || !deviceId || !secondsText || !conversationId || !outputPath) {
  console.error("Usage: node capture-qq-evidence.mjs <episode.json> <device-id> <video-seconds> <conversation-id> <output.png>");
  process.exit(2);
}

const seconds = Number(secondsText);
if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError("video-seconds must be non-negative");
const episode = JSON.parse(await fs.readFile(path.resolve(episodePath), "utf8"));
const accountsDoc = JSON.parse(await fs.readFile(path.join(projectRoot, "common/registry/accounts.json"), "utf8"));
const accounts = Object.fromEntries((accountsDoc.accounts || []).map((item) => [
  item.id, { nickname: item.display_name || item.id }
]));
const frame = renderQQScreenAt(episode, deviceId, seconds, { conversationId, accounts });
if (frame.source_message_ids.length === 0 || frame.source_event_ids.some((id) => !id)) {
  throw new Error("Refusing to capture evidence without traceable source messages and events");
}

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  throw new Error("Playwright is not installed. Install it in the xuling-archive project before capture.");
}
const css = await fs.readFile(path.join(here, "qq2008.css"), "utf8");
await fs.mkdir(path.dirname(path.resolve(outputPath)), { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1080 },
    deviceScaleFactor: 1
  });
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
    html,body{margin:0;width:1440px;height:1080px;overflow:hidden;background:#000}
    body{font-family:Tahoma,"宋体",SimSun,sans-serif}
    .qq-desktop{transform:scale(1.40625);transform-origin:top left}
    .desktop-window .qq-window{width:100%;height:100%}
    ${css}
  </style></head><body>${frame.html}</body></html>`;
  await page.setContent(html, { waitUntil: "load" });
  await page.screenshot({ path: path.resolve(outputPath), type: "png" });
  const pngBuffer = await fs.readFile(path.resolve(outputPath));
  const evidence = createScreenshotEvidence({
    pngBuffer,
    episodeId: episode.id,
    deviceId,
    videoTimeSeconds: seconds,
    conversationId,
    sourceMessageIds: frame.source_message_ids,
    sourceEventIds: frame.source_event_ids
  });
  evidence.capture.width = 1440;
  evidence.capture.height = 1080;
  const sidecar = path.resolve(outputPath).replace(/\.png$/i, ".evidence.json");
  await fs.writeFile(sidecar, JSON.stringify(evidence, null, 2) + "\n", "utf8");
  console.log(JSON.stringify({ screenshot: path.resolve(outputPath), evidence: sidecar, sha256: evidence.capture.sha256 }, null, 2));
} finally {
  await browser.close();
}
