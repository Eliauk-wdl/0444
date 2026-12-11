import test from "node:test";
import assert from "node:assert/strict";
import { renderQQConversationWindow, renderQQHistoryWindow } from "./qq2008-renderer.js";

const qqState = {
  conversations: {
    "C-1": {
      id: "C-1",
      kind: "direct",
      participants: ["qq-li-dong", "qq-wang-lei"],
      messages: [
        {
          id: "M-1", direction: "incoming", sender_account_id: "qq-wang-lei",
          text: "后来拆了", displayed_time: "2008-11-01 19:46:38",
          source_event_id: "EV-RECEIVE-1"
        },
        {
          id: "M-2", direction: "outgoing", sender_account_id: "qq-li-dong",
          text: "你确定？\n再看一遍", sent_time: "2008-11-01T19:47:00+08:00",
          source_event_id: "EV-SEND-2"
        }
      ]
    }
  },
  historyView: { open: true, conversationId: "C-1", query: "后来拆了", messageIds: ["M-1"] }
};
const accounts = {
  "qq-li-dong": { nickname: "猫冬" },
  "qq-wang-lei": { nickname: "磊子" }
};

test("conversation window renders only existing local messages with traceable ids", () => {
  const html = renderQQConversationWindow({
    qqState, conversationId: "C-1", accounts, currentAccountId: "qq-li-dong"
  });
  assert.match(html, /后来拆了/);
  assert.match(html, /EV-RECEIVE-1/);
  assert.match(html, /猫冬/);
  assert.match(html, /19:47/);
  assert.match(html, /data-window="conversation"/);
});

test("history window uses the history model's filtered message ids", () => {
  const html = renderQQHistoryWindow({ qqState, conversationId: "C-1", accounts });
  assert.match(html, /后来拆了/);
  assert.doesNotMatch(html, /你确定/);
  assert.match(html, /没有符合条件的本机记录|记录数：1/);
  assert.match(html, /不代表服务器端完整记录/);
});

test("message text is escaped before insertion into HTML", () => {
  const malicious = {
    conversations: {
      C: { id: "C", participants: [], messages: [{
        id: "M", direction: "incoming", sender_account_id: "x",
        text: "<img src=x onerror=alert(1)>", source_event_id: "E"
      }] }
    }
  };
  const html = renderQQConversationWindow({ qqState: malicious, conversationId: "C" });
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<img src=x/);
});

test("unknown conversations fail instead of rendering invented content", () => {
  assert.throws(() => renderQQConversationWindow({ qqState, conversationId: "missing" }), /not found/);
});
