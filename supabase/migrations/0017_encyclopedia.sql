-- ============================================================================
-- Wanderwild — 0017_encyclopedia.sql
-- The encyclopedia: topic pages, fact cards and quiz questions (public, like
-- species), and the quizzes each user has passed (private, written only
-- through record_quiz_pass, which checks you own the species).
--
-- The app works without this migration: with no tables it shows the species
-- pages as before and no topics or quizzes. Content is loaded by
-- tools/content/write-encyclopedia.mjs. Safe to re-run.
-- ============================================================================

create table if not exists topics (
  id          text primary key,                       -- slug, e.g. 'why-animals-migrate'
  title       text not null,
  summary     text not null,
  biome       text check (biome in ('ocean', 'savanna', 'forest', 'skies')),  -- null = a big idea
  hero_image  text,                                   -- public URL in animal-photos; null = icon tile
  icon        text not null,                          -- an Icon.tsx name
  tone        text not null,                          -- habitat id, 'coral' or 'gold'
  species_ids jsonb not null default '[]'::jsonb,
  position    int not null default 0
);

create table if not exists learn_cards (
  id          uuid primary key default gen_random_uuid(),
  species_id  uuid references species(id) on delete cascade,
  topic_id    text references topics(id) on delete cascade,
  position    int not null,
  title       text not null,
  body        text not null,
  image       text,
  source_name text not null,
  source_url  text not null,
  check ((species_id is null) <> (topic_id is null)),
  unique (species_id, position),
  unique (topic_id, position)
);

create table if not exists quiz_questions (
  id           uuid primary key default gen_random_uuid(),
  species_id   uuid references species(id) on delete cascade,
  topic_id     text references topics(id) on delete cascade,
  position     int not null,
  question     text not null,
  choices      jsonb not null,                        -- ["…", "…", "…"]
  answer_index int not null,
  hint         text not null,
  explanation  text not null,
  source_name  text not null,
  source_url   text not null,
  check ((species_id is null) <> (topic_id is null)),
  unique (species_id, position),
  unique (topic_id, position)
);

create table if not exists quiz_passes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles(id) on delete cascade,
  species_id uuid references species(id) on delete cascade,
  topic_id   text references topics(id) on delete cascade,
  passed_at  timestamptz not null default now(),
  check ((species_id is null) <> (topic_id is null)),
  unique (user_id, species_id),
  unique (user_id, topic_id)
);

alter table topics         enable row level security;
alter table learn_cards    enable row level security;
alter table quiz_questions enable row level security;
alter table quiz_passes    enable row level security;

drop policy if exists topics_readable on topics;
create policy topics_readable on topics for select using (true);
drop policy if exists learn_cards_readable on learn_cards;
create policy learn_cards_readable on learn_cards for select using (true);
drop policy if exists quiz_questions_readable on quiz_questions;
create policy quiz_questions_readable on quiz_questions for select using (true);
-- Passes: you can read your own; nobody writes directly (record_quiz_pass only).
drop policy if exists quiz_passes_owner_select on quiz_passes;
create policy quiz_passes_owner_select on quiz_passes for select using (auth.uid() = user_id);

-- Save a passed quiz. Exactly one of the two ids. A species quiz needs you to
-- own an animal of that species; a topic quiz is open to any user (guests are
-- signed in anonymously). Passing again changes nothing.
create or replace function record_quiz_pass(p_species_id uuid default null, p_topic_id text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;
  if (p_species_id is null) = (p_topic_id is null) then
    raise exception 'bad_subject';
  end if;

  if p_species_id is not null then
    if not exists (
      select 1 from adoptions ad join animals an on an.id = ad.animal_id
      where ad.user_id = v_uid and an.species_id = p_species_id
    ) then
      raise exception 'not_owner';
    end if;
    insert into quiz_passes (user_id, species_id) values (v_uid, p_species_id) on conflict do nothing;
  else
    if not exists (select 1 from topics where id = p_topic_id) then
      raise exception 'bad_subject';
    end if;
    insert into quiz_passes (user_id, topic_id) values (v_uid, p_topic_id) on conflict do nothing;
  end if;
end;
$$;

revoke all on function record_quiz_pass(uuid, text) from public, anon;
grant execute on function record_quiz_pass(uuid, text) to authenticated;
