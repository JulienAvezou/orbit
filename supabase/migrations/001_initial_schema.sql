create extension if not exists pgcrypto;

create table if not exists participants (
  id uuid primary key,
  display_name text not null,
  linkedin_url text not null,
  title text,
  created_at timestamptz not null default now()
);

create table if not exists pods (
  id uuid primary key default gen_random_uuid(),
  content_type text not null default 'linkedin_post',
  target_audience text not null,
  post_goal text not null,
  tone text not null,
  status text not null check (status in ('waiting', 'active', 'completed', 'expired')),
  max_participants int not null default 8,
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists pod_participants (
  id uuid primary key default gen_random_uuid(),
  pod_id uuid not null references pods(id) on delete cascade,
  participant_id uuid not null references participants(id) on delete cascade,
  status text not null check (status in ('active', 'completed', 'left')),
  joined_at timestamptz not null default now(),
  completed_at timestamptz,
  unique(pod_id, participant_id)
);

create table if not exists drafts (
  id uuid primary key default gen_random_uuid(),
  pod_id uuid not null references pods(id) on delete cascade,
  participant_id uuid not null references participants(id) on delete cascade,
  content text not null default '',
  status text not null check (status in ('drafting', 'shared', 'final')),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique(pod_id, participant_id)
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  pod_id uuid not null references pods(id) on delete cascade,
  participant_id uuid not null references participants(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists reactions (
  id uuid primary key default gen_random_uuid(),
  draft_id uuid not null references drafts(id) on delete cascade,
  participant_id uuid not null references participants(id) on delete cascade,
  reaction_type text not null check (reaction_type in ('strong_hook', 'clear_insight', 'good_takeaway', 'tighten_this', 'relatable')),
  created_at timestamptz not null default now(),
  unique(draft_id, participant_id, reaction_type)
);

create index if not exists idx_pods_match on pods (content_type, post_goal, status, expires_at);
create index if not exists idx_pod_participants_pod on pod_participants (pod_id, status);
create index if not exists idx_drafts_pod on drafts (pod_id);
create index if not exists idx_messages_pod_created on messages (pod_id, created_at);
create index if not exists idx_reactions_draft on reactions (draft_id);

create or replace function prevent_pod_over_capacity()
returns trigger
language plpgsql
as $$
declare
  active_count int;
  pod_capacity int;
begin
  if new.status <> 'active' then
    return new;
  end if;

  select max_participants into pod_capacity from pods where id = new.pod_id;

  select count(*) into active_count
  from pod_participants
  where pod_id = new.pod_id
    and status = 'active'
    and id <> coalesce(new.id, gen_random_uuid());

  if active_count >= pod_capacity then
    raise exception 'pod is at capacity';
  end if;

  return new;
end;
$$;

drop trigger if exists pod_capacity_guard on pod_participants;
create trigger pod_capacity_guard
before insert or update of status on pod_participants
for each row execute function prevent_pod_over_capacity();

alter table participants enable row level security;
alter table pods enable row level security;
alter table pod_participants enable row level security;
alter table drafts enable row level security;
alter table messages enable row level security;
alter table reactions enable row level security;

create policy "mvp public read participants" on participants for select using (true);
create policy "mvp public insert participants" on participants for insert with check (true);
create policy "mvp public update participants" on participants for update using (true) with check (true);

create policy "mvp public read pods" on pods for select using (true);
create policy "mvp public insert pods" on pods for insert with check (true);
create policy "mvp public update pods" on pods for update using (true) with check (true);

create policy "mvp public read pod participants" on pod_participants for select using (true);
create policy "mvp public insert pod participants" on pod_participants for insert with check (true);
create policy "mvp public update pod participants" on pod_participants for update using (true) with check (true);

create policy "mvp public read drafts" on drafts for select using (true);
create policy "mvp public insert drafts" on drafts for insert with check (true);
create policy "mvp public update drafts" on drafts for update using (true) with check (true);

create policy "mvp public read messages" on messages for select using (true);
create policy "mvp public insert messages" on messages for insert with check (true);

create policy "mvp public read reactions" on reactions for select using (true);
create policy "mvp public insert reactions" on reactions for insert with check (true);

alter publication supabase_realtime add table pods;
alter publication supabase_realtime add table pod_participants;
alter publication supabase_realtime add table drafts;
alter publication supabase_realtime add table messages;
alter publication supabase_realtime add table reactions;
