/**
 * Season-level deterministic multi-device state runtime.
 *
 * This module composes the existing single-device screen-state prototype.
 * It guarantees device isolation for supported event primitives. It does NOT
 * claim that every catalogued event is implemented; unsupported event types
 * fail loudly rather than silently disappearing.
 */
import { createInitialState, applyEvent } from "./runtime.js";
import { applyQQEvent, createQQState } from "./qq-model.js";

const clone = (value) => JSON.parse(JSON.stringify(value));

function defaultEpisodeForDevice(initialState) {
  const source = initialState || {};
  const defaults = {
    desktop: { wallpaper: "default", icons: [] },
    windows: {},
    zOrder: [],
    pointer: { x: 500, y: 380, visible: true, click: false },
    taskbar: { clock: "00:00", activeWindow: null },
    files: [],
    accounts: {},
    conversations: {}
  };
  return {
    initial_state: {
      ...defaults,
      ...clone(source),
      desktop: { ...defaults.desktop, ...(source.desktop || {}) },
      windows: clone(source.windows || {}),
      zOrder: clone(source.zOrder || []),
      pointer: { ...defaults.pointer, ...(source.pointer || {}) },
      taskbar: { ...defaults.taskbar, ...(source.taskbar || {}) },
      files: clone(source.files || []),
      accounts: clone(source.accounts || {}),
      conversations: clone(source.conversations || {}),
      qq: createQQState(source.qq || {})
    }
  };
}

export function createSeasonInitialState(episode) {
  if (!episode || typeof episode !== "object") {
    throw new TypeError("episode must be an object");
  }
  const deviceIds = Array.isArray(episode.devices)
    ? episode.devices
    : Object.keys(episode.initial_state || {});
  if (!deviceIds.length) {
    throw new Error("episode.devices must contain at least one device id");
  }
  if (new Set(deviceIds).size !== deviceIds.length) {
    throw new Error("episode.devices contains duplicate device ids");
  }
  const initialStateIds = Object.keys(episode.initial_state || {});
  for (const initialStateId of initialStateIds) {
    if (!deviceIds.includes(initialStateId)) {
      throw new Error(`initial_state references unregistered device ${initialStateId}`);
    }
  }
  if (episode.primary_device_id && !deviceIds.includes(episode.primary_device_id)) {
    throw new Error(`primary_device_id is not listed in episode.devices: ${episode.primary_device_id}`);
  }

  const devices = {};
  for (const deviceId of deviceIds) {
    if (typeof deviceId !== "string" || !deviceId.trim()) {
      throw new TypeError("every episode device id must be a non-empty string");
    }
    devices[deviceId] = createInitialState(
      defaultEpisodeForDevice(episode.initial_state?.[deviceId])
    );
  }

  return {
    activeDeviceId: episode.primary_device_id || deviceIds[0],
    devices
  };
}

export function applySeasonEvent(seasonState, event) {
  if (!seasonState || typeof seasonState !== "object" || !seasonState.devices) {
    throw new TypeError("seasonState must be created by createSeasonInitialState");
  }
  if (!event || typeof event !== "object" || typeof event.device_id !== "string") {
    throw new TypeError("event.device_id is required for device-scoped events");
  }
  const deviceState = seasonState.devices[event.device_id];
  if (!deviceState) {
    throw new Error(`event ${event.id || "(unknown)"} references unregistered device ${event.device_id}`);
  }

  const next = clone(seasonState);
  const qqNext = applyQQEvent(deviceState, event);
  next.devices[event.device_id] = qqNext || applyEvent(deviceState, event);
  if (event.payload?.activate_device === true) {
    next.activeDeviceId = event.device_id;
  }
  return next;
}

export function seasonStateAt(episode, seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) {
    throw new RangeError("seconds must be a non-negative finite number");
  }
  const initial = createSeasonInitialState(episode);
  const sourceEvents = episode.events || [];
  for (const [index, event] of sourceEvents.entries()) {
    if (!event || typeof event !== "object") {
      throw new TypeError(`episode.events[${index}] must be an object`);
    }
    if (!Number.isFinite(event.at) || event.at < 0) {
      throw new RangeError(`episode.events[${index}].at must be a non-negative finite number`);
    }
  }
  const events = sourceEvents
    .map((event, index) => ({ event, index }))
    .filter(({ event }) => event.at <= seconds)
    .sort((a, b) =>
      a.event.at - b.event.at ||
      (a.event.order || 0) - (b.event.order || 0) ||
      a.index - b.index
    );

  return events.reduce(
    (state, item) => applySeasonEvent(state, item.event),
    initial
  );
}

export function deviceStateAt(episode, deviceId, seconds) {
  const state = seasonStateAt(episode, seconds);
  const deviceState = state.devices[deviceId];
  if (!deviceState) {
    throw new Error(`unknown device id: ${deviceId}`);
  }
  return deviceState;
}
