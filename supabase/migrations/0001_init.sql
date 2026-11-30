-- Campus Lost & Found: schema, security rules, and workflow functions.
-- Run this whole file once in the Supabase SQL editor (or `supabase db push`).

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role text not null default 'student' check (role in ('student', 'staff')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when new.raw_user_meta_data ->> 'role' = 'staff' then 'staff' else 'student' end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Items (one table for lost reports and found posts)
-- ---------------------------------------------------------------------------
create table public.items (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('lost', 'found')),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 2 and 80),
  description text not null default '' check (char_length(description) <= 600),
  category text not null,
  location text not null,
  location_detail text not null default '' check (char_length(location_detail) <= 120),
  happened_on date not null default current_date,
  photo_path text,
  -- Found items only: where the item is being kept until it is claimed.
  handoff text check (handoff in ('with_finder', 'desk')),
  desk text,
  status text not null default 'open' check (status in ('open', 'returned', 'closed')),
  created_at timestamptz not null default now(),
  constraint found_needs_handoff check (kind = 'lost' or handoff is not null)
);

create index items_browse_idx on public.items (kind, status, created_at desc);
create index items_category_idx on public.items (category);
create index items_location_idx on public.items (location);
create index items_user_idx on public.items (user_id);

-- Questions the finder asks claimants. Public, so claimants can answer them.
create table public.item_questions (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  position smallint not null default 0,
  question text not null check (char_length(question) between 4 and 200)
);
create index item_questions_item_idx on public.item_questions (item_id);

-- The finder's private notes on identifying details. Only the finder can read them.
create table public.item_private_notes (
  item_id uuid primary key references public.items (id) on delete cascade,
  notes text not null default '' check (char_length(notes) <= 600)
);

-- ---------------------------------------------------------------------------
-- Claims and pickup codes
-- ---------------------------------------------------------------------------
create table public.claims (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  claimant_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  answers jsonb not null default '[]'::jsonb,
  lost_where text not null default '' check (char_length(lost_where) <= 200),
  lost_when text not null default '' check (char_length(lost_when) <= 120),
  extra text not null default '' check (char_length(extra) <= 600),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'declined', 'returned', 'withdrawn')),
  decision_note text not null default '',
  pickup_instructions text not null default '',
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  returned_at timestamptz,
  unique (item_id, claimant_id)
);
create index claims_item_idx on public.claims (item_id);
create index claims_claimant_idx on public.claims (claimant_id);

-- Only the claimant can read their own pickup code. The finder must ask for it.
create table public.claim_codes (
  claim_id uuid primary key references public.claims (id) on delete cascade,
  code text not null
);

-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null default '',
  href text not null default '/',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create or replace function public.notify(
  p_user uuid, p_kind text, p_title text, p_body text, p_href text
) returns void
language sql
security definer
set search_path = public
as $$
  insert into public.notifications (user_id, kind, title, body, href)
  values (p_user, p_kind, p_title, p_body, p_href);
$$;
revoke execute on function public.notify(uuid, text, text, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_item_owner(p_item uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.items where id = p_item and user_id = auth.uid());
$$;

create or replace function public.title_words(p text)
returns text[]
language sql
immutable
as $$
  select coalesce(array_agg(w), '{}')
  from unnest(regexp_split_to_array(lower(coalesce(p, '')), '[^a-z0-9]+')) as w
  where char_length(w) >= 3;
$$;

-- ---------------------------------------------------------------------------
-- Triggers: matching alerts and claim alerts
-- ---------------------------------------------------------------------------
-- When something is reported found, alert owners of similar open lost reports.
create or replace function public.on_found_item_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
begin
  if new.kind <> 'found' then
    return new;
  end if;

  for r in
    select l.id, l.user_id, l.title
    from public.items l
    where l.kind = 'lost'
      and l.status = 'open'
      and l.user_id <> new.user_id
      and l.category = new.category
      and abs(l.happened_on - new.happened_on) <= 30
      and (
        l.location = new.location
        or public.title_words(l.title) && public.title_words(new.title)
      )
  loop
    perform public.notify(
      r.user_id,
      'match',
      'Possible match for "' || r.title || '"',
      'Someone found "' || new.title || '" at ' || new.location || '.',
      '/items/' || new.id
    );
  end loop;

  return new;
end;
$$;

create trigger found_item_created
  after insert on public.items
  for each row execute function public.on_found_item_created();

create or replace function public.on_claim_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  it record;
begin
  select id, user_id, title into it from public.items where id = new.item_id;
  perform public.notify(
    it.user_id,
    'claim_new',
    'Someone says "' || it.title || '" is theirs',
    'Review their answers before you hand it over.',
    '/claims/' || new.id
  );
  return new;
end;
$$;

create trigger claim_created
  after insert on public.claims
  for each row execute function public.on_claim_created();

-- ---------------------------------------------------------------------------
-- Workflow functions (the only way claim status can change)
-- ---------------------------------------------------------------------------
create or replace function public.decide_claim(
  p_claim uuid, p_approve boolean, p_note text default '', p_pickup text default ''
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  c record;
  it record;
  v_code text;
  alphabet text := 'ACDEFGHJKMNPQRTUVWXY34679';
  i int;
begin
  select * into c from public.claims where id = p_claim for update;
  if not found then raise exception 'Claim not found'; end if;

  select * into it from public.items where id = c.item_id;
  if it.user_id <> auth.uid() then raise exception 'Only the finder can review this claim'; end if;
  if c.status <> 'pending' then raise exception 'This claim was already reviewed'; end if;
  if it.status <> 'open' then raise exception 'This item is no longer open'; end if;

  if p_approve then
    if exists (select 1 from public.claims where item_id = it.id and status = 'approved') then
      raise exception 'You already approved another claim for this item';
    end if;
    if char_length(trim(coalesce(p_pickup, ''))) < 4 then
      raise exception 'Add pickup instructions';
    end if;

    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(alphabet, 1 + floor(random() * char_length(alphabet))::int, 1);
    end loop;

    update public.claims
      set status = 'approved', decision_note = coalesce(p_note, ''),
          pickup_instructions = trim(p_pickup), decided_at = now()
      where id = c.id;
    insert into public.claim_codes (claim_id, code) values (c.id, v_code)
      on conflict (claim_id) do update set code = excluded.code;

    perform public.notify(
      c.claimant_id, 'claim_approved',
      'Your claim for "' || it.title || '" was approved',
      'Open it to see your pickup code and where to go.',
      '/claims/' || c.id
    );
  else
    update public.claims
      set status = 'declined', decision_note = coalesce(p_note, ''), decided_at = now()
      where id = c.id;

    perform public.notify(
      c.claimant_id, 'claim_declined',
      'Your claim for "' || it.title || '" was not approved',
      coalesce(nullif(p_note, ''), 'Your answers did not match the finder''s notes.'),
      '/claims/' || c.id
    );
  end if;
end;
$$;

create or replace function public.complete_handoff(p_claim uuid, p_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  c record;
  it record;
  v_code text;
  other record;
begin
  select * into c from public.claims where id = p_claim for update;
  if not found then raise exception 'Claim not found'; end if;

  select * into it from public.items where id = c.item_id for update;
  if it.user_id <> auth.uid() then raise exception 'Only the finder can confirm the handoff'; end if;
  if c.status <> 'approved' then raise exception 'This claim is not approved'; end if;

  select code into v_code from public.claim_codes where claim_id = c.id;
  if v_code is null or upper(trim(p_code)) <> v_code then
    raise exception 'That code does not match. Ask the owner to read it again.';
  end if;

  update public.claims set status = 'returned', returned_at = now() where id = c.id;
  update public.items set status = 'returned' where id = it.id;

  for other in
    select id, claimant_id from public.claims where item_id = it.id and status = 'pending'
  loop
    update public.claims
      set status = 'declined', decision_note = 'The item was returned to someone else.', decided_at = now()
      where id = other.id;
    perform public.notify(
      other.claimant_id, 'claim_declined',
      '"' || it.title || '" was returned to someone else',
      'Another claim was verified first.',
      '/claims/' || other.id
    );
  end loop;

  perform public.notify(
    c.claimant_id, 'claim_returned',
    '"' || it.title || '" is marked as returned',
    'Glad it found its way back.',
    '/claims/' || c.id
  );
end;
$$;

create or replace function public.withdraw_claim(p_claim uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.claims
    set status = 'withdrawn', decided_at = now()
    where id = p_claim and claimant_id = auth.uid() and status in ('pending', 'approved');
  if not found then raise exception 'This claim can no longer be withdrawn'; end if;
  delete from public.claim_codes where claim_id = p_claim;
end;
$$;

revoke execute on function public.decide_claim(uuid, boolean, text, text) from public, anon;
revoke execute on function public.complete_handoff(uuid, text) from public, anon;
revoke execute on function public.withdraw_claim(uuid) from public, anon;
grant execute on function public.decide_claim(uuid, boolean, text, text) to authenticated;
grant execute on function public.complete_handoff(uuid, text) to authenticated;
grant execute on function public.withdraw_claim(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.item_questions enable row level security;
alter table public.item_private_notes enable row level security;
alter table public.claims enable row level security;
alter table public.claim_codes enable row level security;
alter table public.notifications enable row level security;

-- Profiles hold only a name and role. Signed-in users can see names.
create policy "profiles readable by signed-in users" on public.profiles
  for select to authenticated using (true);
create policy "update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Items: anyone can browse; you can only write your own.
create policy "items are public" on public.items
  for select to anon, authenticated using (true);
create policy "create own items" on public.items
  for insert to authenticated with check (user_id = auth.uid());
create policy "update own items" on public.items
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own items" on public.items
  for delete to authenticated using (user_id = auth.uid());

create policy "questions are public" on public.item_questions
  for select to anon, authenticated using (true);
create policy "finder manages questions" on public.item_questions
  for all to authenticated
  using (public.is_item_owner(item_id)) with check (public.is_item_owner(item_id));

create policy "finder manages private notes" on public.item_private_notes
  for all to authenticated
  using (public.is_item_owner(item_id)) with check (public.is_item_owner(item_id));

-- Claims: visible to the claimant and the finder. Created by claimants only.
create policy "claimant or finder can read claims" on public.claims
  for select to authenticated
  using (claimant_id = auth.uid() or public.is_item_owner(item_id));
create policy "claim a found item" on public.claims
  for insert to authenticated
  with check (
    claimant_id = auth.uid()
    and status = 'pending'
    and exists (
      select 1 from public.items i
      where i.id = item_id and i.kind = 'found' and i.status = 'open' and i.user_id <> auth.uid()
    )
  );

create policy "claimant reads own code" on public.claim_codes
  for select to authenticated
  using (exists (select 1 from public.claims c where c.id = claim_id and c.claimant_id = auth.uid()));

create policy "read own notifications" on public.notifications
  for select to authenticated using (user_id = auth.uid());
create policy "mark own notifications read" on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Photo storage
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('item-photos', 'item-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "upload photos to own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'item-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'item-photos' and (storage.foldername(name))[1] = auth.uid()::text);
