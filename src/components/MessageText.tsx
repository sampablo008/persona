"use client";

import { useTranslation } from "@/hooks/useTranslation";

type Props = {
  text: string;
  /** Skip translation while the message is still streaming */
  translateEnabled: boolean;
  muted?: boolean;
};

export function MessageText({ text, translateEnabled, muted }: Props) {
  const { isLoading, isEnglish, translated } = useTranslation(text, translateEnabled);

  if (!translateEnabled) {
    return <p className="whitespace-pre-wrap">{text}</p>;
  }

  const showTranslation = !isEnglish && Boolean(translated);

  return (
    <>
      <p className="whitespace-pre-wrap">{text}</p>
      {isLoading ? (
        <p
          className={`mt-1.5 text-xs ${muted ? "text-on-accent/70" : "text-muted-fg"}`}
        >
          translating…
        </p>
      ) : null}
      {showTranslation ? (
        <p
          className={`mt-1.5 text-xs leading-relaxed ${
            muted ? "text-on-accent/70" : "text-muted-fg"
          }`}
        >
          <span className="font-medium">In English:</span> {translated}
        </p>
      ) : null}
    </>
  );
}
