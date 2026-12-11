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


test("window maximize and restore preserve the original geometry and focus state", () => {
  const source = {
    ...episode,
    events: [
      { id: "OPEN", at: 1, type: "window.open", target: "qq", payload: {
        title: "QQ聊天", app: "qq-chat", x: 120, y: 80, width: 620, height: 500
      } },
      { id: "MAX", at: 2, type: "window.maximize", target: "qq", payload: {} },
      { id: "RESTORE", at: 3, type: "window.restore", target: "qq", payload: {} }
    ]
  };
  const maximized = stateAt(source, 2.5).windows.qq;
  assert.equal(maximized.maximized, true);
  assert.deepEqual(maximized.restoreGeometry, { x: 120, y: 80, width: 620, height: 500 });
  const restored = stateAt(source, 4).windows.qq;
  assert.equal(restored.maximized, false);
  assert.deepEqual(
    { x: restored.x, y: restored.y, width: restored.width, height: restored.height },
    { x: 120, y: 80, width: 620, height: 500 }
  );
  assert.equal(restored.restoreGeometry, undefined);
});

test("window move and resize update geometry without mutating other windows", () => {
  const source = {
    ...episode,
    events: [
      { id: "OPEN-A", at: 1, type: "window.open", target: "a", payload: { x: 10, y: 20, width: 300, height: 200 } },
      { id: "OPEN-B", at: 1, order: 1, type: "window.open", target: "b", payload: { x: 400, y: 30, width: 250, height: 180 } },
      { id: "MOVE-A", at: 2, type: "window.move", target: "a", payload: { x: 50, y: 60 } },
      { id: "RESIZE-A", at: 3, type: "window.resize", target: "a", payload: { width: 500, height: 400 } }
    ]
  };
  const state = stateAt(source, 4);
  assert.deepEqual(
    { x: state.windows.a.x, y: state.windows.a.y, width: state.windows.a.width, height: state.windows.a.height },
    { x: 50, y: 60, width: 500, height: 400 }
  );
  assert.deepEqual(
    { x: state.windows.b.x, y: state.windows.b.y, width: state.windows.b.width, height: state.windows.b.height },
    { x: 400, y: 30, width: 250, height: 180 }
  );
  assert.equal(state.taskbar.activeWindow, "a");
});

test("window geometry actions reject unknown windows and invalid dimensions", () => {
  const invalidMove = { ...episode, events: [
    { id: "MOVE", at: 1, type: "window.move", target: "missing", payload: { x: 1, y: 2 } }
  ] };
  assert.throws(() => stateAt(invalidMove, 2), /unknown window/);
  const invalidResize = { ...episode, events: [
    { id: "OPEN", at: 1, type: "window.open", target: "qq", payload: {} },
    { id: "RESIZE", at: 2, type: "window.resize", target: "qq", payload: { width: 0, height: 100 } }
  ] };
  assert.throws(() => stateAt(invalidResize, 3), /positive finite width and height/);
});


test("pointer double-click and drag preserve coordinates and interaction state", () => {
  const source = {
    ...episode,
    events: [
      { id: "OPEN", at: 1, type: "window.open", target: "qq", payload: { x: 100, y: 80, width: 400, height: 300 } },
      { id: "DOUBLE", at: 2, type: "pointer.double_click", payload: { x: 130, y: 95, target: "qq" } },
      { id: "DRAG", at: 3, type: "pointer.drag", target: "qq", payload: {
        from: { x: 130, y: 95 }, to: { x: 180, y: 125 }, window_id: "qq"
      } },
      { id: "RELEASE", at: 4, type: "pointer.release", payload: {} }
    ]
  };
  const doubleClicked = stateAt(source, 2.5);
  assert.equal(doubleClicked.pointer.clickCount, 2);
  assert.equal(doubleClicked.pointer.target, "qq");
  const dragged = stateAt(source, 3.5);
  assert.equal(dragged.pointer.dragging, true);
  assert.deepEqual(
    { x: dragged.windows.qq.x, y: dragged.windows.qq.y },
    { x: 150, y: 110 }
  );
  const released = stateAt(source, 5);
  assert.equal(released.pointer.click, false);
  assert.equal(released.pointer.dragging, false);
  assert.equal(released.pointer.clickCount, 0);
});

test("pointer drag rejects invalid coordinates, unknown windows and maximized windows", () => {
  const invalid = { ...episode, events: [
    { id: "DRAG", at: 1, type: "pointer.drag", payload: { from: { x: 0, y: 0 }, to: { x: 1 } } }
  ] };
  assert.throws(() => stateAt(invalid, 2), /finite from and to coordinates/);
  const unknown = { ...episode, events: [
    { id: "DRAG", at: 1, type: "pointer.drag", payload: { from: { x: 0, y: 0 }, to: { x: 1, y: 1 }, window_id: "missing" } }
  ] };
  assert.throws(() => stateAt(unknown, 2), /unknown window/);
  const maximized = { ...episode, events: [
    { id: "OPEN", at: 1, type: "window.open", target: "qq", payload: {} },
    { id: "MAX", at: 2, type: "window.maximize", target: "qq", payload: {} },
    { id: "DRAG", at: 3, type: "pointer.drag", payload: { from: { x: 0, y: 0 }, to: { x: 1, y: 1 }, window_id: "qq" } }
  ] };
  assert.throws(() => stateAt(maximized, 4), /maximized window/);
});


test("generic keyboard events edit a non-QQ application field and track key state", () => {
  const source = {
    ...episode,
    initial_state: {
      ...episode.initial_state,
      windows: { sheet: { id: "sheet", title: "Excel", app: "excel", visible: true, data: { cellValue: "旧" } } },
      zOrder: ["sheet"],
      taskbar: { ...episode.initial_state.taskbar, activeWindow: "sheet" }
    },
    events: [
      { id: "TYPE", at: 1, type: "keyboard.type", target: "sheet", payload: { field: "cellValue", text: "账目" } },
      { id: "BACK", at: 2, type: "keyboard.backspace", target: "sheet", payload: { field: "cellValue", count: 1 } },
      { id: "DOWN", at: 3, type: "keyboard.key_down", payload: { key: "Shift" } },
      { id: "UP", at: 4, type: "keyboard.key_up", payload: { key: "Shift" } }
    ]
  };
  const typed = stateAt(source, 1.5);
  assert.equal(typed.windows.sheet.data.cellValue, "旧账目");
  const backed = stateAt(source, 2.5);
  assert.equal(backed.windows.sheet.data.cellValue, "旧账");
  const pressed = stateAt(source, 3.5);
  assert.deepEqual(pressed.keyboard.pressedKeys, ["Shift"]);
  const released = stateAt(source, 5);
  assert.deepEqual(released.keyboard.pressedKeys, []);
});

test("generic keyboard events reject missing text and invalid backspace count", () => {
  const missing = { ...episode, events: [
    { id: "TYPE", at: 1, type: "keyboard.type", payload: {} }
  ] };
  assert.throws(() => stateAt(missing, 2), /requires text/);
  const invalid = { ...episode, events: [
    { id: "BACK", at: 1, type: "keyboard.backspace", payload: { count: 0 } }
  ] };
  assert.throws(() => stateAt(invalid, 2), /positive integer/);
});
