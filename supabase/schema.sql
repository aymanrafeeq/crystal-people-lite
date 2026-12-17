-- Crystal People Lite: one row per employee per monthly review.
create extension if not exists pgcrypto;

create table if not exists public.reviews (
  id              uuid primary key default gen_random_uuid(),
  employee_id     text not null,
  manager_id      text not null,
  month           date not null check (extract(day from month) = 1),
  output_quality  smallint not null check (output_quality between 1 and 5),
  attendance      smallint not null check (attendance between 1 and 5),
  teamwork        smallint not null check (teamwork between 1 and 5),
  comment         text not null,
  ai_assisted     boolean not null default false,
  created_at      timestamptz not null default now(),
  unique (employee_id, month)
);

create index if not exists reviews_employee_month on public.reviews (employee_id, month);

-- Row Level Security on, with no policies: the public anon key can read/write nothing.
-- The app talks to Supabase only from server routes with the service-role key,
-- after checking the signed session (managers write; employees read only their own rows).
alter table public.reviews enable row level security;
