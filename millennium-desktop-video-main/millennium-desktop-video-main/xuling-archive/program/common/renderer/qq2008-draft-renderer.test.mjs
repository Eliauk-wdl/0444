import test from "node:test";
import assert from "node:assert/strict";
import { renderQQScreenAt } from "./qq2008-screen.js";

const episode = {
  devices: ["PC-1"],
  primary_device_id: "PC-1",
  initial_state: { "PC-1": {} },
  events: [
    { id: "EV-MAIN", at: 1, order: 0, device_id: "PC-1", type: "qq.main.open",
      payload: { contacts: [{ account_id: "friend-1", nickname: "磊子", group_id: "friends" }], groups: [{ id: "friends", name: "我的好友" }] } },
    { id: "EV-CHAT", at: 2, order: 0, device_id: "PC-1", type: "qq.contact.open",
      payload: { conversation_id: "C-1", participants: ["friend-1"], title: "磊子" } },
    { id: "EV-DRAFT", at: 3, order: 0, device_id: "PC-1", type: "qq.draft.update",
      world_time: { operator_action_time: "2008-11-01T19:47:00+08:00" },
      payload: { conversation_id: "C-1", text: "这句话我没发。" } }
  ]
};

test("QQ composer reconstructs the unsent local draft without assigning a sent timestamp", () => {
  const frame = renderQQScreenAt(episode, "PC-1", 4, { accounts: { "friend-1": { nickname: "磊子" } } });
  assert.match(frame.html, /这句话我没发。/);
  assert.match(frame.html, /草稿未发送/);
  assert.match(frame.html, /data-draft-source-event-id="EV-DRAFT"/);
  assert.match(frame.html, /data-send-enabled="true"/);
  assert.match(frame.html, /Ctrl\+Enter 发送/);
  assert.deepEqual(frame.visible_window_ids, ["qq-main", "qq-chat:C-1"]);
});

test("QQ composer remains empty when no draft update event exists", () => {
  const frame = renderQQScreenAt(episode, "PC-1", 2.5);
  assert.match(frame.html, /消息来源：本机记录/);
  assert.match(frame.html, /data-send-enabled="false"/);
  assert.doesNotMatch(frame.html, /草稿未发送/);
});
