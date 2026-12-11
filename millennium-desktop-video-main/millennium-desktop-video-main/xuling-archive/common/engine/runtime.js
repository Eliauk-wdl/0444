/**
 * Pure screen-state runtime.
 * No wall clock, random values, DOM reads, or external side effects.
 * Every frame is reconstructed from episode.initial_state + events <= time.
 */

const clone = (value) => JSON.parse(JSON.stringify(value));

// Canonical v2 event names can enter the existing single-device prototype.
// This adapter is intentionally limited: it does not claim that QQ history,
// message persistence, or multi-device state is implemented yet.
export const LEGACY_EVENT_ALIASES = Object.freeze({
  "desktop.wallpaper.set": "desktop.wallpaper",
  "desktop.icons.set": "desktop.icons",
  "window.geometry.set": "window.geometry",
  "window.data.merge": "window.data",
  "qq.message.send": "chat.message",
  "qq.message.receive": "chat.message",
  "qq.draft.update": "chat.input",
  "qq.draft.delete": "chat.input",
  "filesystem.file.create": "file.create",
  "filesystem.file.open": "file.open",
  "system.clock.set": "system.clock",
  "system.display.blackout": "screen.blackout"
});

export function normalizeEvent(event) {
  if (!event || typeof event !== "object") {
    throw new TypeError("event must be an object");
  }
  const normalizedType = LEGACY_EVENT_ALIASES[event.type] || event.type;
  const payload = clone(event.payload || {});
  if (event.type === "qq.draft.delete") payload.text = "";
  return { ...event, type: normalizedType, payload };
}

export function createInitialState(episode) {
  return clone(episode.initial_state || {
    desktop: { wallpaper: "default", icons: [] },
    windows: {},
    zOrder: [],
    pointer: { x: 500, y: 380, visible: true, click: false },
    taskbar: { clock: "19:46", activeWindow: null },
    files: []
  });
}

function ensureWindow(state, id) {
  if (!id || typeof id !== "string") throw new TypeError("window event requires a window id");
  if (!state.windows[id]) {
    state.windows[id] = {
      id, title: id, app: "generic", visible: false,
      x: 80, y: 60, width: 640, height: 480,
      minimized: false, maximized: false, data: {}
    };
  }
  return state.windows[id];
}

function focusWindow(state, id) {
  const win = state.windows[id];
  if (!win) return;
  win.visible = true;
  win.minimized = false;
  state.zOrder = state.zOrder.filter((item) => item !== id).concat(id);
  state.taskbar.activeWindow = id;
}

function activateTopWindow(state) {
  const nextId = [...(state.zOrder || [])].reverse().find((windowId) => {
    const win = state.windows[windowId];
    return win && win.visible && !win.minimized;
  }) || null;
  state.taskbar.activeWindow = nextId;
}

export function applyEvent(state, event) {
  const normalized = normalizeEvent(event);
  const next = clone(state);
  event = normalized;
  const p = event.payload || {};
  const id = event.target || p.window_id || p.id;

  switch (event.type) {
    case "desktop.wallpaper":
      next.desktop.wallpaper = p.asset || p.value;
      break;
    case "desktop.icons":
      next.desktop.icons = clone(p.items || []);
      break;
    case "window.open": {
      const win = ensureWindow(next, id);
      Object.assign(win, p, { id, visible: true, minimized: false });
      next.zOrder = next.zOrder.filter((item) => item !== id).concat(id);
      next.taskbar.activeWindow = id;
      break;
    }
    case "window.close":
      if (next.windows[id]) next.windows[id].visible = false;
      next.zOrder = next.zOrder.filter((item) => item !== id);
      if (next.taskbar.activeWindow === id) activateTopWindow(next);
      break;
    case "window.focus":
      if (next.windows[id]) focusWindow(next, id);
      break;
    case "window.minimize":
      if (next.windows[id]) next.windows[id].minimized = true;
      if (next.taskbar.activeWindow === id) activateTopWindow(next);
      break;
    case "window.maximize": {
      const win = next.windows[id];
      if (!win) throw new Error(`cannot maximize unknown window: ${id}`);
      if (!win.maximized) {
        win.restoreGeometry = { x: win.x, y: win.y, width: win.width, height: win.height };
      }
      win.maximized = true;
      focusWindow(next, id);
      break;
    }
    case "window.restore": {
      const win = next.windows[id];
      if (!win) throw new Error(`cannot restore unknown window: ${id}`);
      if (win.restoreGeometry) Object.assign(win, win.restoreGeometry);
      delete win.restoreGeometry;
      win.maximized = false;
      focusWindow(next, id);
      break;
    }
    case "window.move": {
      const win = next.windows[id];
      if (!win) throw new Error(`cannot move unknown window: ${id}`);
      if (win.maximized) throw new Error("cannot move a maximized window");
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
        throw new TypeError("window.move requires finite x and y coordinates");
      }
      win.x = p.x;
      win.y = p.y;
      focusWindow(next, id);
      break;
    }
    case "window.resize": {
      const win = next.windows[id];
      if (!win) throw new Error(`cannot resize unknown window: ${id}`);
      if (win.maximized) throw new Error("cannot resize a maximized window");
      if (!Number.isFinite(p.width) || !Number.isFinite(p.height) || p.width <= 0 || p.height <= 0) {
        throw new TypeError("window.resize requires positive finite width and height");
      }
      win.width = p.width;
      win.height = p.height;
      focusWindow(next, id);
      break;
    }
    case "window.geometry":
      Object.assign(ensureWindow(next, id), p);
      break;
    case "window.data":
      Object.assign(ensureWindow(next, id).data, clone(p));
      break;
    case "chat.message":
      ensureWindow(next, id).data.messages ||= [];
      ensureWindow(next, id).data.messages.push(clone(p.message));
      break;
    case "chat.input":
      ensureWindow(next, id).data.input = p.text ?? "";
      break;
    case "file.create":
      next.files.push(clone(p.file));
      break;
    case "file.open":
      next.openFile = clone(p.file);
      break;
    case "pointer.move":
      next.pointer.x = p.x;
      next.pointer.y = p.y;
      next.pointer.visible = p.visible !== false;
      break;
    case "pointer.click":
      next.pointer.x = p.x ?? next.pointer.x;
      next.pointer.y = p.y ?? next.pointer.y;
      next.pointer.click = true;
      next.pointer.clickCount = 1;
      next.pointer.target = p.target || event.target || null;
      break;
    case "pointer.double_click":
      next.pointer.x = p.x ?? next.pointer.x;
      next.pointer.y = p.y ?? next.pointer.y;
      next.pointer.click = true;
      next.pointer.clickCount = 2;
      next.pointer.target = p.target || event.target || null;
      break;
    case "pointer.drag": {
      const from = p.from || {};
      const to = p.to || {};
      if (![from.x, from.y, to.x, to.y].every(Number.isFinite)) {
        throw new TypeError("pointer.drag requires finite from and to coordinates");
      }
      next.pointer = {
        ...next.pointer,
        x: to.x,
        y: to.y,
        visible: true,
        click: true,
        dragging: true,
        dragStart: { x: from.x, y: from.y },
        dragTarget: p.target || event.target || null
      };
      const windowId = p.window_id || null;
      if (windowId) {
        const win = next.windows[windowId];
        if (!win) throw new Error(`pointer.drag references unknown window: ${windowId}`);
        if (win.maximized) throw new Error("cannot drag a maximized window");
        win.x += to.x - from.x;
        win.y += to.y - from.y;
        focusWindow(next, windowId);
      }
      break;
    }
    case "pointer.release":
      next.pointer.click = false;
      next.pointer.clickCount = 0;
      next.pointer.dragging = false;
      next.pointer.dragStart = null;
      next.pointer.dragTarget = null;
      break;
    case "system.clock":
      next.taskbar.clock = p.value;
      break;
    case "screen.blackout":
      next.blackout = p.enabled !== false;
      break;
    default:
      throw new Error(`Unsupported event type: ${event.type}`);
  }
  return next;
}

export function stateAt(episode, seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) {
    throw new RangeError("seconds must be a non-negative finite number");
  }
  const state = createInitialState(episode);
  const events = [...episode.events]
    .map((event, index) => ({ ...event, __index: index }))
    .filter((event) => event.at <= seconds)
    .sort((a, b) => a.at - b.at || (a.order || 0) - (b.order || 0) || a.__index - b.__index);

  return events.reduce((current, event) => applyEvent(current, event), state);
}
