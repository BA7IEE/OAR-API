import test from "node:test";
import assert from "node:assert/strict";
import { historyLimit, summarizeHistory } from "../src/history.ts";

const memberId = "demo_0001";
const createdAt = "2024-02-29T16:00:01.003Z";
const row = (revision, action = "update") => ({ memberId, revision, action, createdAt });
const read = payload => summarizeHistory(memberId, 101, payload);
const rejected = payload => assert.throws(() => read(payload), { message: "INVALID_HISTORY" });

test("only display fields survive, including when the server adds a new action", () => {
  const input = Object.freeze({
    ...row(4), actor: "synthetic", changes: { note: "redacted" }, ref: "never shown"
  });
  assert.deepEqual(read([input, row(2, "unknown action"), row(1, "__proto__")]), [
    { revision: 4, action: "update", createdAt },
    { revision: 2, action: "other", createdAt },
    { revision: 1, action: "other", createdAt }
  ]);
});

test("empty and full pages are valid but oversized responses are discarded", () => {
  assert.deepEqual(read([]), []);
  assert.equal(historyLimit, 100);
  assert.equal(read(Array.from({ length: 100 }, (_, i) => row(101 - i))).length, 100);
  rejected(Array.from({ length: 101 }, (_, i) => row(101 - i)));
});

test("reject the entire result on wrong member, wrong order or invalid version", () => {
  rejected([row(2), { ...row(1), memberId: "demo_0002" }]);
  rejected([row(1), row(2)]);
  rejected([row(2), row(2)]);
  for (const version of [102, null, false, 0, -1, 1.1, NaN, Infinity, "2", 2 ** 53]) {
    rejected([row(version)]);
  }
  assert.throws(() => summarizeHistory("", 1, []), /INVALID_HISTORY/);
  assert.throws(() => summarizeHistory(memberId, NaN, []), /INVALID_HISTORY/);
});

test("invalid dates, schema mismatches and holes are rejected", () => {
  for (const payload of [null, "[]", {}, [null], [[]], Array(1), [{}]]) rejected(payload);
  for (const action of [null, " ", 7, ["update"]]) rejected([row(1, action)]);
  for (const value of [
    null, 0, "2023-02-29T16:00:01.003Z", "2026-01-01T24:00:00.000Z",
    "2026-01-01T00:00:00", "2026-01-01T00:00:00.000+08:00", "invalid"
  ]) rejected([{ ...row(1), createdAt: value }]);
});

test("a prototype cannot supply missing response fields", () => {
  rejected([Object.create(row(1))]);
  rejected([Object.assign(Object.create({ memberId }), { createdAt, action: "update", revision: 1 })]);
});
