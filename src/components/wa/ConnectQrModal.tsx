"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { WaSessionStatus } from "@/schemas/wa";

type ConnectQrModalProps = {
  accountId: string;
  accountLabel: string;
  open: boolean;
  onClose: () => void;
  onConnected: () => void;
};

export function ConnectQrModal({
  accountId,
  accountLabel,
  open,
  onClose,
  onConnected,
}: ConnectQrModalProps) {
  const [qr, setQr] = useState<string | null>(null);
  const [status, setStatus] = useState<WaSessionStatus | string>("connecting");
  const [error, setError] = useState<string | null>(null);

  const onConnectedRef = useRef(onConnected);
  onConnectedRef.current = onConnected;

  const connectStartedRef = useRef(false);

  const poll = useCallback(async () => {
    const res = await fetch(`/api/wa/accounts/${accountId}/qr`);
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      throw new Error(data.error ?? "Failed to load QR");
    }
    const data = (await res.json()) as { status: WaSessionStatus; qr: string | null };
    setStatus(data.status);
    if (data.qr) setQr(data.qr);
    if (data.status === "connected") {
      onConnectedRef.current();
    }
  }, [accountId]);

  useEffect(() => {
    if (!open) {
      connectStartedRef.current = false;
      return;
    }
    if (connectStartedRef.current) return;
    connectStartedRef.current = true;

    setQr(null);
    setError(null);
    setStatus("connecting");

    async function start() {
      try {
        const connectRes = await fetch(`/api/wa/accounts/${accountId}/connect`, {
          method: "POST",
        });
        if (!connectRes.ok) {
          const data = (await connectRes.json()) as { error?: string };
          throw new Error(data.error ?? "Failed to start connection");
        }
        const connectData = (await connectRes.json()) as {
          status: WaSessionStatus;
          qr?: string | null;
        };
        setStatus(connectData.status);
        if (connectData.qr) setQr(connectData.qr);
        if (connectData.status === "connected") onConnectedRef.current();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Connection failed");
      }
    }

    void start();
  }, [open, accountId]);

  useEffect(() => {
    if (!open || status === "connected" || error) return;

    void poll().catch((err) =>
      setError(err instanceof Error ? err.message : "Poll failed"),
    );

    const interval = setInterval(() => {
      poll().catch((err) => setError(err instanceof Error ? err.message : "Poll failed"));
    }, 2500);

    return () => clearInterval(interval);
  }, [open, status, error, poll]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-labelledby="qr-dialog-title"
        className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="qr-dialog-title" className="text-lg font-semibold">
              Link WhatsApp
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{accountLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="mt-6 flex flex-col items-center gap-4">
          {error ? (
            <p className="text-center text-sm text-red-600 dark:text-red-400">{error}</p>
          ) : status === "connected" ? (
            <p className="text-center text-sm text-emerald-600 dark:text-emerald-400">
              Connected successfully.
            </p>
          ) : qr ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="WhatsApp QR code" className="h-64 w-64 rounded-lg" />
              <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
                Open WhatsApp → Linked devices → Link a device → scan this code.
              </p>
            </>
          ) : (
            <p className="py-12 text-sm text-zinc-500">Preparing QR code…</p>
          )}
        </div>

        <p className="mt-4 text-center text-xs text-zinc-500">
          Status: <span className="font-medium">{status}</span>
        </p>
      </div>
    </div>
  );
}
