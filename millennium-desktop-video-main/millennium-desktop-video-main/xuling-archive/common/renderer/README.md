# QQ 2008 renderer and evidence capture

This renderer is a deterministic view of the QQ state reconstructed from episode events. It does not author or invent messages.

## Pipeline

1. Episode events are replayed through `season-runtime.js`.
2. `qq2008-screen.js` selects the target device and story-video time.
3. `qq2008-renderer.js` renders the device-local conversation and, when opened by an event, its history window.
4. `capture-qq-evidence.mjs` uses Playwright to capture a 1440x1080 PNG.
5. `evidence-manifest.js` writes a sidecar JSON with SHA-256, source message IDs, source event IDs, device, conversation, video time, and the separate production capture timestamp.

The sidecar explicitly states that a local screenshot proves only what the application displayed. It is not proof of server-side completeness or authorship.

## Install browser capture dependency

From this project directory:

```sh
npm install --save-dev playwright
npx playwright install chromium
```

## Capture command

```sh
npm run capture:qq-evidence -- <episode.json> <device-id> <video-seconds> <conversation-id> <output.png>
```

The command refuses to capture if there are no source messages or source event IDs. It writes a matching `.evidence.json` sidecar next to the PNG.

## Preview page

`qq2008-preview.html` is an injection-only browser preview. Set `window.__QQ_PREVIEW_DATA__` before page scripts run. It contains no fabricated sample conversation.

## Current limits

- The styling is a period-inspired baseline, not yet a pixel-accurate reconstruction of a verified November 2008 QQ build.
- CI executes the capture script in Chromium against a synthetic fixture and validates the real 1440x1080 PNG plus its evidence sidecar.
- This synthetic browser test is not an EP01 capture. EP01 screenshots must not be generated until the actual EP01 event stream is connected and the exact message sequence has been validated.

## Desktop/window lifecycle

- `qq.conversation.open` creates and focuses a visible `qq2008-chat` desktop window.
- `qq.message.history.open` and `qq.message.history.search` create/focus a separate `qq2008-history` window.
- The screen renderer checks the device's window visibility, minimized state, and z-order. It does not display a conversation just because messages exist in the data model.
- `window.close` can close either generated window by its stable ID (`qq-chat:<conversation-id>` or `qq-history:<conversation-id>`).
- The desktop shell uses the 1024x768 logical canvas and scales to 1440x1080 output. The taskbar clock is read from the selected device state; it is not hardcoded into the screenshot.

## Automated browser validation

CI installs Playwright and Chromium and runs `qq2008-browser.test.mjs`. That test launches the actual capture script against a small synthetic fixture (not an episode), then checks the PNG signature, 1440x1080 metadata, SHA-256, and message/event lineage in the evidence sidecar.


## Composer send semantics

- The default local send shortcut is **Ctrl+Enter**, consistent with contemporary QQ usage documentation for the 2008 period.
- Plain Enter inserts a newline by default; Shift+Enter also inserts a newline.
- The local preference can explicitly switch the send shortcut to Enter through `qq.composer.send_shortcut.set`.
- The Send button always submits the visible non-empty draft.
- All outgoing direct and group messages must pass through the draft-gated submit path. A send event without a matching draft, without `sent_time`, or with text that differs from the visible draft is rejected.
- An unsent draft never receives `sent_time`; the timestamp is created only by the actual send event.


## Unified keyboard and pointer events

- `keyboard.type` and `keyboard.paste` can target a QQ conversation by `conversation_id`; they append to that device's unsent draft and retain the keyboard event ID as the latest draft source.
- `keyboard.backspace` removes a positive number of Unicode code points from the end of that draft. Cursor-position editing and selection replacement are not modeled yet.
- `pointer.double_click` records a two-click pointer state and target. Contact activation itself remains an explicit `qq.contact.double_click` event so the UI cannot infer a contact from screen coordinates.
- `pointer.drag` records start/end coordinates and can move a named, non-maximized desktop window by the pointer delta. `pointer.release` clears the pressed/dragging state.
- These are deterministic event/state behaviors, not an interactive desktop emulator. All actions are authored in the episode event stream.

## QQ file receive and local save

- Incoming transfer offer, accept, progress, complete, decline, cancel and failure are device-local events.
- `qq.file.save_as` is allowed only after a completed incoming transfer. It creates a local file record with transfer ID, originating event ID, local path and creation time; duplicate local IDs/paths and repeated saves are rejected.
- The current renderer displays the saved path. The model does not write real file bytes to the host filesystem; file content/materialization remains a separate renderer/export implementation task.


## QQ2008 offline file path

- The sender may create `qq.file.offline.offer` only when that device's last recorded contact presence is explicitly `offline`. The sender's record remains `offline_pending`; it does not fabricate a receiver-side arrival.
- A later `qq.file.offline.receive` event on a different registered device records the notification time separately from the original send time and creates an `offline_available` receiver record.
- The receiver may accept immediately, defer with `qq.file.defer`, accept later, or decline. The sender and receiver remain independent until an explicit event updates each side.
- This is an authored historical-behavior simulation. It does not contact QQ servers, infer a real network connection, or implement a seven-day expiry unless a future episode explicitly models a verified expiry rule.


## Shared keyboard event routing

- The same canonical keyboard event family now serves QQ and other applications.
- If a keyboard event supplies `conversation_id`, it is routed to the QQ composer draft model.
- Otherwise, `keyboard.type` and `keyboard.paste` can append to a named window data field (or the generic keyboard text buffer); `keyboard.backspace` removes Unicode code points from that field/buffer.
- `keyboard.key_down` and `keyboard.key_up` maintain the pressed-key set for deterministic modifier/key sequences.
- This is still an event/state model, not a live keyboard hook. Selection ranges, caret positions, IME composition and app-specific shortcuts are not implemented yet.
