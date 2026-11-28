import assert from "node:assert/strict";
import { test } from "node:test";
import { callsCookie, clearCookie, readCalls } from "../worker/calls";

const SECRET = "test-secret";
const header = (setCookie: string) => setCookie.split(";")[0]; // what the browser sends back

test("round-trips the called suspect ids", async () => {
  const c = await callsCookie(["priya", "jason"], SECRET, false);
  assert.deepEqual(await readCalls(`other=1; ${header(c)}`, SECRET), ["priya", "jason"]);
});

test("is a session cookie scoped to the site", async () => {
  const c = await callsCookie(["priya"], SECRET, false);
  assert.match(c, /^ddm_calls=/);
  assert.match(c, /Path=\//);
  assert.match(c, /HttpOnly/);
  assert.match(c, /SameSite=Lax/);
  assert.doesNotMatch(c, /Max-Age|Expires/);
  assert.doesNotMatch(c, /Secure/);
  assert.match(await callsCookie(["priya"], SECRET, true), /; Secure/);
});

test("rejects tampered ids", async () => {
  const sig = header(await callsCookie(["priya"], SECRET, false)).split(".").pop();
  assert.deepEqual(await readCalls(`ddm_calls=priya%2Cjason.${sig}`, SECRET), []);
  assert.deepEqual(await readCalls(`ddm_calls=.${sig}`, SECRET), []);
});

test("rejects a cookie signed with another secret", async () => {
  const c = await callsCookie(["priya"], "other", false);
  assert.deepEqual(await readCalls(header(c), SECRET), []);
});

test("treats missing or garbage cookies as no calls", async () => {
  assert.deepEqual(await readCalls(null, SECRET), []);
  assert.deepEqual(await readCalls("", SECRET), []);
  assert.deepEqual(await readCalls("ddm_calls=garbage", SECRET), []);
  assert.deepEqual(await readCalls("ddm_calls=%E0%A4%A.x", SECRET), []);
});

test("clearCookie expires it", () => {
  assert.match(clearCookie(false), /^ddm_calls=; .*Max-Age=0/);
  assert.match(clearCookie(true), /; Secure/);
});
