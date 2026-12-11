import test from "node:test";
import assert from "node:assert/strict";
import { stateAt } from "./runtime.js";

const episode = {
  initial_state: {
    desktop: { wallpaper: "wallpaper.png", icons: [] },
    windows: {},
    zOrder: [],
    pointer: { x: 0, y: 0, visible: true, click: false },
    taskbar: { clock: "19:46", activeWindow: null },
    files: []
  },
  events: [
    { id: "open", at: 2, type: "window.open", target: "qq", payload: { title: "与二踢脚聊天", app: "qq-chat" } },
    { id: "message", at: 4, type: "chat.message", target: "qq", payload: { message: { sender: "二踢脚", text: "在吗？" } } },
    { id: "clock", at: 6, type: "system.clock", payload: { value: "19:47" } },
    { id: "pointer", at: 7, type: "pointer.move", payload: { x: 420, y: 330 } }
  ]
};

test("stateAt reconstructs the correct state at each time", () => {
  assert.equal(stateAt(episode, 1).windows.qq, undefined);
  assert.equal(stateAt(episode, 3).windows.qq.visible, true);
  assert.equal(stateAt(episode, 5).windows.qq.data.messages[0].text, "在吗？");
  assert.equal(stateAt(episode, 6).taskbar.clock, "19:47");
});

test("stateAt is deterministic and does not mutate episode data", () => {
  const first = stateAt(episode, 7);
  const second = stateAt(episode, 7);
  assert.deepEqual(first, second);
  assert.equal(episode.events.length, 4);
  assert.equal(episode.events[1].payload.message.text, "在吗？");
});

test("stateAt rejects negative or non-finite time", () => {
  assert.throws(() => stateAt(episode, -1), RangeError);
  assert.throws(() => stateAt(episode, NaN), RangeError);
});


test("canonical QQ event names adapt to the legacy screen-state primitive", () => {
  const canonicalEpisode = {
    initial_state: {
      desktop: { wallpaper: "wallpaper.png", icons: [] },
      windows: { chat: { id: "chat", title: "QQ", app: "qq-chat", visible: true, data: { messages: [] } } },
      zOrder: ["chat"],
      pointer: { x: 0, y: 0, visible: true, click: false },
      taskbar: { clock: "19:46", activeWindow: "chat" },
      files: []
    },
    events: [
      { id: "QQ-MSG-001", at: 1, order: 0, device_id: "li-dong-home-pc", type: "qq.message.receive", target: "chat", payload: { message: { sender: "磊子", text: "在吗？" } } },
      { id: "QQ-DRAFT-001", at: 2, order: 0, device_id: "li-dong-home-pc", type: "qq.draft.update", target: "chat", payload: { text: "我在。" } }
    ]
  };
  const state = stateAt(canonicalEpisode, 2);
  assert.equal(state.windows.chat.data.messages[0].text, "在吗？");
  assert.equal(state.windows.chat.data.input, "我在。");
});
