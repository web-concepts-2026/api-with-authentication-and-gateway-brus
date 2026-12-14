import crypto from "node:crypto";

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const sign = (data, secret) => crypto.createHmac("sha256", secret).update(data).digest("base64url");

export function signToken(payload, secret) {
  const data = `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}`;
  return `${data}.${sign(data, secret)}`;
}

export function verifyToken(token, secret, nowInSeconds) {
  const parts = typeof token === "string" ? token.split(".") : [];
  if (parts.length !== 3) return null;
  const [header, body, signature] = parts;
  if (signature !== sign(`${header}.${body}`, secret)) return null;
  const payload = JSON.parse(Buffer.from(body, "base64url").toString());
  if (!(payload?.exp > nowInSeconds)) return null;
  return payload;
}
