import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const defaultConfig = path.resolve(here, "../config/production.json");

function fail(message) {
  console.error(`FAIL: ${message}`);
  process.exitCode = 1;
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    fail(`cannot read JSON ${file}: ${error.message}`);
    return null;
  }
}

const episodeFile = process.argv[2];
if (!episodeFile) {
  console.error("Usage: node validate-episode.mjs <episode.json> [production.json]");
  process.exit(2);
}

const configFile = process.argv[3] || defaultConfig;
const production = readJson(configFile);
const episode = readJson(episodeFile);
if (!production || !episode) process.exit(1);

const errors = [];
const duration = episode.duration_seconds;
const fps = episode.fps;
const canvas = episode.canvas || {};

if (!episode.id || typeof episode.id !== "string") errors.push("id is required");
if (!episode.title || episode.title === "待填写") errors.push("title must be set");
if (!/^2008-11-\d{2}$/.test(episode.story_date || "")) {
  errors.push("story_date must be in November 2008");
}
if (!Number.isFinite(duration)) errors.push("duration_seconds must be a finite number");
else {
  if (duration < production.video.minDurationSeconds) errors.push("duration is shorter than 7 minutes");
  if (duration > production.video.maxDurationSeconds) errors.push("duration is longer than 14 minutes");
}
if (fps !== production.video.fps) errors.push(`fps must equal project fps (${production.video.fps})`);
if (canvas.width !== production.canvas.outputWidth || canvas.height !== production.canvas.outputHeight) {
  errors.push(`canvas must be ${production.canvas.outputWidth}x${production.canvas.outputHeight} (4:3)`);
}

if (!Array.isArray(episode.events)) errors.push("events must be an array");
else {
  const ids = new Set();
  let previousAt = -Infinity;
  let previousOrder = -Infinity;
  episode.events.forEach((event, index) => {
    if (!event || typeof event !== "object") {
      errors.push(`events[${index}] must be an object`);
      return;
    }
    if (!event.id || typeof event.id !== "string") errors.push(`events[${index}].id is required`);
    else if (ids.has(event.id)) errors.push(`duplicate event id: ${event.id}`);
    else ids.add(event.id);

    if (!Number.isFinite(event.at) || event.at < 0) errors.push(`events[${index}].at must be >= 0`);
    else {
      if (Number.isFinite(duration) && event.at > duration) errors.push(`events[${index}] is after episode end`);
      const order = Number.isFinite(event.order) ? event.order : 0;
      if (event.at < previousAt || (event.at === previousAt && order < previousOrder)) {
        errors.push("events must be sorted by at, then order");
      }
      previousAt = event.at;
      previousOrder = order;
    }
    if (!event.type || typeof event.type !== "string") errors.push(`events[${index}].type is required`);
  });
}

const root = path.dirname(path.resolve(episodeFile));
if (!Array.isArray(episode.assets)) errors.push("assets must be an array");
else {
  const assetIds = new Set();
  episode.assets.forEach((asset, index) => {
    if (!asset || typeof asset !== "object") {
      errors.push(`assets[${index}] must be an object`);
      return;
    }
    if (!asset.id || typeof asset.id !== "string") errors.push(`assets[${index}].id is required`);
    else if (assetIds.has(asset.id)) errors.push(`duplicate asset id: ${asset.id}`);
    else assetIds.add(asset.id);
    if (!asset.path || typeof asset.path !== "string") errors.push(`assets[${index}].path is required`);
    else if (!fs.existsSync(path.resolve(root, asset.path))) errors.push(`missing asset file: ${asset.path}`);
    if (!asset.source || typeof asset.source !== "string") errors.push(`assets[${index}].source is required`);
    if (!asset.rights_status || typeof asset.rights_status !== "string") {
      errors.push(`assets[${index}].rights_status is required`);
    }
  });
}

if (!Array.isArray(episode.audio_cues)) errors.push("audio_cues must be an array");
else {
  episode.audio_cues.forEach((cue, index) => {
    if (!cue || typeof cue !== "object") {
      errors.push(`audio_cues[${index}] must be an object`);
      return;
    }
    if (!Number.isFinite(cue.at) || cue.at < 0) errors.push(`audio_cues[${index}].at must be >= 0`);
    if (!cue.asset_id || typeof cue.asset_id !== "string") errors.push(`audio_cues[${index}].asset_id is required`);
    else if (Array.isArray(episode.assets) && !assetIdsHas(episode.assets, cue.asset_id)) {
      errors.push(`audio_cues[${index}] references unknown asset_id ${cue.asset_id}`);
    }
  });
}

function assetIdsHas(assets, id) {
  return assets.some((asset) => asset && asset.id === id);
}

if (errors.length) {
  errors.forEach(fail);
  process.exit(1);
}

const frames = Math.round(duration * fps);
console.log(`PASS: ${episode.id} — ${episode.title}`);
console.log(`Canvas: ${canvas.width}x${canvas.height} (4:3)`);
console.log(`Duration: ${duration}s / ${frames} frames at ${fps}fps`);
console.log(`Events: ${episode.events.length}; assets: ${episode.assets.length}; audio cues: ${episode.audio_cues.length}`);
