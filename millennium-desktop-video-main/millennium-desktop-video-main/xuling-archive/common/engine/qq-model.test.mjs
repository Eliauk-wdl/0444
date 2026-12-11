import test from "node:test";
import assert from "node:assert/strict";
import { applyQQEvent, createQQState, queryQQHistory, exportQQHistory } from "./qq-model.js";

function device() {
  return { files: [], qq: createQQState() };
}

test("outgoing and incoming messages are stored as separate device-local records", () => {
  const sent = applyQQEvent(device(), {
    id: "SEND-1", type: "qq.message.send", at: 1, order: 0,
    world_time: { sent_time: "2008-11-01T19:46:38+08:00" },
    payload: { message: { id: "M-1", conversation_id: "C-1", sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei", text: "在吗？" } }
  });
  assert.equal(sent.qq.conversations["C-1"].messages[0].direction, "outgoing");
  assert.equal(sent.qq.conversations["C-1"].messages[0].sent_time, "2008-11-01T19:46:38+08:00");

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
