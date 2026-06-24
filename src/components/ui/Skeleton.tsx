import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/** Shimmer placeholder. Respects prefers-reduced-motion via global CSS. */
export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-surface-2", className)}
      aria-hidden="true"
      {...props}
    />
  );
}
