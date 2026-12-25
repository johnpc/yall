-- Hosts own events and read their RSVPs through row level security.
-- Guests have no account and no table access: they hold an unguessable slug and
-- go through the definer functions below, which return only what an invite shows.

create table public.events (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  owner_id        text not null default auth.uid() references auth."user" (id) on delete cascade,
  title           text not null check (char_length(title) between 1 and 80),
  host_name       text not null check (char_length(host_name) between 1 and 60),
  description     text not null default '' check (char_length(description) <= 1000),
  location_name   text not null default '' check (char_length(location_name) <= 100),
  address         text not null default '' check (char_length(address) <= 200),
  starts_at       timestamptz not null,
  ends_at         timestamptz not null,
  time_zone       text not null check (char_length(time_zone) between 1 and 64),
  theme           text not null default 'supper' check (theme ~ '^[a-z]{1,20}$'),
  show_guest_list boolean not null default true,
  canceled        boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index events_owner_starts_idx on public.events (owner_id, starts_at desc);

create table public.rsvps (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references public.events (id) on delete cascade,
  guest_key  text not null,
  name       text not null check (char_length(name) between 1 and 60),
  status     text not null check (status in ('going', 'maybe', 'no')),
  party_size integer not null default 1 check (party_size between 1 and 20),
  note       text not null default '' check (char_length(note) <= 280),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, guest_key)
);

create schema private;

create function private.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger events_touch before update on public.events
  for each row execute function private.touch_updated_at();
create trigger rsvps_touch before update on public.rsvps
  for each row execute function private.touch_updated_at();

alter table public.events enable row level security;
create policy "events_select_own" on public.events for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy "events_insert_own" on public.events for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy "events_update_own" on public.events for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "events_delete_own" on public.events for delete to authenticated
  using ((select auth.uid()) = owner_id);

-- id, slug and owner_id are never client-writable.
grant select, delete on public.events to authenticated;
grant insert (title, host_name, description, location_name, address, starts_at, ends_at, time_zone, theme, show_guest_list)
  on public.events to authenticated;
grant update (title, host_name, description, location_name, address, starts_at, ends_at, time_zone, theme, show_guest_list, canceled)
  on public.events to authenticated;

alter table public.rsvps enable row level security;
create policy "rsvps_select_host" on public.rsvps for select to authenticated
  using (event_id in (select e.id from public.events e where e.owner_id = (select auth.uid())));
create policy "rsvps_delete_host" on public.rsvps for delete to authenticated
  using (event_id in (select e.id from public.events e where e.owner_id = (select auth.uid())));
-- guest_key is left out: a host never needs it.
grant select (id, event_id, name, status, party_size, note, created_at, updated_at) on public.rsvps to authenticated;
grant delete on public.rsvps to authenticated;

create function private.guest_key(p_token text) returns text language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
$$;

-- The invite as its guests see it; null when the slug matches nothing.
create function public.get_invite(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'slug', e.slug,
    'title', e.title,
    'hostName', e.host_name,
    'description', e.description,
    'locationName', e.location_name,
    'address', e.address,
    'startsAt', e.starts_at,
    'endsAt', e.ends_at,
    'timeZone', e.time_zone,
    'theme', e.theme,
    'canceled', e.canceled,
    'version', floor(extract(epoch from e.updated_at) * 1000)::bigint,
    'showGuestList', e.show_guest_list,
    'goingCount', (select coalesce(sum(r.party_size), 0) from public.rsvps r where r.event_id = e.id and r.status = 'going'),
    'guests', case when e.show_guest_list then (
      select coalesce(jsonb_agg(g.name order by g.created_at), '[]'::jsonb)
      from (select r.name, r.created_at from public.rsvps r
            where r.event_id = e.id and r.status = 'going' order by r.created_at limit 50) g
    ) else '[]'::jsonb end
  )
  from public.events e where e.slug = p_slug
$$;

-- A guest's own reply, found by the secret token only their device holds.
create function public.get_my_rsvp(p_slug text, p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', r.name, 'status', r.status, 'partySize', r.party_size, 'note', r.note)
  from public.rsvps r join public.events e on e.id = r.event_id
  where e.slug = p_slug and r.guest_key = private.guest_key(p_token)
$$;

create function public.submit_rsvp(
  p_slug text, p_token text, p_name text, p_status text, p_party_size integer, p_note text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_event public.events;
begin
  if p_token is null or char_length(p_token) not between 32 and 128 then
    raise exception 'invalid_token';
  end if;
  -- The row lock serializes replies to one event, so the cap below holds under a burst.
  select * into v_event from public.events where slug = p_slug for update;
  if not found then raise exception 'invite_not_found'; end if;
  if v_event.canceled then raise exception 'event_canceled'; end if;
  if v_event.ends_at < now() then raise exception 'event_over'; end if;
  if (select count(*) from public.rsvps where event_id = v_event.id) >= 1000
     and not exists (select 1 from public.rsvps
                     where event_id = v_event.id and guest_key = private.guest_key(p_token)) then
    raise exception 'event_full';
  end if;
  insert into public.rsvps (event_id, guest_key, name, status, party_size, note)
  values (v_event.id, private.guest_key(p_token), btrim(p_name), p_status, p_party_size, btrim(coalesce(p_note, '')))
  on conflict (event_id, guest_key) do update
    set name = excluded.name, status = excluded.status,
        party_size = excluded.party_size, note = excluded.note;
end $$;

revoke execute on function public.get_invite(text) from public;
revoke execute on function public.get_my_rsvp(text, text) from public;
revoke execute on function public.submit_rsvp(text, text, text, text, integer, text) from public;
grant execute on function public.get_invite(text) to anon, authenticated;
grant execute on function public.get_my_rsvp(text, text) to anon, authenticated;
grant execute on function public.submit_rsvp(text, text, text, text, integer, text) to anon, authenticated;
