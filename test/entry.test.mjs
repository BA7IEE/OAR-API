import test from "node:test";
import assert from "node:assert/strict";
import { classifyEntry } from "../src/entry.ts";

test("seven kinds of management bookmark, with and without filters", () => {
  for (const path of [
    "members", "members/demo_0001", "members/demo_0001/history", "organizations",
    "verification", "statistics", "settings/self-fill"
  ]) {
    assert.equal(classifyEntry("#/" + path), "management");
    assert.equal(classifyEntry("#/" + path + "?search=example&next=//invalid"), "management");
  }
});

test("the registration form keeps its original owner", () => {
  assert.equal(classifyEntry("#/self-fill"), "self-fill");
  assert.equal(classifyEntry("#/self-fill?a=b"), "self-fill");
});

test("never treat a lookalike or another mobile route as an admin bookmark", () => {
  for (const hash of [
    undefined, null, false, {}, ["#/members"], "", "#/", "#/me", "#/receipt",
    "#/guide", "#/Members", "#/members/", "#/members/a", "#/members//history",
    "#/members/abcd%2Fefgh", "#/members/../members", "#/members/" + "x".repeat(81),
    "#/members/abcdefgh/history/more", "#/members\n", "#/members?\u0000",
    "#/members?" + "s".repeat(2048), "#//example.org", "#/%6dembers", "#/self-fill/edit"
  ]) assert.equal(classifyEntry(hash), "unmatched");
});

test("line separators and embedded control characters in filters are rejected", () => {
  for (const value of [0, 9, 10, 13, 31, 127, 8232, 8233]) {
    assert.equal(classifyEntry("#/statistics?q=" + String.fromCharCode(value)), "unmatched");
  }
});
