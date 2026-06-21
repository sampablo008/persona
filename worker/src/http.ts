import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { SessionManager } from "./sessionManager.js";
import type { WorkerEnv } from "./env.js";
import { assertSendRateLimit } from "./sendRateLimit.js";

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(chunk as Buffer));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function json(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function unauthorized(res: ServerResponse) {
  json(res, 401, { error: "Unauthorized" });
}

function checkAuth(req: IncomingMessage, env: WorkerEnv): boolean {
  if (!env.WA_WORKER_SECRET) return true;
  const header = req.headers.authorization;
  if (header === `Bearer ${env.WA_WORKER_SECRET}`) return true;
  const secret = req.headers["x-worker-secret"];
  return secret === env.WA_WORKER_SECRET;
}

type RouteParams = { accountId?: string };

function matchRoute(
  method: string,
  pathname: string,
): { name: string; params: RouteParams } | null {
  const parts = pathname.split("/").filter(Boolean);

  if (method === "GET" && pathname === "/health") return { name: "health", params: {} };

  if (parts[0] === "accounts" && parts[1]) {
    const accountId = parts[1];
    if (method === "POST" && parts[2] === "connect") {
      return { name: "connect", params: { accountId } };
    }
    if (method === "GET" && parts[2] === "qr") {
      return { name: "qr", params: { accountId } };
    }
    if (method === "GET" && parts[2] === "status") {
      return { name: "status", params: { accountId } };
    }
    if (method === "POST" && parts[2] === "disconnect") {
      return { name: "disconnect", params: { accountId } };
    }
    if (method === "POST" && parts[2] === "send") {
      return { name: "send", params: { accountId } };
    }
    if (method === "POST" && parts[2] === "read") {
      return { name: "read", params: { accountId } };
    }
  }

  return null;
}

export function createHttpServer(
  env: WorkerEnv,
  sessions: SessionManager,
): ReturnType<typeof createServer> {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", `http://localhost`);
      const route = matchRoute(req.method ?? "GET", url.pathname);

      if (!route) {
        json(res, 404, { error: "Not found" });
        return;
      }

      if (route.name !== "health" && !checkAuth(req, env)) {
        unauthorized(res);
        return;
      }

      switch (route.name) {
        case "health":
          json(res, 200, { ok: true, service: "persona-wa-worker" });
          return;

        case "connect": {
          const result = await sessions.connect(route.params.accountId!);
          json(res, 200, result);
          return;
        }

        case "qr": {
          const qr = sessions.getQrDataUrl(route.params.accountId!);
          const status = sessions.getStatus(route.params.accountId!);
          json(res, 200, { status, qr });
          return;
        }

        case "status": {
          json(res, 200, { status: sessions.getStatus(route.params.accountId!) });
          return;
        }

        case "disconnect": {
          await sessions.disconnect(route.params.accountId!);
          json(res, 200, { ok: true });
          return;
        }

        case "send": {
          const raw = await readBody(req);
          const body = JSON.parse(raw) as {
            jid?: string;
            text?: string;
            quoted?: {
              waMessageId?: string;
              fromMe?: boolean;
              body?: string;
            };
          };
          if (!body.jid || !body.text) {
            json(res, 400, { error: "jid and text are required" });
            return;
          }
          try {
            assertSendRateLimit(route.params.accountId!);
          } catch (err) {
            const message = err instanceof Error ? err.message : "Rate limit exceeded";
            json(res, 429, { error: message });
            return;
          }
          const quoted =
            body.quoted && body.quoted.waMessageId
              ? {
                  waMessageId: body.quoted.waMessageId,
                  fromMe: Boolean(body.quoted.fromMe),
                  body: body.quoted.body,
                }
              : undefined;
          const result = await sessions.sendMessage(
            route.params.accountId!,
            body.jid,
            body.text,
            quoted,
          );
          json(res, 200, result);
          return;
        }

        case "read": {
          const raw = await readBody(req);
          const body = JSON.parse(raw) as { jid?: string };
          if (!body.jid) {
            json(res, 400, { error: "jid is required" });
            return;
          }
          await sessions.markRead(route.params.accountId!, body.jid);
          json(res, 200, { ok: true });
          return;
        }

        default:
          json(res, 404, { error: "Not found" });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Internal error";
      json(res, 500, { error: message });
    }
  });
}
