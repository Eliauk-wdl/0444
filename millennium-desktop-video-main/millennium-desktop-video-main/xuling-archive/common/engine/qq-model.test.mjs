import test from "node:test";
import assert from "node:assert/strict";
import { applyQQEvent, createQQState, queryQQHistory, exportQQHistory } from "./qq-model.js";

function device() {
  return { files: [], qq: createQQState() };
}

test("outgoing and incoming messages are stored as separate device-local records", () => {
  let sender = applyQQEvent(device(), {
    id: "DRAFT-1", type: "qq.draft.update", at: 0, order: 0,
    payload: { conversation_id: "C-1", text: "在吗？" }
  });
  const sent = applyQQEvent(sender, {
    id: "SEND-1", type: "qq.message.send", at: 1, order: 0,
    world_time: { sent_time: "2008-11-01T19:46:38+08:00" },
    payload: { conversation_id: "C-1", message: { id: "M-1", conversation_id: "C-1", sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei", text: "在吗？" } }
  });
  assert.equal(sent.qq.conversations["C-1"].messages[0].direction, "outgoing");
  assert.equal(sent.qq.conversations["C-1"].messages[0].sent_time, "2008-11-01T19:46:38+08:00");
  assert.equal(sent.qq.drafts["C-1"], undefined);

  const received = applyQQEvent(device(), {
    id: "RECEIVE-1", type: "qq.message.receive", at: 2, order: 0,
    world_time: { sent_time: "2008-11-01T19:46:38+08:00", received_time: "2008-11-01T19:46:39+08:00" },
    payload: { message: { id: "M-1", conversation_id: "C-1", sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei", text: "在吗？" } }
  });
  assert.equal(received.qq.conversations["C-1"].messages[0].direction, "incoming");
  assert.equal(received.qq.conversations["C-1"].messages[0].received_time, "2008-11-01T19:46:39+08:00");
});

test("local history window reads the same message entities and supports search", () => {
  let state = device();
  state = applyQQEvent(state, {
    id: "R1", type: "qq.message.receive", at: 1, order: 0,
    world_time: { received_time: "2008-11-01T19:46:39+08:00" },
    payload: { message: { id: "M1", conversation_id: "C1", sender_account_id: "qq-wang-lei", text: "店门别关" } }
  });
  state = applyQQEvent(state, { id: "H1", type: "qq.message.history.open", at: 2, order: 0, payload: { conversation_id: "C1" } });
  assert.equal(state.qq.historyView.open, true);
  assert.deepEqual(state.qq.historyView.messageIds, ["M1"]);

  state = applyQQEvent(state, { id: "S1", type: "qq.message.history.search", at: 3, order: 0, payload: { conversation_id: "C1", query: "店门" } });
  assert.deepEqual(state.qq.historyView.messageIds, ["M1"]);
  state = applyQQEvent(state, { id: "S2", type: "qq.message.history.search", at: 4, order: 0, payload: { conversation_id: "C1", query: "后来拆了" } });
  assert.deepEqual(state.qq.historyView.messageIds, []);
});

test("unsent drafts have no server sent_time and can be deleted", () => {
  let state = device();
  state = applyQQEvent(state, {
    id: "D1", type: "qq.draft.update", at: 1, order: 0,
    world_time: { operator_action_time: "2008-11-01T19:47:00+08:00" },
    payload: { conversation_id: "C1", text: "这句话我没发。" }
  });
  assert.equal(state.qq.drafts.C1.text, "这句话我没发。");
  assert.equal("sent_time" in state.qq.drafts.C1, false);
  assert.throws(() => applyQQEvent(state, {
    id: "D2", type: "qq.draft.update", at: 2, order: 0,
    world_time: { sent_time: "2008-11-01T19:47:01+08:00" },
    payload: { conversation_id: "C1", text: "错误时间" }
  }), /must not have sent_time/);
  state = applyQQEvent(state, { id: "D3", type: "qq.draft.delete", at: 3, order: 0, payload: { conversation_id: "C1" } });
  assert.equal(state.qq.drafts.C1, undefined);
});

test("chat history export creates a traceable local text file", () => {
  let state = device();
  state = applyQQEvent(state, {
    id: "R1", type: "qq.message.receive", at: 1, order: 0,
    world_time: { received_time: "2008-11-01T19:46:39+08:00", displayed_time: "2008-11-01 19:46:39" },
    payload: { message: { id: "M1", conversation_id: "C1", sender_account_id: "qq-wang-lei", text: "在吗？" } }
  });
  state = applyQQEvent(state, {
    id: "EXPORT-1", type: "qq.message.history.export", at: 2, order: 0,
    world_time: { exported_time: "2008-11-01T19:50:00+08:00" },
    payload: { conversation_id: "C1", file: { id: "FILE-1", path: "records/chat.txt", filename: "chat.txt" } }
  });
  assert.equal(state.files[0].source_event_id, "EXPORT-1");
  assert.equal(state.files[0].source_conversation_id, "C1");
  assert.match(state.files[0].content, /在吗？/);
  assert.match(exportQQHistory(state.qq, "C1"), /在吗？/);
});

test("sent messages require sent_time and duplicate local message ids are rejected", () => {
  let state = device();
  state = applyQQEvent(state, {
    id: "DRAFT-MISSING-TIME", type: "qq.draft.update", at: 0, order: 0,
    payload: { conversation_id: "C1", text: "无时间" }
  });
  assert.throws(() => applyQQEvent(state, {
    id: "SEND-MISSING-TIME", type: "qq.message.send", at: 1, order: 0,
    payload: { message: { id: "M1", conversation_id: "C1", sender_account_id: "qq-li-dong", text: "无时间" } }
  }), /requires world_time.sent_time/);

  state = applyQQEvent(state, {
    id: "R1", type: "qq.message.receive", at: 1, order: 0,
    world_time: { received_time: "2008-11-01T19:46:39+08:00" },
    payload: { message: { id: "M1", conversation_id: "C1", sender_account_id: "qq-wang-lei", text: "重复" } }
  });
  assert.throws(() => applyQQEvent(state, {
    id: "R2", type: "qq.message.receive", at: 2, order: 0,
    world_time: { received_time: "2008-11-01T19:46:40+08:00" },
    payload: { message: { id: "M1", conversation_id: "C1", sender_account_id: "qq-wang-lei", text: "重复" } }
  }), /duplicate local QQ message id/);
});

test("draft append and backspace reconstruct character-by-character keyboard input", () => {
  let state = device();
  state = applyQQEvent(state, {
    id: "D1", type: "qq.draft.append", at: 1, order: 0,
    world_time: { operator_action_time: "2008-11-01T19:47:00+08:00" },
    payload: { conversation_id: "C1", text: "这句话" }
  });
  state = applyQQEvent(state, {
    id: "D2", type: "qq.draft.append", at: 2, order: 0,
    world_time: { operator_action_time: "2008-11-01T19:47:01+08:00" },
    payload: { conversation_id: "C1", text: "我没发。" }
  });
  assert.equal(state.qq.drafts.C1.text, "这句话我没发。");
  state = applyQQEvent(state, {
    id: "D3", type: "qq.draft.backspace", at: 3, order: 0,
    payload: { conversation_id: "C1", count: 1 }
  });
  assert.equal(state.qq.drafts.C1.text, "这句话我没发");
  assert.equal(state.qq.drafts.C1.source_event_id, "D3");
  assert.equal("sent_time" in state.qq.drafts.C1, false);
  assert.throws(() => applyQQEvent(state, {
    id: "D4", type: "qq.draft.backspace", at: 4, order: 0,
    payload: { conversation_id: "C1", count: 0 }
  }), /positive integer/);
});

test("default QQ2008 Ctrl+Enter sends a non-empty draft while Enter inserts a newline", () => {
  let state = applyQQEvent(device(), {
    id: "D1", type: "qq.draft.update", at: 1, order: 0,
    payload: { conversation_id: "C1", text: "第一行" }
  });
  state = applyQQEvent(state, {
    id: "ENTER-1", type: "qq.composer.enter", at: 2, order: 0,
    world_time: { operator_action_time: "2008-11-01T19:47:01+08:00" },
    payload: { conversation_id: "C1", key: "Enter" }
  });
  assert.equal(state.qq.drafts.C1.text, "第一行\n");
  assert.equal(state.qq.conversations.C1, undefined);
  state = applyQQEvent(state, {
    id: "CTRL-ENTER-1", type: "qq.composer.ctrl_enter", at: 3, order: 0,
    world_time: { sent_time: "2008-11-01T19:47:02+08:00" },
    payload: { conversation_id: "C1", key: "Enter", message: {
      id: "M1", conversation_id: "C1", sender_account_id: "me", text: "第一行\n"
    } }
  });
  assert.equal(state.qq.conversations.C1.messages[0].text, "第一行\n");
  assert.equal(state.qq.conversations.C1.messages[0].sent_time, "2008-11-01T19:47:02+08:00");
  assert.equal(state.qq.drafts.C1, undefined);
});

test("QQ send button sends the exact visible draft and rejects mismatched text", () => {
  let state = applyQQEvent(device(), {
    id: "D1", type: "qq.draft.update", at: 1, order: 0,
    payload: { conversation_id: "C1", text: "可发送内容" }
  });
  assert.throws(() => applyQQEvent(state, {
    id: "BAD-SEND", type: "qq.composer.send_button", at: 2, order: 0,
    world_time: { sent_time: "2008-11-01T19:48:00+08:00" },
    payload: { conversation_id: "C1", message: {
      id: "M1", sender_account_id: "me", text: "另一段内容"
    } }
  }), /exactly match the visible draft/);
  state = applyQQEvent(state, {
    id: "SEND", type: "qq.composer.send_button", at: 3, order: 0,
    world_time: { sent_time: "2008-11-01T19:48:01+08:00" },
    payload: { conversation_id: "C1", message: {
      id: "M1", sender_account_id: "me", text: "可发送内容"
    } }
  });
  assert.equal(state.qq.conversations.C1.messages[0].text, "可发送内容");
});

test("direct outgoing message event cannot bypass the unsent draft", () => {
  assert.throws(() => applyQQEvent(device(), {
    id: "SEND-WITHOUT-DRAFT", type: "qq.message.send", at: 1, order: 0,
    world_time: { sent_time: "2008-11-01T19:49:00+08:00" },
    payload: { conversation_id: "C1", message: {
      id: "M1", sender_account_id: "me", text: "不能绕过草稿"
    } }
  }), /cannot send an empty or missing QQ draft/);
});

test("QQ send shortcut can be changed locally to Enter", () => {
  let state = applyQQEvent(device(), {
    id: "SET", type: "qq.composer.send_shortcut.set", at: 1, order: 0,
    payload: { shortcut: "enter" }
  });
  state = applyQQEvent(state, {
    id: "DRAFT", type: "qq.draft.update", at: 2, order: 0,
    payload: { conversation_id: "C1", text: "按Enter发送" }
  });
  state = applyQQEvent(state, {
    id: "ENTER-SEND", type: "qq.composer.enter", at: 3, order: 0,
    world_time: { sent_time: "2008-11-01T19:50:00+08:00" },
    payload: { conversation_id: "C1", message: { id: "M1", sender_account_id: "me" } }
  });
  assert.equal(state.qq.conversations.C1.messages[0].text, "按Enter发送");
});


test("canonical keyboard type, paste and backspace events edit the QQ draft", () => {
  let state = device();
  state = applyQQEvent(state, {
    id: "KEY-TYPE-1", type: "keyboard.type", at: 1, order: 0,
    payload: { conversation_id: "C-KEY", text: "店门别关" }
  });
  assert.equal(state.qq.drafts["C-KEY"].text, "店门别关");
  state = applyQQEvent(state, {
    id: "KEY-PASTE-1", type: "keyboard.paste", at: 2, order: 0,
    payload: { conversation_id: "C-KEY", text: "，我马上回来。" }
  });
  assert.equal(state.qq.drafts["C-KEY"].text, "店门别关，我马上回来。");
  state = applyQQEvent(state, {
    id: "KEY-BACKSPACE-1", type: "keyboard.backspace", at: 3, order: 0,
    payload: { conversation_id: "C-KEY", count: 3 }
  });
  assert.equal(state.qq.drafts["C-KEY"].text, "店门别关，我马上回");
  assert.equal(state.qq.drafts["C-KEY"].source_event_id, "KEY-BACKSPACE-1");
});

test("keyboard QQ composer events reject missing conversation or invalid text", () => {
  assert.throws(() => applyQQEvent(device(), {
    id: "KEY-NO-CONV", type: "keyboard.type", at: 1, order: 0,
    payload: { text: "无会话" }
  }), /requires conversation_id/);
  assert.throws(() => applyQQEvent(device(), {
    id: "KEY-NO-TEXT", type: "keyboard.type", at: 1, order: 0,
    payload: { conversation_id: "C-KEY" }
  }), /draft append requires text/);
});


test("completed incoming QQ file can be saved locally with traceable origin", () => {
  let state = applyQQEvent(device(), {
    id: "OFFER", type: "qq.file.receive", at: 1, order: 0, device_id: "receiver",
    world_time: { sent_time: "2008-11-01T19:40:00+08:00", received_time: "2008-11-01T19:40:01+08:00" },
    payload: { transfer_id: "T-SAVE", conversation_id: "C-1", sender_account_id: "qq-a", recipient_account_id: "qq-b",
      file: { id: "F-ORIGIN", filename: "旧账.xls", size_bytes: 1024 },
      origin: { device_id: "sender", event_id: "OFFER-SEND", transfer_id: "T-SAVE" } }
  });
  state = applyQQEvent(state, { id: "ACCEPT", type: "qq.file.accept", at: 2, order: 0, payload: { transfer_id: "T-SAVE" } });
  state = applyQQEvent(state, { id: "PROGRESS", type: "qq.file.progress", at: 3, order: 0, payload: { transfer_id: "T-SAVE", transferred_bytes: 1024 } });
  state = applyQQEvent(state, { id: "COMPLETE", type: "qq.file.complete", at: 4, order: 0,
    world_time: { completed_time: "2008-11-01T19:40:10+08:00" }, payload: { transfer_id: "T-SAVE" } });
  state = applyQQEvent(state, { id: "SAVE-AS", type: "qq.file.save_as", at: 5, order: 0,
    world_time: { created_time: "2008-11-01T19:40:11+08:00" },
    payload: { transfer_id: "T-SAVE", file: { id: "F-LOCAL", path: "D:/接收文件/旧账.xls", filename: "旧账.xls" } } });
  assert.equal(state.files.length, 1);
  assert.equal(state.files[0].source_transfer_id, "T-SAVE");
  assert.equal(state.files[0].origin_event_id, "OFFER-SEND");
  assert.equal(state.qq.fileTransfers["T-SAVE"].saved_file.path, "D:/接收文件/旧账.xls");
});

test("QQ file save-as rejects incomplete and overwrite attempts", () => {
  let state = applyQQEvent(device(), {
    id: "OFFER", type: "qq.file.receive", at: 1, order: 0, device_id: "receiver",
    world_time: { sent_time: "2008-11-01T19:40:00+08:00", received_time: "2008-11-01T19:40:01+08:00" },
    payload: { transfer_id: "T-SAVE", conversation_id: "C-1", sender_account_id: "qq-a", recipient_account_id: "qq-b",
      file: { id: "F-ORIGIN", filename: "旧账.xls", size_bytes: 0 },
      origin: { device_id: "sender", event_id: "OFFER-SEND", transfer_id: "T-SAVE" } }
  });
  assert.throws(() => applyQQEvent(state, { id: "SAVE-EARLY", type: "qq.file.save_as", at: 2, order: 0,
    world_time: { created_time: "2008-11-01T19:40:02+08:00" },
    payload: { transfer_id: "T-SAVE", file: { id: "F-LOCAL", path: "D:/旧账.xls", filename: "旧账.xls" } }
  }), /only a completed incoming/);
  state = applyQQEvent(state, { id: "ACCEPT", type: "qq.file.accept", at: 2, order: 0, payload: { transfer_id: "T-SAVE" } });
  state = applyQQEvent(state, { id: "COMPLETE", type: "qq.file.complete", at: 3, order: 0,
    world_time: { completed_time: "2008-11-01T19:40:03+08:00" }, payload: { transfer_id: "T-SAVE" } });
  state = applyQQEvent(state, { id: "SAVE", type: "qq.file.save_as", at: 4, order: 0,
    world_time: { created_time: "2008-11-01T19:40:04+08:00" },
    payload: { transfer_id: "T-SAVE", file: { id: "F-LOCAL", path: "D:/旧账.xls", filename: "旧账.xls" } } });
  assert.throws(() => applyQQEvent(state, { id: "SAVE-OVERWRITE", type: "qq.file.save_as", at: 5, order: 0,
    world_time: { created_time: "2008-11-01T19:40:05+08:00" },
    payload: { transfer_id: "T-SAVE", file: { id: "F-OTHER", path: "D:/旧账.xls", filename: "旧账.xls" } }
  }), /already been saved locally/);
});
