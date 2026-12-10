begin;

create or replace function public.enforce_listing_rules()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  p public.providers;
  o public.profiles;
  venue public.listings;
  parent_changed boolean;
begin
  select * into p from public.providers where id = new.provider_id;
  select * into o from public.profiles where id = new.owner_id;
  if p.id is null or p.user_id <> new.owner_id then raise exception 'Provider mismatch'; end if;

  if new.category::text = 'attraction'
    and (tg_op = 'INSERT' or old.category::text is distinct from new.category::text) then
    raise exception 'This listing category is no longer available';
  end if;

  if new.category = 'event' then
    if new.parent_listing_id is null then
      raise exception 'Events must be linked to an approved hotel, resort, or campsite';
    end if;
    select * into venue from public.listings
    where id = new.parent_listing_id and owner_id = new.owner_id
      and category in ('hotel','resort','campsite')
      and status = 'approved' and deleted_at is null;
    if venue.id is null then
      raise exception 'Events can only be created for your approved hotel, resort, or campsite';
    end if;
    if venue.provider_id <> new.provider_id then
      raise exception 'Create this event using the provider for its venue';
    end if;
  end if;

  parent_changed := tg_op = 'INSERT' or new.parent_listing_id is distinct from old.parent_listing_id;

  if not public.admin_can_manage('listings') then
    if p.verification <> 'approved' then raise exception 'Your provider registration is not verified yet'; end if;

    if new.category in ('hotel','resort','campsite') then
      if (new.category in ('hotel','resort') and p.category <> 'hotel')
        or (new.category = 'campsite' and p.category <> new.category) then
        raise exception 'Your registration is for %, not %', p.category, new.category;
      end if;
      if p.tra_number is null or p.registration_number is null or p.registration_document_url is null then
        raise exception 'TRA number, registration number and registration document are required for %', new.category;
      end if;
      if new.deleted_at is null
        and (tg_op = 'INSERT' or new.category is distinct from old.category or old.deleted_at is not null) then
        perform pg_advisory_xact_lock(hashtext(new.owner_id::text));
        if exists (
          select 1 from public.listings existing
          where existing.owner_id = new.owner_id
            and existing.id is distinct from new.id
            and existing.deleted_at is null
            and existing.category in ('hotel','resort','campsite')
        ) then
          raise exception 'You can host only hotel, resort, or campsite listings. Delete the existing venue before creating another.';
        end if;
      end if;
    end if;

    if new.category = 'airbnb' then
      if (tg_op = 'INSERT' or new.category is distinct from old.category)
        and coalesce(new.rooms_count, 0) < 1 then
        raise exception 'Enter the number of rooms in this accommodation';
      end if;
      if parent_changed and new.parent_listing_id is not null then
        select * into venue from public.listings
        where id = new.parent_listing_id and owner_id = new.owner_id
          and category in ('hotel','resort','campsite')
          and status = 'approved' and deleted_at is null;
        if venue.id is null then
          raise exception 'Accommodation can only be linked to your approved hotel, resort, or campsite';
        end if;
      elsif parent_changed and p.category in ('hotel','campsite') then
        raise exception 'Link this accommodation to your approved venue';
      end if;
    elsif new.category <> 'event' and new.parent_listing_id is not null then
      raise exception 'Only events and accommodation can be linked to a venue';
    end if;

    if new.category = 'guide' and p.category not in ('activity','guide') then
      raise exception 'Your registration is for %, not %', p.category, new.category;
    end if;
    if new.category = 'guide' and p.category = 'guide'
      and (p.tra_number is null or p.registration_number is null or p.registration_document_url is null) then
      raise exception 'TRA number, registration number and registration document are required for guided tours';
    end if;
    if new.category = 'guide' and p.category = 'activity'
      and (p.registration_number is null or p.registration_document_url is null) then
      raise exception 'A business registration number and document are required for guided tours';
    end if;
    if new.category in ('airbnb','activity','guide') and not o.is_bnb_verified
      and not (new.category = 'airbnb' and new.parent_listing_id is not null) then
      raise exception 'Only verified hosts can list %', new.category;
    end if;
  end if;

  new.updated_at := now();
  return new;
end
$$;

notify pgrst, 'reload schema';

commit;
