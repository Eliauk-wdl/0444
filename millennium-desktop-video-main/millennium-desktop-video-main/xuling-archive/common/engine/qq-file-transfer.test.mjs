import test from "node:test";
import assert from "node:assert/strict";
import { applyQQEvent, createQQState } from "./qq-model.js";
import { renderQQFileTransferWindow } from "../renderer/qq2008-renderer.js";

const sender = () => ({ files: [], qq: createQQState() });
const file = { id: "FILE-1", filename: "小卖部旧账.xls", size_bytes: 4096 };
const sentAt = "2008-11-01T19:50:00+08:00";
const receivedAt = "2008-11-01T19:50:03+08:00";

function event(id, type, device_id, payload, world_time = {}) {
  return { id, type, device_id, at: 1, order: 0, payload, world_time };
}

test("outgoing offer, receiver arrival, acceptance, progress and completion are explicit local events", () => {
  let out = applyQQEvent(sender(), event("OFFER-1", "qq.file.offer", "ld-pc", {
    transfer_id: "T-1", conversation_id: "C-1",
    sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei", file
  }, { sent_time: sentAt }));

  assert.equal(out.qq.fileTransfers["T-1"].direction, "outgoing");
  assert.equal(out.qq.fileTransfers["T-1"].status, "offered");
  assert.equal(out.windows["qq-file-transfer:T-1"].visible, true);

  let incoming = applyQQEvent(sender(), event("RECEIVE-1", "qq.file.receive", "wl-pc", {
    transfer_id: "T-1", conversation_id: "C-1",
    sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei",
    file, origin: { device_id: "ld-pc", event_id: "OFFER-1", transfer_id: "T-1" }
  }, { sent_time: sentAt, received_time: receivedAt }));
  assert.equal(incoming.qq.fileTransfers["T-1"].direction, "incoming");
  assert.equal(incoming.qq.fileTransfers["T-1"].status, "offered");

  incoming = applyQQEvent(incoming, event("ACCEPT-R", "qq.file.accept", "wl-pc", {
    transfer_id: "T-1"
  }, { operator_action_time: "2008-11-01T19:50:04+08:00" }));
  incoming = applyQQEvent(incoming, event("PROGRESS-R", "qq.file.progress", "wl-pc", {
    transfer_id: "T-1", transferred_bytes: 2048
  }, { event_time: "2008-11-01T19:50:05+08:00" }));
  assert.equal(incoming.qq.fileTransfers["T-1"].status, "transferring");
  assert.equal(incoming.qq.fileTransfers["T-1"].transferred_bytes, 2048);

  incoming = applyQQEvent(incoming, event("PROGRESS-R2", "qq.file.progress", "wl-pc", {
    transfer_id: "T-1", transferred_bytes: 4096
  }));
  incoming = applyQQEvent(incoming, event("COMPLETE-R", "qq.file.complete", "wl-pc", {
    transfer_id: "T-1"
  }, { completed_time: "2008-11-01T19:50:07+08:00" }));
  assert.equal(incoming.qq.fileTransfers["T-1"].status, "completed");
  assert.equal(incoming.qq.fileTransfers["T-1"].completed_time, "2008-11-01T19:50:07+08:00");
});

test("sender side remains independent until its own acceptance and progress events", () => {
  let out = applyQQEvent(sender(), event("OFFER-1", "qq.file.offer", "ld-pc", {
    transfer_id: "T-1", conversation_id: "C-1",
    sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei", file
  }, { sent_time: sentAt }));
  assert.equal(out.qq.fileTransfers["T-1"].status, "offered");
  out = applyQQEvent(out, event("ACCEPT-S", "qq.file.accept", "ld-pc", { transfer_id: "T-1" }));
  out = applyQQEvent(out, event("PROGRESS-S", "qq.file.progress", "ld-pc", { transfer_id: "T-1", transferred_bytes: 4096 }));
  out = applyQQEvent(out, event("COMPLETE-S", "qq.file.complete", "ld-pc", { transfer_id: "T-1" }, {
    completed_time: "2008-11-01T19:50:07+08:00"
  }));
  assert.equal(out.qq.fileTransfers["T-1"].status, "completed");
  assert.deepEqual(out.qq.fileTransfers["T-1"].event_history, ["OFFER-1", "ACCEPT-S", "PROGRESS-S", "COMPLETE-S"]);
});

test("file transfer renderer shows filename, local status and deterministic progress", () => {
  let state = applyQQEvent(sender(), event("OFFER-1", "qq.file.offer", "ld-pc", {
    transfer_id: "T-1", conversation_id: "C-1",
    sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei", file
  }, { sent_time: sentAt }));
  state = applyQQEvent(state, event("ACCEPT-1", "qq.file.accept", "ld-pc", { transfer_id: "T-1" }));
  state = applyQQEvent(state, event("PROGRESS-1", "qq.file.progress", "ld-pc", { transfer_id: "T-1", transferred_bytes: 2048 }));
  const html = renderQQFileTransferWindow({ qqState: state.qq, transferId: "T-1" });
  assert.match(html, /小卖部旧账\.xls/);
  assert.match(html, /正在传送/);
  assert.match(html, /50%/);
  assert.match(html, /data-transfer-status="transferring"/);
});

test("invalid file transfer transitions and progress are rejected", () => {
  let state = applyQQEvent(sender(), event("OFFER-1", "qq.file.offer", "ld-pc", {
    transfer_id: "T-1", conversation_id: "C-1",
    sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei", file
  }, { sent_time: sentAt }));
  assert.throws(() => applyQQEvent(state, event("PROGRESS-EARLY", "qq.file.progress", "ld-pc", {
    transfer_id: "T-1", transferred_bytes: 10
  })), /accepted or transferring/);
  state = applyQQEvent(state, event("ACCEPT-1", "qq.file.accept", "ld-pc", { transfer_id: "T-1" }));
  assert.throws(() => applyQQEvent(state, event("PROGRESS-OVER", "qq.file.progress", "ld-pc", {
    transfer_id: "T-1", transferred_bytes: 5000
  })), /within file size/);
  state = applyQQEvent(state, event("PROGRESS-1", "qq.file.progress", "ld-pc", {
    transfer_id: "T-1", transferred_bytes: 1024
  }));
  assert.throws(() => applyQQEvent(state, event("PROGRESS-BACK", "qq.file.progress", "ld-pc", {
    transfer_id: "T-1", transferred_bytes: 512
  })), /monotonic/);
  assert.throws(() => applyQQEvent(state, event("COMPLETE-EARLY", "qq.file.complete", "ld-pc", {
    transfer_id: "T-1"
  }, { completed_time: "2008-11-01T19:50:07+08:00" })), /before all bytes/);
});

test("incoming file offer requires a distinct origin device and valid chronology", () => {
  const base = {
    transfer_id: "T-1", conversation_id: "C-1",
    sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei",
    file, origin: { device_id: "ld-pc", event_id: "OFFER-1", transfer_id: "T-1" }
  };
  assert.throws(() => applyQQEvent(sender(), event("RECEIVE-1", "qq.file.receive", "ld-pc", base, {
    sent_time: sentAt, received_time: receivedAt
  })), /different device/);
  assert.throws(() => applyQQEvent(sender(), event("RECEIVE-2", "qq.file.receive", "wl-pc", base, {
    sent_time: sentAt, received_time: "not-a-date"
  })), /valid sent_time and received_time/);
});


test("file transfer failure is explicit, terminal and visible with its reason", () => {
  let state = applyQQEvent(sender(), event("OFFER-FAIL", "qq.file.offer", "ld-pc", {
    transfer_id: "T-FAIL", conversation_id: "C-1",
    sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei", file
  }, { sent_time: sentAt }));
  state = applyQQEvent(state, event("FAIL-1", "qq.file.fail", "ld-pc", {
    transfer_id: "T-FAIL", reason: "网络连接中断"
  }, { event_time: "2008-11-01T19:50:08+08:00" }));
  assert.equal(state.qq.fileTransfers["T-FAIL"].status, "failed");
  assert.equal(state.qq.fileTransfers["T-FAIL"].failure_reason, "网络连接中断");
  const html = renderQQFileTransferWindow({ qqState: state.qq, transferId: "T-FAIL" });
  assert.match(html, /传送失败/);
  assert.match(html, /网络连接中断/);
  assert.throws(() => applyQQEvent(state, event("CANCEL-AFTER-FAIL", "qq.file.cancel", "ld-pc", {
    transfer_id: "T-FAIL"
  })), /terminal or does not exist/);
});


test("offline file delivery waits for recipient presence and is separate across devices", () => {
  let senderState = sender();
  senderState = applyQQEvent(senderState, event("PRESENCE-OFFLINE", "qq.presence.update", "ld-pc", {
    account_id: "qq-wang-lei", status: "offline"
  }));
  senderState = applyQQEvent(senderState, event("OFFLINE-OFFER", "qq.file.offline.offer", "ld-pc", {
    transfer_id: "T-OFFLINE", conversation_id: "C-1",
    sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei", file
  }, { sent_time: sentAt }));
  assert.equal(senderState.qq.fileTransfers["T-OFFLINE"].status, "offline_pending");
  assert.equal(senderState.qq.fileTransfers["T-OFFLINE"].received_time, null);
  assert.throws(() => applyQQEvent(sender(), event("BAD-OFFER", "qq.file.offline.offer", "ld-pc", {
    transfer_id: "T-BAD", conversation_id: "C-1",
    sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei", file
  }, { sent_time: sentAt })), /known as offline/);

  let receiverState = sender();
  receiverState = applyQQEvent(receiverState, event("OFFLINE-NOTIFY", "qq.file.offline.receive", "wl-pc", {
    transfer_id: "T-OFFLINE", conversation_id: "C-1",
    sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei", file,
    origin: { device_id: "ld-pc", event_id: "OFFLINE-OFFER", transfer_id: "T-OFFLINE", sent_time: sentAt }
  }, { received_time: "2008-11-02T08:10:00+08:00" }));
  assert.equal(receiverState.qq.fileTransfers["T-OFFLINE"].status, "offline_available");
  assert.equal(receiverState.qq.fileTransfers["T-OFFLINE"].received_time, "2008-11-02T08:10:00+08:00");
  assert.equal(senderState.qq.fileTransfers["T-OFFLINE"].status, "offline_pending");
  receiverState = applyQQEvent(receiverState, event("DEFER", "qq.file.defer", "wl-pc", { transfer_id: "T-OFFLINE" }));
  assert.equal(receiverState.qq.fileTransfers["T-OFFLINE"].status, "deferred");
  receiverState = applyQQEvent(receiverState, event("ACCEPT-LATER", "qq.file.accept", "wl-pc", { transfer_id: "T-OFFLINE" }));
  assert.equal(receiverState.qq.fileTransfers["T-OFFLINE"].status, "accepted");
});

test("offline file notifications enforce origin device and timestamp chronology", () => {
  const payload = {
    transfer_id: "T-OFFLINE", conversation_id: "C-1",
    sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei", file,
    origin: { device_id: "ld-pc", event_id: "OFFLINE-OFFER", transfer_id: "T-OFFLINE", sent_time: sentAt }
  };
  assert.throws(() => applyQQEvent(sender(), event("SAME-DEVICE", "qq.file.offline.receive", "ld-pc", payload, {
    received_time: receivedAt
  })), /different device/);
  assert.throws(() => applyQQEvent(sender(), event("EARLY", "qq.file.offline.receive", "wl-pc", payload, {
    received_time: "2008-11-01T19:49:59+08:00"
  })), /not before sent_time/);
});


test("offline sender and receiver windows show distinct queue and availability states", () => {
  let out = sender();
  out = applyQQEvent(out, event("PRESENCE", "qq.presence.update", "ld-pc", {
    account_id: "qq-wang-lei", status: "offline"
  }));
  out = applyQQEvent(out, event("OFFLINE-OFFER", "qq.file.offline.offer", "ld-pc", {
    transfer_id: "T-OFFLINE", conversation_id: "C-1",
    sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei", file
  }, { sent_time: sentAt }));
  const senderHtml = renderQQFileTransferWindow({ qqState: out.qq, transferId: "T-OFFLINE" });
  assert.match(senderHtml, /等待好友上线/);

  let incoming = sender();
  incoming = applyQQEvent(incoming, event("OFFLINE-NOTIFY", "qq.file.offline.receive", "wl-pc", {
    transfer_id: "T-OFFLINE", conversation_id: "C-1",
    sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei", file,
    origin: { device_id: "ld-pc", event_id: "OFFLINE-OFFER", transfer_id: "T-OFFLINE", sent_time: sentAt }
  }, { received_time: receivedAt }));
  const receiverHtml = renderQQFileTransferWindow({ qqState: incoming.qq, transferId: "T-OFFLINE" });
  assert.match(receiverHtml, /离线文件待接收/);
});


test("sender can cancel a queued offline file but cannot decline on behalf of recipient", () => {
  let state = sender();
  state = applyQQEvent(state, event("PRESENCE", "qq.presence.update", "ld-pc", {
    account_id: "qq-wang-lei", status: "offline"
  }));
  state = applyQQEvent(state, event("OFFER", "qq.file.offline.offer", "ld-pc", {
    transfer_id: "T-CANCEL-OFFLINE", conversation_id: "C-1",
    sender_account_id: "qq-li-dong", recipient_account_id: "qq-wang-lei", file
  }, { sent_time: sentAt }));
  assert.throws(() => applyQQEvent(state, event("DECLINE-SENDER", "qq.file.decline", "ld-pc", {
    transfer_id: "T-CANCEL-OFFLINE"
  })), /terminal or does not exist/);
  state = applyQQEvent(state, event("CANCEL-SENDER", "qq.file.cancel", "ld-pc", {
    transfer_id: "T-CANCEL-OFFLINE"
  }));
  assert.equal(state.qq.fileTransfers["T-CANCEL-OFFLINE"].status, "cancelled");
});
