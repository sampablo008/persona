"use client";

import { useTranslation } from "@/hooks/useTranslation";

type TranslatedTextProps = {
  text: string;
  chatId: string;
  /** When false, only the original text is shown. */
  translateEnabled: boolean;
  originalClassName?: string;
  translationClassName?: string;
  loadingClassName?: string;
  italic?: boolean;
};

export function TranslatedText({
  text,
  chatId,
  translateEnabled,
  originalClassName = "whitespace-pre-wrap break-words",
  translationClassName = "mt-1.5 text-[10px] text-zinc-400",
  loadingClassName = "mt-1.5 text-[10px] text-zinc-400",
  italic = false,
}: TranslatedTextProps) {
  const { isLoading, isEnglish, translated } = useTranslation(text, translateEnabled, {
    chatId,
  });
  const showTranslation = translateEnabled && !isEnglish && Boolean(translated);

  return (
    <>
      <p className={`${originalClassName} ${italic ? "italic opacity-80" : ""}`}>{text}</p>
      {translateEnabled && isLoading ? (
        <p className={loadingClassName}>translating…</p>
      ) : null}
      {showTranslation ? (
        <p className={translationClassName}>
          <span className="font-medium">In English:</span> {translated}
        </p>
      ) : null}
    </>
  );
}
