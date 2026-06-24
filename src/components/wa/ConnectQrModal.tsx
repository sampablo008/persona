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

// WhatsApp rotates the QR roughly every 20s. If no fresh QR arrives within this
// window the worker socket has stalled/given up, so we surface a Refresh button.
const QR_TTL_SECONDS = 40;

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
  const [expired, setExpired] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(QR_TTL_SECONDS);

  const onConnectedRef = useRef(onConnected);
  onConnectedRef.current = onConnected;

  // Tracks the last QR string we showed so we can detect a fresh rotation and
  // reset the expiry countdown only when the code actually changes.
  const lastQrRef = useRef<string | null>(null);
  const connectStartedRef = useRef(false);
  // Bumped by Refresh to force the connect effect to re-run.
  const [restartNonce, setRestartNonce] = useState(0);

  const poll = useCallback(async () => {
    const res = await fetch(`/api/wa/accounts/${accountId}/qr`);
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      throw new Error(data.error ?? "Failed to load QR");
    }
    const data = (await res.json()) as { status: WaSessionStatus; qr: string | null };
    setStatus(data.status);
    if (data.qr && data.qr !== lastQrRef.current) {
      lastQrRef.current = data.qr;
      setQr(data.qr);
      setSecondsLeft(QR_TTL_SECONDS);
      setExpired(false);
    }
    if (data.status === "connected") {
      onConnectedRef.current();
    }
  }, [accountId]);

  // Start (or restart) the connection and request a fresh QR.
  useEffect(() => {
    if (!open) {
      connectStartedRef.current = false;
      return;
    }
    if (connectStartedRef.current) return;
    connectStartedRef.current = true;

    setQr(null);
    lastQrRef.current = null;
    setError(null);
    setExpired(false);
    setSecondsLeft(QR_TTL_SECONDS);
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
        if (connectData.qr) {
          lastQrRef.current = connectData.qr;
          setQr(connectData.qr);
        }
        if (connectData.status === "connected") onConnectedRef.current();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Connection failed");
      }
    }

    void start();
  }, [open, accountId, restartNonce]);

  // Poll for QR rotations / connection state.
  useEffect(() => {
    if (!open || status === "connected" || error || expired) return;

    void poll().catch((err) =>
      setError(err instanceof Error ? err.message : "Poll failed"),
    );

    const interval = setInterval(() => {
      poll().catch((err) => setError(err instanceof Error ? err.message : "Poll failed"));
    }, 2500);

    return () => clearInterval(interval);
  }, [open, status, error, expired, poll]);

  // Tick the expiry countdown while a QR is on screen.
  useEffect(() => {
    if (!open || !qr || status === "connected" || error || expired) return;

    const timer = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setExpired(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [open, qr, status, error, expired]);

  const handleRefresh = useCallback(() => {
    connectStartedRef.current = false;
    setRestartNonce((n) => n + 1);
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-labelledby="qr-dialog-title"
        className="w-full max-w-sm rounded-xl border border-border bg-surface p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="qr-dialog-title" className="text-lg font-semibold">
              Link WhatsApp
            </h2>
            <p className="mt-1 text-sm text-muted-fg">{accountLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-fg hover:text-foreground"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="mt-6 flex flex-col items-center gap-4">
          {error ? (
            <p className="text-center text-sm text-destructive">{error}</p>
          ) : status === "connected" ? (
            <p className="text-center text-sm text-success">
              Connected successfully.
            </p>
          ) : expired ? (
            <>
              <div className="flex h-64 w-64 items-center justify-center rounded-lg border border-dashed border-border bg-surface">
                <p className="px-6 text-center text-sm text-muted-fg">
                  QR code expired before it was scanned.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRefresh}
                className="rounded-md bg-primary px-4 py-2 text-sm text-on-primary hover:bg-primary-hover"
              >
                Refresh QR code
              </button>
            </>
          ) : qr ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="WhatsApp QR code" className="h-64 w-64 rounded-lg" />
              <p className="text-center text-sm text-muted-fg">
                Open WhatsApp → Linked devices → Link a device → scan this code.
              </p>
              <p className="text-center text-xs text-muted-fg">
                Refreshes in {secondsLeft}s
              </p>
            </>
          ) : (
            <p className="py-12 text-sm text-muted-fg">Preparing QR code…</p>
          )}
        </div>

        <p className="mt-4 text-center text-xs text-muted-fg">
          Status: <span className="font-medium">{status}</span>
        </p>
      </div>
    </div>
  );
}
