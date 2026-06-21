export default function InboxLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="-mx-4 -my-6 flex h-[calc(100dvh-3.5rem)] min-h-[480px] flex-col overflow-hidden md:-my-8 md:h-[calc(100dvh-4.5rem)]">
      {children}
    </div>
  );
}
