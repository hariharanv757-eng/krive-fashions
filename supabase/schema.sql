-- Safe to run again.
create table if not exists public.admin_users(user_id uuid primary key references auth.users on delete cascade,email text not null,created_at timestamptz default now());
create table if not exists public.sarees(id uuid primary key default gen_random_uuid(),code text unique not null default 'KF-'||upper(substr(gen_random_uuid()::text,1,6)),
 name_en text not null check(char_length(trim(name_en)) between 1 and 120),name_ta text not null check(char_length(trim(name_ta)) between 1 and 120),
 category text not null check(category in('Kanchipuram','Banarasi','Organza','Cotton')),price numeric(10,2) not null check(price>0 and price<=1000000),
 color text not null check(color~'^#[0-9A-F]{6}$'),description_en text default '' check(char_length(description_en)<=500),description_ta text default '' check(char_length(description_ta)<=500),
 in_stock boolean not null default true,main_image_url text check(main_image_url like 'https://%'),rack_cutout_url text check(rack_cutout_url like 'https://%'),
 extra_image_urls jsonb not null default '[]' check(jsonb_typeof(extra_image_urls)='array'),voice_note_url text check(voice_note_url like 'https://%'),created_at timestamptz default now());
create table if not exists public.orders(id uuid primary key default gen_random_uuid(),razorpay_order_id text unique,customer_name text not null,customer_phone text not null,customer_city text,items jsonb not null,total_amount numeric(12,2) not null check(total_amount>0),status text not null default 'pending',created_at timestamptz default now());
alter table public.orders add column if not exists razorpay_payment_id text, add column if not exists notes jsonb not null default '[]';
alter table public.orders alter column status set default 'pending';
create index if not exists sarees_browse on public.sarees(in_stock,category,created_at desc);
create index if not exists sarees_newest on public.sarees(created_at desc);
create index if not exists orders_recent on public.orders(created_at desc,status);
create table if not exists public.rate_limits(key text primary key,hits int not null,window_start timestamptz not null);
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.admin_users where user_id=auth.uid())$$;
create or replace function public.hit_rate_limit(p_key text,p_max int,p_seconds int) returns boolean language plpgsql security definer set search_path='' as $$
declare n int; begin
 insert into public.rate_limits as r values(p_key,1,now()) on conflict(key) do update set
  hits=case when r.window_start<now()-make_interval(secs=>p_seconds) then 1 else r.hits+1 end,
  window_start=case when r.window_start<now()-make_interval(secs=>p_seconds) then now() else r.window_start end returning hits into n;
 if random()<0.01 then delete from public.rate_limits where window_start<now()-interval '1 day'; end if;
 return n<=p_max; end $$;
revoke execute on function public.hit_rate_limit(text,int,int) from public,anon,authenticated;
grant execute on function public.hit_rate_limit(text,int,int) to service_role;
alter table public.sarees enable row level security;alter table public.orders enable row level security;alter table public.admin_users enable row level security;alter table public.rate_limits enable row level security;
grant select on public.sarees to anon,authenticated;grant insert,update,delete on public.sarees to authenticated;
grant select on public.orders,public.admin_users to authenticated;grant all on public.orders to service_role;grant select on public.sarees to service_role;
drop policy if exists "read sarees" on public.sarees;create policy "read sarees" on public.sarees for select using(true);
drop policy if exists "admin writes sarees" on public.sarees;create policy "admin writes sarees" on public.sarees for all to authenticated using(public.is_admin()) with check(public.is_admin());
drop policy if exists "admin reads orders" on public.orders;create policy "admin reads orders" on public.orders for select to authenticated using(public.is_admin());
drop policy if exists "own admin row" on public.admin_users;create policy "own admin row" on public.admin_users for select to authenticated using(user_id=auth.uid());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('saree-images','saree-images',true,5242880,array['image/jpeg','image/png','image/webp']),
 ('voice-notes','voice-notes',true,3145728,array['audio/webm','audio/mp4','audio/mpeg','audio/ogg'])
 on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "admin files" on storage.objects;create policy "admin files" on storage.objects for all to authenticated using(bucket_id in('saree-images','voice-notes') and public.is_admin()) with check(bucket_id in('saree-images','voice-notes') and public.is_admin());
-- After creating the owner's login under Authentication > Users, run:
-- insert into public.admin_users(user_id,email) select id,email from auth.users where email='OWNER@EXAMPLE.COM' on conflict do nothing;
