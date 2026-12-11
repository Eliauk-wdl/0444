import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const readJson = (relativePath) =>
  JSON.parse(fs.readFileSync(path.resolve(here, relativePath), "utf8"));

const characters = readJson("../registry/characters.json");
const accounts = readJson("../registry/accounts.json");
const devices = readJson("../registry/devices.json");
const locations = readJson("../registry/locations.json");
const applications = readJson("../registry/applications.json");
const visualAssets = readJson("../registry/visual-assets.json");
const audioAssets = readJson("../registry/audio-assets.json");
const catalog = readJson("./event-catalog.json");

function assertUnique(items, key, label) {
  const values = items.map((item) => item[key]);
  assert.equal(new Set(values).size, values.length, `${label} IDs must be unique`);
}

test("season registries have unique stable IDs", () => {
  assertUnique(characters.characters, "id", "character");
  assertUnique(accounts.accounts, "id", "account");
  assertUnique(accounts.groups, "id", "group");
  assertUnique(devices.devices, "id", "device");
  assertUnique(locations.locations, "id", "location");
  assertUnique(applications.applications, "id", "application");
  assertUnique(visualAssets.assets, "id", "visual asset");
  assertUnique(audioAssets.assets, "id", "audio asset");
});

test("account owners and device location/user references resolve", () => {
  const characterIds = new Set(characters.characters.map((item) => item.id));
  const locationIds = new Set(locations.locations.map((item) => item.id));
  for (const account of accounts.accounts) {
    if (account.owner_character_id) {
      assert.ok(characterIds.has(account.owner_character_id), `unknown account owner: ${account.id}`);
    }
  }
  for (const device of devices.devices) {
    if (device.primary_user_id) {
      assert.ok(characterIds.has(device.primary_user_id), `unknown device user: ${device.id}`);
    }
    if (device.location_id) {
      assert.ok(locationIds.has(device.location_id), `unknown device location: ${device.id}`);
    }
  }
});

test("canonical event types are unique and legacy aliases target known types", () => {
  assertUnique(catalog.canonical_events, "type", "event type");
  const known = new Set(catalog.canonical_events.map((item) => item.type));
  for (const [legacy, canonical] of Object.entries(catalog.legacy_aliases)) {
    assert.ok(legacy.length > 0);
    assert.ok(known.has(canonical), `legacy alias target missing: ${canonical}`);
  }
  for (const event of catalog.canonical_events) {
    assert.ok(["planned", "legacy-runtime-primitive", "state-model-implemented", "implemented", "tested"].includes(event.runtime_status));
  }
});

test("episode schema local references exist and all schema files parse", () => {
  const episodeSchema = readJson("../schemas/episode.schema.json");
  readJson("../schemas/event.schema.json");
  readJson("../schemas/asset.schema.json");
  readJson("../schemas/continuity-change.schema.json");
  for (const section of ["events", "assets", "continuity_changes"]) {
    const ref = episodeSchema.properties[section].items["$ref"];
    assert.ok(fs.existsSync(path.resolve(here, "../schemas", ref)), `missing schema ref: ${ref}`);
  }
});
