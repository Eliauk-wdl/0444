import test from "node:test";
import assert from "node:assert/strict";
import { seasonStateAt, deviceStateAt } from "./season-runtime.js";

const episode = {
  devices: ["li-dong-home-pc", "wang-lei-shop-backroom-pc"],
  primary_device_id: "li-dong-home-pc",
  initial_state: {
    "li-dong-home-pc": {
      desktop: { wallpaper: "ld-wallpaper.png", icons: [] },
      windows: {}, zOrder: [],
      pointer: { x: 0, y: 0, visible: true, click: false },
      taskbar: { clock: "19:46:00", activeWindow: null }, files: []
    },
    "wang-lei-shop-backroom-pc": {
      desktop: { wallpaper: "wl-wallpaper.png", icons: [] },
      windows: {}, zOrder: [],
      pointer: { x: 0, y: 0, visible: true, click: false },
      taskbar: { clock: "19:38:00", activeWindow: null }, files: []
    }
  },
  events: [
    { id: "LD-OPEN", at: 0, order: 0, device_id: "li-dong-home-pc", type: "window.open", target: "qq-chat", payload: { title: "QQ", app: "qq2008" } },
    { id: "WL-CLOCK", at: 1, order: 0, device_id: "wang-lei-shop-backroom-pc", type: "system.clock.set", payload: { value: "19:39:00" } },
    { id: "LD-MSG", at: 2, order: 0, device_id: "li-dong-home-pc", type: "qq.message.receive", target: "qq-chat", world_time: { received_time: "2008-11-01T19:46:39+08:00" }, payload: { message: { id: "M-1", conversation_id: "C-1", sender_account_id: "qq-wang-lei", text: "在吗？" } } }
  ]
};

test("seasonStateAt keeps clocks and window state isolated per device", () => {
  const state = seasonStateAt(episode, 2);
  assert.equal(state.devices["li-dong-home-pc"].windows["qq-chat"].visible, true);
  assert.equal(state.devices["li-dong-home-pc"].taskbar.clock, "19:46:00");
  assert.equal(state.devices["wang-lei-shop-backroom-pc"].taskbar.clock, "19:39:00");
  assert.equal(state.devices["wang-lei-shop-backroom-pc"].windows["qq-chat"], undefined);
});

test("QQ message event changes only the addressed device state", () => {
  const ld = deviceStateAt(episode, "li-dong-home-pc", 2);
  const wl = deviceStateAt(episode, "wang-lei-shop-backroom-pc", 2);
  assert.equal(ld.qq.conversations["C-1"].messages[0].text, "在吗？");
  assert.equal(wl.windows["qq-chat"], undefined);
});

test("events referencing unknown devices fail loudly", () => {
  const broken = {
    ...episode,
    events: [{ id: "BAD", at: 0, order: 0, device_id: "unknown-pc", type: "window.open", target: "x", payload: {} }]
  };
  assert.throws(() => seasonStateAt(broken, 1), /unregistered device/);
});

test("negative and non-finite reconstruction times are rejected", () => {
  assert.throws(() => seasonStateAt(episode, -1), RangeError);
  assert.throws(() => seasonStateAt(episode, Infinity), RangeError);
});


test("season runtime rejects duplicate devices and unknown initial-state devices", () => {
  const duplicate = { ...episode, devices: ["li-dong-home-pc", "li-dong-home-pc"] };
  assert.throws(() => seasonStateAt(duplicate, 0), /duplicate device ids/);
  const unknownInitial = {
    ...episode,
    initial_state: {
      ...episode.initial_state,
      "unregistered-pc": {}
    }
  };
  assert.throws(() => seasonStateAt(unknownInitial, 0), /unregistered device/);
});

test("season runtime rejects malformed event scheduling time instead of silently skipping it", () => {
  const malformed = {
    ...episode,
    events: [{ id: "BAD-TIME", at: NaN, order: 0, device_id: "li-dong-home-pc", type: "window.open", target: "x", payload: {} }]
  };
  assert.throws(() => seasonStateAt(malformed, 1), /non-negative finite number/);
});


test("season runtime supplies a complete default screen state for a registered device", () => {
  const minimal = {
    devices: ["li-dong-home-pc"],
    initial_state: { "li-dong-home-pc": {} },
    events: []
  };
  const state = seasonStateAt(minimal, 0);
  assert.deepEqual(state.devices["li-dong-home-pc"].windows, {});
  assert.equal(state.devices["li-dong-home-pc"].pointer.visible, true);
  assert.equal(state.devices["li-dong-home-pc"].taskbar.clock, "00:00");
});
