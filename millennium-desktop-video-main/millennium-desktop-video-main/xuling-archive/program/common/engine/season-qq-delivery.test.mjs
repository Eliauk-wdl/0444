import test from "node:test";
import assert from "node:assert/strict";
import { deviceStateAt } from "./season-runtime.js";

const episode = {
  devices: ["sender-pc", "receiver-pc"],
  initial_state: { "sender-pc": {}, "receiver-pc": {} },
  events: [
    {
      id: "DRAFT-1", at: 0, order: 0, device_id: "sender-pc",
      type: "qq.draft.update",
      payload: { conversation_id: "C-1", text: "你好" }
    },
    {
      id: "SEND-1", at: 1, order: 0, device_id: "sender-pc",
      type: "qq.message.send",
      world_time: { sent_time: "2008-11-01T19:46:38+08:00" },
      payload: { message: {
        id: "MSG-1", conversation_id: "C-1",
        sender_account_id: "qq-a", recipient_account_id: "qq-b", text: "你好"
      } }
    },
    {
      id: "DELIVERY-1", at: 3, order: 0, device_id: "receiver-pc",
      type: "qq.message.deliver",
      world_time: {
        sent_time: "2008-11-01T19:46:38+08:00",
        received_time: "2008-11-01T19:46:41+08:00"
      },
      payload: {
        origin: {
          device_id: "sender-pc", event_id: "SEND-1", message_id: "MSG-1",
          delivery_id: "DEL-1", sent_time: "2008-11-01T19:46:38+08:00"
        },
        message: {
          id: "MSG-1", conversation_id: "C-1",
          sender_account_id: "qq-a", recipient_account_id: "qq-b", text: "你好"
        }
      }
    }
  ]
};

test("a sent message does not appear on another device until an explicit delivery event", () => {
  const senderBefore = deviceStateAt(episode, "sender-pc", 2);
  const receiverBefore = deviceStateAt(episode, "receiver-pc", 2);
  const receiverAfter = deviceStateAt(episode, "receiver-pc", 3);
  assert.equal(senderBefore.qq.conversations["C-1"].messages.length, 1);
  assert.equal(receiverBefore.qq.conversations["C-1"], undefined);
  assert.equal(receiverAfter.qq.conversations["C-1"].messages[0].source_event_id, "DELIVERY-1");
  assert.equal(receiverAfter.qq.conversations["C-1"].messages[0].origin_event_id, "SEND-1");
});
