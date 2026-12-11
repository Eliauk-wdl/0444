import test from "node:test";
import assert from "node:assert/strict";
import { applyQQEvent, createQQState } from "./qq-model.js";

const device = () => ({ files: [], qq: createQQState() });
const sentAt = "2008-11-01T19:46:38+08:00";
const receivedAt = "2008-11-01T19:46:41+08:00";

test("delivery event records the origin and delivery separately on the receiving device", () => {
  const state = applyQQEvent(device(), {
    id: "DELIVERY-1", type: "qq.message.deliver", at: 3, order: 0,
    device_id: "wang-lei-home-pc",
    world_time: { sent_time: sentAt, received_time: receivedAt },
    payload: {
      origin: {
        device_id: "li-dong-home-pc",
        event_id: "SEND-1",
        message_id: "MSG-1",
        delivery_id: "DEL-1",
        sent_time: sentAt
      },
      message: {
        id: "MSG-1", conversation_id: "C-1",
        sender_account_id: "qq-li-dong",
        recipient_account_id: "qq-wang-lei",
        text: "店门别关"
      }
    }
  });
  const message = state.qq.conversations["C-1"].messages[0];
  assert.equal(message.direction, "incoming");
  assert.equal(message.sent_time, sentAt);
  assert.equal(message.received_time, receivedAt);
  assert.equal(message.origin_device_id, "li-dong-home-pc");
  assert.equal(message.origin_event_id, "SEND-1");
  assert.equal(message.origin_message_id, "MSG-1");
  assert.equal(message.delivery_id, "DEL-1");
  assert.equal(message.source_event_id, "DELIVERY-1");
});

test("delivery rejects missing provenance, mismatched ids and impossible receive times", () => {
  const base = {
    id: "DELIVERY-2", type: "qq.message.deliver", at: 3, order: 0,
    device_id: "wang-lei-home-pc",
    world_time: { sent_time: sentAt, received_time: receivedAt },
    payload: {
      origin: { device_id: "li-dong-home-pc", event_id: "SEND-1", message_id: "MSG-1", delivery_id: "DEL-1", sent_time: sentAt },
      message: { id: "MSG-1", conversation_id: "C-1", sender_account_id: "qq-li-dong", text: "你好" }
    }
  };
  assert.throws(() => applyQQEvent(device(), { ...base, payload: { ...base.payload, origin: { ...base.payload.origin, event_id: "" } } }), /origin.event_id is required/);
  assert.throws(() => applyQQEvent(device(), { ...base, payload: { ...base.payload, message: { ...base.payload.message, id: "OTHER" } } }), /match its origin message id/);
  assert.throws(() => applyQQEvent(device(), { ...base, world_time: { sent_time: sentAt, received_time: "2008-11-01T19:46:30+08:00" } }), /not precede sent_time/);
  assert.throws(() => applyQQEvent(device(), { ...base, device_id: "li-dong-home-pc" }), /different registered device/);
});
