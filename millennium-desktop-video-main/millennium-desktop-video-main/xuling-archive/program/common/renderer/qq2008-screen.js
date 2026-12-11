/**
 * Reconstruct a complete 4:3 desktop frame from one device's event history.
 * QQ windows are rendered only while their desktop window state is visible.
 */
import { deviceStateAt } from "../engine/season-runtime.js";
import { escapeHtml, renderQQConversationWindow, renderQQHistoryWindow, renderQQMainWindow, renderQQFileTransferWindow } from "./qq2008-renderer.js";

const WINDOW_KIND = Object.freeze({
  "qq2008-chat": "conversation",
  "qq2008-history": "history",
  "qq2008-main": "main",
  "qq2008-file-transfer": "file-transfer"
});

function renderDesktopIcon(icon, index) {
  const label = typeof icon === "string" ? icon : (icon.label || icon.name || icon.id || "项目");
  const x = Number.isFinite(icon?.x) ? icon.x : 24;
  const y = Number.isFinite(icon?.y) ? icon.y : 24 + index * 82;
  return `<div class="desktop-icon" style="left:${x}px;top:${y}px"><span class="desktop-icon-glyph">${escapeHtml(icon?.glyph || "▣")}</span><span>${escapeHtml(label)}</span></div>`;
}

export function renderQQScreenAt(episode, deviceId, seconds, options = {}) {
  const deviceState = deviceStateAt(episode, deviceId, seconds);
  const qqState = deviceState.qq;
  if (!qqState || !qqState.conversations) {
    throw new Error(`device ${deviceId} has no QQ state at ${seconds}s`);
  }

  const visibleQQWindows = (deviceState.zOrder || [])
    .map((id) => deviceState.windows?.[id])
    .filter((win) => win && win.visible && !win.minimized && WINDOW_KIND[win.app]);

  const requestedConversation = options.conversationId || qqState.activeConversationId;
  const selectedWindows = visibleQQWindows.filter((win) =>
    WINDOW_KIND[win.app] === "main" || WINDOW_KIND[win.app] === "file-transfer" ||
    !requestedConversation || win.data?.conversation_id === requestedConversation
  );
  if (!selectedWindows.length) {
    throw new Error("no visible QQ window at requested time");
  }

  const accounts = options.accounts || {};
  const currentAccountId = options.currentAccountId || null;
  const rendered = [];
  const messageIds = new Set();
  const eventIds = new Set();

  for (const win of selectedWindows) {
    const conversationId = win.data.conversation_id;
    const transferId = win.data.transfer_id;
    const conversation = qqState.conversations[conversationId];
    const kind = WINDOW_KIND[win.app];
    if (kind !== "main" && kind !== "file-transfer" && !conversation) throw new Error(`QQ window references missing conversation: ${conversationId}`);
    const common = { qqState, conversationId, accounts, currentAccountId };
    const inner = kind === "history"
      ? renderQQHistoryWindow(common)
      : kind === "main"
        ? renderQQMainWindow({ qqState, accounts, currentAccountId, title: win.title })
        : kind === "file-transfer"
          ? renderQQFileTransferWindow({ qqState, transferId, accounts })
          : renderQQConversationWindow(common);
    const geometry = win.maximized
      ? { x: 0, y: 0, width: 1024, height: 730 }
      : { x: win.x ?? 100, y: win.y ?? 60, width: win.width ?? 620, height: win.height ?? 500 };
    rendered.push(`<div class="desktop-window" data-window-id="${escapeHtml(win.id)}" style="left:${geometry.x}px;top:${geometry.y}px;width:${geometry.width}px;height:${geometry.height}px;z-index:${(deviceState.zOrder || []).indexOf(win.id) + 10}">${inner}</div>`);
    if (conversation) {
      for (const message of conversation.messages) {
        messageIds.add(message.id);
        if (message.source_event_id) eventIds.add(message.source_event_id);
      }
    }
    if (kind === "file-transfer") {
      const transfer = qqState.fileTransfers?.[transferId];
      if (transfer) {
        if (transfer.origin_event_id) eventIds.add(transfer.origin_event_id);
        for (const eventId of transfer.event_history || []) eventIds.add(eventId);
      }
    }
  }

  const wallpaper = deviceState.desktop?.wallpaper || "default";
  const icons = (deviceState.desktop?.icons || []).map(renderDesktopIcon).join("");
  const pointer = deviceState.pointer || {};
  const pointerMarkup = pointer.visible === false ? "" :
    `<div class="desktop-pointer ${pointer.click ? "is-clicking" : ""}" style="left:${Number(pointer.x) || 0}px;top:${Number(pointer.y) || 0}px" aria-hidden="true">➤</div>`;
  const clock = deviceState.taskbar?.clock || "";
  const html = `<main class="qq-desktop" data-device-id="${escapeHtml(deviceId)}" data-wallpaper-id="${escapeHtml(wallpaper)}">
    <div class="desktop-icons">${icons}</div>
    ${rendered.join("")}
    ${pointerMarkup}
    <footer class="xp-taskbar"><span class="xp-start"><b>⊞</b> 开始</span><div class="xp-taskbar-windows">${selectedWindows.map((win) => `<span>${escapeHtml(win.title || "QQ")}</span>`).join("")}</div><time class="xp-clock">${escapeHtml(clock)}</time></footer>
  </main>`;

  return {
    device_id: deviceId,
    at: seconds,
    conversation_id: requestedConversation || selectedWindows[0].data.conversation_id,
    visible_window_ids: selectedWindows.map((win) => win.id),
    source_message_ids: [...messageIds],
    source_event_ids: [...eventIds],
    system_clock: clock,
    html
  };
}
