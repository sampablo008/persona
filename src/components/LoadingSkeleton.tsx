type Variant = "card" | "table" | "form" | "chat";

type Props = {
  variant?: Variant;
  rows?: number;
};

export function LoadingSkeleton({ variant = "card", rows = 3 }: Props) {
  if (variant === "table") {
    return (
      <div className="space-y-2">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="h-12 animate-pulse rounded-md bg-surface-2"
          />
        ))}
      </div>
    );
  }

  if (variant === "form") {
    return (
      <div className="space-y-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="h-4 w-24 animate-pulse rounded bg-surface-2" />
            <div className="h-10 animate-pulse rounded-md bg-surface-2" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === "chat") {
    return (
      <div className="flex h-[70vh] flex-col rounded-lg border border-border">
        <div className="h-10 animate-pulse bg-surface-2" />
        <div className="flex-1 space-y-3 p-4">
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              className={`h-16 animate-pulse rounded-lg bg-surface-2 ${i % 2 === 0 ? "ml-auto w-2/3" : "w-2/3"}`}
            />
          ))}
        </div>
        <div className="h-16 animate-pulse border-t border-border bg-surface-2" />
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-40 animate-pulse rounded-lg bg-surface-2"
        />
      ))}
    </div>
  );
}
