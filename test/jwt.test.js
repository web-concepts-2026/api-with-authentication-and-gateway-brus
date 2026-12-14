import { test } from "node:test";
import assert from "node:assert/strict";
import { signToken, verifyToken } from "../jwt.js";

const secret = "test-secret";
const payload = { login: "admin", iat: 1000, exp: 1900 };

test("valid token returns its payload", () => {
  assert.deepEqual(verifyToken(signToken(payload, secret), secret, 1500), payload);
});

test("expired token is rejected", () => {
  assert.equal(verifyToken(signToken(payload, secret), secret, 1900), null);
});

test("token signed with another secret is rejected", () => {
  assert.equal(verifyToken(signToken(payload, "other-secret"), secret, 1500), null);
});

test("tampered payload is rejected", () => {
  const [header, , signature] = signToken(payload, secret).split(".");
  const body = Buffer.from(JSON.stringify({ ...payload, login: "hacker" })).toString("base64url");
  assert.equal(verifyToken(`${header}.${body}.${signature}`, secret, 1500), null);
});

test("malformed token is rejected", () => {
  assert.equal(verifyToken("not-a-token", secret, 1500), null);
  assert.equal(verifyToken(undefined, secret, 1500), null);
});
