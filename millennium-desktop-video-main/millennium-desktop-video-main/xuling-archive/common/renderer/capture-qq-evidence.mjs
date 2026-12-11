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
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1080 },
    deviceScaleFactor: 1
  });
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
    html,body{margin:0;width:1440px;height:1080px;overflow:hidden}
    body{font-family:Tahoma,"宋体",SimSun,sans-serif}
    .desktop{position:relative;width:1440px;height:1080px;background:linear-gradient(135deg,#3a82ad,#17618c 55%,#164d77)}
    .window-position{position:absolute;left:72px;top:54px}
    .taskbar{position:absolute;left:0;right:0;bottom:0;height:38px;background:linear-gradient(#3d86c4,#174b86);border-top:1px solid #9ac6e5}
    .start{position:absolute;left:8px;top:5px;padding:5px 20px;border-radius:10px;color:#fff;background:linear-gradient(#7dbb65,#2e7d36);font-weight:bold}
    .clock{position:absolute;right:16px;top:10px;color:#fff;font-size:12px}
    ${css}
  </style></head><body><main class="desktop"><div class="window-position">${frame.html}</div><div class="taskbar"><span class="start">开始</span><span class="clock">19:46</span></div></main></body></html>`;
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
