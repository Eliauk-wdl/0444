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


const transferStatusLabel = Object.freeze({
  offered: "等待接收",
  offline_pending: "等待好友上线",
  offline_available: "离线文件待接收",
  deferred: "稍后接收",
  accepted: "已接受",
  transferring: "正在传送",
  completed: "传送完成",
  declined: "对方拒绝",
  cancelled: "已取消",
  failed: "传送失败"
});

export function renderQQFileTransferWindow({ qqState, transferId, accounts = {} }) {
  if (!qqState || !qqState.fileTransfers) throw new TypeError("qqState.fileTransfers is required");
  const transfer = qqState.fileTransfers[transferId];
  if (!transfer) throw new Error(`QQ file transfer not found: ${transferId}`);
  const file = transfer.file || {};
  const size = file.size_bytes || 0;
  const bytes = transfer.transferred_bytes || 0;
  const percent = size > 0 ? Math.min(100, Math.floor(bytes / size * 100)) : (transfer.status === "completed" ? 100 : 0);
  const direction = transfer.direction === "outgoing" ? "发送给" : "来自";
  const peerId = transfer.direction === "outgoing" ? transfer.recipient_account_id : transfer.sender_account_id;
  const peer = accountLabel(accounts, peerId);
  const status = transferStatusLabel[transfer.status] || "状态未知";
  const formatBytes = (value) => value < 1024 ? `${value} B` : value < 1048576 ? `${(value / 1024).toFixed(1)} KB` : `${(value / 1048576).toFixed(2)} MB`;
  return `<section class="qq-window qq-file-transfer-window" data-window="file-transfer" data-transfer-id="${escapeHtml(transfer.id)}" data-transfer-status="${escapeHtml(transfer.status)}">
    <header class="qq-titlebar"><span class="qq-app-mark">Q</span><strong>${transfer.direction === "outgoing" ? "发送文件" : "接收文件"}</strong><span class="qq-window-controls">— □ ×</span></header>
    <div class="qq-file-transfer-heading">${direction} <strong>${escapeHtml(peer)}</strong></div>
    <div class="qq-file-transfer-body">
      <div class="qq-file-icon" aria-hidden="true">▤</div>
      <div class="qq-file-details"><strong>${escapeHtml(file.filename || "未命名文件")}</strong><span>${formatBytes(size)}</span><span>文件编号：${escapeHtml(file.id || "")}</span></div>
    </div>
    <div class="qq-file-progress"><div class="qq-file-progress-track"><span style="width:${percent}%"></span></div><div class="qq-file-progress-label"><span>${status}</span><span>${formatBytes(bytes)} / ${formatBytes(size)}（${percent}%）</span></div></div>
    <div class="qq-file-transfer-meta"><span>发送时间：${escapeHtml(transfer.sent_time || "未记录")}</span><span>接收时间：${escapeHtml(transfer.received_time || "未记录")}</span>${transfer.saved_file ? `<span class="qq-file-saved">已保存到：${escapeHtml(transfer.saved_file.path)}</span>` : ""}${transfer.failure_reason ? `<span class="qq-file-error">失败原因：${escapeHtml(transfer.failure_reason)}</span>` : ""}</div>
    <footer class="qq-file-transfer-footer"><span>本机传输记录</span><span>${escapeHtml(transfer.source_event_id || "")}</span></footer>
  </section>`;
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
  const draft = qqState.drafts?.[conversationId];
  const draftText = draft?.text || "";
  const sendShortcutLabel = qqState.composerSettings?.sendShortcut === "enter" ? "Enter" : "Ctrl+Enter";
  const composerStatus = draftText ? `草稿未发送 · ${sendShortcutLabel} 发送` : "消息来源：本机记录";
  return `<section class="qq-window qq-chat-window" data-window="conversation" data-conversation-id="${escapeHtml(conversationId)}">
    <header class="qq-titlebar"><span class="qq-app-mark">Q</span><strong>${escapeHtml(heading)}</strong><span class="qq-window-controls">— □ ×</span></header>
    <nav class="qq-toolbar" aria-label="聊天工具"><span>聊天</span><span>发送文件</span><span>聊天记录</span></nav>
    <div class="qq-chat-transcript" role="log" aria-label="聊天消息">${messages || '<div class="qq-empty">暂无聊天记录</div>'}</div>
    <div class="qq-composer" aria-label="消息输入区"><div class="qq-composer-tools">表情　截图　字体　抖动</div><textarea class="qq-composer-text" readonly aria-label="本机草稿" data-draft-source-event-id="${escapeHtml(draft?.source_event_id || "")}">${escapeHtml(draftText)}</textarea><div class="qq-send-row"><span>${escapeHtml(composerStatus)}</span><button type="button" ${draftText ? "" : "disabled"} data-send-enabled="${draftText ? "true" : "false"}">发送</button></div></div>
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
    ? new Set(history.visibleMessageIds || history.messageIds || [])
    : new Set(conversation.messages.map((message) => message.id));
  const messages = conversation.messages.filter((message) => ids.has(message.id));
  const heading = title || accountLabel(accounts, conversationId);
  const rows = messages.map((message) => messageMarkup(message, accounts, currentAccountId)).join("");
  return `<section class="qq-window qq-history-window" data-window="history" data-conversation-id="${escapeHtml(conversationId)}">
    <header class="qq-titlebar"><span class="qq-app-mark">Q</span><strong>消息记录 - ${escapeHtml(heading)}</strong><span class="qq-window-controls">— □ ×</span></header>
    <div class="qq-history-toolbar"><label>查找：<input type="text" value="${escapeHtml(history.query || "")}" readonly></label><span>记录数：${messages.length}</span></div>
    <div class="qq-chat-transcript qq-history-transcript" role="log" aria-label="本机聊天历史">${rows || '<div class="qq-empty">没有符合条件的本机记录</div>'}</div>
    <footer class="qq-history-footer"><span>本机聊天记录 · 不代表服务器端完整记录</span><span>第 ${(history.page || 0) + 1} / ${history.pageCount || 1} 页 · 共 ${(history.messageIds || messages.map((message) => message.id)).length} 条</span><span class="qq-history-page-controls">上一页　下一页</span></footer>
  </section>`;
}


export function renderQQMainWindow({ qqState, accounts = {}, currentAccountId = null, title = null }) {
  if (!qqState || !Array.isArray(qqState.contacts)) throw new TypeError("qqState.contacts is required");
  const groups = qqState.contactGroups || [];
  const query = String(qqState.mainView?.searchQuery || "").trim().toLocaleLowerCase();
  const filteredContacts = qqState.contacts.filter((contact) => {
    if (!query) return true;
    const account = accounts[contact.account_id] || {};
    const nickname = contact.nickname || account.nickname || account.display_name || "";
    return `${nickname} ${contact.account_id}`.toLocaleLowerCase().includes(query);
  });
  const grouped = new Map(groups.map((group) => [group.id, { group, contacts: [] }]));
  for (const contact of filteredContacts) {
    const key = contact.group_id || "ungrouped";
    if (!grouped.has(key)) grouped.set(key, { group: { id: key, name: key === "ungrouped" ? "未分组" : key }, contacts: [] });
    grouped.get(key).contacts.push(contact);
  }
  const sections = [...grouped.values()].map(({ group, contacts }) => {
    if (!contacts.length) return "";
    const rows = contacts.map((contact) => {
      const account = accounts[contact.account_id] || {};
      const nickname = contact.nickname || account.nickname || account.display_name || contact.account_id;
      const presence = qqState.presence[contact.account_id]?.status || contact.status || "unknown";
      const statusLabel = ({ online: "在线", offline: "离线", away: "离开", busy: "忙碌", invisible: "隐身", unknown: "状态未知" })[presence] || "状态未知";
      return `<li class="qq-contact" data-account-id="${escapeHtml(contact.account_id)}" data-presence="${escapeHtml(presence)}"><span class="qq-presence-dot"></span><span class="qq-contact-name">${escapeHtml(nickname)}</span><span class="qq-contact-status">${statusLabel}</span></li>`;
    }).join("");
    return `<section class="qq-contact-group"><h3>${escapeHtml(group.name || group.title || group.id)}<span>${contacts.length}</span></h3><ul>${rows}</ul></section>`;
  }).join("");
  const me = accounts[currentAccountId] || {};
  const ownPresence = qqState.presence[currentAccountId]?.status || "unknown";
  const ownStatusLabel = ({ online: "我在线上", offline: "离线", away: "离开", busy: "忙碌", invisible: "隐身", unknown: "状态未知" })[ownPresence] || "状态未知";
  const contactEmpty = query ? "没有找到匹配的联系人" : "暂无联系人";
  return `<section class="qq-window qq-main-window" data-window="main">
    <header class="qq-titlebar"><span class="qq-app-mark">Q</span><strong>${escapeHtml(title || me.nickname || "QQ")}</strong><span class="qq-window-controls">— □ ×</span></header>
    <div class="qq-main-profile"><span class="qq-avatar">Q</span><div class="qq-main-profile-text"><strong>${escapeHtml(me.nickname || currentAccountId || "未登录")}</strong><small>${escapeHtml(ownStatusLabel)} · 个人资料</small></div><span class="qq-main-profile-icons">✉　☆</span></div>
    <div class="qq-main-search"><span>查找联系人：</span><input type="text" readonly value="${escapeHtml(qqState.mainView?.searchQuery || "")}" placeholder="输入昵称或QQ号码" aria-label="联系人搜索"></div>
    <nav class="qq-main-tabs"><span class="active">好友</span><span>群</span><span>最近联系人</span></nav>
    <div class="qq-contact-list">${sections || `<div class="qq-empty">${contactEmpty}</div>`}</div>
    <footer class="qq-main-footer"><span>通讯录</span><span>QQ群</span><span>最近联系人</span><span>联系人状态为本机记录</span></footer>
  </section>`;
}

export { escapeHtml };
