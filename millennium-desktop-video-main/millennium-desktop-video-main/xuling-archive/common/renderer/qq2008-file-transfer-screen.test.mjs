import test from "node:test";
import assert from "node:assert/strict";
import { renderQQScreenAt } from "./qq2008-screen.js";

const episode = {
  devices: ["sender-pc"],
  initial_state: { "sender-pc": {} },
  events: [
    {
      id: "OFFER-1", at: 1, order: 0, device_id: "sender-pc",
      type: "qq.file.offer",
      world_time: { sent_time: "2008-11-01T19:50:00+08:00" },
      payload: {
        transfer_id: "T-1", conversation_id: "C-1",
        sender_account_id: "qq-a", recipient_account_id: "qq-b",
        file: { id: "F-1", filename: "旧账.xls", size_bytes: 1000 }
      }
    },
    {
      id: "ACCEPT-1", at: 2, order: 0, device_id: "sender-pc",
      type: "qq.file.accept", payload: { transfer_id: "T-1" }
    },
    {
      id: "PROGRESS-1", at: 3, order: 0, device_id: "sender-pc",
      type: "qq.file.progress", payload: { transfer_id: "T-1", transferred_bytes: 500 }
    }
  ]
};

test("desktop screen reconstructs file transfer window and traces its event history", () => {
  const before = renderQQScreenAt(episode, "sender-pc", 1.5);
  const during = renderQQScreenAt(episode, "sender-pc", 3.5);
  assert.match(before.html, /data-window="file-transfer"/);
  assert.match(during.html, /旧账\.xls/);
  assert.match(during.html, /正在传送/);
  assert.match(during.html, /50%/);
  assert.deepEqual(during.visible_window_ids, ["qq-file-transfer:T-1"]);
  assert.deepEqual(during.source_event_ids, ["OFFER-1", "ACCEPT-1", "PROGRESS-1"]);
});
