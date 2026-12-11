import test from "node:test";
import assert from "node:assert/strict";
import { applyQQEvent, createQQState } from "./qq-model.js";
import { renderQQHistoryWindow } from "../renderer/qq2008-renderer.js";

function initial() { return { files: [], qq: createQQState() }; }
function addMessage(state, i) {
  return applyQQEvent(state, {
    id: `RECV-${i}`, type: "qq.message.receive", at: i, order: 0,
    world_time: { received_time: `2008-11-01T19:00:${String(i).padStart(2,"0")}+08:00` },
    payload: { message: {
      id: `MSG-${i}`, conversation_id: "C-1",
      sender_account_id: "qq-wang-lei", text: `第${i}条记录`
    } }
  });
}

test("QQ history pagination selects stable pages without deleting the full local result set", () => {
  let state = initial();
  for (let i = 1; i <= 5; i++) state = addMessage(state, i);
  state = applyQQEvent(state, {
    id: "OPEN-HISTORY", type: "qq.message.history.open", at: 6, order: 0,
    payload: { conversation_id: "C-1", page_size: 2 }
  });
  assert.deepEqual(state.qq.historyView.visibleMessageIds, ["MSG-1", "MSG-2"]);
  assert.equal(state.qq.historyView.pageCount, 3);

  state = applyQQEvent(state, {
    id: "PAGE-2", type: "qq.message.history.page", at: 7, order: 0,
    payload: { conversation_id: "C-1", page: 1 }
  });
  assert.deepEqual(state.qq.historyView.visibleMessageIds, ["MSG-3", "MSG-4"]);
  assert.equal(state.qq.historyView.messageIds.length, 5);
  assert.equal(state.qq.historyView.page, 1);

  state = applyQQEvent(state, {
    id: "PAGE-3", type: "qq.message.history.page", at: 8, order: 0,
    payload: { conversation_id: "C-1", page: 2 }
  });
  assert.deepEqual(state.qq.historyView.visibleMessageIds, ["MSG-5"]);
});

test("history search resets to first page and the renderer shows only that page", () => {
  let state = initial();
  for (let i = 1; i <= 5; i++) state = addMessage(state, i);
  state = applyQQEvent(state, {
    id: "OPEN", type: "qq.message.history.open", at: 6, order: 0,
    payload: { conversation_id: "C-1", page_size: 2 }
  });
  state = applyQQEvent(state, {
    id: "PAGE", type: "qq.message.history.page", at: 7, order: 0,
    payload: { conversation_id: "C-1", page: 2 }
  });
  state = applyQQEvent(state, {
    id: "SEARCH", type: "qq.message.history.search", at: 8, order: 0,
    payload: { conversation_id: "C-1", query: "第2条" }
  });
  assert.equal(state.qq.historyView.page, 0);
  assert.deepEqual(state.qq.historyView.visibleMessageIds, ["MSG-2"]);
  const html = renderQQHistoryWindow({ qqState: state.qq, conversationId: "C-1" });
  assert.match(html, /第2条记录/);
  assert.doesNotMatch(html, /第1条记录/);
  assert.match(html, /第 1 \/ 1 页/);
});

test("history pagination rejects negative and out-of-range pages", () => {
  let state = initial();
  for (let i = 1; i <= 3; i++) state = addMessage(state, i);
  state = applyQQEvent(state, {
    id: "OPEN", type: "qq.message.history.open", at: 4, order: 0,
    payload: { conversation_id: "C-1", page_size: 2 }
  });
  assert.throws(() => applyQQEvent(state, {
    id: "BAD-NEG", type: "qq.message.history.page", at: 5, order: 0,
    payload: { conversation_id: "C-1", page: -1 }
  }), /non-negative integer/);
  assert.throws(() => applyQQEvent(state, {
    id: "BAD-RANGE", type: "qq.message.history.page", at: 5, order: 0,
    payload: { conversation_id: "C-1", page: 2 }
  }), /exceeds page count/);
});
