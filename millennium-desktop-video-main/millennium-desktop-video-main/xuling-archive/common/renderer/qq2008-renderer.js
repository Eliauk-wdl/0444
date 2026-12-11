/**
 * Deterministic QQ desktop-window HTML renderer.
 * It renders only device-local QQ state; it never creates messages.
 * Visual styling is a period-inspired baseline pending historical UI reference review.
 */
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[ch]));

function accountLabel(accounts, accountId) {
  const account = accounts?.[accountId];
  return account?.nickname || account?.display_name || account?.name || accountId || "未知联系人";
}

function displayTime(message) {
  const raw = message.displayed_time || message.sent_time || message.received_time;
  if (!raw) return "时间未记录";
  if (/^\d{4}-\d{2}-\d{2}T/.test(raw)) {
    const match = raw.match(/T(\d{2}:\d{2})(?::\d{2})?/);
    return match ? match[1] : raw;
  }
  return raw;
}

function messageMarkup(message, accounts, currentAccountId) {
  const outgoing = message.direction === "outgoing";
  const senderId = outgoing ? currentAccountId : message.sender_account_id;
  const sender = accountLabel(accounts, senderId);
  const text = escapeHtml(message.text).replace(/\n/g, "<br>");
  return `<article class="qq-message ${outgoing ? "is-outgoing" : "is-incoming"}" data-message-id="${escapeHtml(message.id)}" data-source-event-id="${escapeHtml(message.source_event_id)}">
    <div class="qq-message-meta"><span class="qq-message-sender">${escapeHtml(sender)}</span><time>${escapeHtml(displayTime(message))}</time></div>
    <div class="qq-message-body">${text}</div>
  </article>`;
}

export function renderQQConversationWindow({
  qqState,
  conversationId,
  accounts = {},
  currentAccountId = null,
  title = null
}) {
  if (!qqState || !qqState.conversations) throw new TypeError("qqState.conversations is required");
  const conversation = qqState.conversations[conversationId];
  if (!conversation) throw new Error(`QQ conversation not found: ${conversationId}`);
  const heading = title || conversation.participants.map((id) => accountLabel(accounts, id)).join("、") || conversationId;
  const messages = conversation.messages.map((message) =>
    messageMarkup(message, accounts, currentAccountId)
  ).join("");
  return `<section class="qq-window qq-chat-window" data-window="conversation" data-conversation-id="${escapeHtml(conversationId)}">
    <header class="qq-titlebar"><span class="qq-app-mark">Q</span><strong>${escapeHtml(heading)}</strong><span class="qq-window-controls">— □ ×</span></header>
    <nav class="qq-toolbar" aria-label="聊天工具"><span>聊天</span><span>发送文件</span><span>聊天记录</span></nav>
    <div class="qq-chat-transcript" role="log" aria-label="聊天消息">${messages || '<div class="qq-empty">暂无聊天记录</div>'}</div>
    <div class="qq-composer" aria-label="消息输入区"><div class="qq-composer-tools">表情　截图　字体　抖动</div><div class="qq-composer-placeholder">消息输入区由键盘事件驱动</div><div class="qq-send-row"><span>消息来源：本机记录</span><button type="button" disabled>发送</button></div></div>
  </section>`;
}

export function renderQQHistoryWindow({
  qqState,
  conversationId,
  accounts = {},
  currentAccountId = null,
  title = null
}) {
  if (!qqState || !qqState.conversations) throw new TypeError("qqState.conversations is required");
  const conversation = qqState.conversations[conversationId];
  if (!conversation) throw new Error(`QQ conversation not found: ${conversationId}`);
  const history = qqState.historyView || {};
  const ids = history.open && history.conversationId === conversationId
    ? new Set(history.messageIds || [])
    : new Set(conversation.messages.map((message) => message.id));
  const messages = conversation.messages.filter((message) => ids.has(message.id));
  const heading = title || accountLabel(accounts, conversationId);
  const rows = messages.map((message) => messageMarkup(message, accounts, currentAccountId)).join("");
  return `<section class="qq-window qq-history-window" data-window="history" data-conversation-id="${escapeHtml(conversationId)}">
    <header class="qq-titlebar"><span class="qq-app-mark">Q</span><strong>消息记录 - ${escapeHtml(heading)}</strong><span class="qq-window-controls">— □ ×</span></header>
    <div class="qq-history-toolbar"><label>查找：<input type="text" value="${escapeHtml(history.query || "")}" readonly></label><span>记录数：${messages.length}</span></div>
    <div class="qq-chat-transcript qq-history-transcript" role="log" aria-label="本机聊天历史">${rows || '<div class="qq-empty">没有符合条件的本机记录</div>'}</div>
    <footer class="qq-history-footer">本机聊天记录 · 不代表服务器端完整记录</footer>
  </section>`;
}

export { escapeHtml };
