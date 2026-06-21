import { InboxView } from "@/components/inbox/InboxView";

export default function InboxPage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
      <div className="hidden shrink-0 md:block">
        <h1 className="text-xl font-semibold">Inbox</h1>
        <p className="text-sm text-zinc-500">
          Select a chat, pick a persona, and send replies with AI suggestions.
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        <InboxView />
      </div>
    </div>
  );
}
