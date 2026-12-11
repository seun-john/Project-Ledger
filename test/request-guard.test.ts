// Bug 3 (cross-site writes) and DNS rebinding: a web page open in the same
// browser must not be able to create projects or record payments through the
// local API, and a hostile domain pointed at 127.0.0.1 must not read it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRequest } from "@/lib/request-guard";

const local = { host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000", contentType: "application/json" };

test("the app's own JSON requests are allowed", () => {
  assert.equal(checkRequest({ method: "POST", ...local }), null);
  assert.equal(checkRequest({ method: "PATCH", ...local, host: "localhost:3000", origin: "http://localhost:3000" }), null);
  assert.equal(checkRequest({ method: "DELETE", ...local, contentType: null }), null);
  assert.equal(checkRequest({ method: "GET", host: "127.0.0.1:3000", origin: null, contentType: null }), null);
  // Electron serves on a random port.
  assert.equal(checkRequest({ method: "PUT", host: "127.0.0.1:51234", origin: "http://127.0.0.1:51234", contentType: "application/json; charset=utf-8" }), null);
});

test("a text/plain POST from another site is rejected", () => {
  const reason = checkRequest({
    method: "POST",
    host: "127.0.0.1:3000",
    origin: "https://evil.example",
    contentType: "text/plain;charset=UTF-8",
  });
  assert.notEqual(reason, null);
});

test("a JSON body sent as text/plain is rejected even without an Origin header", () => {
  assert.notEqual(checkRequest({ method: "POST", host: "127.0.0.1:3000", origin: null, contentType: "text/plain" }), null);
  assert.notEqual(checkRequest({ method: "PUT", host: "127.0.0.1:3000", origin: null, contentType: null }), null);
});

test("a cross-site DELETE is rejected", () => {
  assert.notEqual(checkRequest({ method: "DELETE", host: "127.0.0.1:3000", origin: "https://evil.example", contentType: null }), null);
  assert.notEqual(checkRequest({ method: "DELETE", host: "127.0.0.1:3000", origin: "null", contentType: null }), null);
});

test("requests addressed to a non-local host name are rejected (DNS rebinding)", () => {
  assert.notEqual(checkRequest({ method: "GET", host: "evil.example:3000", origin: null, contentType: null }), null);
  assert.notEqual(checkRequest({ method: "GET", host: null, origin: null, contentType: null }), null);
  assert.equal(checkRequest({ method: "GET", host: "[::1]:3000", origin: null, contentType: null }), null);
});
