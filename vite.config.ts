import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import type { IncomingMessage, ServerResponse } from "node:http";
import { handleAuthChallenge, handleAuthLogout, handleAuthVerify } from "./server/handlers/auth";
import {
  handleCreateDrop,
  handleInboxDrops,
  handleMyDrops,
  handleDropResource,
  handleOpenDrop,
  handleUpdateSolanaTx,
} from "./server/handlers/drops";
import { handleFileDownload, handleFileUpload, isValidUploadToken } from "./server/backends/filesystem";
import { handleHealth } from "./server/handlers/health";
import { handleCleanupExpired } from "./server/handlers/cleanup";
import { startExpiredDropCleanup } from "./server/cleanup";

type ApiHandler = (request: Request) => Promise<Response>;

function apiHandlerFor(pathname: string, method: string): ApiHandler | null {
  const normalized = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;

  if (method === "GET" && normalized === "/api/health") return handleHealth;
  if ((method === "GET" || method === "POST") && normalized === "/api/cron/cleanup") return handleCleanupExpired;
  if (method === "POST" && normalized === "/api/auth/challenge") return handleAuthChallenge;
  if (method === "POST" && normalized === "/api/auth/verify") return handleAuthVerify;
  if (method === "POST" && normalized === "/api/auth/logout") return handleAuthLogout;
  if (method === "POST" && normalized === "/api/drops") return handleCreateDrop;
  if (method === "GET" && normalized === "/api/drops/mine") return handleMyDrops;
  if (method === "GET" && normalized === "/api/drops/inbox") return handleInboxDrops;
  if ((method === "GET" || method === "DELETE") && /^\/api\/drops\/[^/]+$/.test(normalized)) return handleDropResource;
  if (method === "POST" && /^\/api\/drops\/[^/]+\/open$/.test(normalized)) return handleOpenDrop;
  if (method === "POST" && /^\/api\/drops\/[^/]+\/solana$/.test(normalized)) return handleUpdateSolanaTx;
  if (method === "PUT" && /^\/api\/files\/upload\/[^/]+$/.test(normalized)) return handleFileUpload;
  if (method === "GET" && /^\/api\/files\/download\/[^/]+$/.test(normalized)) return handleFileDownload;
  return null;
}

async function readRequestBody(req: IncomingMessage, maxBytes = 1024 * 1024): Promise<Buffer | undefined> {
  if (!["POST", "PUT", "PATCH"].includes(req.method ?? "")) return undefined;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const part = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += part.length;
    if (size > maxBytes) throw new Error("Request body too large");
    chunks.push(part);
  }
  return chunks.length ? Buffer.concat(chunks) : undefined;
}

function addApiMiddleware(server: { middlewares: { use: (handler: (req: IncomingMessage & { originalUrl?: string }, res: ServerResponse, next: () => void) => Promise<void>) => void } }) {
      server.middlewares.use(async (req: IncomingMessage & { originalUrl?: string }, res: ServerResponse, next: () => void) => {
        const rawUrl = req.originalUrl || req.url || "";
        if (!rawUrl.startsWith("/api/")) {
          next();
          return;
        }

        const handler = apiHandlerFor(new URL(rawUrl, "http://localhost").pathname, req.method ?? "GET");
        if (!handler) {
          res.statusCode = 404;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify({ error: "API route not found" }));
          return;
        }

        try {
          const isFileUpload = (req.method ?? "") === "PUT" && rawUrl.startsWith("/api/files/upload/");
          if (isFileUpload) {
            const token = rawUrl.match(/^\/api\/files\/upload\/([^/?]+)/)?.[1];
            if (!isValidUploadToken(token ? decodeURIComponent(token) : null)) {
              res.statusCode = 401;
              res.setHeader("content-type", "application/json");
              res.end(JSON.stringify({ error: "Invalid or expired upload URL" }));
              return;
            }
          }
          const body = await readRequestBody(req, isFileUpload ? 52 * 1024 * 1024 : undefined);
          const headers = new Headers();
          for (const [key, value] of Object.entries(req.headers)) {
            if (Array.isArray(value)) headers.set(key, value.join(","));
            else if (value) headers.set(key, value);
          }

          const requestInit: RequestInit & { duplex?: "half" } = {
            method: req.method,
            headers,
            body,
          };
          const forwardedProtoHeader = req.headers["x-forwarded-proto"];
          const forwardedProto = Array.isArray(forwardedProtoHeader) ? forwardedProtoHeader[0] : forwardedProtoHeader;
          const forwardedProtocol = forwardedProto?.split(",")[0]?.trim();
          const protocol = forwardedProtocol === "https" ? "https" : "http";
          const request = new Request(new URL(rawUrl, `${protocol}://${req.headers.host ?? "localhost"}`), requestInit);
          const response = await handler(request);
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (error) {
          console.error("local api error", error);
          res.statusCode = 500;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify({ error: "Local API error" }));
        }
      });
}

function localApiPlugin(): Plugin {
  return {
    name: "teloshare-local-api",
    configureServer(server) {
      addApiMiddleware(server);
    },
    configurePreviewServer(server) {
      startExpiredDropCleanup();
      addApiMiddleware(server);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  for (const [key, value] of Object.entries(env)) {
    if (!process.env[key]) process.env[key] = value;
  }

  return {
  server: {
    host: "0.0.0.0",
    port: 5173,
    allowedHosts: true,
    hmr: {
      overlay: false,
      timeout: 15000,
    },
    watch: {
      usePolling: true,
      interval: 500,
      binaryInterval: 500,
    },
  },
  plugins: [localApiPlugin(), react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  };
});
