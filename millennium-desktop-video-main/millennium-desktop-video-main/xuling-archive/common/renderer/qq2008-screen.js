/**
 * Bridge from the season event runtime to the QQ window renderer.
 * A frame is rendered from episode events at a deterministic video time.
 */
import { deviceStateAt } from "../engine/season-runtime.js";
import { renderQQConversationWindow, renderQQHistoryWindow } from "./qq2008-renderer.js";

export function renderQQScreenAt(episode, deviceId, seconds, options = {}) {
  const deviceState = deviceStateAt(episode, deviceId, seconds);
  const qqState = deviceState.qq;
  if (!qqState || !qqState.conversations) {
    throw new Error(`device ${deviceId} has no QQ state at ${seconds}s`);
  }
  const conversationId = options.conversationId || qqState.activeConversationId;
  if (!conversationId) throw new Error("no active QQ conversation at requested time");
  const common = {
    qqState,
    conversationId,
    accounts: options.accounts || {},
    currentAccountId: options.currentAccountId || null,
    title: options.title || null
  };
  const windows = [renderQQConversationWindow(common)];
  if (options.includeHistory !== false && qqState.historyView?.open &&
      qqState.historyView.conversationId === conversationId) {
    windows.push(renderQQHistoryWindow(common));
  }
  return {
    device_id: deviceId,
    at: seconds,
    conversation_id: conversationId,
    source_message_ids: qqState.conversations[conversationId].messages.map((message) => message.id),
    source_event_ids: qqState.conversations[conversationId].messages.map((message) => message.source_event_id),
    html: windows.join("\n")
  };
}
