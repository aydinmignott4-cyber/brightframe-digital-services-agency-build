create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  password_hash text not null,
  name text not null,
  business_name text not null default '',
  phone text not null default '',
  role text not null default 'customer' check (role in ('customer','admin')),
  disabled boolean not null default false,
  referral_code text not null unique,
  referred_by uuid references users(id) on delete set null,
  source text not null default 'direct',
  created_at timestamptz not null default now()
);
create table sessions (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null
);
create index on sessions(user_id);
create table password_resets (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null
);
create table services (
  id serial primary key,
  slug text not null unique,
  name text not null,
  tagline text not null,
  description text not null,
  art text not null default 'site',
  active boolean not null default true,
  sort int not null default 100
);
create table packages (
  id serial primary key,
  service_id int not null references services(id) on delete cascade,
  name text not null,
  price_cents int not null check (price_cents between 100 and 5000000),
  features text[] not null default '{}',
  delivery_days int not null default 5 check (delivery_days between 1 and 120),
  revisions int not null default 2 check (revisions between 0 and 50),
  featured boolean not null default false,
  active boolean not null default true,
  sort int not null default 100
);
create table discount_codes (
  id serial primary key,
  code text not null unique check (code = upper(code)),
  kind text not null check (kind in ('percent','fixed')),
  amount int not null check (amount > 0 and (kind = 'fixed' or amount <= 90)),
  campaign text not null default '',
  max_uses int,
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  user_id uuid not null references users(id),
  package_id int references packages(id) on delete set null,
  service_name text not null,
  package_name text not null,
  delivery_days int not null,
  revisions int not null,
  subtotal_cents int not null,
  discount_cents int not null default 0,
  total_cents int not null check (total_cents >= 50),
  discount_code text,
  status text not null default 'awaiting_payment' check (status in
    ('awaiting_payment','new','accepted','in_progress','in_review','completed','rejected','cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in
    ('unpaid','pending','paid','failed','partially_refunded','refunded')),
  refunded_cents int not null default 0,
  brief jsonb not null,
  admin_notes text not null default '',
  stripe_session_id text unique,
  stripe_payment_intent text unique,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  due_at timestamptz,
  completed_at timestamptz
);
create index on orders(user_id);
create index on orders(status);
create table order_events (
  id bigserial primary key,
  order_id uuid not null references orders(id) on delete cascade,
  message text not null,
  internal boolean not null default false,
  created_at timestamptz not null default now()
);
create index on order_events(order_id);
create table payments (
  id bigserial primary key,
  order_id uuid not null references orders(id),
  kind text not null check (kind in ('charge','refund')),
  method text not null default 'stripe',
  amount_cents int not null check (amount_cents > 0),
  reference text unique,
  created_at timestamptz not null default now()
);
create index on payments(order_id);
create table stripe_events (id text primary key, created_at timestamptz not null default now());
create table files (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete cascade,
  kind text not null check (kind in ('customer','deliverable','portfolio')),
  name text not null,
  mime text not null default '',
  size int not null default 0,
  data bytea,
  url text,
  created_at timestamptz not null default now(),
  check (data is not null or url is not null)
);
create index on files(order_id);
create table messages (
  id bigserial primary key,
  order_id uuid not null references orders(id) on delete cascade,
  from_admin boolean not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on messages(order_id);
create table leads (
  id serial primary key,
  business text not null,
  contact_name text not null default '',
  email text not null default '',
  phone text not null default '',
  website text not null default '',
  city text not null default '',
  industry text not null default '',
  needs text[] not null default '{}',
  source text not null default 'manual',
  status text not null default 'prospect' check (status in ('prospect','contacted','replied','quoted','won','lost')),
  warm boolean not null default false,
  opted_out boolean not null default false,
  value_cents int not null default 0,
  follow_up date,
  external_ref text unique,
  user_id uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  first_contacted_at timestamptz,
  won_at timestamptz
);
create index on leads(status);
create index on leads(lower(email));
create table lead_activities (
  id bigserial primary key,
  lead_id int not null references leads(id) on delete cascade,
  kind text not null,
  body text not null,
  created_at timestamptz not null default now()
);
create index on lead_activities(lead_id);
create table templates (
  id serial primary key,
  kind text not null check (kind in ('outreach','social')),
  name text not null,
  subject text not null default '',
  body text not null
);
create table emails (
  id bigserial primary key,
  to_email text not null,
  subject text not null,
  body text not null,
  status text not null check (status in ('sent','failed','not_configured')),
  error text not null default '',
  created_at timestamptz not null default now()
);
create table ai_drafts (
  id serial primary key,
  tool text not null,
  input text not null,
  output text not null,
  status text not null default 'draft' check (status in ('draft','approved')),
  order_id uuid references orders(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table portfolio (
  id serial primary key,
  title text not null,
  category text not null,
  description text not null,
  is_concept boolean not null default false,
  art text,
  file_id uuid references files(id) on delete set null,
  link text not null default '',
  active boolean not null default true,
  sort int not null default 100
);
create table content (key text primary key, value text not null);
create table launch_done (task text primary key, done_at timestamptz not null default now());
create table rate_limits (
  key text not null, window_start timestamptz not null, hits int not null default 1,
  primary key (key, window_start)
);
