-- Who may do what.
--
-- Students can only READ, and only their own rows. All changes go through the KothaBolo
-- backend, which checks them first. Without this, a student could edit their own usage or
-- give themselves a paid plan.

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.conversation_topics enable row level security;
alter table public.conversation_sessions enable row level security;
alter table public.conversation_messages enable row level security;
alter table public.grammar_corrections enable row level security;
alter table public.vocabulary_words enable row level security;
alter table public.saved_vocabulary enable row level security;
alter table public.pronunciation_attempts enable row level security;
alter table public.daily_challenges enable row level security;
alter table public.challenge_completions enable row level security;
alter table public.learning_progress enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_records enable row level security;

create policy "Own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Own preferences" on public.user_preferences
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Own topics" on public.conversation_topics
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Own sessions" on public.conversation_sessions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Own messages" on public.conversation_messages
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Own corrections" on public.grammar_corrections
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Shared words and own words" on public.vocabulary_words
  for select to authenticated using (user_id is null or user_id = (select auth.uid()));
create policy "Own saved words" on public.saved_vocabulary
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Own pronunciation" on public.pronunciation_attempts
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Everyone sees challenges" on public.daily_challenges
  for select to authenticated using (true);
create policy "Own completions" on public.challenge_completions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Own progress" on public.learning_progress
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Own subscription" on public.subscriptions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Own usage" on public.usage_records
  for select to authenticated using (user_id = (select auth.uid()));

do $$
declare
  name text;
begin
  foreach name in array array[
    'profiles', 'user_preferences', 'conversation_topics', 'conversation_sessions',
    'conversation_messages', 'grammar_corrections', 'vocabulary_words', 'saved_vocabulary',
    'pronunciation_attempts', 'daily_challenges', 'challenge_completions', 'learning_progress',
    'subscriptions', 'usage_records'
  ] loop
    execute format('revoke all on public.%I from anon, authenticated', name);
    execute format('grant select on public.%I to authenticated', name);
    execute format('grant select, insert, update, delete on public.%I to service_role', name);
  end loop;
end $$;

-- Gives every new account its profile, settings and free plan.
create function public.create_student() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name', ''), 80));
  insert into public.user_preferences (user_id) values (new.id);
  insert into public.subscriptions (user_id) values (new.id);
  return new;
end $$;

create trigger create_student after insert on auth.users
  for each row execute function public.create_student();

-- Accounts that were made before these tables existed.
insert into public.profiles (id, display_name)
  select id, left(coalesce(raw_user_meta_data ->> 'name', ''), 80) from auth.users;
insert into public.user_preferences (user_id) select id from auth.users;
insert into public.subscriptions (user_id) select id from auth.users;

-- Takes part of today's allowance, all or nothing. Two requests at the same moment cannot
-- both take the last part, because the row is locked while it is updated.
create function public.take_usage(p_user uuid, p_day date, p_kind text, p_amount integer, p_limit integer)
returns boolean language plpgsql set search_path = '' as $$
begin
  if p_amount <= 0 or p_amount > p_limit then
    return false;
  end if;
  insert into public.usage_records as u (user_id, day, kind, used)
  values (p_user, p_day, p_kind, p_amount)
  on conflict (user_id, day, kind) do update set used = u.used + p_amount
    where u.used + p_amount <= p_limit;
  return found;
end $$;

-- Gives back what was taken but not used, for example when the AI could not answer.
create function public.return_usage(p_user uuid, p_day date, p_kind text, p_amount integer)
returns void language sql set search_path = '' as $$
  update public.usage_records set used = greatest(0, used - p_amount)
  where user_id = p_user and day = p_day and kind = p_kind;
$$;

create function public.add_progress(
  p_user uuid, p_day date, p_voice_seconds integer default 0, p_conversations integer default 0,
  p_turns integer default 0, p_mistakes integer default 0, p_words_saved integer default 0,
  p_word_reviews integer default 0, p_pronunciation_attempts integer default 0,
  p_challenges integer default 0
) returns void language sql set search_path = '' as $$
  insert into public.learning_progress as p (
    user_id, day, voice_seconds, conversations, turns, mistakes, words_saved, word_reviews,
    pronunciation_attempts, challenges
  ) values (
    p_user, p_day, p_voice_seconds, p_conversations, p_turns, p_mistakes, p_words_saved,
    p_word_reviews, p_pronunciation_attempts, p_challenges
  )
  on conflict (user_id, day) do update set
    voice_seconds = p.voice_seconds + excluded.voice_seconds,
    conversations = p.conversations + excluded.conversations,
    turns = p.turns + excluded.turns,
    mistakes = p.mistakes + excluded.mistakes,
    words_saved = p.words_saved + excluded.words_saved,
    word_reviews = p.word_reviews + excluded.word_reviews,
    pronunciation_attempts = p.pronunciation_attempts + excluded.pronunciation_attempts,
    challenges = p.challenges + excluded.challenges;
$$;

-- Remembers a topic and returns its id.
create function public.use_topic(p_user uuid, p_title text) returns uuid
language sql set search_path = '' as $$
  insert into public.conversation_topics as t (user_id, title) values (p_user, p_title)
  on conflict (user_id, title) do update set times_used = t.times_used + 1, last_used_at = now()
  returning id;
$$;

-- Deletes everything a student has done, in one step. Usage stays, so that this cannot be
-- used to reset the daily limits. The account, settings and plan stay too.
create function public.delete_learning_data(p_user uuid) returns void
language sql set search_path = '' as $$
  delete from public.conversation_sessions where user_id = p_user;
  delete from public.conversation_topics where user_id = p_user;
  delete from public.grammar_corrections where user_id = p_user;
  delete from public.saved_vocabulary where user_id = p_user;
  delete from public.vocabulary_words where user_id = p_user;
  delete from public.pronunciation_attempts where user_id = p_user;
  delete from public.challenge_completions where user_id = p_user;
  delete from public.learning_progress where user_id = p_user;
$$;

-- Only the backend may call these functions.
revoke execute on function
  public.create_student(),
  public.take_usage(uuid, date, text, integer, integer),
  public.return_usage(uuid, date, text, integer),
  public.add_progress(uuid, date, integer, integer, integer, integer, integer, integer, integer, integer),
  public.use_topic(uuid, text),
  public.delete_learning_data(uuid)
from public, anon, authenticated;
grant execute on function
  public.take_usage(uuid, date, text, integer, integer),
  public.return_usage(uuid, date, text, integer),
  public.add_progress(uuid, date, integer, integer, integer, integer, integer, integer, integer, integer),
  public.use_topic(uuid, text),
  public.delete_learning_data(uuid)
to service_role;
