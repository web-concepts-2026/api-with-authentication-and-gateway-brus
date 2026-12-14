import { test } from "node:test";
import assert from "node:assert/strict";
import { buildApp } from "../app.js";
import { signToken } from "../jwt.js";

const env = {
  USER_LOGIN: "admin",
  USER_PASSWORD: "secret-password",
  JWT_SECRET: "test-secret",
  API_BASE_URL: "https://external.test",
};

const authHeader = () => {
  const iat = Math.floor(Date.now() / 1000);
  return { authorization: `Bearer ${signToken({ login: "admin", iat, exp: iat + 900 }, env.JWT_SECRET)}` };
};

test("proxies the request with query params to the external API", async (t) => {
  const body = { data: [], pagination: { page: 2 } };
  const fetchStub = t.mock.method(globalThis, "fetch", async () => Response.json(body));

  const res = await buildApp(env).inject({ url: "/api/products?page=2&limit=10", headers: authHeader() });

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json(), body);
  assert.equal(fetchStub.mock.calls[0].arguments[0], "https://external.test/api/products?page=2&limit=10");
});

test("returns 401 without a token and does not call the external API", async (t) => {
  const fetchStub = t.mock.method(globalThis, "fetch", async () => Response.json({}));

  const res = await buildApp(env).inject({ url: "/api/products" });

  assert.equal(res.statusCode, 401);
  assert.equal(fetchStub.mock.callCount(), 0);
});

test("returns 502 when the external API fails", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    throw new Error("network down");
  });

  const res = await buildApp(env).inject({ url: "/api/products", headers: authHeader() });

  assert.equal(res.statusCode, 502);
  assert.deepEqual(res.json(), { error: "External API is unavailable" });
});
