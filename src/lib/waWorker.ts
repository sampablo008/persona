import "server-only";

import { env } from "@/lib/env";

export class WaWorkerError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "WaWorkerError";
  }
}

function workerBaseUrl(): string {
  const url = env.WA_WORKER_URL;
  if (!url) {
    throw new WaWorkerError("WA_WORKER_URL is not configured", 503);
  }
  return url.replace(/\/$/, "");
}

function workerHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    // ngrok free tier shows a browser interstitial unless this header is present.
    "ngrok-skip-browser-warning": "true",
  };
  if (env.WA_WORKER_SECRET) {
    headers.Authorization = `Bearer ${env.WA_WORKER_SECRET}`;
  }
  return headers;
}

export async function waWorkerFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${workerBaseUrl()}${path}`, {
    ...init,
    headers: { ...workerHeaders(), ...init?.headers },
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new WaWorkerError(
      (data as { error?: string }).error ?? `Worker error ${res.status}`,
      res.status,
    );
  }
  return data;
}

export function isWaWorkerConfigured(): boolean {
  return Boolean(env.WA_WORKER_URL?.trim());
}
