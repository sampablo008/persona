import { generateId, type UIMessage } from "ai";
import type { Message } from "@/schemas/message";

export function getUIMessageText(message: UIMessage): string {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("\n");
}

export function uiMessageToStored(message: UIMessage): Message {
  const text = getUIMessageText(message);

  const role: Message["role"] =
    message.role === "user" || message.role === "assistant"
      ? message.role
      : "tool";

  return {
    id: message.id ?? generateId(),
    role,
    content: text,
    createdAt: new Date().toISOString(),
  };
}

export function storedToUiMessage(message: Message): UIMessage {
  const role: UIMessage["role"] =
    message.role === "tool" ? "assistant" : message.role;

  return {
    id: message.id,
    role,
    parts: [{ type: "text", text: message.content }],
  };
}
