import test from "node:test";
import assert from "node:assert/strict";
import { frameCount, eventsAt, eventsBetween, validateEpisode } from "./timeline.js";

const production = {
  video: { minDurationSeconds: 420, maxDurationSeconds: 840 }
};

test("frameCount derives 30fps frames from actual episode duration", () => {
  assert.equal(frameCount(600, 30), 18000);
  assert.equal(frameCount(420, 30), 12600);
  assert.equal(frameCount(840, 30), 25200);
});

test("eventsAt includes all events up to the requested instant", () => {
  const episode = { events: [{ at: 0 }, { at: 2 }, { at: 5 }] };
  assert.deepEqual(eventsAt(episode, 2).map((event) => event.at), [0, 2]);
});

test("eventsBetween uses a half-open interval", () => {
  const episode = { events: [{ at: 1 }, { at: 2 }, { at: 3 }] };
  assert.deepEqual(eventsBetween(episode, 1, 3).map((event) => event.at), [1, 2]);
});

test("valid episode timeline passes", () => {
  const episode = {
    duration_seconds: 600,
    events: [
      { id: "e1", at: 0, order: 0, type: "desktop.show" },
      { id: "e2", at: 10, order: 0, type: "window.open" }
    ]
  };
  assert.deepEqual(validateEpisode(episode, production), []);
});

test("invalid duration, duplicate IDs and unsorted events are rejected", () => {
  const episode = {
    duration_seconds: 180,
    events: [
      { id: "e1", at: 10, type: "window.open" },
      { id: "e1", at: 5, type: "window.close" }
    ]
  };
  const errors = validateEpisode(episode, production);
  assert.ok(errors.some((error) => error.includes(">= 420")));
  assert.ok(errors.some((error) => error.includes("duplicate event id")));
  assert.ok(errors.some((error) => error.includes("sorted by at")));
});
