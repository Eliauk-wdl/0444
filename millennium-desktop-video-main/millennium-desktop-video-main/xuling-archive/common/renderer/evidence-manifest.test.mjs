import test from "node:test";
import assert from "node:assert/strict";
import { createScreenshotEvidence } from "./evidence-manifest.js";

const png = Buffer.from([137,80,78,71,13,10,26,10,1,2,3]);

test("screenshot evidence records PNG hash and source event lineage", () => {
  const evidence = createScreenshotEvidence({
    pngBuffer: png,
    episodeId: "EP01",
    deviceId: "LD-HOME-PC-01",
    videoTimeSeconds: 85.5,
    conversationId: "C-EP01",
    sourceMessageIds: ["MSG-1"],
    sourceEventIds: ["EV-1"],
    capturedAt: "2026-12-11T05:00:00.000Z"
  });
  assert.equal(evidence.evidence_type, "qq-local-screen-capture");
  assert.equal(evidence.capture.sha256.length, 64);
  assert.equal(evidence.capture.timestamp_semantics, "production_capture_time_not_story_time");
  assert.deepEqual(evidence.source_event_ids, ["EV-1"]);
});

test("evidence capture rejects empty or untraceable message sources", () => {
  const base = {
    pngBuffer: png, episodeId: "EP01", deviceId: "PC", videoTimeSeconds: 1,
    conversationId: "C1", sourceMessageIds: [], sourceEventIds: []
  };
  assert.throws(() => createScreenshotEvidence(base), /at least one source message/);
  assert.throws(() => createScreenshotEvidence({
    ...base, sourceMessageIds: ["M1"], sourceEventIds: []
  }), /source event ids/);
  assert.throws(() => createScreenshotEvidence({
    ...base, pngBuffer: Buffer.from("not png"), sourceMessageIds: ["M1"], sourceEventIds: ["E1"]
  }), /actual PNG/);
});
