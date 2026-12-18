
create type public.app_role as enum ('super_admin','hospital','provider','driver','patient','referral');
create type public.approval_status as enum ('pending_payment','pending_approval','approved','rejected','suspended');
create type public.verify_status as enum ('pending','verified','rejected','suspended');
create type public.ambulance_category as enum ('basic','bls','als','icu','neonatal','cardiac');
create type public.booking_status as enum ('requested','driver_assigned','driver_reached','patient_picked_up','reached_hospital','completed','cancelled');
create type public.wallet_owner_type as enum ('hospital','provider','driver','referral');

create or replace function public.set_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;

create or replace function public.gen_code(p_prefix text, p_len int) returns text language sql volatile set search_path = public as $$
  select p_prefix || upper(substr(md5(gen_random_uuid()::text), 1, p_len))
$$;

-- ===== profiles & roles =====
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade deferrable initially immediate,
  full_name text not null default '',
  email text,
  phone text,
  address text,
  city text,
  state text,
  emergency_contact_name text,
  emergency_contact_phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade deferrable initially immediate,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
create index user_roles_role_idx on public.user_roles (role);

grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'super_admin')
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

create policy "roles_select" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

grant select on public.profiles to authenticated;
grant update (full_name, phone, address, city, state, emergency_contact_name, emergency_contact_phone) on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "profiles_select" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles_update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ===== bank accounts & saved addresses =====
create table public.bank_accounts (
  owner_id uuid primary key references public.profiles(id) on delete cascade,
  account_holder text not null,
  account_number text not null,
  ifsc text not null,
  bank_name text not null,
  upi_id text,
  updated_at timestamptz not null default now()
);
create trigger bank_accounts_updated before update on public.bank_accounts for each row execute function public.set_updated_at();
grant select, insert, update on public.bank_accounts to authenticated;
grant all on public.bank_accounts to service_role;
alter table public.bank_accounts enable row level security;
create policy "bank_select" on public.bank_accounts for select to authenticated using (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "bank_insert" on public.bank_accounts for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "bank_update" on public.bank_accounts for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create table public.saved_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null,
  address text not null,
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now()
);
create index saved_addresses_user_idx on public.saved_addresses (user_id, created_at desc);
grant select, insert, update, delete on public.saved_addresses to authenticated;
grant all on public.saved_addresses to service_role;
alter table public.saved_addresses enable row level security;
create policy "addr_select" on public.saved_addresses for select to authenticated using (user_id = (select auth.uid()));
create policy "addr_insert" on public.saved_addresses for insert to authenticated with check (user_id = (select auth.uid()));
create policy "addr_update" on public.saved_addresses for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "addr_delete" on public.saved_addresses for delete to authenticated using (user_id = (select auth.uid()));

-- ===== hospitals =====
create table public.hospitals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete cascade,
  name text not null,
  admin_name text not null,
  phone text not null,
  email text not null,
  address text not null,
  city text not null,
  state text not null,
  pincode text,
  registration_number text not null,
  description text,
  facilities text[] not null default '{}',
  departments text[] not null default '{}',
  services text[] not null default '{}',
  bed_capacity int not null default 0 check (bed_capacity >= 0),
  available_beds int not null default 0 check (available_beds >= 0),
  emergency_available boolean not null default true,
  latitude double precision,
  longitude double precision,
  status public.approval_status not null default 'pending_payment',
  registration_fee_paid boolean not null default false,
  rejection_reason text,
  referral_code text not null unique default public.gen_code('H', 7),
  approved_at timestamptz,
  approved_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index hospitals_status_city_idx on public.hospitals (status, city);
create trigger hospitals_updated before update on public.hospitals for each row execute function public.set_updated_at();

create table public.hospital_branches (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals(id) on delete cascade,
  name text not null,
  address text not null,
  city text not null,
  phone text,
  bed_capacity int not null default 0 check (bed_capacity >= 0),
  created_at timestamptz not null default now()
);
create index hospital_branches_hospital_idx on public.hospital_branches (hospital_id);

-- ===== providers, ambulances, drivers =====
create table public.ambulance_providers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete cascade,
  business_name text not null,
  contact_person text not null,
  phone text not null,
  email text not null,
  address text not null,
  city text not null,
  state text not null,
  latitude double precision,
  longitude double precision,
  status public.approval_status not null default 'pending_approval',
  rejection_reason text,
  approved_at timestamptz,
  approved_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ambulance_providers_status_idx on public.ambulance_providers (status);
create trigger providers_updated before update on public.ambulance_providers for each row execute function public.set_updated_at();

create table public.ambulances (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.ambulance_providers(id) on delete cascade,
  registration_number text not null unique,
  model text not null,
  category public.ambulance_category not null,
  city text not null,
  status public.verify_status not null default 'pending',
  rejection_reason text,
  is_available boolean not null default true,
  current_lat double precision,
  current_lng double precision,
  location_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ambulances_provider_idx on public.ambulances (provider_id);
create index ambulances_search_idx on public.ambulances (status, is_available, category);
create trigger ambulances_updated before update on public.ambulances for each row execute function public.set_updated_at();

create table public.drivers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles(id) on delete set null,
  provider_id uuid references public.ambulance_providers(id) on delete set null,
  full_name text not null,
  phone text,
  email text not null,
  license_number text,
  license_expiry date,
  status public.verify_status not null default 'pending',
  rejection_reason text,
  is_available boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index drivers_email_idx on public.drivers (lower(email));
create index drivers_provider_idx on public.drivers (provider_id);
create trigger drivers_updated before update on public.drivers for each row execute function public.set_updated_at();

create table public.driver_assignments (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers(id) on delete cascade,
  ambulance_id uuid not null references public.ambulances(id) on delete cascade,
  provider_id uuid not null references public.ambulance_providers(id) on delete cascade,
  assigned_by uuid,
  active boolean not null default true,
  assigned_at timestamptz not null default now(),
  unassigned_at timestamptz
);
create unique index driver_assignments_active_driver on public.driver_assignments (driver_id) where active;
create unique index driver_assignments_active_ambulance on public.driver_assignments (ambulance_id) where active;
create index driver_assignments_provider_idx on public.driver_assignments (provider_id);

-- ownership helpers (run once per query inside policies)
create or replace function public.my_hospital_ids() returns setof uuid language sql stable security definer set search_path = public as $$
  select id from public.hospitals where owner_id = auth.uid()
$$;
create or replace function public.my_provider_ids() returns setof uuid language sql stable security definer set search_path = public as $$
  select id from public.ambulance_providers where owner_id = auth.uid()
$$;
create or replace function public.my_driver_ids() returns setof uuid language sql stable security definer set search_path = public as $$
  select id from public.drivers where user_id = auth.uid()
$$;
create or replace function public.my_assigned_ambulance_ids() returns setof uuid language sql stable security definer set search_path = public as $$
  select a.ambulance_id from public.driver_assignments a join public.drivers d on d.id = a.driver_id
  where a.active and d.user_id = auth.uid()
$$;
revoke execute on function public.my_hospital_ids() from public, anon;
revoke execute on function public.my_provider_ids() from public, anon;
revoke execute on function public.my_driver_ids() from public, anon;
revoke execute on function public.my_assigned_ambulance_ids() from public, anon;
grant execute on function public.my_hospital_ids() to authenticated, service_role;
grant execute on function public.my_provider_ids() to authenticated, service_role;
grant execute on function public.my_driver_ids() to authenticated, service_role;
grant execute on function public.my_assigned_ambulance_ids() to authenticated, service_role;

-- hospitals access
grant select on public.hospitals to anon, authenticated;
grant insert (owner_id, name, admin_name, phone, email, address, city, state, pincode, registration_number, description, facilities, departments, services, bed_capacity, available_beds, emergency_available, latitude, longitude) on public.hospitals to authenticated;
grant update (name, admin_name, phone, email, address, city, state, pincode, registration_number, description, facilities, departments, services, bed_capacity, available_beds, emergency_available, latitude, longitude) on public.hospitals to authenticated;
grant all on public.hospitals to service_role;
alter table public.hospitals enable row level security;
create policy "hospitals_public" on public.hospitals for select to anon using (status = 'approved');
create policy "hospitals_select" on public.hospitals for select to authenticated
  using (status = 'approved' or owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "hospitals_insert" on public.hospitals for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select public.has_role((select auth.uid()), 'hospital')));
create policy "hospitals_update" on public.hospitals for update to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()))
  with check (owner_id = (select auth.uid()) or (select public.is_admin()));

grant select on public.hospital_branches to anon, authenticated;
grant insert, update, delete on public.hospital_branches to authenticated;
grant all on public.hospital_branches to service_role;
alter table public.hospital_branches enable row level security;
create policy "branches_public" on public.hospital_branches for select to anon
  using (hospital_id in (select id from public.hospitals where status = 'approved'));
create policy "branches_select" on public.hospital_branches for select to authenticated
  using (hospital_id in (select id from public.hospitals where status = 'approved') or hospital_id in (select public.my_hospital_ids()) or (select public.is_admin()));
create policy "branches_insert" on public.hospital_branches for insert to authenticated with check (hospital_id in (select public.my_hospital_ids()));
create policy "branches_update" on public.hospital_branches for update to authenticated using (hospital_id in (select public.my_hospital_ids())) with check (hospital_id in (select public.my_hospital_ids()));
create policy "branches_delete" on public.hospital_branches for delete to authenticated using (hospital_id in (select public.my_hospital_ids()));

-- providers access
grant select on public.ambulance_providers to authenticated;
grant insert (owner_id, business_name, contact_person, phone, email, address, city, state, latitude, longitude) on public.ambulance_providers to authenticated;
grant update (business_name, contact_person, phone, email, address, city, state, latitude, longitude) on public.ambulance_providers to authenticated;
grant all on public.ambulance_providers to service_role;
alter table public.ambulance_providers enable row level security;
create policy "providers_select" on public.ambulance_providers for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "providers_insert" on public.ambulance_providers for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select public.has_role((select auth.uid()), 'provider')));
create policy "providers_update" on public.ambulance_providers for update to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()))
  with check (owner_id = (select auth.uid()) or (select public.is_admin()));

grant select, delete on public.ambulances to authenticated;
grant insert (provider_id, registration_number, model, category, city, is_available) on public.ambulances to authenticated;
grant update (model, city, is_available) on public.ambulances to authenticated;
grant all on public.ambulances to service_role;
alter table public.ambulances enable row level security;
create policy "ambulances_select" on public.ambulances for select to authenticated
  using (provider_id in (select public.my_provider_ids()) or id in (select public.my_assigned_ambulance_ids()) or (select public.is_admin()));
create policy "ambulances_insert" on public.ambulances for insert to authenticated with check (provider_id in (select public.my_provider_ids()));
create policy "ambulances_update" on public.ambulances for update to authenticated
  using (provider_id in (select public.my_provider_ids()) or (select public.is_admin()))
  with check (provider_id in (select public.my_provider_ids()) or (select public.is_admin()));
create policy "ambulances_delete" on public.ambulances for delete to authenticated
  using (provider_id in (select public.my_provider_ids()) or (select public.is_admin()));

grant select on public.drivers to authenticated;
grant update (full_name, phone, license_number, license_expiry, is_available) on public.drivers to authenticated;
grant all on public.drivers to service_role;
alter table public.drivers enable row level security;
create policy "drivers_select" on public.drivers for select to authenticated
  using (user_id = (select auth.uid()) or provider_id in (select public.my_provider_ids()) or (select public.is_admin()));
create policy "drivers_update" on public.drivers for update to authenticated
  using (user_id = (select auth.uid()) or provider_id in (select public.my_provider_ids()) or (select public.is_admin()))
  with check (user_id = (select auth.uid()) or provider_id in (select public.my_provider_ids()) or (select public.is_admin()));

grant select on public.driver_assignments to authenticated;
grant all on public.driver_assignments to service_role;
alter table public.driver_assignments enable row level security;
create policy "assignments_select" on public.driver_assignments for select to authenticated
  using (driver_id in (select public.my_driver_ids()) or provider_id in (select public.my_provider_ids()) or (select public.is_admin()));

-- ===== documents =====
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  entity_type text not null check (entity_type in ('hospital','provider','ambulance','driver')),
  entity_id uuid not null,
  doc_type text not null,
  file_path text not null unique,
  file_name text not null,
  status public.verify_status not null default 'pending',
  review_note text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index documents_entity_idx on public.documents (entity_type, entity_id);
create index documents_owner_idx on public.documents (owner_id);
grant select, delete on public.documents to authenticated;
grant insert (owner_id, entity_type, entity_id, doc_type, file_path, file_name) on public.documents to authenticated;
grant all on public.documents to service_role;
alter table public.documents enable row level security;
create policy "documents_select" on public.documents for select to authenticated using (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "documents_insert" on public.documents for insert to authenticated
  with check (owner_id = (select auth.uid()) and file_path like ((select auth.uid())::text || '/%'));
create policy "documents_delete" on public.documents for delete to authenticated using (owner_id = (select auth.uid()) and status <> 'verified');

-- ===== pricing & settings =====
create table public.pricing_categories (
  category public.ambulance_category primary key,
  label text not null,
  description text not null default '',
  base_fare numeric(10,2) not null check (base_fare >= 0),
  per_km_fare numeric(10,2) not null check (per_km_fare >= 0),
  minimum_fare numeric(10,2) not null check (minimum_fare >= 0),
  waiting_charge_per_min numeric(10,2) not null default 0 check (waiting_charge_per_min >= 0),
  night_charge_pct numeric(5,2) not null default 0 check (night_charge_pct >= 0 and night_charge_pct <= 100),
  emergency_charge numeric(10,2) not null default 0 check (emergency_charge >= 0),
  is_active boolean not null default true,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);
create trigger pricing_updated before update on public.pricing_categories for each row execute function public.set_updated_at();
grant select on public.pricing_categories to anon, authenticated;
grant update (label, description, base_fare, per_km_fare, minimum_fare, waiting_charge_per_min, night_charge_pct, emergency_charge, is_active) on public.pricing_categories to authenticated;
grant all on public.pricing_categories to service_role;
alter table public.pricing_categories enable row level security;
create policy "pricing_public" on public.pricing_categories for select to anon using (true);
create policy "pricing_select" on public.pricing_categories for select to authenticated using (true);
create policy "pricing_update" on public.pricing_categories for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

insert into public.pricing_categories (category, label, description, base_fare, per_km_fare, minimum_fare, waiting_charge_per_min, night_charge_pct, emergency_charge, sort_order) values
  ('basic', 'Basic', 'Patient transport for stable, non-critical cases.', 500, 20, 800, 2, 15, 200, 1),
  ('bls', 'BLS', 'Basic Life Support with oxygen and a trained attendant.', 800, 25, 1200, 3, 15, 300, 2),
  ('als', 'ALS', 'Advanced Life Support with cardiac monitor and paramedic.', 1500, 40, 2500, 4, 20, 500, 3),
  ('icu', 'ICU', 'Mobile ICU with ventilator and critical-care staff.', 2500, 60, 4000, 6, 20, 800, 4),
  ('neonatal', 'Neonatal', 'Incubator-equipped transport for newborns.', 3000, 70, 5000, 6, 20, 800, 5),
  ('cardiac', 'Cardiac', 'Cardiac care with defibrillator and ECG.', 2800, 65, 4500, 6, 20, 800, 6);

create table public.additional_services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10,2) not null check (price >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.additional_services to anon, authenticated;
grant insert, update, delete on public.additional_services to authenticated;
grant all on public.additional_services to service_role;
alter table public.additional_services enable row level security;
create policy "services_public" on public.additional_services for select to anon using (is_active);
create policy "services_select" on public.additional_services for select to authenticated using (is_active or (select public.is_admin()));
create policy "services_insert" on public.additional_services for insert to authenticated with check ((select public.is_admin()));
create policy "services_update" on public.additional_services for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "services_delete" on public.additional_services for delete to authenticated using ((select public.is_admin()));
insert into public.additional_services (name, price) values
  ('Oxygen cylinder', 300), ('Paramedic attendant', 500), ('Doctor on board', 1500), ('Wheelchair / stretcher assistance', 200);

create table public.platform_settings (
  id boolean primary key default true check (id),
  platform_pct numeric(5,2) not null default 10 check (platform_pct >= 0),
  provider_pct numeric(5,2) not null default 75 check (provider_pct >= 0),
  hospital_pct numeric(5,2) not null default 10 check (hospital_pct >= 0),
  referral_pct numeric(5,2) not null default 5 check (referral_pct >= 0),
  driver_pct numeric(5,2) not null default 0 check (driver_pct >= 0),
  hospital_registration_fee numeric(10,2) not null default 5000 check (hospital_registration_fee > 0),
  advance_pct numeric(5,2) not null default 20 check (advance_pct >= 0 and advance_pct <= 100),
  min_withdrawal numeric(10,2) not null default 500 check (min_withdrawal >= 0),
  updated_at timestamptz not null default now(),
  constraint commission_total_max check (platform_pct + provider_pct + hospital_pct + referral_pct + driver_pct <= 100)
);
create trigger settings_updated before update on public.platform_settings for each row execute function public.set_updated_at();
grant select on public.platform_settings to authenticated;
grant update (platform_pct, provider_pct, hospital_pct, referral_pct, driver_pct, hospital_registration_fee, advance_pct, min_withdrawal) on public.platform_settings to authenticated;
grant all on public.platform_settings to service_role;
alter table public.platform_settings enable row level security;
create policy "settings_select" on public.platform_settings for select to authenticated using (true);
create policy "settings_update" on public.platform_settings for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
insert into public.platform_settings (id) values (true);

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code)),
  description text not null default '',
  discount_type text not null check (discount_type in ('percent','flat')),
  value numeric(10,2) not null check (value > 0),
  max_discount numeric(10,2),
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  usage_limit int,
  used_count int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, delete on public.promotions to authenticated;
grant insert (code, description, discount_type, value, max_discount, valid_from, valid_to, usage_limit, is_active) on public.promotions to authenticated;
grant update (description, discount_type, value, max_discount, valid_from, valid_to, usage_limit, is_active) on public.promotions to authenticated;
grant all on public.promotions to service_role;
alter table public.promotions enable row level security;
create policy "promotions_select" on public.promotions for select to authenticated using ((select public.is_admin()));
create policy "promotions_insert" on public.promotions for insert to authenticated with check ((select public.is_admin()));
create policy "promotions_update" on public.promotions for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "promotions_delete" on public.promotions for delete to authenticated using ((select public.is_admin()));

-- ===== bookings =====
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_number text not null unique default public.gen_code('BK', 8),
  patient_id uuid not null references public.profiles(id) on delete restrict,
  patient_name text not null,
  patient_phone text not null,
  pickup_address text not null,
  pickup_lat double precision,
  pickup_lng double precision,
  destination_address text not null,
  destination_hospital_id uuid references public.hospitals(id) on delete set null,
  dest_lat double precision,
  dest_lng double precision,
  category public.ambulance_category not null,
  distance_km numeric(8,2) not null check (distance_km >= 0),
  is_emergency boolean not null default false,
  service_ids uuid[] not null default '{}',
  promo_code text,
  notes text,
  fare_breakdown jsonb not null,
  estimated_fare numeric(12,2) not null check (estimated_fare >= 0),
  final_fare numeric(12,2),
  amount_paid numeric(12,2) not null default 0,
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','partial','paid','refunded')),
  provider_id uuid not null references public.ambulance_providers(id) on delete restrict,
  ambulance_id uuid not null references public.ambulances(id) on delete restrict,
  driver_id uuid references public.drivers(id) on delete restrict,
  provider_name text not null,
  ambulance_registration text not null,
  ambulance_model text not null,
  driver_name text,
  driver_phone text,
  driver_lat double precision,
  driver_lng double precision,
  driver_location_at timestamptz,
  status public.booking_status not null default 'requested',
  hospital_response text not null default 'not_applicable' check (hospital_response in ('not_applicable','pending','accepted','rejected')),
  cancelled_by uuid,
  cancel_reason text,
  accepted_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  settled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index bookings_patient_idx on public.bookings (patient_id, created_at desc);
create index bookings_provider_idx on public.bookings (provider_id, created_at desc);
create index bookings_driver_idx on public.bookings (driver_id, created_at desc);
create index bookings_ambulance_idx on public.bookings (ambulance_id, status);
create index bookings_hospital_idx on public.bookings (destination_hospital_id, created_at desc);
create index bookings_status_idx on public.bookings (status, created_at desc);
create unique index bookings_one_active_per_driver on public.bookings (driver_id)
  where driver_id is not null and status in ('driver_assigned','driver_reached','patient_picked_up','reached_hospital');
create trigger bookings_updated before update on public.bookings for each row execute function public.set_updated_at();
grant select on public.bookings to authenticated;
grant all on public.bookings to service_role;
alter table public.bookings enable row level security;
create policy "bookings_select" on public.bookings for select to authenticated using (
  patient_id = (select auth.uid())
  or provider_id in (select public.my_provider_ids())
  or driver_id in (select public.my_driver_ids())
  or (status = 'requested' and ambulance_id in (select public.my_assigned_ambulance_ids()))
  or destination_hospital_id in (select public.my_hospital_ids())
  or (select public.is_admin())
);

create table public.booking_status_history (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  status public.booking_status not null,
  changed_by uuid,
  note text,
  created_at timestamptz not null default now()
);
create index booking_history_booking_idx on public.booking_status_history (booking_id, created_at);
grant select on public.booking_status_history to authenticated;
grant all on public.booking_status_history to service_role;
alter table public.booking_status_history enable row level security;
create policy "history_select" on public.booking_status_history for select to authenticated
  using (booking_id in (select id from public.bookings));

-- ===== payments & refunds =====
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  payment_number text not null unique default public.gen_code('PAY', 10),
  payer_id uuid not null references public.profiles(id) on delete restrict,
  purpose text not null check (purpose in ('hospital_registration','booking_advance','booking_balance')),
  booking_id uuid references public.bookings(id) on delete restrict,
  hospital_id uuid references public.hospitals(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  refunded_amount numeric(12,2) not null default 0 check (refunded_amount >= 0),
  currency text not null default 'INR',
  method text not null check (method in ('razorpay','cash','offline')),
  status text not null default 'pending' check (status in ('pending','paid','failed','refunded','partially_refunded')),
  gateway_order_id text unique,
  gateway_payment_id text,
  reference text,
  recorded_by uuid,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  constraint payment_target check ((purpose = 'hospital_registration' and hospital_id is not null and booking_id is null) or (purpose <> 'hospital_registration' and booking_id is not null)),
  constraint refund_not_over check (refunded_amount <= amount)
);
create index payments_payer_idx on public.payments (payer_id, created_at desc);
create index payments_booking_idx on public.payments (booking_id);
create index payments_hospital_idx on public.payments (hospital_id);
create index payments_status_idx on public.payments (status, created_at desc);
create unique index payments_one_registration_paid on public.payments (hospital_id) where purpose = 'hospital_registration' and status in ('paid','partially_refunded');
create unique index payments_gateway_payment_idx on public.payments (gateway_payment_id) where gateway_payment_id is not null;
grant select on public.payments to authenticated;
grant all on public.payments to service_role;
alter table public.payments enable row level security;
create policy "payments_select" on public.payments for select to authenticated
  using (payer_id = (select auth.uid()) or (select public.is_admin()));

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  reason text not null,
  status text not null default 'requested' check (status in ('requested','processed','rejected')),
  requested_by uuid,
  processed_by uuid,
  reference text,
  admin_note text,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);
create index refunds_payment_idx on public.refunds (payment_id);
create index refunds_status_idx on public.refunds (status, created_at desc);
grant select on public.refunds to authenticated;
grant all on public.refunds to service_role;
alter table public.refunds enable row level security;
create policy "refunds_select" on public.refunds for select to authenticated
  using (payment_id in (select id from public.payments) );

-- ===== wallets =====
create table public.wallets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  owner_type public.wallet_owner_type not null,
  balance numeric(14,2) not null default 0,
  pending_balance numeric(14,2) not null default 0 check (pending_balance >= 0),
  total_earned numeric(14,2) not null default 0,
  total_withdrawn numeric(14,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, owner_type)
);
create trigger wallets_updated before update on public.wallets for each row execute function public.set_updated_at();
grant select on public.wallets to authenticated;
grant all on public.wallets to service_role;
alter table public.wallets enable row level security;
create policy "wallets_select" on public.wallets for select to authenticated using (owner_id = (select auth.uid()) or (select public.is_admin()));

create table public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallets(id) on delete restrict,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  bank_snapshot jsonb not null,
  admin_note text,
  payout_reference text,
  processed_by uuid,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);
create index withdrawals_wallet_idx on public.withdrawals (wallet_id, created_at desc);
create index withdrawals_owner_idx on public.withdrawals (owner_id);
create index withdrawals_status_idx on public.withdrawals (status, created_at desc);
grant select on public.withdrawals to authenticated;
grant all on public.withdrawals to service_role;
alter table public.withdrawals enable row level security;
create policy "withdrawals_select" on public.withdrawals for select to authenticated using (owner_id = (select auth.uid()) or (select public.is_admin()));

create table public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  txn_number text not null unique default public.gen_code('TXN', 12),
  wallet_id uuid not null references public.wallets(id) on delete restrict,
  type text not null check (type in ('credit','debit')),
  amount numeric(12,2) not null check (amount > 0),
  category text not null check (category in ('provider_share','hospital_share','referral_share','driver_share','cash_collected','withdrawal','withdrawal_reversal','incentive','adjustment')),
  booking_id uuid references public.bookings(id) on delete restrict,
  withdrawal_id uuid references public.withdrawals(id) on delete restrict,
  description text not null,
  balance_after numeric(14,2) not null,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index wallet_txn_wallet_idx on public.wallet_transactions (wallet_id, created_at desc);
create index wallet_txn_booking_idx on public.wallet_transactions (booking_id);
create index wallet_txn_withdrawal_idx on public.wallet_transactions (withdrawal_id);
create unique index wallet_txn_no_duplicate_booking on public.wallet_transactions (wallet_id, booking_id, category) where booking_id is not null;
create unique index wallet_txn_no_duplicate_withdrawal on public.wallet_transactions (withdrawal_id, category) where withdrawal_id is not null;
grant select on public.wallet_transactions to authenticated;
grant all on public.wallet_transactions to service_role;
alter table public.wallet_transactions enable row level security;
create policy "wallet_txn_select" on public.wallet_transactions for select to authenticated
  using (wallet_id in (select id from public.wallets));

create table public.commissions (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  beneficiary_type text not null check (beneficiary_type in ('platform','provider','hospital','referral','driver')),
  beneficiary_id uuid references public.profiles(id) on delete restrict,
  wallet_id uuid references public.wallets(id) on delete restrict,
  percentage numeric(5,2) not null,
  amount numeric(12,2) not null check (amount >= 0),
  status text not null default 'paid' check (status in ('pending','paid')),
  created_at timestamptz not null default now(),
  unique (booking_id, beneficiary_type)
);
create index commissions_beneficiary_idx on public.commissions (beneficiary_id, created_at desc);
create index commissions_wallet_idx on public.commissions (wallet_id);
grant select on public.commissions to authenticated;
grant all on public.commissions to service_role;
alter table public.commissions enable row level security;
create policy "commissions_select" on public.commissions for select to authenticated using (beneficiary_id = (select auth.uid()) or (select public.is_admin()));

-- ===== referrals =====
create table public.referral_partners (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  referral_code text not null unique default public.gen_code('MC', 8),
  organisation text,
  status text not null default 'active' check (status in ('active','suspended')),
  created_at timestamptz not null default now()
);
grant select on public.referral_partners to authenticated;
grant update (organisation) on public.referral_partners to authenticated;
grant all on public.referral_partners to service_role;
alter table public.referral_partners enable row level security;
create policy "refpartners_select" on public.referral_partners for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "refpartners_update" on public.referral_partners for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.referral_records (
  id uuid primary key default gen_random_uuid(),
  referrer_user_id uuid not null references public.profiles(id) on delete cascade,
  referrer_type text not null check (referrer_type in ('referral','hospital')),
  referral_code text not null,
  referred_user_id uuid not null unique references public.profiles(id) on delete cascade,
  referred_role public.app_role not null,
  referred_name text not null default '',
  created_at timestamptz not null default now()
);
create index referral_records_referrer_idx on public.referral_records (referrer_user_id, created_at desc);
grant select on public.referral_records to authenticated;
grant all on public.referral_records to service_role;
alter table public.referral_records enable row level security;
create policy "refrecords_select" on public.referral_records for select to authenticated using (referrer_user_id = (select auth.uid()) or (select public.is_admin()));

-- ===== notifications, reviews, support, audit =====
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null default '',
  type text not null default 'info',
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "notifications_select" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "notifications_update" on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  patient_id uuid not null references public.profiles(id) on delete cascade,
  patient_name text not null,
  hospital_id uuid references public.hospitals(id) on delete cascade,
  provider_id uuid references public.ambulance_providers(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now()
);
create index reviews_hospital_idx on public.reviews (hospital_id, created_at desc);
create index reviews_provider_idx on public.reviews (provider_id);
create index reviews_patient_idx on public.reviews (patient_id);
grant select on public.reviews to anon, authenticated;
grant all on public.reviews to service_role;
alter table public.reviews enable row level security;
create policy "reviews_public" on public.reviews for select to anon using (true);
create policy "reviews_select" on public.reviews for select to authenticated using (true);

create table public.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 255),
  phone text check (phone is null or char_length(phone) <= 30),
  subject text not null check (char_length(subject) between 1 and 200),
  message text not null check (char_length(message) between 1 and 4000),
  status text not null default 'open' check (status in ('open','in_progress','resolved')),
  admin_reply text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index support_user_idx on public.support_requests (user_id, created_at desc);
create index support_status_idx on public.support_requests (status, created_at desc);
create trigger support_updated before update on public.support_requests for each row execute function public.set_updated_at();
grant insert (name, email, phone, subject, message) on public.support_requests to anon;
grant select on public.support_requests to authenticated;
grant insert (user_id, name, email, phone, subject, message) on public.support_requests to authenticated;
grant update (status, admin_reply) on public.support_requests to authenticated;
grant all on public.support_requests to service_role;
alter table public.support_requests enable row level security;
create policy "support_insert_anon" on public.support_requests for insert to anon with check (user_id is null);
create policy "support_insert" on public.support_requests for insert to authenticated with check (user_id is null or user_id = (select auth.uid()));
create policy "support_select" on public.support_requests for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "support_update" on public.support_requests for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;
create policy "audit_select" on public.audit_logs for select to authenticated using ((select public.is_admin()));

-- ===== document storage access =====
create policy "documents_upload_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documents_read_own_or_admin" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
create policy "documents_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
