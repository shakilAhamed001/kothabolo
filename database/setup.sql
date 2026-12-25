-- Creates all KothaBolo tables, privacy rules and content in a new Supabase project.
-- Made by "npm run sync" from the files in database/migrations. Do not edit it here.
begin;

-- 0001_tables.sql
-- KothaBolo tables. Every private row belongs to one student (user_id) and disappears
-- when that student's account is deleted.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  level text not null default 'beginner' check (level in ('beginner', 'intermediate', 'advanced')),
  personality text not null default 'friendly'
    check (personality in ('friendly', 'coach', 'casual', 'interviewer', 'debater')),
  correction text not null default 'normal' check (correction in ('gentle', 'normal', 'detailed')),
  explanation_language text not null default 'english' check (explanation_language in ('english', 'bangla')),
  voice text not null default 'marin' check (voice in ('marin', 'cedar', 'coral', 'sage', 'ash', 'verse')),
  accent text not null default 'american' check (accent in ('american', 'british', 'indian')),
  speed numeric(3, 2) not null default 1 check (speed between 0.7 and 1.3),
  mode text not null default 'voice' check (mode in ('voice', 'text')),
  minutes smallint not null default 10 check (minutes in (5, 10, 15, 20)),
  daily_goal_minutes smallint not null default 10 check (daily_goal_minutes between 1 and 120),
  favourite_topics text[] not null default '{}' check (cardinality(favourite_topics) <= 10),
  theme text not null default 'light' check (theme in ('light', 'dark')),
  timezone text not null default 'Asia/Dhaka' check (char_length(timezone) <= 64),
  updated_at timestamptz not null default now()
);

-- The topics a student has talked about. The tutor uses them to learn the student's interests.
create table public.conversation_topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  times_used integer not null default 1 check (times_used > 0),
  last_used_at timestamptz not null default now(),
  unique (user_id, title)
);

create table public.conversation_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  topic_id uuid references public.conversation_topics (id) on delete set null,
  kind text not null default 'topic' check (kind in ('topic', 'daily', 'interview', 'business')),
  topic text not null check (char_length(topic) between 1 and 100),
  level text not null check (level in ('beginner', 'intermediate', 'advanced')),
  personality text not null check (personality in ('friendly', 'coach', 'casual', 'interviewer', 'debater')),
  mode text not null check (mode in ('voice', 'text')),
  minutes smallint not null check (minutes in (5, 10, 15, 20)),
  status text not null default 'active' check (status in ('active', 'ended')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  voice_seconds integer not null default 0 check (voice_seconds >= 0),
  -- The live voice call in progress, if there is one.
  call_id text,
  call_started_at timestamptz,
  call_reserved_seconds integer not null default 0 check (call_reserved_seconds >= 0),
  report jsonb
);
create index conversation_sessions_by_user on public.conversation_sessions (user_id, started_at desc);
create index conversation_sessions_by_topic on public.conversation_sessions (topic_id);

create table public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.conversation_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Chosen by the app. Sending the same message twice stores it once.
  client_id text not null check (char_length(client_id) between 1 and 100),
  position integer not null,
  role text not null check (role in ('student', 'tutor')),
  content text not null check (char_length(content) between 1 and 8000),
  created_at timestamptz not null default now(),
  unique (session_id, client_id)
);
create index conversation_messages_in_order on public.conversation_messages (session_id, position);
create index conversation_messages_by_user on public.conversation_messages (user_id);

create table public.grammar_corrections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid references public.conversation_sessions (id) on delete cascade,
  message_id uuid references public.conversation_messages (id) on delete cascade,
  category text not null check (category in (
    'tense', 'agreement', 'article', 'preposition', 'plural', 'word_order', 'word_choice', 'spelling', 'other'
  )),
  original text not null,
  corrected text not null,
  explanation text not null,
  rule text not null,
  natural_version text not null,
  examples text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index grammar_corrections_by_user on public.grammar_corrections (user_id, created_at desc);
create index grammar_corrections_by_session on public.grammar_corrections (session_id);
create index grammar_corrections_by_message on public.grammar_corrections (message_id);

-- Words without a user_id are the shared list. Words with one came from that student's practice.
create table public.vocabulary_words (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  word text not null check (char_length(word) between 1 and 80),
  level text not null check (level in ('beginner', 'intermediate', 'advanced')),
  phonetic text not null default '',
  meaning text not null,
  bangla text not null default '',
  example text not null,
  synonyms text[] not null default '{}',
  antonyms text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique nulls not distinct (user_id, word)
);

create table public.saved_vocabulary (
  user_id uuid not null references auth.users (id) on delete cascade,
  word_id uuid not null references public.vocabulary_words (id) on delete cascade,
  -- Each correct answer moves the word up one box, and it comes back later.
  box smallint not null default 1 check (box between 1 and 5),
  due_on date not null default current_date,
  reviews integer not null default 0,
  correct integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (user_id, word_id)
);
create index saved_vocabulary_due on public.saved_vocabulary (user_id, due_on);
create index saved_vocabulary_by_word on public.saved_vocabulary (word_id);

create table public.pronunciation_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  target text not null check (char_length(target) between 1 and 200),
  heard text not null,
  words jsonb not null,
  understood_percent smallint not null check (understood_percent between 0 and 100),
  created_at timestamptz not null default now()
);
create index pronunciation_attempts_by_user on public.pronunciation_attempts (user_id, created_at desc);

create table public.daily_challenges (
  id smallint primary key,
  title text not null,
  instructions text not null,
  level text not null check (level in ('beginner', 'intermediate', 'advanced')),
  seconds smallint not null check (seconds between 30 and 180)
);

create table public.challenge_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  challenge_id smallint not null references public.daily_challenges (id),
  day date not null,
  answer text not null,
  feedback jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, day)
);
create index challenge_completions_by_challenge on public.challenge_completions (challenge_id);

-- One row for each day on which a student practised.
create table public.learning_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  voice_seconds integer not null default 0,
  conversations integer not null default 0,
  turns integer not null default 0,
  mistakes integer not null default 0,
  words_saved integer not null default 0,
  word_reviews integer not null default 0,
  pronunciation_attempts integer not null default 0,
  challenges integer not null default 0,
  primary key (user_id, day)
);

create table public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro', 'premium')),
  status text not null default 'active' check (status in ('active', 'cancelled', 'past_due')),
  -- A paid plan stops counting after this moment. Free plans leave it empty.
  current_period_end timestamptz,
  provider text,
  provider_reference text unique,
  updated_at timestamptz not null default now(),
  check (plan = 'free' or current_period_end is not null)
);

create table public.usage_records (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  kind text not null check (kind in ('messages', 'voice_seconds', 'checks')),
  used integer not null default 0 check (used >= 0),
  primary key (user_id, day, kind)
);

-- 0002_security.sql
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

-- 0003_content.sql
-- The shared content: daily challenges and the first word list.

insert into public.daily_challenges (id, title, instructions, level, seconds) values
  (1, 'Your family', 'Talk about the people in your family. Who are they, and what do they do?', 'beginner', 60),
  (2, 'Your day', 'Describe a normal day, from the morning to the night.', 'beginner', 60),
  (3, 'Your home', 'Describe your home. Which room do you like most?', 'beginner', 60),
  (4, 'A favourite meal', 'Describe a food you love. How does it taste, and who makes it best?', 'beginner', 60),
  (5, 'Your best friend', 'Talk about a good friend. How did you meet?', 'beginner', 60),
  (6, 'Last weekend', 'What did you do last weekend? Remember to talk about the past.', 'beginner', 60),
  (7, 'Shopping', 'Tell us about something you bought. Why did you choose it?', 'beginner', 60),
  (8, 'Your hometown', 'Describe your hometown to someone who has never been there.', 'intermediate', 120),
  (9, 'A film you love', 'Explain the story of a film without giving away the ending.', 'intermediate', 120),
  (10, 'Your future', 'What do you hope to be doing in five years? What are your first steps?', 'intermediate', 120),
  (11, 'A mistake that taught you', 'Tell the story of a mistake you made and what you learned from it.', 'intermediate', 120),
  (12, 'Technology and you', 'How has your phone changed your life, for better and for worse?', 'intermediate', 120),
  (13, 'Give directions', 'Explain how to get from your home to a place you often visit.', 'intermediate', 90),
  (14, 'Teach us something', 'Teach a skill you have, step by step.', 'intermediate', 120),
  (15, 'Exams', 'Should schools stop using exams? Give two reasons and answer one objection.', 'advanced', 120),
  (16, 'City or village', 'Argue that life is better in the place where you do NOT live.', 'advanced', 120),
  (17, 'Pitch an idea', 'You have two minutes to convince an investor to support your idea.', 'advanced', 120),
  (18, 'Bad news', 'You must tell a client that their project is late. Explain, apologise and propose a plan.', 'advanced', 120),
  (19, 'Who decides?', 'Should AI be allowed to choose who gets a job? Consider both sides, then decide.', 'advanced', 120),
  (20, 'A changed mind', 'Describe an opinion you used to hold. What changed your mind?', 'advanced', 120),
  (21, 'Your proudest moment', 'Describe a moment when you felt proud of yourself.', 'beginner', 60);

insert into public.vocabulary_words (word, level, phonetic, meaning, bangla, example, synonyms, antonyms) values
  ('borrow', 'beginner', '/ˈbɒrəʊ/', 'to take something and give it back later', 'ধার নেওয়া', 'Can I borrow your pen for a minute?', '{}', '{lend}'),
  ('busy', 'beginner', '/ˈbɪzi/', 'having a lot to do', 'ব্যস্ত', 'I am busy this morning, but I am free tonight.', '{occupied}', '{free}'),
  ('careful', 'beginner', '/ˈkeəfl/', 'thinking about what you do so that nothing bad happens', 'সতর্ক', 'Be careful, the tea is hot.', '{cautious}', '{careless}'),
  ('cheap', 'beginner', '/tʃiːp/', 'not costing much money', 'সস্তা', 'The bus is cheap but slow.', '{inexpensive}', '{expensive}'),
  ('choose', 'beginner', '/tʃuːz/', 'to decide which one you want', 'বেছে নেওয়া', 'Choose the colour you like.', '{pick, select}', '{}'),
  ('crowded', 'beginner', '/ˈkraʊdɪd/', 'full of people', 'জনাকীর্ণ', 'The market is crowded on Fridays.', '{packed}', '{empty}'),
  ('early', 'beginner', '/ˈɜːli/', 'before the usual or expected time', 'তাড়াতাড়ি', 'I wake up early to study.', '{}', '{late}'),
  ('explain', 'beginner', '/ɪkˈspleɪn/', 'to make something easy to understand', 'ব্যাখ্যা করা', 'Can you explain this word to me?', '{describe}', '{confuse}'),
  ('favourite', 'beginner', '/ˈfeɪvərɪt/', 'the one you like best', 'প্রিয়', 'Cricket is my favourite sport.', '{preferred}', '{}'),
  ('forget', 'beginner', '/fəˈɡet/', 'to not remember', 'ভুলে যাওয়া', 'Don''t forget your umbrella.', '{}', '{remember}'),
  ('healthy', 'beginner', '/ˈhelθi/', 'good for your body, or not ill', 'স্বাস্থ্যকর', 'Fruit is a healthy snack.', '{fit}', '{unhealthy}'),
  ('hungry', 'beginner', '/ˈhʌŋɡri/', 'wanting to eat', 'ক্ষুধার্ত', 'I am hungry. Let''s have lunch.', '{}', '{full}'),
  ('improve', 'beginner', '/ɪmˈpruːv/', 'to become better or make something better', 'উন্নতি করা', 'My English improves when I speak every day.', '{get better}', '{get worse}'),
  ('invite', 'beginner', '/ɪnˈvaɪt/', 'to ask someone to come', 'আমন্ত্রণ জানানো', 'She invited me to her wedding.', '{ask}', '{}'),
  ('neighbour', 'beginner', '/ˈneɪbə/', 'a person who lives near you', 'প্রতিবেশী', 'My neighbour has a noisy dog.', '{}', '{}'),
  ('quiet', 'beginner', '/ˈkwaɪət/', 'making little or no noise', 'শান্ত', 'The library is a quiet place.', '{silent, calm}', '{loud, noisy}'),
  ('spicy', 'beginner', '/ˈspaɪsi/', 'with a hot, strong taste', 'ঝাল', 'This curry is too spicy for me.', '{hot}', '{mild}'),
  ('tired', 'beginner', '/ˈtaɪəd/', 'needing rest or sleep', 'ক্লান্ত', 'I was tired after work.', '{sleepy}', '{energetic}'),
  ('weather', 'beginner', '/ˈweðə/', 'how hot, cold, wet or windy it is', 'আবহাওয়া', 'The weather is nice today.', '{}', '{}'),
  ('worried', 'beginner', '/ˈwʌrid/', 'thinking that something bad may happen', 'চিন্তিত', 'I am worried about my exam.', '{anxious}', '{relaxed}'),
  ('achieve', 'intermediate', '/əˈtʃiːv/', 'to succeed in doing something after effort', 'অর্জন করা', 'She achieved her goal of running a marathon.', '{accomplish, reach}', '{fail}'),
  ('afford', 'intermediate', '/əˈfɔːd/', 'to have enough money or time for something', 'সামর্থ্য থাকা', 'We can''t afford a bigger flat yet.', '{}', '{}'),
  ('awkward', 'intermediate', '/ˈɔːkwəd/', 'uncomfortable or embarrassing', 'অস্বস্তিকর', 'There was an awkward silence after his joke.', '{uncomfortable}', '{comfortable}'),
  ('convenient', 'intermediate', '/kənˈviːniənt/', 'easy to use or suited to your plans', 'সুবিধাজনক', 'Is Tuesday convenient for you?', '{handy}', '{inconvenient}'),
  ('deal with', 'intermediate', '/diːl wɪð/', 'to take action to solve a problem', 'সামলানো', 'I''ll deal with the complaint this afternoon.', '{handle}', '{ignore}'),
  ('disappointed', 'intermediate', '/ˌdɪsəˈpɔɪntɪd/', 'sad because something was not as good as you hoped', 'হতাশ', 'He was disappointed with his results.', '{let down}', '{pleased}'),
  ('encourage', 'intermediate', '/ɪnˈkʌrɪdʒ/', 'to give someone hope or confidence', 'উৎসাহ দেওয়া', 'My teacher encouraged me to speak more.', '{motivate}', '{discourage}'),
  ('eventually', 'intermediate', '/ɪˈventʃuəli/', 'after a long time or many problems', 'অবশেষে', 'Eventually, the bus arrived.', '{in the end, finally}', '{immediately}'),
  ('figure out', 'intermediate', '/ˈfɪɡər aʊt/', 'to understand or solve something by thinking', 'বুঝে বের করা', 'I can''t figure out how this works.', '{work out}', '{}'),
  ('grateful', 'intermediate', '/ˈɡreɪtfl/', 'feeling thankful', 'কৃতজ্ঞ', 'I''m grateful for your help.', '{thankful}', '{ungrateful}'),
  ('look forward to', 'intermediate', '/lʊk ˈfɔːwəd tuː/', 'to feel happy about something that will happen', 'আগ্রহের সঙ্গে অপেক্ষা করা', 'I look forward to meeting you.', '{anticipate}', '{dread}'),
  ('opportunity', 'intermediate', '/ˌɒpəˈtjuːnəti/', 'a chance to do something good', 'সুযোগ', 'This job is a great opportunity.', '{chance}', '{}'),
  ('postpone', 'intermediate', '/pəˈspəʊn/', 'to move something to a later time', 'স্থগিত করা', 'The match was postponed because of rain.', '{delay, put off}', '{bring forward}'),
  ('reliable', 'intermediate', '/rɪˈlaɪəbl/', 'that you can trust to work or behave well', 'নির্ভরযোগ্য', 'She is the most reliable person on our team.', '{dependable}', '{unreliable}'),
  ('reluctant', 'intermediate', '/rɪˈlʌktənt/', 'not really wanting to do something', 'অনিচ্ছুক', 'He was reluctant to ask for help.', '{unwilling}', '{eager}'),
  ('run out of', 'intermediate', '/rʌn aʊt əv/', 'to use all of something so that none is left', 'ফুরিয়ে যাওয়া', 'We''ve run out of milk.', '{use up}', '{}'),
  ('stubborn', 'intermediate', '/ˈstʌbən/', 'refusing to change your mind', 'জেদি', 'My brother is too stubborn to apologise.', '{obstinate}', '{flexible}'),
  ('suggest', 'intermediate', '/səˈdʒest/', 'to offer an idea for others to consider', 'পরামর্শ দেওয়া', 'I suggest taking the train.', '{propose, recommend}', '{}'),
  ('take care of', 'intermediate', '/teɪk keər əv/', 'to look after someone or something', 'যত্ন নেওয়া', 'Who takes care of your grandmother?', '{look after}', '{neglect}'),
  ('worth', 'intermediate', '/wɜːθ/', 'good or useful enough for the effort or cost', 'মূল্যবান', 'The museum is worth a visit.', '{}', '{}'),
  ('advocate', 'advanced', '/ˈædvəkeɪt/', 'to support an idea publicly', 'সমর্থন করা', 'She advocates smaller class sizes.', '{champion, promote}', '{oppose}'),
  ('ambiguous', 'advanced', '/æmˈbɪɡjuəs/', 'having more than one possible meaning', 'দ্ব্যর্থক', 'The contract was dangerously ambiguous.', '{unclear}', '{unambiguous}'),
  ('concede', 'advanced', '/kənˈsiːd/', 'to admit, often unwillingly, that something is true', 'স্বীকার করা', 'I concede that the plan was too expensive.', '{admit, acknowledge}', '{deny}'),
  ('cut corners', 'advanced', '/kʌt ˈkɔːnəz/', 'to do something badly to save time or money', 'ফাঁকি দেওয়া', 'They cut corners on safety and regretted it.', '{skimp}', '{}'),
  ('daunting', 'advanced', '/ˈdɔːntɪŋ/', 'seeming so difficult that it worries you', 'ভীতিকর', 'Speaking to 500 people is a daunting task.', '{intimidating}', '{encouraging}'),
  ('elaborate', 'advanced', '/ɪˈlæbəreɪt/', 'to explain in more detail', 'বিস্তারিত বলা', 'Could you elaborate on that last point?', '{expand}', '{summarise}'),
  ('feasible', 'advanced', '/ˈfiːzəbl/', 'possible to do in practice', 'সম্ভবপর', 'Is it feasible to finish by Friday?', '{achievable, viable}', '{impractical}'),
  ('hindsight', 'advanced', '/ˈhaɪndsaɪt/', 'understanding a situation only after it has happened', 'পরে বোঝা', 'In hindsight, we should have hired sooner.', '{}', '{foresight}'),
  ('inevitable', 'advanced', '/ɪnˈevɪtəbl/', 'certain to happen', 'অনিবার্য', 'Some disagreement is inevitable.', '{unavoidable}', '{avoidable}'),
  ('leverage', 'advanced', '/ˈliːvərɪdʒ/', 'to use something you have to get a better result', 'কাজে লাগানো', 'We can leverage our local knowledge.', '{exploit}', '{}'),
  ('mitigate', 'advanced', '/ˈmɪtɪɡeɪt/', 'to make something harmful less serious', 'প্রশমিত করা', 'Trees help mitigate the heat in cities.', '{reduce, ease}', '{worsen}'),
  ('nuance', 'advanced', '/ˈnjuːɑːns/', 'a small but important difference in meaning or feeling', 'সূক্ষ্ম পার্থক্য', 'The translation loses the nuance of the original.', '{subtlety}', '{}'),
  ('on the fence', 'advanced', '/ɒn ðə fens/', 'not able to decide between two sides', 'দ্বিধাগ্রস্ত', 'I''m still on the fence about moving abroad.', '{undecided}', '{decided}'),
  ('play devil''s advocate', 'advanced', '/pleɪ ˌdevlz ˈædvəkət/', 'to argue against an idea only to test it', 'যুক্তি যাচাইয়ে বিরোধিতা করা', 'Let me play devil''s advocate for a moment.', '{}', '{}'),
  ('pragmatic', 'advanced', '/præɡˈmætɪk/', 'practical rather than based on theory', 'বাস্তববাদী', 'We need a pragmatic solution, not a perfect one.', '{practical, realistic}', '{idealistic}'),
  ('resilient', 'advanced', '/rɪˈzɪliənt/', 'able to recover quickly from difficulty', 'সহনশীল', 'Small businesses had to be resilient.', '{tough, adaptable}', '{fragile}'),
  ('scrutiny', 'advanced', '/ˈskruːtəni/', 'very careful examination', 'সূক্ষ্ম পর্যবেক্ষণ', 'The decision came under public scrutiny.', '{inspection}', '{}'),
  ('trade-off', 'advanced', '/ˈtreɪd ɒf/', 'a balance where gaining one thing means losing another', 'আপস', 'There is a trade-off between speed and quality.', '{compromise}', '{}'),
  ('undermine', 'advanced', '/ˌʌndəˈmaɪn/', 'to slowly make something weaker', 'দুর্বল করা', 'Constant criticism undermines confidence.', '{weaken, erode}', '{strengthen}'),
  ('unprecedented', 'advanced', '/ʌnˈpresɪdentɪd/', 'never having happened before', 'নজিরবিহীন', 'The flood caused unprecedented damage.', '{unheard-of}', '{common}');

commit;
