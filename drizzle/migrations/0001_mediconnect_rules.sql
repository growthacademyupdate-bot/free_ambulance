
alter table public.platform_settings add column default_admin_active boolean not null default false;

-- ===== internal helpers =====
create or replace function public.notify(p_user uuid, p_title text, p_body text, p_type text, p_link text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, title, body, type, link)
  select p_user, p_title, p_body, p_type, p_link where p_user is not null
$$;

create or replace function public.notify_admins(p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, title, body, type, link)
  select user_id, p_title, p_body, 'admin', p_link from public.user_roles where role = 'super_admin'
$$;

create or replace function public.log_audit(p_action text, p_entity text, p_id uuid, p_details jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), p_action, p_entity, p_id, coalesce(p_details, '{}'::jsonb))
$$;

create or replace function public.ensure_wallet(p_owner uuid, p_type public.wallet_owner_type)
returns uuid language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  insert into public.wallets (owner_id, owner_type) values (p_owner, p_type)
  on conflict (owner_id, owner_type) do nothing;
  select id into v from public.wallets where owner_id = p_owner and owner_type = p_type;
  return v;
end $$;

create or replace function public.wallet_post(p_wallet uuid, p_type text, p_amount numeric, p_category text, p_booking uuid, p_withdrawal uuid, p_desc text)
returns void language plpgsql security definer set search_path = public as $$
declare v_bal numeric;
begin
  if p_amount is null or p_amount <= 0 then return; end if;
  update public.wallets set
    balance = balance + case when p_type = 'credit' then p_amount else -p_amount end,
    total_earned = total_earned + case when p_type = 'credit' and p_category in ('provider_share','hospital_share','referral_share','driver_share','incentive') then p_amount else 0 end
  where id = p_wallet returning balance into v_bal;
  if not found then raise exception 'Wallet not found'; end if;
  insert into public.wallet_transactions (wallet_id, type, amount, category, booking_id, withdrawal_id, description, balance_after, created_by)
  values (p_wallet, p_type, p_amount, p_category, p_booking, p_withdrawal, p_desc, v_bal, auth.uid());
end $$;

create or replace function public.haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns numeric language sql immutable set search_path = public as $$
  select (6371 * 2 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  )))::numeric
$$;

-- ===== sign-up =====
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_req text := v_meta->>'role';
  v_name text := coalesce(nullif(trim(v_meta->>'full_name'), ''), split_part(new.email, '@', 1));
  v_code text := upper(nullif(trim(v_meta->>'referral_code'), ''));
  v_role public.app_role;
  v_ref_user uuid;
  v_ref_type text;
begin
  insert into public.profiles (id, full_name, email, phone, address, city, state, emergency_contact_name, emergency_contact_phone)
  values (new.id, v_name, new.email, nullif(trim(v_meta->>'phone'), ''), nullif(trim(v_meta->>'address'), ''),
          nullif(trim(v_meta->>'city'), ''), nullif(trim(v_meta->>'state'), ''),
          nullif(trim(v_meta->>'emergency_contact_name'), ''), nullif(trim(v_meta->>'emergency_contact_phone'), ''));

  if v_req = 'super_admin' then
    return new; -- the Super Admin role is only ever granted by the server
  elsif v_req in ('hospital','provider','driver','referral') then
    v_role := v_req::public.app_role;
  else
    v_role := 'patient';
  end if;
  insert into public.user_roles (user_id, role) values (new.id, v_role);

  if v_role = 'driver' then
    update public.drivers set user_id = new.id where lower(email) = lower(new.email) and user_id is null;
    if not found then
      insert into public.drivers (user_id, full_name, phone, email)
      values (new.id, v_name, nullif(trim(v_meta->>'phone'), ''), new.email);
    end if;
  elsif v_role = 'referral' then
    insert into public.referral_partners (user_id, organisation) values (new.id, nullif(trim(v_meta->>'organisation'), ''));
    perform public.ensure_wallet(new.id, 'referral');
  end if;

  if v_code is not null then
    select user_id, 'referral' into v_ref_user, v_ref_type from public.referral_partners where referral_code = v_code and status = 'active';
    if v_ref_user is null then
      select owner_id, 'hospital' into v_ref_user, v_ref_type from public.hospitals where referral_code = v_code and status = 'approved';
    end if;
    if v_ref_user is not null and v_ref_user <> new.id then
      insert into public.referral_records (referrer_user_id, referrer_type, referral_code, referred_user_id, referred_role, referred_name)
      values (v_ref_user, v_ref_type, v_code, new.id, v_role, v_name);
      perform public.notify(v_ref_user, 'New referral sign-up', v_name || ' registered with your referral code.', 'referral', null);
    end if;
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===== public reads =====
create or replace function public.get_public_config()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('hospital_registration_fee', hospital_registration_fee, 'default_admin_active', default_admin_active)
  from public.platform_settings where id
$$;

create or replace function public.quote_fare(p_category public.ambulance_category, p_distance_km numeric, p_is_emergency boolean, p_service_ids uuid[], p_promo text, p_waiting_min int default 0, p_at timestamptz default now())
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  c public.pricing_categories;
  v_dist numeric := greatest(coalesce(p_distance_km, 0), 0);
  v_base numeric; v_km numeric; v_min_adj numeric; v_wait numeric; v_night numeric := 0; v_emerg numeric := 0;
  v_services numeric := 0; v_service_list jsonb := '[]'::jsonb; v_gross numeric; v_discount numeric := 0;
  v_hour int; v_promo public.promotions; v_promo_code text := upper(nullif(trim(coalesce(p_promo, '')), ''));
  v_promo_valid boolean := false; v_promo_msg text := null;
begin
  select * into c from public.pricing_categories where category = p_category and is_active;
  if not found then raise exception 'This ambulance category is not available'; end if;
  v_base := c.base_fare;
  v_km := round(v_dist * c.per_km_fare, 2);
  v_min_adj := greatest(c.minimum_fare - (v_base + v_km), 0);
  v_wait := round(greatest(coalesce(p_waiting_min, 0), 0) * c.waiting_charge_per_min, 2);
  v_hour := extract(hour from (p_at at time zone 'Asia/Kolkata'))::int;
  if v_hour >= 22 or v_hour < 6 then
    v_night := round((v_base + v_km + v_min_adj) * c.night_charge_pct / 100, 2);
  end if;
  if coalesce(p_is_emergency, false) then v_emerg := c.emergency_charge; end if;
  select coalesce(sum(price), 0), coalesce(jsonb_agg(jsonb_build_object('name', name, 'price', price)), '[]'::jsonb)
    into v_services, v_service_list
  from public.additional_services where is_active and id = any(coalesce(p_service_ids, '{}'::uuid[]));
  v_gross := v_base + v_km + v_min_adj + v_wait + v_night + v_emerg + v_services;

  if v_promo_code is not null then
    select * into v_promo from public.promotions where code = v_promo_code;
    if not found or not v_promo.is_active then v_promo_msg := 'This promo code is not valid';
    elsif v_promo.valid_from > p_at or (v_promo.valid_to is not null and v_promo.valid_to < p_at) then v_promo_msg := 'This promo code has expired';
    elsif v_promo.usage_limit is not null and v_promo.used_count >= v_promo.usage_limit then v_promo_msg := 'This promo code has been fully used';
    else
      v_promo_valid := true;
      if v_promo.discount_type = 'percent' then
        v_discount := round(v_gross * v_promo.value / 100, 2);
        if v_promo.max_discount is not null then v_discount := least(v_discount, v_promo.max_discount); end if;
      else
        v_discount := v_promo.value;
      end if;
      v_discount := least(v_discount, v_gross);
    end if;
  end if;

  return jsonb_build_object(
    'category', p_category, 'distance_km', v_dist,
    'base_fare', v_base, 'per_km_fare', c.per_km_fare, 'distance_charge', v_km, 'minimum_fare_adjustment', v_min_adj,
    'waiting_minutes', greatest(coalesce(p_waiting_min, 0), 0), 'waiting_charge', v_wait,
    'night_charge', v_night, 'emergency_charge', v_emerg,
    'services', v_service_list, 'services_total', v_services,
    'gross', v_gross, 'discount', v_discount,
    'promo_code', case when v_promo_valid then v_promo_code else null end,
    'promo_valid', v_promo_valid, 'promo_message', v_promo_msg,
    'total', round(v_gross - v_discount)
  );
end $$;

create or replace function public.search_ambulances(p_category public.ambulance_category default null, p_city text default null, p_lat double precision default null, p_lng double precision default null)
returns table (ambulance_id uuid, category public.ambulance_category, model text, provider_name text, city text, driver_name text, distance_km numeric, eta_minutes int, rating numeric)
language sql stable security definer set search_path = public as $$
  select a.id, a.category, a.model, p.business_name, a.city, split_part(d.full_name, ' ', 1),
    case when p_lat is not null and p_lng is not null and coalesce(a.current_lat, p.latitude) is not null and coalesce(a.current_lng, p.longitude) is not null
      then round(public.haversine_km(p_lat, p_lng, coalesce(a.current_lat, p.latitude), coalesce(a.current_lng, p.longitude)) * 1.3, 1) end,
    case when p_lat is not null and p_lng is not null and coalesce(a.current_lat, p.latitude) is not null and coalesce(a.current_lng, p.longitude) is not null
      then (ceil(public.haversine_km(p_lat, p_lng, coalesce(a.current_lat, p.latitude), coalesce(a.current_lng, p.longitude)) * 1.3 / 30 * 60) + 3)::int end,
    (select round(avg(r.rating), 1) from public.reviews r where r.provider_id = p.id)
  from public.ambulances a
  join public.ambulance_providers p on p.id = a.provider_id and p.status = 'approved'
  join public.driver_assignments da on da.ambulance_id = a.id and da.active
  join public.drivers d on d.id = da.driver_id and d.status = 'verified' and d.is_available and d.user_id is not null
  where a.status = 'verified' and a.is_available
    and (p_category is null or a.category = p_category)
    and (nullif(trim(coalesce(p_city, '')), '') is null or a.city ilike '%' || trim(p_city) || '%' or p.city ilike '%' || trim(p_city) || '%')
    and not exists (select 1 from public.bookings b where (b.ambulance_id = a.id or b.driver_id = d.id)
                    and b.status in ('driver_assigned','driver_reached','patient_picked_up','reached_hospital'))
  order by 7 nulls last, a.created_at
  limit 50
$$;

-- ===== money: settlement =====
create or replace function public.settle_booking(p_booking uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  b public.bookings; s public.platform_settings;
  v_total numeric; v_provider_owner uuid; v_provider_amt numeric; v_hospital_owner uuid; v_hospital_amt numeric := 0;
  v_ref_user uuid; v_ref_type text; v_ref_amt numeric := 0; v_driver_user uuid; v_driver_amt numeric := 0;
  v_wallet uuid; v_cash numeric; v_platform numeric;
begin
  select * into b from public.bookings where id = p_booking for update;
  if not found or b.status <> 'completed' or b.payment_status <> 'paid' or b.settled_at is not null then return; end if;
  select * into s from public.platform_settings where id;
  v_total := coalesce(b.final_fare, 0);

  select owner_id into v_provider_owner from public.ambulance_providers where id = b.provider_id;
  v_provider_amt := round(v_total * s.provider_pct / 100, 2);
  v_wallet := public.ensure_wallet(v_provider_owner, 'provider');
  insert into public.commissions (booking_id, beneficiary_type, beneficiary_id, wallet_id, percentage, amount)
  values (b.id, 'provider', v_provider_owner, v_wallet, s.provider_pct, v_provider_amt);
  perform public.wallet_post(v_wallet, 'credit', v_provider_amt, 'provider_share', b.id, null, 'Trip earnings for booking ' || b.booking_number);
  select coalesce(sum(amount), 0) into v_cash from public.payments where booking_id = b.id and method = 'cash' and status = 'paid';
  perform public.wallet_post(v_wallet, 'debit', v_cash, 'cash_collected', b.id, null, 'Cash collected from patient for booking ' || b.booking_number);
  perform public.notify(v_provider_owner, 'Wallet updated', 'Earnings for booking ' || b.booking_number || ' were added to your wallet.', 'wallet', '/provider/wallet');

  if b.destination_hospital_id is not null and b.hospital_response <> 'rejected' and s.hospital_pct > 0 then
    select owner_id into v_hospital_owner from public.hospitals where id = b.destination_hospital_id and status = 'approved';
    if v_hospital_owner is not null then
      v_hospital_amt := round(v_total * s.hospital_pct / 100, 2);
      v_wallet := public.ensure_wallet(v_hospital_owner, 'hospital');
      insert into public.commissions (booking_id, beneficiary_type, beneficiary_id, wallet_id, percentage, amount)
      values (b.id, 'hospital', v_hospital_owner, v_wallet, s.hospital_pct, v_hospital_amt);
      perform public.wallet_post(v_wallet, 'credit', v_hospital_amt, 'hospital_share', b.id, null, 'Hospital share for booking ' || b.booking_number);
      perform public.notify(v_hospital_owner, 'Wallet credited', 'Your share for booking ' || b.booking_number || ' was added to your wallet.', 'wallet', '/hospital/wallet');
    end if;
  end if;

  if s.referral_pct > 0 then
    select r.referrer_user_id, r.referrer_type into v_ref_user, v_ref_type from public.referral_records r where r.referred_user_id = b.patient_id;
    if v_ref_user is not null and (
         (v_ref_type = 'referral' and exists (select 1 from public.referral_partners where user_id = v_ref_user and status = 'active'))
      or (v_ref_type = 'hospital' and exists (select 1 from public.hospitals where owner_id = v_ref_user and status = 'approved'))) then
      v_ref_amt := round(v_total * s.referral_pct / 100, 2);
      v_wallet := public.ensure_wallet(v_ref_user, v_ref_type::public.wallet_owner_type);
      insert into public.commissions (booking_id, beneficiary_type, beneficiary_id, wallet_id, percentage, amount)
      values (b.id, 'referral', v_ref_user, v_wallet, s.referral_pct, v_ref_amt);
      perform public.wallet_post(v_wallet, 'credit', v_ref_amt, 'referral_share', b.id, null, 'Referral commission for booking ' || b.booking_number);
      perform public.notify(v_ref_user, 'Referral commission credited', 'You earned a commission on booking ' || b.booking_number || '.', 'wallet',
        case when v_ref_type = 'hospital' then '/hospital/wallet' else '/referral/wallet' end);
    end if;
  end if;

  if s.driver_pct > 0 and b.driver_id is not null then
    select user_id into v_driver_user from public.drivers where id = b.driver_id;
    if v_driver_user is not null then
      v_driver_amt := round(v_total * s.driver_pct / 100, 2);
      v_wallet := public.ensure_wallet(v_driver_user, 'driver');
      insert into public.commissions (booking_id, beneficiary_type, beneficiary_id, wallet_id, percentage, amount)
      values (b.id, 'driver', v_driver_user, v_wallet, s.driver_pct, v_driver_amt);
      perform public.wallet_post(v_wallet, 'credit', v_driver_amt, 'driver_share', b.id, null, 'Trip earnings for booking ' || b.booking_number);
      perform public.notify(v_driver_user, 'Wallet credited', 'Your earnings for booking ' || b.booking_number || ' were added.', 'wallet', '/driver/wallet');
    end if;
  end if;

  v_platform := v_total - v_provider_amt - v_hospital_amt - v_ref_amt - v_driver_amt;
  insert into public.commissions (booking_id, beneficiary_type, beneficiary_id, wallet_id, percentage, amount)
  values (b.id, 'platform', null, null, case when v_total > 0 then round(v_platform / v_total * 100, 2) else 0 end, v_platform);

  update public.bookings set settled_at = now() where id = b.id;
end $$;

create or replace function public.payment_effects(p_payment uuid)
returns void language plpgsql security definer set search_path = public as $$
declare p public.payments; b public.bookings; h public.hospitals; v_target numeric; v_paid numeric;
begin
  select * into p from public.payments where id = p_payment;
  if p.purpose = 'hospital_registration' then
    update public.hospitals set registration_fee_paid = true,
      status = case when status = 'pending_payment' then 'pending_approval'::public.approval_status else status end
    where id = p.hospital_id returning * into h;
    perform public.notify(h.owner_id, 'Registration fee received', 'Your payment of Rs ' || p.amount || ' was received. Your application is now waiting for approval.', 'payment', '/hospital');
    perform public.notify_admins('Hospital application ready for review', h.name || ' has paid the registration fee.', '/admin/hospitals');
  else
    select * into b from public.bookings where id = p.booking_id for update;
    v_paid := b.amount_paid + p.amount;
    v_target := coalesce(b.final_fare, b.estimated_fare);
    update public.bookings set amount_paid = v_paid,
      payment_status = case when v_paid >= v_target then 'paid' else 'partial' end
    where id = b.id;
    perform public.notify(b.patient_id, 'Payment received', 'We received Rs ' || p.amount || ' for booking ' || b.booking_number || '.', 'payment', '/patient/bookings');
    perform public.settle_booking(b.id);
  end if;
end $$;

-- called by the server only, after the payment gateway confirms the money arrived
create or replace function public.confirm_payment(p_payment uuid, p_gateway_payment_id text)
returns boolean language plpgsql security definer set search_path = public as $$
declare p public.payments;
begin
  select * into p from public.payments where id = p_payment for update;
  if not found then raise exception 'Payment not found'; end if;
  if p.status <> 'pending' then return false; end if;
  update public.payments set status = 'paid', paid_at = now(), gateway_payment_id = p_gateway_payment_id where id = p.id;
  perform public.payment_effects(p.id);
  return true;
end $$;

-- ===== bookings =====
create or replace function public.create_booking(p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_amb record; v_drv public.drivers; v_hosp public.hospitals;
  v_plat double precision := nullif(p->>'pickup_lat', '')::double precision;
  v_plng double precision := nullif(p->>'pickup_lng', '')::double precision;
  v_dlat double precision := nullif(p->>'dest_lat', '')::double precision;
  v_dlng double precision := nullif(p->>'dest_lng', '')::double precision;
  v_dest text := trim(coalesce(p->>'destination_address', ''));
  v_pickup text := trim(coalesce(p->>'pickup_address', ''));
  v_name text := trim(coalesce(p->>'patient_name', ''));
  v_phone text := trim(coalesce(p->>'patient_phone', ''));
  v_hospital_id uuid := nullif(p->>'destination_hospital_id', '')::uuid;
  v_services uuid[] := array(select jsonb_array_elements_text(coalesce(p->'service_ids', '[]'::jsonb))::uuid);
  v_emergency boolean := coalesce((p->>'is_emergency')::boolean, false);
  v_dist numeric; v_fare jsonb; v_id uuid; v_number text;
begin
  if v_uid is null or not public.has_role(v_uid, 'patient') then raise exception 'Only patients can book an ambulance'; end if;
  if char_length(v_pickup) < 3 or char_length(v_pickup) > 500 then raise exception 'Enter the pickup address'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 120 then raise exception 'Enter the patient name'; end if;
  if v_phone !~ '^[0-9+ -]{7,15}$' then raise exception 'Enter a valid phone number'; end if;

  select a.id, a.category, a.model, a.registration_number, a.provider_id, pr.business_name, pr.owner_id as provider_owner
    into v_amb
  from public.ambulances a join public.ambulance_providers pr on pr.id = a.provider_id
  where a.id = nullif(p->>'ambulance_id', '')::uuid and a.status = 'verified' and a.is_available and pr.status = 'approved';
  if not found then raise exception 'This ambulance is no longer available'; end if;

  select d.* into v_drv from public.driver_assignments da join public.drivers d on d.id = da.driver_id
  where da.ambulance_id = v_amb.id and da.active and d.status = 'verified' and d.is_available and d.user_id is not null;
  if not found then raise exception 'This ambulance has no driver on duty right now'; end if;
  if exists (select 1 from public.bookings where (ambulance_id = v_amb.id or driver_id = v_drv.id)
             and status in ('driver_assigned','driver_reached','patient_picked_up','reached_hospital')) then
    raise exception 'This ambulance is on another trip';
  end if;

  if v_hospital_id is not null then
    select * into v_hosp from public.hospitals where id = v_hospital_id and status = 'approved';
    if not found then raise exception 'This hospital is not available'; end if;
    v_dest := v_hosp.name || ', ' || v_hosp.address || ', ' || v_hosp.city;
    v_dlat := v_hosp.latitude; v_dlng := v_hosp.longitude;
  elsif char_length(v_dest) < 3 or char_length(v_dest) > 500 then
    raise exception 'Enter the destination';
  end if;

  if v_plat is not null and v_plng is not null and v_dlat is not null and v_dlng is not null then
    v_dist := greatest(round(public.haversine_km(v_plat, v_plng, v_dlat, v_dlng) * 1.3, 2), 1);
  else
    v_dist := nullif(p->>'distance_km', '')::numeric;
    if v_dist is null or v_dist <= 0 or v_dist > 2000 then raise exception 'Enter the approximate distance in km'; end if;
  end if;

  v_fare := public.quote_fare(v_amb.category, v_dist, v_emergency, v_services, p->>'promo_code', 0, now());
  if nullif(trim(coalesce(p->>'promo_code', '')), '') is not null and not (v_fare->>'promo_valid')::boolean then
    raise exception '%', v_fare->>'promo_message';
  end if;

  insert into public.bookings (patient_id, patient_name, patient_phone, pickup_address, pickup_lat, pickup_lng,
    destination_address, destination_hospital_id, dest_lat, dest_lng, category, distance_km, is_emergency, service_ids,
    promo_code, notes, fare_breakdown, estimated_fare, provider_id, ambulance_id, provider_name, ambulance_registration,
    ambulance_model, hospital_response)
  values (v_uid, v_name, v_phone, v_pickup, v_plat, v_plng, v_dest, v_hospital_id, v_dlat, v_dlng, v_amb.category, v_dist,
    v_emergency, v_services, v_fare->>'promo_code', nullif(left(trim(coalesce(p->>'notes', '')), 1000), ''), v_fare,
    (v_fare->>'total')::numeric, v_amb.provider_id, v_amb.id, v_amb.business_name, v_amb.registration_number, v_amb.model,
    case when v_hospital_id is null then 'not_applicable' else 'pending' end)
  returning id, booking_number into v_id, v_number;

  insert into public.booking_status_history (booking_id, status, changed_by, note) values (v_id, 'requested', v_uid, 'Booking requested');
  if v_fare->>'promo_code' is not null then
    update public.promotions set used_count = used_count + 1 where code = v_fare->>'promo_code';
  end if;

  perform public.notify(v_amb.provider_owner, case when v_emergency then 'Emergency booking request' else 'New booking request' end,
    'Booking ' || v_number || ' for ' || v_amb.registration_number || '. Pickup: ' || v_pickup, 'booking', '/provider/bookings');
  perform public.notify(v_drv.user_id, case when v_emergency then 'Emergency booking request' else 'New booking request' end,
    'Booking ' || v_number || '. Pickup: ' || v_pickup, 'booking', '/driver');
  if v_hospital_id is not null then
    perform public.notify(v_hosp.owner_id, 'Incoming patient', 'Booking ' || v_number || ' is heading to your hospital.', 'booking', '/hospital/bookings');
  end if;
  return v_id;
end $$;

create or replace function public.accept_booking(p_booking uuid, p_driver uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); b public.bookings; d public.drivers;
begin
  select * into b from public.bookings where id = p_booking for update;
  if not found then raise exception 'Booking not found'; end if;
  if b.status <> 'requested' then raise exception 'This booking has already been taken or cancelled'; end if;

  if p_driver is null then
    select dr.* into d from public.drivers dr join public.driver_assignments da on da.driver_id = dr.id and da.active
    where dr.user_id = v_uid and da.ambulance_id = b.ambulance_id;
    if not found then raise exception 'You are not assigned to this ambulance'; end if;
  else
    if not public.is_admin() and not exists (select 1 from public.ambulance_providers where id = b.provider_id and owner_id = v_uid) then
      raise exception 'You cannot assign a driver to this booking';
    end if;
    select * into d from public.drivers where id = p_driver and provider_id = b.provider_id;
    if not found then raise exception 'Driver not found'; end if;
  end if;
  if d.status <> 'verified' then raise exception 'This driver is not verified yet'; end if;
  if exists (select 1 from public.bookings where driver_id = d.id and status in ('driver_assigned','driver_reached','patient_picked_up','reached_hospital')) then
    raise exception 'This driver is already on a trip';
  end if;

  update public.bookings set status = 'driver_assigned', driver_id = d.id, driver_name = d.full_name, driver_phone = d.phone, accepted_at = now()
  where id = b.id;
  insert into public.booking_status_history (booking_id, status, changed_by, note) values (b.id, 'driver_assigned', v_uid, d.full_name || ' accepted the booking');
  perform public.notify(b.patient_id, 'Driver assigned', d.full_name || ' is on the way in ' || b.ambulance_model || ' (' || b.ambulance_registration || ').', 'booking', '/patient');
  if p_driver is not null then
    perform public.notify(d.user_id, 'Trip assigned to you', 'Booking ' || b.booking_number || '. Pickup: ' || b.pickup_address, 'booking', '/driver');
  end if;
end $$;

create or replace function public.update_booking_status(p_booking uuid, p_status public.booking_status, p_actual_km numeric default null, p_waiting_min int default 0)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); b public.bookings; v_next public.booking_status; v_km numeric; v_q jsonb; v_disc numeric; v_final numeric;
  v_title text; v_pay public.payments; v_over numeric;
begin
  select * into b from public.bookings where id = p_booking for update;
  if not found then raise exception 'Booking not found'; end if;
  if not public.is_admin() and not exists (select 1 from public.drivers where id = b.driver_id and user_id = v_uid) then
    raise exception 'Only the assigned driver can update this trip';
  end if;
  v_next := case b.status
    when 'driver_assigned' then 'driver_reached'::public.booking_status
    when 'driver_reached' then 'patient_picked_up'::public.booking_status
    when 'patient_picked_up' then 'reached_hospital'::public.booking_status
    when 'reached_hospital' then 'completed'::public.booking_status
    else null end;
  if v_next is null or p_status is distinct from v_next then raise exception 'This status change is not allowed'; end if;

  if p_status = 'completed' then
    v_km := coalesce(p_actual_km, b.distance_km);
    if v_km <= 0 or v_km > 2000 then raise exception 'Enter the distance travelled in km'; end if;
    if coalesce(p_waiting_min, 0) < 0 or coalesce(p_waiting_min, 0) > 1440 then raise exception 'Enter valid waiting minutes'; end if;
    v_q := public.quote_fare(b.category, v_km, b.is_emergency, b.service_ids, null, coalesce(p_waiting_min, 0), b.created_at);
    v_disc := least(coalesce((b.fare_breakdown->>'discount')::numeric, 0), (v_q->>'gross')::numeric);
    v_final := greatest(round((v_q->>'gross')::numeric - v_disc), 0);
    update public.bookings set status = 'completed', completed_at = now(), distance_km = v_km, final_fare = v_final,
      fare_breakdown = v_q || jsonb_build_object('discount', v_disc, 'total', v_final, 'promo_code', b.promo_code),
      payment_status = case when amount_paid >= v_final then 'paid' when amount_paid > 0 then 'partial' else 'unpaid' end
    where id = b.id;
    v_over := b.amount_paid - v_final;
    if v_over > 0 then
      select * into v_pay from public.payments where booking_id = b.id and status in ('paid','partially_refunded') and method <> 'cash'
        order by paid_at desc limit 1;
      if found then
        insert into public.refunds (payment_id, amount, reason, requested_by)
        values (v_pay.id, least(v_over, v_pay.amount - v_pay.refunded_amount), 'Final fare was lower than the amount paid', v_uid);
        perform public.notify_admins('Refund to review', 'Booking ' || b.booking_number || ' was overpaid.', '/admin/finance');
      end if;
    end if;
    perform public.settle_booking(b.id);
  else
    update public.bookings set status = p_status where id = b.id;
  end if;

  insert into public.booking_status_history (booking_id, status, changed_by) values (b.id, p_status, v_uid);
  v_title := case p_status
    when 'driver_reached' then 'Your ambulance has arrived'
    when 'patient_picked_up' then 'Patient picked up'
    when 'reached_hospital' then 'Reached the destination'
    else 'Booking completed' end;
  perform public.notify(b.patient_id, v_title, 'Booking ' || b.booking_number, 'booking', '/patient');
  if p_status = 'completed' then
    perform public.notify((select owner_id from public.ambulance_providers where id = b.provider_id), 'Trip completed', 'Booking ' || b.booking_number || ' is complete.', 'booking', '/provider/bookings');
  end if;
end $$;

create or replace function public.record_cash_payment(p_booking uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); b public.bookings; v_due numeric;
begin
  select * into b from public.bookings where id = p_booking for update;
  if not found then raise exception 'Booking not found'; end if;
  if not public.is_admin()
     and not exists (select 1 from public.drivers where id = b.driver_id and user_id = v_uid)
     and not exists (select 1 from public.ambulance_providers where id = b.provider_id and owner_id = v_uid) then
    raise exception 'You cannot record a payment for this booking';
  end if;
  if b.status <> 'completed' then raise exception 'Cash can be recorded once the trip is completed'; end if;
  v_due := b.final_fare - b.amount_paid;
  if v_due <= 0 then raise exception 'Nothing is left to pay on this booking'; end if;
  insert into public.payments (payer_id, purpose, booking_id, amount, method, status, recorded_by, paid_at)
  values (b.patient_id, 'booking_balance', b.id, v_due, 'cash', 'paid', v_uid, now());
  update public.bookings set amount_paid = b.final_fare, payment_status = 'paid' where id = b.id;
  perform public.log_audit('cash_payment_recorded', 'booking', b.id, jsonb_build_object('amount', v_due));
  perform public.notify(b.patient_id, 'Cash payment recorded', 'Rs ' || v_due || ' paid in cash for booking ' || b.booking_number || '.', 'payment', '/patient/bookings');
  perform public.settle_booking(b.id);
end $$;

create or replace function public.cancel_booking(p_booking uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); b public.bookings; v_admin boolean := public.is_admin(); v_provider_owner uuid; v_driver_user uuid;
  v_allowed boolean; r record; v_refunds int := 0;
begin
  select * into b from public.bookings where id = p_booking for update;
  if not found then raise exception 'Booking not found'; end if;
  if b.status in ('completed','cancelled') then raise exception 'This booking can no longer be cancelled'; end if;
  select owner_id into v_provider_owner from public.ambulance_providers where id = b.provider_id;
  select user_id into v_driver_user from public.drivers where id = b.driver_id;
  v_allowed := v_admin or b.patient_id = v_uid or v_provider_owner = v_uid or v_driver_user = v_uid
    or (b.status = 'requested' and b.ambulance_id in (select public.my_assigned_ambulance_ids()));
  if not v_allowed then raise exception 'You cannot cancel this booking'; end if;
  if not v_admin and b.status in ('patient_picked_up','reached_hospital') then
    raise exception 'A trip in progress can only be cancelled by MediConnect support';
  end if;

  update public.bookings set status = 'cancelled', cancelled_by = v_uid, cancelled_at = now(),
    cancel_reason = nullif(left(trim(coalesce(p_reason, '')), 500), '') where id = b.id;
  insert into public.booking_status_history (booking_id, status, changed_by, note) values (b.id, 'cancelled', v_uid, nullif(left(trim(coalesce(p_reason, '')), 500), ''));

  for r in select * from public.payments where booking_id = b.id and status in ('paid','partially_refunded') and amount > refunded_amount loop
    insert into public.refunds (payment_id, amount, reason, requested_by) values (r.id, r.amount - r.refunded_amount, 'Booking cancelled', v_uid);
    v_refunds := v_refunds + 1;
  end loop;
  if v_refunds > 0 then
    perform public.notify_admins('Refund to review', 'Booking ' || b.booking_number || ' was cancelled after payment.', '/admin/finance');
  end if;

  if b.patient_id <> v_uid then perform public.notify(b.patient_id, 'Booking cancelled', 'Booking ' || b.booking_number || ' was cancelled.', 'booking', '/patient/bookings'); end if;
  if v_provider_owner <> v_uid then perform public.notify(v_provider_owner, 'Booking cancelled', 'Booking ' || b.booking_number || ' was cancelled.', 'booking', '/provider/bookings'); end if;
  if v_driver_user is not null and v_driver_user <> v_uid then perform public.notify(v_driver_user, 'Booking cancelled', 'Booking ' || b.booking_number || ' was cancelled.', 'booking', '/driver'); end if;
  if v_admin then perform public.log_audit('booking_cancelled', 'booking', b.id, jsonb_build_object('reason', p_reason)); end if;
end $$;

create or replace function public.hospital_respond_booking(p_booking uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  select * into b from public.bookings where id = p_booking for update;
  if not found or b.destination_hospital_id is null or b.destination_hospital_id not in (select public.my_hospital_ids()) then
    raise exception 'Booking not found';
  end if;
  if b.hospital_response <> 'pending' or b.status in ('completed','cancelled') then raise exception 'This request has already been answered'; end if;
  update public.bookings set hospital_response = case when p_accept then 'accepted' else 'rejected' end where id = b.id;
  perform public.notify(b.patient_id, case when p_accept then 'Hospital confirmed' else 'Hospital cannot admit' end,
    case when p_accept then 'The hospital is expecting the patient for booking ' else 'The hospital declined booking ' end || b.booking_number || '.', 'booking', '/patient');
end $$;

create or replace function public.submit_review(p_booking uuid, p_rating int, p_comment text)
returns void language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  select * into b from public.bookings where id = p_booking and patient_id = auth.uid();
  if not found or b.status <> 'completed' then raise exception 'You can review a booking once it is completed'; end if;
  if p_rating < 1 or p_rating > 5 then raise exception 'Choose a rating from 1 to 5'; end if;
  insert into public.reviews (booking_id, patient_id, patient_name, hospital_id, provider_id, rating, comment)
  values (b.id, b.patient_id, split_part(b.patient_name, ' ', 1), b.destination_hospital_id, b.provider_id, p_rating, left(trim(coalesce(p_comment, '')), 1000));
end $$;

create or replace function public.update_driver_location(p_lat double precision, p_lng double precision)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_lat is null or p_lng is null or p_lat < -90 or p_lat > 90 or p_lng < -180 or p_lng > 180 then raise exception 'Invalid location'; end if;
  update public.ambulances set current_lat = p_lat, current_lng = p_lng, location_updated_at = now()
  where id in (select public.my_assigned_ambulance_ids());
  update public.bookings set driver_lat = p_lat, driver_lng = p_lng, driver_location_at = now()
  where driver_id in (select public.my_driver_ids()) and status in ('driver_assigned','driver_reached','patient_picked_up','reached_hospital');
end $$;

-- ===== drivers =====
create or replace function public.provider_add_driver(p_full_name text, p_phone text, p_email text, p_license_number text, p_license_expiry date)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_provider uuid; d public.drivers; v_email text := lower(trim(coalesce(p_email, ''))); v_id uuid;
begin
  select id into v_provider from public.ambulance_providers where owner_id = auth.uid();
  if v_provider is null then raise exception 'Register your ambulance business first'; end if;
  if char_length(trim(coalesce(p_full_name, ''))) < 2 then raise exception 'Enter the driver name'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email address'; end if;
  select * into d from public.drivers where lower(email) = v_email;
  if found then
    if d.provider_id is not null and d.provider_id <> v_provider then raise exception 'This driver already works with another provider'; end if;
    update public.drivers set provider_id = v_provider,
      phone = coalesce(phone, nullif(trim(p_phone), '')),
      license_number = coalesce(license_number, nullif(trim(p_license_number), '')),
      license_expiry = coalesce(license_expiry, p_license_expiry)
    where id = d.id;
    perform public.notify(d.user_id, 'Added to a fleet', 'An ambulance provider added you as a driver.', 'driver', '/driver');
    return d.id;
  end if;
  insert into public.drivers (provider_id, full_name, phone, email, license_number, license_expiry)
  values (v_provider, trim(p_full_name), nullif(trim(p_phone), ''), v_email, nullif(trim(p_license_number), ''), p_license_expiry)
  returning id into v_id;
  perform public.notify_admins('Driver to verify', trim(p_full_name) || ' was added by a provider.', '/admin/drivers');
  return v_id;
end $$;

create or replace function public.provider_remove_driver(p_driver uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.drivers where id = p_driver and provider_id in (select public.my_provider_ids())) then
    raise exception 'Driver not found';
  end if;
  if exists (select 1 from public.bookings where driver_id = p_driver and status in ('driver_assigned','driver_reached','patient_picked_up','reached_hospital')) then
    raise exception 'This driver is on a trip';
  end if;
  update public.driver_assignments set active = false, unassigned_at = now() where driver_id = p_driver and active;
  update public.drivers set provider_id = null, is_available = false where id = p_driver;
end $$;

create or replace function public.assign_driver(p_driver uuid, p_ambulance uuid)
returns void language plpgsql security definer set search_path = public as $$
declare d public.drivers; a public.ambulances; v_admin boolean := public.is_admin();
begin
  select * into d from public.drivers where id = p_driver;
  if not found then raise exception 'Driver not found'; end if;
  if not v_admin and (d.provider_id is null or d.provider_id not in (select public.my_provider_ids())) then
    raise exception 'You cannot manage this driver';
  end if;
  if exists (select 1 from public.bookings where driver_id = d.id and status in ('driver_assigned','driver_reached','patient_picked_up','reached_hospital')) then
    raise exception 'This driver is on a trip';
  end if;
  if p_ambulance is not null then
    select * into a from public.ambulances where id = p_ambulance;
    if not found then raise exception 'Ambulance not found'; end if;
    if d.provider_id is null and v_admin then
      update public.drivers set provider_id = a.provider_id where id = d.id;
    elsif d.provider_id is distinct from a.provider_id then
      raise exception 'The driver and the ambulance belong to different providers';
    end if;
  end if;
  update public.driver_assignments set active = false, unassigned_at = now()
  where active and (driver_id = p_driver or ambulance_id = p_ambulance);
  if p_ambulance is not null then
    insert into public.driver_assignments (driver_id, ambulance_id, provider_id, assigned_by) values (p_driver, p_ambulance, a.provider_id, auth.uid());
    perform public.notify(d.user_id, 'Ambulance assigned', 'You are now assigned to ' || a.model || ' (' || a.registration_number || ').', 'driver', '/driver');
  end if;
  if v_admin then perform public.log_audit('driver_assigned', 'driver', p_driver, jsonb_build_object('ambulance_id', p_ambulance)); end if;
end $$;

-- ===== admin: approvals =====
create or replace function public.admin_set_status(p_entity text, p_id uuid, p_status text, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid; v_label text; v_link text; v_reason text := nullif(trim(coalesce(p_reason, '')), '');
  h public.hospitals; pr public.ambulance_providers; a public.ambulances; d public.drivers; doc public.documents; rp public.referral_partners;
begin
  if not public.is_admin() then raise exception 'Only the Super Admin can do this'; end if;
  if p_status in ('rejected','suspended') and v_reason is null then raise exception 'Give a reason'; end if;

  if p_entity = 'hospital' then
    if p_status not in ('approved','rejected','suspended') then raise exception 'Invalid status'; end if;
    select * into h from public.hospitals where id = p_id for update;
    if not found then raise exception 'Hospital not found'; end if;
    if p_status = 'approved' and not h.registration_fee_paid then raise exception 'The registration fee has not been paid yet'; end if;
    update public.hospitals set status = p_status::public.approval_status,
      rejection_reason = case when p_status = 'approved' then null else v_reason end,
      approved_at = case when p_status = 'approved' then now() else approved_at end,
      approved_by = case when p_status = 'approved' then auth.uid() else approved_by end
    where id = p_id;
    if p_status = 'approved' then perform public.ensure_wallet(h.owner_id, 'hospital'); end if;
    v_owner := h.owner_id; v_label := h.name; v_link := '/hospital';
  elsif p_entity = 'provider' then
    if p_status not in ('approved','rejected','suspended') then raise exception 'Invalid status'; end if;
    select * into pr from public.ambulance_providers where id = p_id for update;
    if not found then raise exception 'Provider not found'; end if;
    update public.ambulance_providers set status = p_status::public.approval_status,
      rejection_reason = case when p_status = 'approved' then null else v_reason end,
      approved_at = case when p_status = 'approved' then now() else approved_at end,
      approved_by = case when p_status = 'approved' then auth.uid() else approved_by end
    where id = p_id;
    if p_status = 'approved' then perform public.ensure_wallet(pr.owner_id, 'provider'); end if;
    v_owner := pr.owner_id; v_label := pr.business_name; v_link := '/provider';
  elsif p_entity = 'ambulance' then
    if p_status not in ('verified','rejected','suspended') then raise exception 'Invalid status'; end if;
    select * into a from public.ambulances where id = p_id for update;
    if not found then raise exception 'Ambulance not found'; end if;
    update public.ambulances set status = p_status::public.verify_status,
      rejection_reason = case when p_status = 'verified' then null else v_reason end where id = p_id;
    select owner_id into v_owner from public.ambulance_providers where id = a.provider_id;
    v_label := 'Ambulance ' || a.registration_number; v_link := '/provider/ambulances';
  elsif p_entity = 'driver' then
    if p_status not in ('verified','rejected','suspended') then raise exception 'Invalid status'; end if;
    select * into d from public.drivers where id = p_id for update;
    if not found then raise exception 'Driver not found'; end if;
    update public.drivers set status = p_status::public.verify_status,
      rejection_reason = case when p_status = 'verified' then null else v_reason end,
      is_available = case when p_status = 'verified' then is_available else false end where id = p_id;
    if p_status = 'verified' and d.user_id is not null then perform public.ensure_wallet(d.user_id, 'driver'); end if;
    v_owner := d.user_id; v_label := 'Driver ' || d.full_name; v_link := '/driver';
    perform public.notify((select owner_id from public.ambulance_providers where id = d.provider_id),
      v_label || ' ' || p_status, coalesce(v_reason, ''), 'approval', '/provider/drivers');
  elsif p_entity = 'document' then
    if p_status not in ('verified','rejected') then raise exception 'Invalid status'; end if;
    select * into doc from public.documents where id = p_id for update;
    if not found then raise exception 'Document not found'; end if;
    update public.documents set status = p_status::public.verify_status, review_note = v_reason, reviewed_by = auth.uid(), reviewed_at = now() where id = p_id;
    v_owner := doc.owner_id; v_label := 'Document ' || doc.doc_type; v_link := null;
  elsif p_entity = 'referral_partner' then
    if p_status not in ('active','suspended') then raise exception 'Invalid status'; end if;
    select * into rp from public.referral_partners where id = p_id for update;
    if not found then raise exception 'Referral partner not found'; end if;
    update public.referral_partners set status = p_status where id = p_id;
    v_owner := rp.user_id; v_label := 'Referral account'; v_link := '/referral';
  else
    raise exception 'Unknown record type';
  end if;

  perform public.notify(v_owner, v_label || ' ' || p_status, coalesce(v_reason, ''), 'approval', v_link);
  perform public.log_audit(p_entity || '_' || p_status, p_entity, p_id, jsonb_build_object('reason', v_reason, 'name', v_label));
end $$;

create or replace function public.admin_record_registration_payment(p_hospital uuid, p_reference text)
returns void language plpgsql security definer set search_path = public as $$
declare h public.hospitals; v_fee numeric; v_id uuid;
begin
  if not public.is_admin() then raise exception 'Only the Super Admin can do this'; end if;
  if char_length(trim(coalesce(p_reference, ''))) < 3 then raise exception 'Enter the payment reference'; end if;
  select * into h from public.hospitals where id = p_hospital for update;
  if not found then raise exception 'Hospital not found'; end if;
  if h.registration_fee_paid then raise exception 'The registration fee is already paid'; end if;
  select hospital_registration_fee into v_fee from public.platform_settings where id;
  insert into public.payments (payer_id, purpose, hospital_id, amount, method, status, reference, recorded_by, paid_at)
  values (h.owner_id, 'hospital_registration', h.id, v_fee, 'offline', 'paid', trim(p_reference), auth.uid(), now())
  returning id into v_id;
  perform public.payment_effects(v_id);
  perform public.log_audit('registration_payment_recorded', 'hospital', h.id, jsonb_build_object('amount', v_fee, 'reference', trim(p_reference)));
end $$;

create or replace function public.admin_send_notification(p_role text, p_title text, p_body text)
returns int language plpgsql security definer set search_path = public as $$
declare v_count int;
begin
  if not public.is_admin() then raise exception 'Only the Super Admin can do this'; end if;
  if char_length(trim(coalesce(p_title, ''))) < 2 then raise exception 'Enter a title'; end if;
  insert into public.notifications (user_id, title, body, type)
  select distinct ur.user_id, trim(p_title), left(trim(coalesce(p_body, '')), 1000), 'announcement'
  from public.user_roles ur where p_role is null or p_role = 'all' or ur.role::text = p_role;
  get diagnostics v_count = row_count;
  perform public.log_audit('notification_sent', 'notification', null, jsonb_build_object('role', p_role, 'title', p_title, 'recipients', v_count));
  return v_count;
end $$;

create or replace function public.default_admin_password_changed()
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then update public.platform_settings set default_admin_active = false where id; end if;
end $$;

-- ===== wallets: withdrawals, adjustments, refunds =====
create or replace function public.request_withdrawal(p_wallet uuid, p_amount numeric)
returns uuid language plpgsql security definer set search_path = public as $$
declare w public.wallets; bank public.bank_accounts; v_min numeric; v_id uuid;
begin
  select * into w from public.wallets where id = p_wallet and owner_id = auth.uid() for update;
  if not found then raise exception 'Wallet not found'; end if;
  select min_withdrawal into v_min from public.platform_settings where id;
  if p_amount is null or p_amount <= 0 then raise exception 'Enter an amount'; end if;
  if p_amount < v_min then raise exception 'The minimum withdrawal is Rs %', v_min; end if;
  if p_amount > w.balance then raise exception 'The amount is more than your available balance'; end if;
  select * into bank from public.bank_accounts where owner_id = auth.uid();
  if not found then raise exception 'Add your bank details before requesting a withdrawal'; end if;
  insert into public.withdrawals (wallet_id, owner_id, amount, bank_snapshot)
  values (w.id, w.owner_id, round(p_amount, 2), to_jsonb(bank) - 'owner_id' - 'updated_at') returning id into v_id;
  update public.wallets set pending_balance = pending_balance + round(p_amount, 2) where id = w.id;
  perform public.wallet_post(w.id, 'debit', round(p_amount, 2), 'withdrawal', null, v_id, 'Withdrawal request');
  perform public.notify_admins('Withdrawal request', 'A withdrawal of Rs ' || round(p_amount, 2) || ' is waiting for approval.', '/admin/finance');
  return v_id;
end $$;

create or replace function public.admin_process_withdrawal(p_withdrawal uuid, p_action text, p_note text default null, p_reference text default null)
returns void language plpgsql security definer set search_path = public as $$
declare wd public.withdrawals;
begin
  if not public.is_admin() then raise exception 'Only the Super Admin can do this'; end if;
  select * into wd from public.withdrawals where id = p_withdrawal for update;
  if not found then raise exception 'Withdrawal not found'; end if;
  if wd.status <> 'pending' then raise exception 'This withdrawal has already been processed'; end if;
  if p_action = 'approve' then
    if char_length(trim(coalesce(p_reference, ''))) < 3 then raise exception 'Enter the payout reference'; end if;
    update public.wallets set pending_balance = pending_balance - wd.amount, total_withdrawn = total_withdrawn + wd.amount where id = wd.wallet_id;
    update public.withdrawals set status = 'approved', admin_note = p_note, payout_reference = trim(p_reference), processed_by = auth.uid(), processed_at = now() where id = wd.id;
    perform public.notify(wd.owner_id, 'Withdrawal approved', 'Rs ' || wd.amount || ' has been paid to your bank account.', 'wallet', null);
  elsif p_action = 'reject' then
    if char_length(trim(coalesce(p_note, ''))) < 3 then raise exception 'Give a reason'; end if;
    update public.wallets set pending_balance = pending_balance - wd.amount where id = wd.wallet_id;
    perform public.wallet_post(wd.wallet_id, 'credit', wd.amount, 'withdrawal_reversal', null, wd.id, 'Withdrawal rejected: amount returned');
    update public.withdrawals set status = 'rejected', admin_note = trim(p_note), processed_by = auth.uid(), processed_at = now() where id = wd.id;
    perform public.notify(wd.owner_id, 'Withdrawal rejected', trim(p_note), 'wallet', null);
  else
    raise exception 'Unknown action';
  end if;
  perform public.log_audit('withdrawal_' || p_action, 'withdrawal', wd.id, jsonb_build_object('amount', wd.amount, 'note', p_note, 'reference', p_reference));
end $$;

create or replace function public.admin_wallet_adjustment(p_wallet uuid, p_type text, p_amount numeric, p_category text, p_description text)
returns void language plpgsql security definer set search_path = public as $$
declare w public.wallets;
begin
  if not public.is_admin() then raise exception 'Only the Super Admin can do this'; end if;
  if p_type not in ('credit','debit') or p_category not in ('incentive','adjustment') or (p_category = 'incentive' and p_type <> 'credit') then
    raise exception 'Invalid adjustment';
  end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Enter an amount'; end if;
  if char_length(trim(coalesce(p_description, ''))) < 3 then raise exception 'Enter a description'; end if;
  select * into w from public.wallets where id = p_wallet for update;
  if not found then raise exception 'Wallet not found'; end if;
  perform public.wallet_post(w.id, p_type, round(p_amount, 2), p_category, null, null, trim(p_description));
  perform public.notify(w.owner_id, case when p_type = 'credit' then 'Wallet credited' else 'Wallet debited' end, 'Rs ' || round(p_amount, 2) || ': ' || trim(p_description), 'wallet', null);
  perform public.log_audit('wallet_' || p_category, 'wallet', w.id, jsonb_build_object('type', p_type, 'amount', p_amount, 'description', p_description));
end $$;

create or replace function public.admin_create_refund(p_payment uuid, p_amount numeric, p_reason text)
returns uuid language plpgsql security definer set search_path = public as $$
declare p public.payments; v_open numeric; v_id uuid;
begin
  if not public.is_admin() then raise exception 'Only the Super Admin can do this'; end if;
  select * into p from public.payments where id = p_payment for update;
  if not found or p.status not in ('paid','partially_refunded') then raise exception 'This payment cannot be refunded'; end if;
  if char_length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'Give a reason'; end if;
  select coalesce(sum(amount), 0) into v_open from public.refunds where payment_id = p.id and status = 'requested';
  if p_amount is null or p_amount <= 0 or p_amount > p.amount - p.refunded_amount - v_open then
    raise exception 'The refund is more than the amount that can be refunded';
  end if;
  insert into public.refunds (payment_id, amount, reason, requested_by) values (p.id, round(p_amount, 2), trim(p_reason), auth.uid()) returning id into v_id;
  return v_id;
end $$;

create or replace function public.admin_process_refund(p_refund uuid, p_action text, p_reference text default null, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare r public.refunds; p public.payments; b public.bookings; v_new numeric; v_paid numeric;
begin
  if not public.is_admin() then raise exception 'Only the Super Admin can do this'; end if;
  select * into r from public.refunds where id = p_refund for update;
  if not found then raise exception 'Refund not found'; end if;
  if r.status <> 'requested' then raise exception 'This refund has already been processed'; end if;
  select * into p from public.payments where id = r.payment_id for update;
  if p_action = 'reject' then
    if char_length(trim(coalesce(p_note, ''))) < 3 then raise exception 'Give a reason'; end if;
    update public.refunds set status = 'rejected', admin_note = trim(p_note), processed_by = auth.uid(), processed_at = now() where id = r.id;
    perform public.notify(p.payer_id, 'Refund declined', trim(p_note), 'payment', null);
  elsif p_action = 'process' then
    if char_length(trim(coalesce(p_reference, ''))) < 3 then raise exception 'Enter the refund reference'; end if;
    v_new := p.refunded_amount + r.amount;
    if v_new > p.amount then raise exception 'The refund is more than the payment'; end if;
    update public.payments set refunded_amount = v_new, status = case when v_new >= p.amount then 'refunded' else 'partially_refunded' end where id = p.id;
    update public.refunds set status = 'processed', reference = trim(p_reference), admin_note = p_note, processed_by = auth.uid(), processed_at = now() where id = r.id;
    if p.booking_id is not null then
      select * into b from public.bookings where id = p.booking_id for update;
      v_paid := greatest(b.amount_paid - r.amount, 0);
      update public.bookings set amount_paid = v_paid,
        payment_status = case when v_paid <= 0 then 'refunded' when v_paid >= coalesce(final_fare, estimated_fare) then 'paid' else 'partial' end
      where id = b.id;
    elsif v_new >= p.amount then
      update public.hospitals set registration_fee_paid = false where id = p.hospital_id;
    end if;
    perform public.notify(p.payer_id, 'Refund processed', 'Rs ' || r.amount || ' has been refunded.', 'payment', null);
  else
    raise exception 'Unknown action';
  end if;
  perform public.log_audit('refund_' || p_action, 'refund', r.id, jsonb_build_object('amount', r.amount, 'reference', p_reference, 'note', p_note));
end $$;

-- ===== dashboards =====
create or replace function public.admin_dashboard_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_reg numeric; v_book numeric; v_platform numeric;
begin
  if not public.is_admin() then raise exception 'Only the Super Admin can do this'; end if;
  select coalesce(sum(amount - refunded_amount) filter (where purpose = 'hospital_registration'), 0),
         coalesce(sum(amount - refunded_amount) filter (where purpose <> 'hospital_registration'), 0)
    into v_reg, v_book from public.payments where status in ('paid','partially_refunded');
  select coalesce(sum(amount), 0) into v_platform from public.commissions where beneficiary_type = 'platform';
  return jsonb_build_object(
    'hospitals_total', (select count(*) from public.hospitals),
    'hospitals_approved', (select count(*) from public.hospitals where status = 'approved'),
    'hospitals_pending', (select count(*) from public.hospitals where status in ('pending_payment','pending_approval')),
    'providers_total', (select count(*) from public.ambulance_providers),
    'providers_pending', (select count(*) from public.ambulance_providers where status = 'pending_approval'),
    'ambulances_total', (select count(*) from public.ambulances),
    'drivers_total', (select count(*) from public.drivers),
    'patients_total', (select count(*) from public.user_roles where role = 'patient'),
    'referral_partners_total', (select count(*) from public.referral_partners),
    'bookings_total', (select count(*) from public.bookings),
    'bookings_completed', (select count(*) from public.bookings where status = 'completed'),
    'bookings_pending', (select count(*) from public.bookings where status not in ('completed','cancelled')),
    'bookings_cancelled', (select count(*) from public.bookings where status = 'cancelled'),
    'registration_revenue', v_reg,
    'booking_revenue', v_book,
    'platform_commission', v_platform,
    'platform_revenue', v_reg + v_platform,
    'referral_commissions', (select coalesce(sum(amount), 0) from public.commissions where beneficiary_type = 'referral'),
    'pending_withdrawals', (select count(*) from public.withdrawals where status = 'pending'),
    'pending_withdrawals_amount', (select coalesce(sum(amount), 0) from public.withdrawals where status = 'pending'),
    'open_support', (select count(*) from public.support_requests where status <> 'resolved'),
    'pending_refunds', (select count(*) from public.refunds where status = 'requested')
  );
end $$;

create or replace function public.admin_revenue_series(p_days int default 30)
returns table (day date, registration_revenue numeric, booking_revenue numeric, platform_commission numeric, bookings int, completed int, cancelled int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the Super Admin can do this'; end if;
  return query
  select d::date,
    coalesce((select sum(p.amount - p.refunded_amount) from public.payments p where p.purpose = 'hospital_registration' and p.status in ('paid','partially_refunded') and (p.paid_at at time zone 'Asia/Kolkata')::date = d::date), 0),
    coalesce((select sum(p.amount - p.refunded_amount) from public.payments p where p.purpose <> 'hospital_registration' and p.status in ('paid','partially_refunded') and (p.paid_at at time zone 'Asia/Kolkata')::date = d::date), 0),
    coalesce((select sum(c.amount) from public.commissions c where c.beneficiary_type = 'platform' and (c.created_at at time zone 'Asia/Kolkata')::date = d::date), 0),
    (select count(*) from public.bookings b where (b.created_at at time zone 'Asia/Kolkata')::date = d::date)::int,
    (select count(*) from public.bookings b where b.status = 'completed' and (b.created_at at time zone 'Asia/Kolkata')::date = d::date)::int,
    (select count(*) from public.bookings b where b.status = 'cancelled' and (b.created_at at time zone 'Asia/Kolkata')::date = d::date)::int
  from generate_series(((now() at time zone 'Asia/Kolkata')::date - (least(greatest(p_days, 1), 365) - 1)), (now() at time zone 'Asia/Kolkata')::date, interval '1 day') d
  order by 1;
end $$;

create or replace function public.referral_summary()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'referred_users', (select count(*) from public.referral_records where referrer_user_id = auth.uid()),
    'bookings', (select count(*) from public.bookings b join public.referral_records r on r.referred_user_id = b.patient_id where r.referrer_user_id = auth.uid()),
    'completed_bookings', (select count(*) from public.bookings b join public.referral_records r on r.referred_user_id = b.patient_id where r.referrer_user_id = auth.uid() and b.status = 'completed'),
    'paid_commission', (select coalesce(sum(amount), 0) from public.commissions where beneficiary_type = 'referral' and beneficiary_id = auth.uid()),
    'pending_commission', (select coalesce(sum(round(coalesce(b.final_fare, b.estimated_fare) * s.referral_pct / 100, 2)), 0)
       from public.bookings b join public.referral_records r on r.referred_user_id = b.patient_id
       cross join public.platform_settings s
       where r.referrer_user_id = auth.uid() and b.status <> 'cancelled' and b.settled_at is null)
  )
$$;

-- ===== who may call what =====
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
grant execute on function public.gen_code(text, int) to authenticated;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.my_hospital_ids() to authenticated;
grant execute on function public.my_provider_ids() to authenticated;
grant execute on function public.my_driver_ids() to authenticated;
grant execute on function public.my_assigned_ambulance_ids() to authenticated;
grant execute on function public.get_public_config() to anon, authenticated;
grant execute on function public.quote_fare(public.ambulance_category, numeric, boolean, uuid[], text, int, timestamptz) to anon, authenticated;
grant execute on function public.search_ambulances(public.ambulance_category, text, double precision, double precision) to anon, authenticated;
grant execute on function public.create_booking(jsonb) to authenticated;
grant execute on function public.accept_booking(uuid, uuid) to authenticated;
grant execute on function public.update_booking_status(uuid, public.booking_status, numeric, int) to authenticated;
grant execute on function public.record_cash_payment(uuid) to authenticated;
grant execute on function public.cancel_booking(uuid, text) to authenticated;
grant execute on function public.hospital_respond_booking(uuid, boolean) to authenticated;
grant execute on function public.submit_review(uuid, int, text) to authenticated;
grant execute on function public.update_driver_location(double precision, double precision) to authenticated;
grant execute on function public.provider_add_driver(text, text, text, text, date) to authenticated;
grant execute on function public.provider_remove_driver(uuid) to authenticated;
grant execute on function public.assign_driver(uuid, uuid) to authenticated;
grant execute on function public.admin_set_status(text, uuid, text, text) to authenticated;
grant execute on function public.admin_record_registration_payment(uuid, text) to authenticated;
grant execute on function public.admin_send_notification(text, text, text) to authenticated;
grant execute on function public.default_admin_password_changed() to authenticated;
grant execute on function public.request_withdrawal(uuid, numeric) to authenticated;
grant execute on function public.admin_process_withdrawal(uuid, text, text, text) to authenticated;
grant execute on function public.admin_wallet_adjustment(uuid, text, numeric, text, text) to authenticated;
grant execute on function public.admin_create_refund(uuid, numeric, text) to authenticated;
grant execute on function public.admin_process_refund(uuid, text, text, text) to authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;
grant execute on function public.admin_revenue_series(int) to authenticated;
grant execute on function public.referral_summary() to authenticated;
