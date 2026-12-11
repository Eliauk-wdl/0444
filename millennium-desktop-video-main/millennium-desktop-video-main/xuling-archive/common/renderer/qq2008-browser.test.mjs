import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, "../..");
const captureScript = path.join(here, "capture-qq-evidence.mjs");

test("Playwright captures a real 4:3 desktop PNG with source-linked evidence sidecar", async (t) => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "xuling-qq-capture-"));
  t.after(() => fs.rm(temp, { recursive: true, force: true }));
  const episodePath = path.join(temp, "fixture-episode.json");
  const screenshotPath = path.join(temp, "fixture.png");
  const episode = {
    id: "EP-TEST",
    devices: ["LD-HOME-PC-01"],
    primary_device_id: "LD-HOME-PC-01",
    initial_state: {
      "LD-HOME-PC-01": {
        taskbar: { clock: "19:46:38", activeWindow: null },
        desktop: { wallpaper: "default", icons: [{ id: "my-computer", label: "我的电脑", x: 20, y: 20 }] }
      }
    },
    events: [
      {
        id: "EV-OPEN", at: 1, order: 0, device_id: "LD-HOME-PC-01",
        type: "qq.conversation.open", payload: { conversation_id: "C-TEST", kind: "direct" }
      },
      {
        id: "EV-RECEIVE", at: 2, order: 0, device_id: "LD-HOME-PC-01",
        type: "qq.message.receive",
        world_time: { received_time: "2008-11-01T19:46:38+08:00", displayed_time: "2008-11-01 19:46:38" },
        payload: { message: {
          id: "MSG-TEST-001", conversation_id: "C-TEST",
          sender_account_id: "qq-wang-lei", recipient_account_id: "qq-li-dong",
          text: "后来拆了"
        } }
      }
    ]
  };
  await fs.writeFile(episodePath, JSON.stringify(episode), "utf8");
  const run = spawnSync(process.execPath, [
    captureScript, episodePath, "LD-HOME-PC-01", "2.5", "C-TEST", screenshotPath
  ], { cwd: projectRoot, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr || run.stdout);
  const png = await fs.readFile(screenshotPath);
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(png.readUInt32BE(16), 1440, "actual PNG width must be 1440 pixels");
  assert.equal(png.readUInt32BE(20), 1080, "actual PNG height must be 1080 pixels");
  const evidencePath = screenshotPath.replace(/\.png$/i, ".evidence.json");
  const evidence = JSON.parse(await fs.readFile(evidencePath, "utf8"));
  assert.equal(evidence.episode_id, "EP-TEST");
  assert.deepEqual(evidence.source_message_ids, ["MSG-TEST-001"]);
  assert.deepEqual(evidence.source_event_ids, ["EV-RECEIVE"]);
  assert.equal(evidence.capture.width, 1440);
  assert.equal(evidence.capture.height, 1080);
  assert.equal(evidence.capture.sha256.length, 64);
});
