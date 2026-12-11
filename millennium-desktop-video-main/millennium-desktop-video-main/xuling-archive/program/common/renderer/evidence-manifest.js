import { createHash } from "node:crypto";

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

export function createScreenshotEvidence({
  pngBuffer,
  episodeId,
  deviceId,
  videoTimeSeconds,
  conversationId,
  sourceMessageIds,
  sourceEventIds,
  capturedAt = new Date().toISOString()
}) {
  if (!Buffer.isBuffer(pngBuffer) || pngBuffer.length < 8 ||
      !pngBuffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new TypeError("pngBuffer must contain actual PNG screenshot bytes");
  }
  if (!episodeId || !deviceId || !conversationId) {
    throw new TypeError("episodeId, deviceId and conversationId are required");
  }
  if (!Number.isFinite(videoTimeSeconds) || videoTimeSeconds < 0) {
    throw new RangeError("videoTimeSeconds must be non-negative");
  }
  if (!Array.isArray(sourceMessageIds) || sourceMessageIds.length === 0) {
    throw new Error("evidence screenshot requires at least one source message");
  }
  if (!Array.isArray(sourceEventIds) || sourceEventIds.length === 0 ||
      sourceEventIds.some((id) => !id)) {
    throw new Error("evidence screenshot requires source event ids for every message");
  }
  if (sourceEventIds.length !== sourceMessageIds.length) {
    throw new Error("source message and source event id counts must match");
  }
  const timestamp = new Date(capturedAt);
  if (Number.isNaN(timestamp.getTime())) throw new TypeError("capturedAt must be a valid timestamp");

  return {
    schema_version: "1.0",
    evidence_type: "qq-local-screen-capture",
    episode_id: episodeId,
    device_id: deviceId,
    conversation_id: conversationId,
    video_time_seconds: videoTimeSeconds,
    source_message_ids: [...sourceMessageIds],
    source_event_ids: [...sourceEventIds],
    capture: {
      captured_at_utc: timestamp.toISOString(),
      timestamp_semantics: "production_capture_time_not_story_time",
      image_format: "png",
      width: null,
      height: null,
      sha256: createHash("sha256").update(pngBuffer).digest("hex")
    },
    evidentiary_limit: "This image proves only what the local application window displayed at capture time; it does not prove server-side completeness or authorship."
  };
}
