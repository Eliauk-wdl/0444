import test from "node:test";
import assert from "node:assert/strict";
import { renderQQScreenAt } from "./qq2008-screen.js";

const episode = {
  devices: ["LD-HOME-PC-01"],
  primary_device_id: "LD-HOME-PC-01",
  initial_state: { "LD-HOME-PC-01": {} },
  events: [
    {
      id: "EV-CHAT-OPEN", at: 1, order: 0, device_id: "LD-HOME-PC-01",
      type: "qq.conversation.open", payload: { conversation_id: "C-EP01", kind: "direct" }
    },
    {
      id: "EV-MSG-RECEIVE", at: 2, order: 0, device_id: "LD-HOME-PC-01",
      type: "qq.message.receive",
      world_time: { received_time: "2008-11-01T19:46:38+08:00", displayed_time: "2008-11-01 19:46:38" },
      payload: { message: {
        id: "MSG-EP01-001", conversation_id: "C-EP01",
        sender_account_id: "qq-wang-lei", recipient_account_id: "qq-li-dong",
        text: "后来拆了"
      } }
    },
    {
      id: "EV-HISTORY-OPEN", at: 3, order: 0, device_id: "LD-HOME-PC-01",
      type: "qq.message.history.open", payload: { conversation_id: "C-EP01" }
    }
  ]
};

test("screen renderer reconstructs the QQ window from device-local episode events", () => {
  const frame = renderQQScreenAt(episode, "LD-HOME-PC-01", 2.5, {
    accounts: { "qq-wang-lei": { nickname: "磊子" } }
  });
  assert.equal(frame.conversation_id, "C-EP01");
  assert.deepEqual(frame.source_message_ids, ["MSG-EP01-001"]);
  assert.deepEqual(frame.source_event_ids, ["EV-MSG-RECEIVE"]);
  assert.match(frame.html, /后来拆了/);
  assert.match(frame.html, /19:46:38/);
  assert.match(frame.html, /class="qq-desktop"/);
  assert.match(frame.html, /class="xp-taskbar"/);
  assert.deepEqual(frame.visible_window_ids, ["qq-chat:C-EP01"]);
  assert.equal(frame.system_clock, "00:00");
});

test("history window appears only after its history-open event", () => {
  const before = renderQQScreenAt(episode, "LD-HOME-PC-01", 2.5);
  const after = renderQQScreenAt(episode, "LD-HOME-PC-01", 3.5);
  assert.doesNotMatch(before.html, /data-window="history"/);
  assert.match(after.html, /data-window="history"/);
});

test("unknown device or absent conversation cannot create a fabricated QQ window", () => {
  assert.throws(() => renderQQScreenAt(episode, "UNKNOWN-PC", 2), /unknown device id/);
  assert.throws(() => renderQQScreenAt({ devices: ["PC"], initial_state: { PC: {} }, events: [] }, "PC", 1), /no active QQ conversation/);
});

test("QQ history window participates in desktop z-order and is independently closable", async () => {
  const { deviceStateAt } = await import("../engine/season-runtime.js");
  const { applySeasonEvent, createSeasonInitialState } = await import("../engine/season-runtime.js");
  let state = createSeasonInitialState(episode);
  for (const event of episode.events.slice(0, 3)) {
    state = applySeasonEvent(state, event);
  }
  const historyWindow = state.devices["LD-HOME-PC-01"].windows["qq-history:C-EP01"];
  assert.equal(historyWindow.visible, true);
  assert.equal(state.devices["LD-HOME-PC-01"].zOrder.at(-1), "qq-history:C-EP01");
  const close = {
    id: "EV-HISTORY-CLOSE", at: 4, order: 0, device_id: "LD-HOME-PC-01",
    type: "window.close", target: "qq-history:C-EP01", payload: {}
  };
  state = applySeasonEvent(state, close);
  assert.equal(state.devices["LD-HOME-PC-01"].windows["qq-history:C-EP01"].visible, false);
  assert.equal(state.devices["LD-HOME-PC-01"].windows["qq-chat:C-EP01"].visible, true);
});
