-- Run on Supabase. The seed script also creates this public bucket if it is missing.

insert into storage.buckets (id, name, public)
values ('evidence', 'evidence', true)
on conflict (id) do nothing;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'public read evidence'
  ) then
    create policy "public read evidence"
      on storage.objects
      for select
      to public
      using (bucket_id = 'evidence');
  end if;
end $$;
