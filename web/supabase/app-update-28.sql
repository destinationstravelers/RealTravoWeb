begin;

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  guest_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  visit_date date not null,
  visit_time time not null,
  guests int not null default 1,
  urgent boolean not null default false,
  offered_price numeric,
  note text,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

alter table public.inquiries add column if not exists listing_id uuid references public.listings(id) on delete cascade;
alter table public.inquiries add column if not exists guest_id uuid references public.profiles(id) on delete cascade;
alter table public.inquiries add column if not exists kind text;
alter table public.inquiries add column if not exists visit_date date;
alter table public.inquiries add column if not exists visit_time time;
alter table public.inquiries add column if not exists guests int not null default 1;
alter table public.inquiries add column if not exists urgent boolean not null default false;
alter table public.inquiries add column if not exists offered_price numeric;
alter table public.inquiries add column if not exists note text;
alter table public.inquiries add column if not exists status text not null default 'pending';
alter table public.inquiries add column if not exists created_at timestamptz not null default now();

create index if not exists inquiries_listing_created_idx
  on public.inquiries(listing_id, created_at desc);
create index if not exists inquiries_guest_created_idx
  on public.inquiries(guest_id, created_at desc);

alter table public.inquiries enable row level security;
drop policy if exists inquiries_guest_read on public.inquiries;
drop policy if exists inquiries_host_read on public.inquiries;
drop policy if exists inquiries_guest_insert on public.inquiries;
create policy inquiries_guest_read on public.inquiries for select to authenticated
  using (guest_id = auth.uid() or public.is_admin());
create policy inquiries_host_read on public.inquiries for select to authenticated
  using (exists (
    select 1 from public.listings l
    where l.id = listing_id and l.owner_id = auth.uid()
  ));
create policy inquiries_guest_insert on public.inquiries for insert to authenticated
  with check (
    guest_id = auth.uid() and exists (
      select 1 from public.listings l
      where l.id = listing_id and l.status = 'approved' and l.deleted_at is null
        and l.category::text not in ('attraction','event')
    )
  );
grant select, insert on public.inquiries to authenticated;

create or replace function public.respond_inquiry_web(p_id uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = public, auth as $$
declare inquiry_row public.inquiries; listing_owner uuid;
begin
  select * into inquiry_row from public.inquiries where id = p_id for update;
  if inquiry_row.id is null then raise exception 'Inquiry not found'; end if;
  select owner_id into listing_owner from public.listings where id = inquiry_row.listing_id;
  if listing_owner is distinct from auth.uid() and not public.is_admin() then raise exception 'Not allowed'; end if;
  if inquiry_row.status is distinct from 'pending' then raise exception 'Inquiry already handled'; end if;
  update public.inquiries
    set status = case when p_accept then 'accepted' else 'declined' end
    where id = p_id;
  insert into public.notifications(user_id,title,body,channel,data)
  values (
    inquiry_row.guest_id,
    case when p_accept then 'Host accepted your inquiry' else 'Host declined your inquiry' end,
    case when p_accept then 'The host accepted your inquiry. Contact them to confirm the details.'
      else 'The host declined your inquiry. You can contact another place.' end,
    '{in_app,email}',
    jsonb_build_object('inquiry_id',p_id,'listing_id',inquiry_row.listing_id)
  );
end $$;
grant execute on function public.respond_inquiry_web(uuid,boolean) to authenticated;

notify pgrst, 'reload schema';
commit;
