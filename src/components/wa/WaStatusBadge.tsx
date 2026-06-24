import type { WaSessionStatus } from "@/schemas/wa";

const STYLES: Record<WaSessionStatus, string> = {
  connected: "bg-success-bg text-success-fg",
  connecting: "bg-warning-bg text-warning-fg",
  qr_pending: "bg-warning-bg text-warning-fg",
  disconnected: "bg-surface-2 text-muted-fg",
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
