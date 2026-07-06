-- AM Terminal database schema
-- Run this in the Supabase SQL editor (Project -> SQL Editor -> New query)

create extension if not exists "uuid-ossp";

-- Every WhatsApp / Email message the listener picks up
create table if not exists messages (
  id uuid primary key default uuid_generate_v4(),
  source text not null check (source in ('whatsapp', 'email')),
  sender_id text not null,          -- phone number (whatsapp) or email address (email)
  sender_name text,                 -- contact/display name if known
  group_name text,                  -- whatsapp group name, null for 1:1 chats
  subject text,                     -- email subject, null for whatsapp
  body text not null,
  is_priority boolean not null default false,
  matched_rule text,                -- human-readable reason it was flagged priority
  external_id text,                 -- provider message id, used to dedupe
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create unique index if not exists messages_external_id_idx on messages (source, external_id);
create index if not exists messages_occurred_at_idx on messages (occurred_at desc);
create index if not exists messages_priority_idx on messages (is_priority, occurred_at desc);

-- Rules that decide what counts as "priority"
create table if not exists priority_rules (
  id uuid primary key default uuid_generate_v4(),
  rule_type text not null check (rule_type in ('phone', 'contact_name', 'whatsapp_group', 'email_address', 'email_domain')),
  value text not null,              -- e.g. "+919876543210", "Deal Team", "acme.com"
  label text,                       -- optional friendly label shown in the UI
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index if not exists priority_rules_unique on priority_rules (rule_type, lower(value));

-- Enable realtime so the dashboard gets live updates
alter publication supabase_realtime add table messages;

-- Row Level Security: locked down by default since this app uses the
-- service-role key from the listener (server-side) and the anon key
-- from the dashboard (read-only, gated by the passcode middleware).
alter table messages enable row level security;
alter table priority_rules enable row level security;

create policy "public read messages" on messages for select using (true);
create policy "public read priority_rules" on priority_rules for select using (true);
-- Inserts/updates/deletes only happen via the service-role key (listener + admin actions),
-- which bypasses RLS entirely, so no write policies are defined here on purpose.
