import type { WaSessionStatus } from "@/schemas/wa";

const STYLES: Record<WaSessionStatus, string> = {
  connected:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  connecting: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  qr_pending: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  disconnected: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
};

const LABELS: Record<WaSessionStatus, string> = {
  connected: "Connected",
  connecting: "Connecting…",
  qr_pending: "Scan QR",
  disconnected: "Disconnected",
};

export function WaStatusBadge({ status }: { status: WaSessionStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${STYLES[status]}`}
    >
      {LABELS[status]}
    </span>
  );
}
