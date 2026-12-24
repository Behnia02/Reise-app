-- Reise-App: im Supabase-Projekt unter "SQL Editor" einmal ausführen.
-- Vorher HIER-CODE-EINTRAGEN durch einen eigenen langen Code ersetzen (mind. 12 Zeichen, keine Leer- oder Sonderzeichen).
create schema if not exists privat;
revoke all on schema privat from public, anon, authenticated;
create table if not exists privat.zugang (code text not null check (length(code) >= 12 and code not like 'HIER-%'));
delete from privat.zugang;
insert into privat.zugang values ('HIER-CODE-EINTRAGEN');

create table if not exists public.daten (
  id text primary key check (length(id) <= 200),
  inhalt jsonb check (inhalt is null or length(inhalt::text) <= 600000),
  von text check (length(von) <= 40),
  geaendert timestamptz not null default clock_timestamp()
);
create index if not exists daten_geaendert on public.daten (geaendert, id);

create or replace function public.code_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from privat.zugang
    where code = (nullif(current_setting('request.headers', true), '')::json ->> 'x-reise-code'));
$$;
create or replace function public.daten_zeit() returns trigger
language plpgsql set search_path = '' as $$ begin new.geaendert := clock_timestamp(); return new; end $$;
drop trigger if exists daten_zeit on public.daten;
create trigger daten_zeit before insert or update on public.daten for each row execute function public.daten_zeit();

alter table public.daten enable row level security;
revoke all on public.daten from anon, authenticated;
grant select, insert, update on public.daten to anon;
revoke all on function public.code_ok() from public;
grant execute on function public.code_ok() to anon;
drop policy if exists lesen on public.daten;
drop policy if exists neu on public.daten;
drop policy if exists aendern on public.daten;
create policy lesen on public.daten for select to anon using ((select public.code_ok()));
create policy neu on public.daten for insert to anon with check ((select public.code_ok()));
create policy aendern on public.daten for update to anon using ((select public.code_ok())) with check ((select public.code_ok()));
