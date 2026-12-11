alter table public.profiles add column if not exists id_card_path text;

grant update (id_card_path) on public.profiles to authenticated;

create or replace function public.guard_profile_update()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.updated_at := now();

  if new.id_card_status = 'approved' and old.id_card_status is distinct from 'approved' then
    new.card_issued_at := now();
  end if;

  if public.is_trusted_context() or public.is_admin() then
    if new.id = auth.uid() and (new.role <> 'admin' or new.status = 'suspended') then
      raise exception 'admins cannot demote or suspend themselves';
    end if;
    return new;
  end if;

  if new.id is distinct from old.id
     or new.role is distinct from old.role
     or new.status is distinct from old.status
     or new.rejection_reason is distinct from old.rejection_reason
     or new.email is distinct from old.email
     or new.created_at is distinct from old.created_at
     or new.payment_submitted_at is distinct from old.payment_submitted_at
     or new.designation is distinct from old.designation
     or new.show_in_team is distinct from old.show_in_team
     or new.member_no is distinct from old.member_no
     or new.card_issued_at is distinct from old.card_issued_at
     or new.id_card_note is distinct from old.id_card_note
     or new.id_card_requested_at is distinct from old.id_card_requested_at
     or new.id_card_path is distinct from old.id_card_path then
    raise exception 'not allowed to change protected profile fields'
      using errcode = '42501';
  end if;

  if old.id_card_status in ('requested', 'approved') and (
       new.gender is distinct from old.gender
       or new.dob is distinct from old.dob
       or new.father_name is distinct from old.father_name
       or new.blood_group is distinct from old.blood_group
       or new.address is distinct from old.address
       or new.district is distinct from old.district
       or new.pincode is distinct from old.pincode
       or new.whatsapp is distinct from old.whatsapp
       or new.aadhaar_path is distinct from old.aadhaar_path) then
    raise exception 'id card details are locked while a request is pending or approved'
      using errcode = '42501';
  end if;

  if new.aadhaar_path is distinct from old.aadhaar_path
     and new.aadhaar_path is not null
     and new.aadhaar_path not like (auth.uid()::text || '/%') then
    raise exception 'invalid aadhaar path' using errcode = '42501';
  end if;

  if new.id_card_status is distinct from old.id_card_status then
    if new.id_card_status <> 'requested'
       or old.id_card_status not in ('none', 'rejected')
       or old.status <> 'approved' then
      raise exception 'id card can only be requested by an approved reporter'
        using errcode = '42501';
    end if;
    if new.photo_path is null or new.aadhaar_path is null or new.gender = '' or new.dob is null
       or new.blood_group = '' or new.address = '' or new.district = '' then
      raise exception 'id card details are incomplete' using errcode = '23514';
    end if;
    new.id_card_requested_at := now();
    new.id_card_note := null;
  end if;

  if new.payment_screenshot_path is distinct from old.payment_screenshot_path then
    if old.status not in ('pending', 'rejected') then
      raise exception 'payment screenshot can only be changed while pending or rejected'
        using errcode = '42501';
    end if;
    if new.payment_screenshot_path is null
       or new.payment_screenshot_path not like (auth.uid()::text || '/%') then
      raise exception 'invalid screenshot path' using errcode = '42501';
    end if;
    new.status := 'pending';
    new.rejection_reason := null;
    new.payment_submitted_at := now();
  end if;

  return new;
end;
$$;

update storage.buckets
  set file_size_limit = 10485760,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  where id = 'id-documents';

drop policy if exists "id-documents: admin upload" on storage.objects;
create policy "id-documents: admin upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'id-documents' and (select public.is_admin()));
