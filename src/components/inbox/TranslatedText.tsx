"use client";

type TranslatedTextProps = {
  text: string;
  /** Persisted English translation, or null when source is English / not ready. */
  translated: string | null;
  /** Translation request in flight for this message. */
  isLoading: boolean;
  originalClassName?: string;
  translationClassName?: string;
  loadingClassName?: string;
  italic?: boolean;
};

export function TranslatedText({
  text,
  translated,
  isLoading,
  originalClassName = "whitespace-pre-wrap break-words",
  translationClassName = "mt-1.5 text-[10px] text-muted-fg",
  loadingClassName = "mt-1.5 text-[10px] text-muted-fg",
  italic = false,
}: TranslatedTextProps) {
  return (
    <>
      <p className={`${originalClassName} ${italic ? "italic opacity-80" : ""}`}>{text}</p>
      {isLoading && !translated ? (
        <p className={loadingClassName}>translating…</p>
      ) : null}
      {translated ? (
        <p className={translationClassName}>
          <span className="font-medium">In English:</span> {translated}
        </p>
      ) : null}
    </>
  );
}
