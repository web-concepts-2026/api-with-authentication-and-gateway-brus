import path from "node:path";
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { signToken, verifyToken } from "./jwt.js";

const now = () => Math.floor(Date.now() / 1000);

export function buildApp(env = process.env) {
  const app = Fastify();

  app.register(fastifyStatic, { root: path.join(import.meta.dirname, "public") });

  app.post("/auth", async (request, reply) => {
    const { login, password } = request.body ?? {};
    if (login !== env.USER_LOGIN || password !== env.USER_PASSWORD) {
      return reply.code(401).send({ error: "Invalid login or password" });
    }
    const iat = now();
    return { token: signToken({ login, iat, exp: iat + 15 * 60 }, env.JWT_SECRET) };
  });

  app.register(
    async (api) => {
      api.addHook("onRequest", async (request, reply) => {
        const [scheme, token] = (request.headers.authorization ?? "").split(" ");
        if (scheme !== "Bearer" || !verifyToken(token, env.JWT_SECRET, now())) {
          return reply.code(401).send({ error: "Unauthorized" });
        }
      });

      api.get("/products", async (request, reply) => {
        const query = new URLSearchParams(request.query);
        try {
          const response = await fetch(`${env.API_BASE_URL}/api/products?${query}`);
          if (!response.ok) throw new Error(response.status);
          return await response.json();
        } catch {
          return reply.code(502).send({ error: "External API is unavailable" });
        }
      });
    },
    { prefix: "/api" }
  );

  return app;
}
