/**
 * Deterministic episode timeline helpers.
 *
 * Episode data is the single source of truth. All times are seconds from
 * episode start. Rendering code must derive frame count from durationSeconds.
 */

export function validateEpisode(episode, production) {
  const errors = [];
  if (!episode || typeof episode !== "object") {
    return ["episode must be an object"];
  }

  const duration = episode.duration_seconds;
  if (!Number.isFinite(duration)) {
    errors.push("duration_seconds must be a finite number");
  } else {
    if (duration < production.video.minDurationSeconds) {
      errors.push(`duration_seconds must be >= ${production.video.minDurationSeconds}`);
    }
    if (duration > production.video.maxDurationSeconds) {
      errors.push(`duration_seconds must be <= ${production.video.maxDurationSeconds}`);
    }
  }

  if (!Array.isArray(episode.events)) {
    errors.push("events must be an array");
    return errors;
  }

  const ids = new Set();
  let previousAt = -Infinity;
  let previousOrder = -Infinity;

  for (const [index, event] of episode.events.entries()) {
    if (!event || typeof event !== "object") {
      errors.push(`events[${index}] must be an object`);
      continue;
    }
    if (typeof event.id !== "string" || !event.id.trim()) {
      errors.push(`events[${index}].id is required`);
    } else if (ids.has(event.id)) {
      errors.push(`duplicate event id: ${event.id}`);
    } else {
      ids.add(event.id);
    }

    if (!Number.isFinite(event.at) || event.at < 0) {
      errors.push(`events[${index}].at must be a non-negative number`);
    } else if (event.at > duration) {
      errors.push(`events[${index}] occurs after episode duration`);
    }

    const order = Number.isFinite(event.order) ? event.order : 0;
    if (event.at < previousAt || (event.at === previousAt && order < previousOrder)) {
      errors.push("events must be sorted by at, then order");
    }
    previousAt = event.at;
    previousOrder = order;

    if (typeof event.type !== "string" || !event.type.trim()) {
      errors.push(`events[${index}].type is required`);
    }
  }

  return errors;
}

export function frameCount(durationSeconds, fps) {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    throw new RangeError("durationSeconds must be positive");
  }
  if (!Number.isInteger(fps) || fps <= 0) {
    throw new RangeError("fps must be a positive integer");
  }
  return Math.round(durationSeconds * fps);
}

export function eventsAt(episode, seconds) {
  if (!Number.isFinite(seconds)) {
    throw new TypeError("seconds must be finite");
  }
  return episode.events.filter((event) => event.at <= seconds);
}

export function eventsBetween(episode, startSeconds, endSeconds) {
  if (!Number.isFinite(startSeconds) || !Number.isFinite(endSeconds) || endSeconds < startSeconds) {
    throw new RangeError("invalid time interval");
  }
  return episode.events.filter(
    (event) => event.at >= startSeconds && event.at < endSeconds
  );
}
