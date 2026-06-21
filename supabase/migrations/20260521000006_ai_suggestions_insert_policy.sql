-- Allow authenticated users to insert suggestions for messages in their own chats.
-- (Generation runs in Next.js API routes on behalf of the user, not only the worker.)

create policy "Users insert own ai_suggestions"
  on public.ai_suggestions
  for insert
  with check (
    exists (
      select 1
      from public.wa_messages m
      where m.id = message_id
        and public.user_owns_wa_chat(m.chat_id)
    )
  );
