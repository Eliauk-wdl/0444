import test from "node:test";
import assert from "node:assert/strict";
import { applyQQEvent, createQQState } from "./qq-model.js";

const device = () => ({ files: [], qq: createQQState() });
const event = (id, type, payload, world_time = {}) => ({
  id, type, at: 1, order: 0, payload, world_time
});
const draft = (state, text = "你在吗？") => applyQQEvent(state, event(
  "DRAFT-1", "qq.draft.update", { conversation_id: "C-1", text },
  { operator_action_time: "2008-11-01T19:45:00+08:00" }
));
const message = { id: "M-1", conversation_id: "C-1", sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei" };

test("send button submits exactly the visible draft and clears the composer", () => {
  let state = draft(device());
  state = applyQQEvent(state, event("SEND-BTN-1", "qq.composer.send_button", {
    conversation_id: "C-1", message
  }, { sent_time: "2008-11-01T19:46:38+08:00" }));
  const sent = state.qq.conversations["C-1"].messages[0];
  assert.equal(sent.text, "你在吗？");
  assert.equal(sent.direction, "outgoing");
  assert.equal(sent.source_event_id, "SEND-BTN-1");
  assert.equal(sent.sent_time, "2008-11-01T19:46:38+08:00");
  assert.equal(state.qq.drafts["C-1"], undefined);
});

test("default Ctrl+Enter submits a draft; Enter and Shift+Enter insert newlines", () => {
  let state = draft(device(), "第一行");
  state = applyQQEvent(state, event("ENTER-1", "qq.composer.enter", {
    conversation_id: "C-1", key: "Enter"
  }, { operator_action_time: "2008-11-01T19:46:00+08:00" }));
  assert.equal(state.qq.drafts["C-1"].text, "第一行\n");
  assert.equal(state.qq.conversations["C-1"], undefined);

  state = applyQQEvent(state, event("SHIFT-ENTER-1", "qq.composer.enter", {
    conversation_id: "C-1", key: "Enter", shift: true
  }, { operator_action_time: "2008-11-01T19:46:01+08:00" }));
  assert.equal(state.qq.drafts["C-1"].text, "第一行\n\n");

  state = applyQQEvent(state, event("APPEND-1", "qq.draft.append", {
    conversation_id: "C-1", text: "第二行"
  }));
  state = applyQQEvent(state, event("CTRL-ENTER-1", "qq.composer.ctrl_enter", {
    conversation_id: "C-1", key: "Enter", message
  }, { sent_time: "2008-11-01T19:46:38+08:00" }));
  assert.equal(state.qq.conversations["C-1"].messages[0].text, "第一行\n\n第二行");
  assert.equal(state.qq.drafts["C-1"], undefined);
});

test("local QQ preference can switch sending back to Enter", () => {
  let state = applyQQEvent(device(), event("SET-ENTER", "qq.composer.send_shortcut.set", {
    shortcut: "enter"
  }));
  state = draft(state);
  state = applyQQEvent(state, event("ENTER-SEND", "qq.composer.enter", {
    conversation_id: "C-1", key: "Enter", message
  }, { sent_time: "2008-11-01T19:46:38+08:00" }));
  assert.equal(state.qq.conversations["C-1"].messages[0].text, "你在吗？");
});

test("composer cannot send without a non-empty draft or with mismatched text", () => {
  const noDraft = device();
  assert.throws(() => applyQQEvent(noDraft, event("SEND-1", "qq.composer.send_button", {
    conversation_id: "C-1", message
  }, { sent_time: "2008-11-01T19:46:38+08:00" })), /empty or missing QQ draft/);

  let state = draft(device(), "原文");
  assert.throws(() => applyQQEvent(state, event("SEND-2", "qq.composer.send_button", {
    conversation_id: "C-1", message: { ...message, text: "被替换的文字" }
  }, { sent_time: "2008-11-01T19:46:38+08:00" })), /exactly match the visible draft/);
  assert.equal(state.qq.drafts["C-1"].text, "原文");
});

test("composer submission requires an explicit sent_time", () => {
  const state = draft(device());
  assert.throws(() => applyQQEvent(state, event("SEND-3", "qq.composer.ctrl_enter", {
    conversation_id: "C-1", key: "Enter", message
  })), /sent_time/);
});
