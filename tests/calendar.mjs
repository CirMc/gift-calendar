import test from "node:test";
import assert from "node:assert/strict";
import { demo, update, view, remaining } from "../calendar.js";
test("private surprises, dates, roles, uses and resets", () => {
  let s = demo();
  const act = (action, i, owner = false) =>
    (s = update(s, { action, i, rev: s.rev }, owner));
  assert.equal(view(s, false).items[0], null);
  assert.equal(view(s, false).letter, "");
  s.start = "2099-01-01";
  assert.throws(() => act("open", 0));
  s.start = "";
  act("open", 2);
  for (let i = 0; i < 3; i++) act("use", 2);
  assert.throws(() => act("use", 2));
  assert.throws(() => act("restart"));
  assert.throws(() => act("save"));
  assert.throws(() => update(s, { rev: 0, action: "open", i: 0 }, false));
  act("restart", 0, true);
  assert.equal(remaining(s, 2), 3);
  assert.equal(s.history.length, 3);
  s.items.forEach((g, i) => act("open", i));
  assert.equal(view(s, false).letter, s.letter);
});
