/**
 * Deterministic, device-local QQ conversation and history model.
 *
 * Sender and receiver records are separate events on separate devices.
 * This module never invents delivery, server timestamps, or missing history.
 * File transfers are explicit, device-local state machines with traceable origins.
 * Main-panel search and contact double-click are replayed from episode events.
 */
const clone = (value) => JSON.parse(JSON.stringify(value));

export function createQQState(initial = {}) {
  return {
    accounts: clone(initial.accounts || {}),
    presence: clone(initial.presence || {}),
    contacts: clone(initial.contacts || []),
    contactGroups: clone(initial.contactGroups || []),
    conversations: clone(initial.conversations || {}),
    drafts: clone(initial.drafts || {}),
    fileTransfers: clone(initial.fileTransfers || {}),
    mainView: clone(initial.mainView || { searchQuery: "" }),
    activeConversationId: initial.activeConversationId || null,
    historyView: clone(initial.historyView || {
      open: false,
      conversationId: null,
      query: "",
      messageIds: []
    }),
    composerSettings: clone(initial.composerSettings || { sendShortcut: "ctrl_enter" })
  };
}

function ensureQQWindow(state, id, app, title, data = {}, geometry = {}) {
  state.windows ||= {};
  state.zOrder ||= [];
  state.taskbar ||= { clock: "00:00", activeWindow: null };
  state.windows[id] ||= {
    id, title, app, visible: true, minimized: false, maximized: false,
    x: 120, y: 70, width: 620, height: 500, data: {}
  };
  Object.assign(state.windows[id], {
    title, app, visible: true, minimized: false,
    ...geometry,
    data: { ...(state.windows[id].data || {}), ...data }
  });
  state.zOrder = state.zOrder.filter((item) => item !== id).concat(id);
  state.taskbar.activeWindow = id;
}

function ensureConversation(qq, conversationId, kind = "direct") {
  if (!conversationId || typeof conversationId !== "string") {
    throw new TypeError("conversation_id is required");
  }
  qq.conversations[conversationId] ||= {
    id: conversationId,
    kind,
    participants: [],
    messages: [],
    memberPresence: {}
  };
  if (kind === "group") qq.conversations[conversationId].kind = "group";
  return qq.conversations[conversationId];
}

function assertUniqueMessage(conversation, messageId) {
  if (!messageId || typeof messageId !== "string") {
    throw new TypeError("message.id is required");
  }
  if (conversation.messages.some((message) => message.id === messageId)) {
    throw new Error(`duplicate local QQ message id: ${messageId}`);
  }
}

function messageText(message) {
  if (typeof message.text === "string") return message.text;
  if (message.kind === "file" && typeof message.filename === "string") {
    return `[文件] ${message.filename}`;
  }
  return "";
}

function appendMessage(qq, event, direction, conversationKind = "direct") {
  const p = event.payload || {};
  const source = p.message;
  if (!source || typeof source !== "object") {
    throw new TypeError("QQ message event requires payload.message");
  }
  if (!source.sender_account_id || typeof source.sender_account_id !== "string") {
    throw new TypeError("QQ message requires sender_account_id");
  }
  const conversationId = source.conversation_id || p.conversation_id;
  const conversation = ensureConversation(qq, conversationId, conversationKind);
  assertUniqueMessage(conversation, source.id);

  const worldTime = event.world_time || {};
  if (direction === "outgoing" && !worldTime.sent_time) {
    throw new Error("sent QQ message requires world_time.sent_time");
  }
  if (direction === "incoming" && !worldTime.received_time) {
    throw new Error("received QQ message requires world_time.received_time");
  }

  const normalized = {
    id: source.id,
    conversation_id: conversationId,
    direction,
    sender_account_id: source.sender_account_id,
    recipient_account_id: source.recipient_account_id || null,
    group_id: source.group_id || (conversationKind === "group" ? conversationId : null),
    kind: source.kind || "text",
    text: messageText(source),
    filename: source.filename || null,
    sent_time: worldTime.sent_time || null,
    received_time: worldTime.received_time || null,
    displayed_time: worldTime.displayed_time || null,
    origin_device_id: source.origin_device_id || null,
    origin_message_id: source.origin_message_id || null,
    delivery_id: source.delivery_id || null,
    origin_event_id: source.origin_event_id || null,
    source_event_id: event.id,
    local_record: true
  };
  conversation.messages.push(normalized);
  qq.activeConversationId = conversationId;
  return normalized;
}


function submitDraft(qq, event, trigger) {
  const p = event.payload || {};
  const source = p.message;
  const conversationId = p.conversation_id || source?.conversation_id;
  if (!conversationId) throw new TypeError("QQ composer submit requires conversation_id");
  if (!["enter", "ctrl_enter", "button", "event"].includes(trigger)) {
    throw new Error("QQ composer trigger must be enter, ctrl_enter, button or event");
  }
  const draft = qq.drafts[conversationId];
  if (!draft || !draft.text) throw new Error("cannot send an empty or missing QQ draft");
  if (!source || typeof source !== "object" || !source.id || !source.sender_account_id) {
    throw new TypeError("QQ composer submit requires message.id and message.sender_account_id");
  }
  if (source.conversation_id && source.conversation_id !== conversationId) {
    throw new Error("QQ message conversation_id does not match the active draft");
  }
  if (typeof source.text === "string" && source.text !== draft.text) {
    throw new Error("QQ sent message text must exactly match the visible draft");
  }
  if (!event.world_time?.sent_time) {
    throw new Error("sent QQ message requires world_time.sent_time");
  }
  const sendEvent = {
    ...event,
    type: "qq.message.send",
    payload: {
      ...p,
      message: { ...source, conversation_id: conversationId, text: draft.text }
    }
  };
  const conversationKind = event.type === "qq.group.message.send" || p.kind === "group" ? "group" : "direct";
  const sent = appendMessage(qq, sendEvent, "outgoing", conversationKind);
  delete qq.drafts[conversationId];
  return sent;
}

function appendDeliveredMessage(qq, event) {
  const p = event.payload || {};
  const source = p.message || {};
  const origin = p.origin || {};
  const currentDeviceId = event.device_id;
  const required = ["device_id", "event_id", "message_id", "delivery_id", "sent_time"];
  for (const key of required) {
    if (typeof origin[key] !== "string" || !origin[key]) {
      throw new TypeError(`QQ delivery origin.${key} is required`);
    }
  }
  if (!currentDeviceId || origin.device_id === currentDeviceId) {
    throw new Error("QQ delivery must target a different registered device");
  }
  if (source.id !== origin.message_id) {
    throw new Error("delivered message id must match its origin message id");
  }
  if (event.world_time?.sent_time !== origin.sent_time) {
    throw new Error("delivery sent_time must match the originating send event");
  }
  const sent = Date.parse(origin.sent_time);
  const received = Date.parse(event.world_time?.received_time || "");
  if (!Number.isFinite(sent) || !Number.isFinite(received) || received < sent) {
    throw new Error("QQ delivery received_time must be valid and not precede sent_time");
  }
  const delivered = {
    ...source,
    origin_device_id: origin.device_id,
    origin_event_id: origin.event_id,
    origin_message_id: origin.message_id,
    delivery_id: origin.delivery_id
  };
  return appendMessage(qq, {
    ...event,
    payload: { ...p, message: delivered },
    world_time: { ...event.world_time, sent_time: origin.sent_time }
  }, "incoming", p.kind === "group" ? "group" : "direct");
}


function ensureFileTransferWindow(state, transfer, direction) {
  ensureQQWindow(
    state,
    `qq-file-transfer:${transfer.id}`,
    "qq2008-file-transfer",
    direction === "outgoing" ? "发送文件" : "接收文件",
    { transfer_id: transfer.id, conversation_id: transfer.conversation_id },
    { x: 220, y: 150, width: 520, height: 330 }
  );
}

function applyFileTransferEvent(state, qq, event) {
  const p = event.payload || {};
  const transferId = p.transfer_id;
  if (!transferId || typeof transferId !== "string") {
    throw new TypeError("QQ file transfer requires transfer_id");
  }
  const time = event.world_time || {};
  const existing = qq.fileTransfers[transferId];
  const setStatus = (transfer, status) => ({
    ...transfer,
    status,
    updated_time: time.operator_action_time || time.event_time || transfer.updated_time || null,
    source_event_id: event.id,
    event_history: [...(transfer.event_history || []), event.id]
  });

  switch (event.type) {
    case "qq.file.offline.offer": {
      if (existing) throw new Error(`duplicate QQ file transfer id: ${transferId}`);
      const file = p.file || {};
      if (!file.id || !file.filename || !Number.isInteger(file.size_bytes) || file.size_bytes < 0) {
        throw new TypeError("QQ offline file offer requires file.id, filename and non-negative integer size_bytes");
      }
      if (!p.conversation_id || !p.sender_account_id || !p.recipient_account_id) {
        throw new TypeError("QQ offline file offer requires conversation_id, sender_account_id and recipient_account_id");
      }
      if (qq.presence[p.recipient_account_id]?.status !== "offline") {
        throw new Error("QQ offline file offer requires the recipient to be locally known as offline");
      }
      if (!time.sent_time) throw new Error("QQ offline file offer requires world_time.sent_time");
      const transfer = {
        id: transferId, direction: "outgoing", delivery_mode: "offline",
        status: "offline_pending", conversation_id: p.conversation_id,
        sender_account_id: p.sender_account_id, recipient_account_id: p.recipient_account_id,
        file: clone(file), transferred_bytes: 0,
        sent_time: time.sent_time, received_time: null, completed_time: null,
        source_event_id: event.id, origin_device_id: event.device_id || null,
        event_history: [event.id]
      };
      qq.fileTransfers[transferId] = transfer;
      ensureFileTransferWindow(state, transfer, "outgoing");
      break;
    }
    case "qq.file.offline.receive": {
      if (existing) throw new Error(`duplicate local QQ file transfer id: ${transferId}`);
      const file = p.file || {};
      const origin = p.origin || {};
      if (!file.id || !file.filename || !Number.isInteger(file.size_bytes) || file.size_bytes < 0) {
        throw new TypeError("QQ offline file receive requires file.id, filename and non-negative integer size_bytes");
      }
      if (!p.conversation_id || !p.sender_account_id || !p.recipient_account_id) {
        throw new TypeError("QQ offline file receive requires conversation_id, sender_account_id and recipient_account_id");
      }
      if (!origin.device_id || !origin.event_id || origin.transfer_id !== transferId || !origin.sent_time) {
        throw new TypeError("QQ offline file receive requires matching origin device, event, transfer and sent_time");
      }
      if (!event.device_id || event.device_id === origin.device_id) {
        throw new Error("QQ offline file receive must be recorded on a different device");
      }
      const sentAt = Date.parse(origin.sent_time);
      const receivedAt = Date.parse(time.received_time || "");
      if (!Number.isFinite(sentAt) || !Number.isFinite(receivedAt) || receivedAt < sentAt) {
        throw new Error("QQ offline notification requires valid received_time not before sent_time");
      }
      const transfer = {
        id: transferId, direction: "incoming", delivery_mode: "offline",
        status: "offline_available", conversation_id: p.conversation_id,
        sender_account_id: p.sender_account_id, recipient_account_id: p.recipient_account_id,
        file: clone(file), transferred_bytes: 0,
        sent_time: origin.sent_time, received_time: time.received_time, completed_time: null,
        origin_device_id: origin.device_id, origin_event_id: origin.event_id,
        source_event_id: event.id, event_history: [event.id]
      };
      qq.fileTransfers[transferId] = transfer;
      ensureFileTransferWindow(state, transfer, "incoming");
      break;
    }
    case "qq.file.defer": {
      if (!existing || existing.direction !== "incoming" || existing.status !== "offline_available") {
        throw new Error("only an available offline QQ file can be deferred");
      }
      qq.fileTransfers[transferId] = setStatus(existing, "deferred");
      break;
    }
    case "qq.file.offer": {
      if (existing) throw new Error(`duplicate QQ file transfer id: ${transferId}`);
      const file = p.file || {};
      if (!file.id || !file.filename || !Number.isInteger(file.size_bytes) || file.size_bytes < 0) {
        throw new TypeError("QQ file offer requires file.id, filename and non-negative integer size_bytes");
      }
      if (!p.conversation_id || !p.sender_account_id || !p.recipient_account_id) {
        throw new TypeError("QQ file offer requires conversation_id, sender_account_id and recipient_account_id");
      }
      if (!time.sent_time) throw new Error("QQ file offer requires world_time.sent_time");
      const transfer = {
        id: transferId, direction: "outgoing", status: "offered",
        conversation_id: p.conversation_id,
        sender_account_id: p.sender_account_id,
        recipient_account_id: p.recipient_account_id,
        file: clone(file), transferred_bytes: 0,
        sent_time: time.sent_time, received_time: null, completed_time: null,
        source_event_id: event.id, origin_device_id: event.device_id || null,
        event_history: [event.id]
      };
      qq.fileTransfers[transferId] = transfer;
      ensureFileTransferWindow(state, transfer, "outgoing");
      break;
    }
    case "qq.file.receive": {
      if (existing) throw new Error(`duplicate local QQ file transfer id: ${transferId}`);
      const file = p.file || {};
      const origin = p.origin || {};
      if (!file.id || !file.filename || !Number.isInteger(file.size_bytes) || file.size_bytes < 0) {
        throw new TypeError("QQ file receive requires file.id, filename and non-negative integer size_bytes");
      }
      if (!p.conversation_id || !p.sender_account_id || !p.recipient_account_id) {
        throw new TypeError("QQ file receive requires conversation_id, sender_account_id and recipient_account_id");
      }
      if (!origin.device_id || !origin.event_id || !origin.transfer_id || origin.transfer_id !== transferId) {
        throw new TypeError("QQ file receive requires matching origin device_id, event_id and transfer_id");
      }
      if (!event.device_id || event.device_id === origin.device_id) {
        throw new Error("QQ file receive must be recorded on a different device from its origin");
      }
      const sentAt = Date.parse(time.sent_time || "");
      const receivedAt = Date.parse(time.received_time || "");
      if (!time.sent_time || !time.received_time || !Number.isFinite(sentAt) ||
          !Number.isFinite(receivedAt) || receivedAt < sentAt) {
        throw new Error("QQ file receive requires valid sent_time and received_time in order");
      }
      const transfer = {
        id: transferId, direction: "incoming", status: "offered",
        conversation_id: p.conversation_id,
        sender_account_id: p.sender_account_id,
        recipient_account_id: p.recipient_account_id,
        file: clone(file), transferred_bytes: 0,
        sent_time: time.sent_time, received_time: time.received_time, completed_time: null,
        origin_device_id: origin.device_id, origin_event_id: origin.event_id,
        source_event_id: event.id, event_history: [event.id]
      };
      qq.fileTransfers[transferId] = transfer;
      ensureFileTransferWindow(state, transfer, "incoming");
      break;
    }
    case "qq.file.accept": {
      if (!existing || !["offered", "offline_available", "deferred"].includes(existing.status)) {
        throw new Error("only an offered or available QQ file transfer can be accepted");
      }
      qq.fileTransfers[transferId] = setStatus(existing, "accepted");
      break;
    }
    case "qq.file.progress": {
      if (!existing || !["accepted", "transferring"].includes(existing.status)) {
        throw new Error("QQ file progress requires an accepted or transferring transfer");
      }
      const bytes = p.transferred_bytes;
      if (!Number.isInteger(bytes) || bytes < existing.transferred_bytes || bytes > existing.file.size_bytes) {
        throw new RangeError("QQ file progress must be monotonic and within file size");
      }
      if (existing.file.size_bytes === 0 && bytes !== 0) {
        throw new RangeError("zero-byte file cannot report transferred bytes");
      }
      qq.fileTransfers[transferId] = setStatus({ ...existing, transferred_bytes: bytes }, "transferring");
      break;
    }
    case "qq.file.complete": {
      if (!existing || !["accepted", "transferring"].includes(existing.status)) {
        throw new Error("QQ file completion requires an accepted or transferring transfer");
      }
      if (existing.transferred_bytes !== existing.file.size_bytes) {
        throw new Error("QQ file cannot complete before all bytes are transferred");
      }
      if (!time.completed_time) throw new Error("QQ file completion requires completed_time");
      qq.fileTransfers[transferId] = {
        ...setStatus(existing, "completed"),
        completed_time: time.completed_time
      };
      break;
    }
    case "qq.file.save_as": {
      if (!existing || existing.direction !== "incoming" || existing.status !== "completed") {
        throw new Error("only a completed incoming QQ file can be saved locally");
      }
      if (existing.saved_file) throw new Error("QQ received file has already been saved locally");
      const file = p.file || {};
      if (!file.id || !file.path || !file.filename) {
        throw new TypeError("QQ file save_as requires file.id, file.path and file.filename");
      }
      const createdTime = time.created_time || time.operator_action_time;
      if (!createdTime) throw new Error("QQ file save_as requires created_time or operator_action_time");
      state.files ||= [];
      const saved = {
        id: file.id, path: file.path, filename: file.filename,
        size_bytes: existing.file.size_bytes,
        mime_type: file.mime_type || "application/octet-stream",
        source_transfer_id: transferId, source_event_id: event.id,
        origin_event_id: existing.origin_event_id || null,
        created_time: createdTime
      };
      if (state.files.some((item) => item.id === saved.id || item.path === saved.path)) {
        throw new Error("QQ file save_as would overwrite an existing local file");
      }
      state.files.push(saved);
      qq.fileTransfers[transferId] = { ...setStatus(existing, "completed"), saved_file: saved };
      break;
    }
    case "qq.file.fail": {
      if (!existing || ["completed", "declined", "cancelled", "failed"].includes(existing.status)) {
        throw new Error("QQ file transfer cannot fail from its current state");
      }
      if (typeof p.reason !== "string" || !p.reason.trim()) {
        throw new TypeError("QQ file failure requires a non-empty reason");
      }
      qq.fileTransfers[transferId] = {
        ...setStatus(existing, "failed"),
        failure_reason: p.reason.trim()
      };
      break;
    }
    case "qq.file.decline":
    case "qq.file.cancel": {
      if (!existing || ["completed", "declined", "cancelled", "failed"].includes(existing.status) ||
          (event.type === "qq.file.decline" && existing.status === "offline_pending")) {
        throw new Error("QQ file transfer is already terminal or does not exist");
      }
      const status = event.type === "qq.file.decline" ? "declined" : "cancelled";
      qq.fileTransfers[transferId] = setStatus(existing, status);
      break;
    }
    default:
      return false;
  }
  const transfer = qq.fileTransfers[transferId];
  if (event.type === "qq.file.progress" || event.type === "qq.file.accept" || event.type === "qq.file.defer" ||
      event.type === "qq.file.complete" || event.type === "qq.file.save_as" || event.type === "qq.file.decline" ||
      event.type === "qq.file.cancel" || event.type === "qq.file.fail") {
    ensureFileTransferWindow(state, transfer, transfer.direction);
  }
  return true;
}

function getConversation(qq, conversationId) {
  const conversation = qq.conversations[conversationId];
  if (!conversation) throw new Error(`local QQ conversation not found: ${conversationId}`);
  return conversation;
}

export function queryQQHistory(qqState, conversationId, query = "") {
  const conversation = getConversation(qqState, conversationId);
  const needle = String(query).trim().toLocaleLowerCase();
  return conversation.messages.filter((message) =>
    !needle || message.text.toLocaleLowerCase().includes(needle)
  ).map((message) => clone(message));
}

export function exportQQHistory(qqState, conversationId) {
  const conversation = getConversation(qqState, conversationId);
  return conversation.messages.map((message) => {
    const directionLabel = message.direction === "outgoing" ? "我" : message.sender_account_id;
    const time = message.displayed_time || message.sent_time || message.received_time || "时间未记录";
    return `[${time}] ${directionLabel}: ${message.text}`;
  }).join("\n");
}

export function applyQQEvent(deviceState, event) {
  const type = event.type;
  const keyboardQQTypes = ["keyboard.type", "keyboard.backspace", "keyboard.paste"];
  if (!type.startsWith("qq.") && !keyboardQQTypes.includes(type)) return null;

  if (keyboardQQTypes.includes(type)) {
    const p = event.payload || {};
    if (!p.conversation_id) throw new TypeError(`${type} requires conversation_id for QQ composer input`);
    const translatedType = type === "keyboard.backspace" ? "qq.draft.backspace" : "qq.draft.append";
    const translatedPayload = type === "keyboard.backspace"
      ? { conversation_id: p.conversation_id, count: p.count ?? 1 }
      : { conversation_id: p.conversation_id, text: p.text };
    return applyQQEvent(deviceState, { ...event, type: translatedType, payload: translatedPayload });
  }

  const next = clone(deviceState);
  next.qq = createQQState(next.qq);
  const qq = next.qq;
  const p = event.payload || {};

  if (type.startsWith("qq.file.")) {
    if (!applyFileTransferEvent(next, qq, event)) return null;
    return next;
  }

  switch (type) {
    case "qq.main.open": {
      if (Array.isArray(p.contacts)) qq.contacts = clone(p.contacts);
      if (Array.isArray(p.groups)) qq.contactGroups = clone(p.groups);
      qq.mainView ||= { searchQuery: "" };
      qq.mainView.accountId = p.account_id || null;
      ensureQQWindow(next, "qq-main", "qq2008-main", p.title || "QQ", { account_id: p.account_id || null }, { x: 690, y: 70, width: 300, height: 620 });
      break;
    }
    case "qq.main.search": {
      qq.mainView ||= { searchQuery: "" };
      qq.mainView.searchQuery = String(p.query || "");
      if (!next.windows?.["qq-main"]) {
        ensureQQWindow(next, "qq-main", "qq2008-main", "QQ", { account_id: p.account_id || qq.mainView.accountId || null }, { x: 690, y: 70, width: 300, height: 620 });
      }
      break;
    }
    case "qq.contact.double_click":
    case "qq.contact.open": {
      const conversationId = p.conversation_id;
      ensureConversation(qq, conversationId, p.kind || "direct");
      if (Array.isArray(p.participants)) qq.conversations[conversationId].participants = clone(p.participants);
      qq.activeConversationId = conversationId;
      qq.historyView.open = false;
      ensureQQWindow(next, `qq-chat:${conversationId}`, "qq2008-chat", p.title || "QQ聊天", { conversation_id: conversationId });
      break;
    }
    case "qq.conversation.open": {
      const conversationId = p.conversation_id;
      ensureConversation(qq, conversationId, p.kind || "direct");
      qq.activeConversationId = conversationId;
      qq.historyView.open = false;
      ensureQQWindow(next, `qq-chat:${conversationId}`, "qq2008-chat", "QQ聊天", { conversation_id: conversationId });
      break;
    }
    case "qq.group.open": {
      const conversationId = p.group_id || p.conversation_id;
      ensureConversation(qq, conversationId, "group");
      qq.activeConversationId = conversationId;
      qq.historyView.open = false;
      ensureQQWindow(next, `qq-chat:${conversationId}`, "qq2008-chat", "QQ群聊天", { conversation_id: conversationId });
      break;
    }
    case "qq.message.send":
    case "qq.group.message.send":
      submitDraft(qq, event, "event");
      break;
    case "qq.composer.send_button":
      submitDraft(qq, event, "button");
      break;
    case "qq.composer.enter":
    case "qq.composer.ctrl_enter": {
      if (p.key !== undefined && p.key !== "Enter") {
        throw new Error("QQ composer keyboard event only accepts the Enter key");
      }
      const conversationId = p.conversation_id;
      if (!conversationId) throw new TypeError("QQ composer keyboard event requires conversation_id");
      const isCtrlEnter = type === "qq.composer.ctrl_enter";
      const shortcut = isCtrlEnter ? "ctrl_enter" : "enter";
      const settings = qq.composerSettings || { sendShortcut: "ctrl_enter" };
      if (p.shift !== true && settings.sendShortcut === shortcut) {
        submitDraft(qq, event, shortcut);
      } else {
        const previous = qq.drafts[conversationId]?.text || "";
        qq.drafts[conversationId] = {
          conversation_id: conversationId,
          text: previous + "\n",
          operator_action_time: event.world_time?.operator_action_time || null,
          source_event_id: event.id
        };
        qq.activeConversationId = conversationId;
      }
      break;
    }
    case "qq.composer.send_shortcut.set": {
      if (!["enter", "ctrl_enter"].includes(p.shortcut)) {
        throw new TypeError("QQ send shortcut must be enter or ctrl_enter");
      }
      qq.composerSettings = { ...(qq.composerSettings || {}), sendShortcut: p.shortcut };
      break;
    }
    case "qq.message.receive":
      appendMessage(qq, event, "incoming", p.kind === "group" ? "group" : "direct");
      break;
    case "qq.message.deliver":
      appendDeliveredMessage(qq, event);
      break;
    case "qq.group.message.send":
      appendMessage(qq, event, "outgoing", "group");
      break;
    case "qq.group.message.receive":
      appendMessage(qq, event, "incoming", "group");
      break;
    case "qq.draft.update": {
      const conversationId = p.conversation_id;
      if (!conversationId) throw new TypeError("draft update requires conversation_id");
      if (event.world_time?.sent_time || p.sent_time) {
        throw new Error("unsent QQ draft must not have sent_time");
      }
      qq.drafts[conversationId] = {
        conversation_id: conversationId,
        text: String(p.text ?? ""),
        operator_action_time: event.world_time?.operator_action_time || null,
        source_event_id: event.id
      };
      qq.activeConversationId = conversationId;
      break;
    }
    case "qq.draft.append":
    case "qq.draft.backspace": {
      const conversationId = p.conversation_id;
      if (!conversationId) throw new TypeError("draft edit requires conversation_id");
      const previous = qq.drafts[conversationId]?.text || "";
      if (type === "qq.draft.append" && typeof p.text !== "string") {
        throw new TypeError("draft append requires text");
      }
      if (type === "qq.draft.backspace" && p.count !== undefined &&
          (!Number.isInteger(p.count) || p.count < 1)) {
        throw new TypeError("draft backspace count must be a positive integer");
      }
      const previousChars = Array.from(previous);
      const nextText = type === "qq.draft.append"
        ? previous + p.text
        : previousChars.slice(0, -Math.min(p.count || 1, previousChars.length)).join("");
      qq.drafts[conversationId] = {
        conversation_id: conversationId,
        text: nextText,
        operator_action_time: event.world_time?.operator_action_time || null,
        source_event_id: event.id
      };
      qq.activeConversationId = conversationId;
      break;
    }
    case "qq.draft.delete": {
      const conversationId = p.conversation_id;
      if (!conversationId) throw new TypeError("draft delete requires conversation_id");
      delete qq.drafts[conversationId];
      break;
    }
    case "qq.presence.update": {
      if (!p.account_id || !p.status) {
        throw new TypeError("presence update requires account_id and status");
      }
      qq.presence[p.account_id] = {
        status: p.status,
        displayed_time: event.world_time?.displayed_time || null,
        source_event_id: event.id
      };
      break;
    }
    case "qq.group.member.status": {
      const conversationId = p.group_id || p.conversation_id;
      const conversation = ensureConversation(qq, conversationId, "group");
      if (!p.account_id || !p.status) {
        throw new TypeError("group member status requires account_id and status");
      }
      conversation.memberPresence[p.account_id] = {
        status: p.status,
        source_event_id: event.id
      };
      break;
    }
    case "qq.message.history.open": {
      const conversationId = p.conversation_id;
      const conversation = getConversation(qq, conversationId);
      const historyIds = conversation.messages.map((message) => message.id);
      const pageSize = Number.isInteger(p.page_size) && p.page_size > 0 ? p.page_size : 20;
      qq.historyView = {
        open: true,
        conversationId,
        query: "",
        messageIds: historyIds,
        visibleMessageIds: historyIds.slice(0, pageSize),
        page: 0,
        pageSize,
        pageCount: Math.max(1, Math.ceil(historyIds.length / pageSize))
      };
      ensureQQWindow(next, `qq-history:${conversationId}`, "qq2008-history", "消息记录", { conversation_id: conversationId }, { x: 180, y: 110, width: 620, height: 500 });
      break;
    }
    case "qq.message.history.search": {
      const conversationId = p.conversation_id || qq.historyView.conversationId;
      if (!conversationId) throw new TypeError("history search requires conversation_id");
      const query = String(p.query || "");
      const matches = queryQQHistory(qq, conversationId, query);
      const messageIds = matches.map((message) => message.id);
      const pageSize = qq.historyView.pageSize || 20;
      qq.historyView = {
        open: true,
        conversationId,
        query,
        messageIds,
        visibleMessageIds: messageIds.slice(0, pageSize),
        page: 0,
        pageSize,
        pageCount: Math.max(1, Math.ceil(messageIds.length / pageSize))
      };
      ensureQQWindow(next, `qq-history:${conversationId}`, "qq2008-history", "消息记录", { conversation_id: conversationId }, { x: 180, y: 110, width: 620, height: 500 });
      break;
    }
    case "qq.message.history.page": {
      const conversationId = p.conversation_id || qq.historyView.conversationId;
      if (!conversationId) throw new TypeError("history page requires conversation_id");
      const matches = queryQQHistory(qq, conversationId, qq.historyView.query || "");
      const messageIds = matches.map((message) => message.id);
      const pageSize = Number.isInteger(p.page_size) && p.page_size > 0
        ? p.page_size
        : (qq.historyView.pageSize || 20);
      const page = p.page ?? qq.historyView.page ?? 0;
      if (!Number.isInteger(page) || page < 0) {
        throw new RangeError("history page must be a non-negative integer");
      }
      const pageCount = Math.max(1, Math.ceil(messageIds.length / pageSize));
      if (page >= pageCount) {
        throw new RangeError(`history page ${page} exceeds page count ${pageCount}`);
      }
      const start = page * pageSize;
      qq.historyView = {
        open: true,
        conversationId,
        query: qq.historyView.query || "",
        messageIds,
        visibleMessageIds: messageIds.slice(start, start + pageSize),
        page,
        pageSize,
        pageCount
      };
      ensureQQWindow(next, `qq-history:${conversationId}`, "qq2008-history", "消息记录", { conversation_id: conversationId }, { x: 180, y: 110, width: 620, height: 500 });
      break;
    }
    case "qq.message.history.export": {
      const conversationId = p.conversation_id;
      const content = exportQQHistory(qq, conversationId);
      const file = p.file || {};
      if (!file.id || !file.path || !file.filename) {
        throw new TypeError("history export requires file.id, file.path and file.filename");
      }
      const exportedTime = event.world_time?.exported_time;
      if (!exportedTime) throw new Error("history export requires world_time.exported_time");
      next.files ||= [];
      next.files.push({
        id: file.id,
        path: file.path,
        filename: file.filename,
        mime_type: "text/plain",
        content,
        source_event_id: event.id,
        source_conversation_id: conversationId,
        exported_time: exportedTime,
        created_time: event.world_time?.created_time || exportedTime
      });
      break;
    }
    default:
      return null;
  }
  return next;
}
