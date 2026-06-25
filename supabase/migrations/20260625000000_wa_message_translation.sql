-- ---------------------------------------------------------------------------
-- Persisted message translations
--
-- Translation is a stable property of an inbound message, so compute it ONCE
-- and store it instead of re-translating per render (which fired one LLM call
-- per message on every chat open). After this, chat load reads translation_en
-- straight from the row — zero LLM calls for already-translated messages.
--
--   translation_en   English of the display text (body ?? transcript).
--                     NULL  = not translated yet.
--   translated_lang  detected source language ('en' = source was English,
--                     so translation_en mirrors the source and no LLM ran).
--   translated_at    when translation was written (audit / staleness).
-- ---------------------------------------------------------------------------

alter table public.wa_messages
  add column translation_en text,
  add column translated_lang text,
  add column translated_at timestamptz;

-- Find untranslated inbound messages cheaply for the batch translator + backfill.
create index wa_messages_untranslated_idx
  on public.wa_messages (chat_id)
  where translation_en is null and from_me = false;
