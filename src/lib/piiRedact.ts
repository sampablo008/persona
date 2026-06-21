/**
 * Lightweight PII redaction before sending text to external LLMs.
 * Not exhaustive — reduces accidental exposure of obvious identifiers.
 */

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_RE = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}\b/g;
const CARD_RE = /\b(?:\d[ -]*?){13,19}\b/g;

export function redactPii(text: string): string {
  return text
    .replace(EMAIL_RE, "[email]")
    .replace(CARD_RE, "[card]")
    .replace(PHONE_RE, "[phone]");
}

export function redactPiiOptional(text: string, enabled: boolean): string {
  return enabled ? redactPii(text) : text;
}
