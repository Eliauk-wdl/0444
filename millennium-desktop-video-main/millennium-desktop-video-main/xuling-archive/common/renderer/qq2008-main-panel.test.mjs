import test from "node:test";
import assert from "node:assert/strict";
import { deviceStateAt } from "../engine/season-runtime.js";
import { renderQQScreenAt } from "./qq2008-screen.js";

const episode = {
  devices: ["PC-1"],
  primary_device_id: "PC-1",
  initial_state: { "PC-1": { qq: { presence: { "qq-friend-1": { status: "online" } } } } },
  events: [{
    id: "EV-MAIN-OPEN", at: 1, order: 0, device_id: "PC-1",
    type: "qq.main.open",
    payload: {
      account_id: "qq-owner",
      contacts: [
        { account_id: "qq-friend-1", nickname: "磊子", group_id: "friends" },
        { account_id: "qq-friend-2", nickname: "老同学", group_id: "friends" }
      ],
      groups: [{ id: "friends", name: "我的好友" }]
    }
  }]
};

test("QQ main panel is reconstructed from device-local contacts and presence", () => {
  const state = deviceStateAt(episode, "PC-1", 2);
  assert.equal(state.windows["qq-main"].visible, true);
  assert.equal(state.zOrder.at(-1), "qq-main");
  const frame = renderQQScreenAt(episode, "PC-1", 2, {
    currentAccountId: "qq-owner",
    accounts: { "qq-owner": { nickname: "猫冬" }, "qq-friend-1": { nickname: "磊子" } }
  });
  assert.deepEqual(frame.visible_window_ids, ["qq-main"]);
  assert.match(frame.html, /我的好友/);
  assert.match(frame.html, /磊子/);
  assert.match(frame.html, /data-presence="online"/);
  assert.match(frame.html, /猫冬/);
});

test("QQ main panel does not fabricate contacts when the source list is empty", () => {
  const emptyEpisode = {
    devices: ["PC-1"], initial_state: { "PC-1": {} }, events: [{
      id: "EV-MAIN", at: 1, order: 0, device_id: "PC-1",
      type: "qq.main.open", payload: { contacts: [], groups: [] }
    }]
  };
  const frame = renderQQScreenAt(emptyEpisode, "PC-1", 2);
  assert.match(frame.html, /暂无联系人/);
});


test("QQ main panel search filters only the local contact list without inventing results", () => {
  const searchedEpisode = {
    ...episode,
    events: [
      ...episode.events,
      {
        id: "EV-MAIN-SEARCH", at: 2, order: 0, device_id: "PC-1",
        type: "qq.main.search", payload: { query: "磊子" }
      }
    ]
  };
  const frame = renderQQScreenAt(searchedEpisode, "PC-1", 3, {
    currentAccountId: "qq-owner",
    accounts: {
      "qq-owner": { nickname: "猫冬" },
      "qq-friend-1": { nickname: "磊子" },
      "qq-friend-2": { nickname: "老同学" }
    }
  });
  assert.match(frame.html, /磊子/);
  assert.doesNotMatch(frame.html, /老同学/);
  assert.match(frame.html, /value="磊子"/);
});


test("double-clicking a local contact opens a separate chat window beside the main panel", () => {
  const openedEpisode = {
    ...episode,
    events: [
      ...episode.events,
      {
        id: "EV-CONTACT-DOUBLE-CLICK", at: 2, order: 0, device_id: "PC-1",
        type: "qq.contact.double_click",
        payload: {
          account_id: "qq-friend-1",
          conversation_id: "C-FRIEND-1",
          participants: ["qq-owner", "qq-friend-1"],
          title: "磊子"
        }
      }
    ]
  };
  const state = deviceStateAt(openedEpisode, "PC-1", 3);
  assert.equal(state.windows["qq-main"].visible, true);
  assert.equal(state.windows["qq-chat:C-FRIEND-1"].visible, true);
  assert.deepEqual(state.zOrder.slice(-2), ["qq-main", "qq-chat:C-FRIEND-1"]);
  assert.equal(state.taskbar.activeWindow, "qq-chat:C-FRIEND-1");
});
