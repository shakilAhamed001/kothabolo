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
