"use client";

import type { WaChat } from "@/schemas/wa";
import { chatAvatarInitial, chatAvatarUrl } from "@/lib/chatDisplay";

type ChatAvatarProps = {
  chat: WaChat;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeClasses = {
  sm: "h-10 w-10 text-sm",
  md: "h-11 w-11 text-base",
  lg: "h-14 w-14 text-lg",
};

export function ChatAvatar({ chat, size = "sm", className = "" }: ChatAvatarProps) {
  const url = chatAvatarUrl(chat);
  const initial = chatAvatarInitial(chat);
  const dim = sizeClasses[size];

  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt=""
        className={`shrink-0 rounded-full object-cover ${dim} ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full bg-surface-2 font-medium text-muted-fg ${dim} ${className}`}
      aria-hidden
    >
      {initial}
    </div>
  );
}
