-- Run ONCE in Supabase → SQL Editor.
create function today() returns date language sql stable as $$ select (now() at time zone 'Africa/Cairo')::date $$;

create table profiles(id uuid primary key references auth.users on delete cascade, name text not null check(length(name)<=40), bg text not null default 'lavender');
create table xp(user_id uuid not null references auth.users on delete cascade, source text, ref text, amount int not null, at timestamptz default now(), primary key(user_id,source,ref));
create table timer(user_id uuid primary key references auth.users on delete cascade, since timestamptz, acc int not null default 0, total int not null default 0, subject text default 'English');
create table study(id bigint generated always as identity primary key, user_id uuid not null references auth.users on delete cascade, subject text, secs int, day date default today());
create table prayers(user_id uuid default auth.uid() references auth.users on delete cascade, day date, name text check(name in('Fajr','Dhuhr','Asr','Maghrib','Isha')), primary key(user_id,day,name));
create table tasks(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, title text not null check(length(title) between 1 and 200), done boolean not null default false, done_at timestamptz, created_at timestamptz default now());
create table moods(user_id uuid default auth.uid() references auth.users on delete cascade, day date, mood text not null, note text check(length(note)<=500), primary key(user_id,day));
create table backgrounds(id text primary key, price int not null);
insert into backgrounds values('lavender',0),('pink',150),('sky',200),('mint',250),('peach',300),('galaxy',350);
create table owned(user_id uuid references auth.users on delete cascade, bg text references backgrounds, primary key(user_id,bg));

create function new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into profiles(id,name) values(new.id,left(split_part(new.email,'@',1),40));
  insert into timer(user_id) values(new.id);
  return new;
end $$;
create trigger on_signup after insert on auth.users for each row execute function new_user();
-- accounts created before this script
insert into profiles(id,name) select id,left(split_part(email,'@',1),40) from auth.users;
insert into timer(user_id) select id from auth.users;

create function prayer_xp() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_op='INSERT' then
    insert into xp values(new.user_id,'prayer',new.day||new.name,10) on conflict do nothing;
  else
    delete from xp where user_id=old.user_id and source='prayer' and ref=old.day||old.name;
  end if;
  return null;
end $$;
create trigger prayer_xp after insert or delete on prayers for each row execute function prayer_xp();

create function task_xp() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if not new.done then new.done_at=null;
  elsif tg_op='UPDATE' and old.done then new.done_at=old.done_at;
  else
    new.done_at=now();
    insert into xp values(new.user_id,'task',new.id::text,10) on conflict do nothing;
  end if;
  return new;
end $$;
create trigger task_xp before insert or update on tasks for each row execute function task_xp();

create function study_timer(action text, subj text) returns void language plpgsql security definer set search_path=public as $$
declare r timer; d int := 0;
begin
  select * into r from timer where user_id=auth.uid() for update;
  if action='start' and r.since is null then
    update timer set since=now(), subject=case when acc=0 then left(subj,20) else subject end where user_id=r.user_id;
  elsif action in('pause','finish') then
    -- one uninterrupted run counts for at most 4 hours
    if r.since is not null then d := least(extract(epoch from now()-r.since),14400); end if;
    update timer set since=null, total=total+d, acc=case when action='finish' then 0 else acc+d end where user_id=r.user_id;
    if action='finish' and r.acc+d>=60 then insert into study(user_id,subject,secs) values(r.user_id,r.subject,r.acc+d); end if;
    insert into xp select r.user_id,'study',h::text,20 from generate_series(1,(r.total+d)/3600) h on conflict do nothing;
  end if;
end $$;

create function buy(item text) returns void language plpgsql security definer set search_path=public as $$
declare cost int;
begin
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  select price into strict cost from backgrounds where id=item;
  if exists(select 1 from owned where user_id=auth.uid() and bg=item) then return; end if;
  if (select coalesce(sum(amount),0) from xp where user_id=auth.uid())<cost then raise exception 'Not enough XP'; end if;
  insert into xp values(auth.uid(),'buy',item,-cost);
  insert into owned values(auth.uid(),item);
end $$;

create function xp_totals() returns json language sql stable as $$
  select json_build_object('balance',coalesce(sum(amount),0),'earned',coalesce(sum(amount) filter(where source<>'buy'),0)) from xp where user_id=auth.uid() $$;

-- community totals only: never reads prayers or moods
create function community() returns json language sql stable security definer set search_path=public as $$
  with w as (select date_trunc('week',today()::timestamp)::date d),
  s as (select user_id,secs from study,w where day>=d),
  k as (select user_id from tasks,w where done and (done_at at time zone 'Africa/Cairo')::date>=d)
  select json_build_object(
   'people',(select count(*) from (select user_id from s union select user_id from k) u),
   'all_sessions',(select count(*) from s where secs>=600),
   'my_sessions',(select count(*) from s where secs>=600 and user_id=auth.uid()),
   'all_tasks',(select count(*) from k),
   'my_tasks',(select count(*) from k where user_id=auth.uid()),
   'all_minutes',(select coalesce(sum(secs),0)/60 from s),
   'my_minutes',(select coalesce(sum(secs),0)/60 from s where user_id=auth.uid())) $$;
revoke execute on function study_timer, buy, community from public, anon;
grant execute on function study_timer, buy, community to authenticated;

-- Row Level Security: no policy means no access
alter table profiles enable row level security;
alter table xp enable row level security;
alter table timer enable row level security;
alter table study enable row level security;
alter table prayers enable row level security;
alter table tasks enable row level security;
alter table moods enable row level security;
alter table backgrounds enable row level security;
alter table owned enable row level security;

create policy r on profiles for select using(id=auth.uid());
create policy u on profiles for update using(id=auth.uid()) with check(id=auth.uid() and (bg='lavender' or exists(select 1 from owned o where o.user_id=auth.uid() and o.bg=profiles.bg)));
revoke update on profiles from authenticated, anon;
grant update(name,bg) on profiles to authenticated;
create policy r on xp for select using(user_id=auth.uid());
create policy r on timer for select using(user_id=auth.uid());
create policy r on study for select using(user_id=auth.uid());
create policy r on owned for select using(user_id=auth.uid());
create policy r on prayers for select using(user_id=auth.uid());
create policy i on prayers for insert with check(user_id=auth.uid() and day=today());
create policy d on prayers for delete using(user_id=auth.uid() and day=today());
create policy a on tasks using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy r on moods for select using(user_id=auth.uid());
create policy i on moods for insert with check(user_id=auth.uid() and day=today());
create policy u on moods for update using(user_id=auth.uid() and day=today()) with check(user_id=auth.uid() and day=today());
