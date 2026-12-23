create table public.qinye_scores (
 id uuid primary key,
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 title text not null check (char_length(title) between 1 and 150),
 created_at timestamptz not null default now(),
 payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text)<=3000000),
 has_file boolean not null default false
);
create index qinye_user_time on public.qinye_scores(owner_id, created_at desc);
alter table public.qinye_scores enable row level security;
revoke all on public.qinye_scores from anon, public, authenticated;
grant select, insert, delete on public.qinye_scores to authenticated;
create policy qinye_personal on public.qinye_scores for all to authenticated
 using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('qinye-files','qinye-files',false,33554432,array['application/pdf','image/jpeg','image/webp','image/png']);
create policy qinye_read on storage.objects for select to authenticated
 using (bucket_id='qinye-files' and (storage.foldername(name))[1]=(select auth.uid()::text));
create policy qinye_write on storage.objects for insert to authenticated
 with check (bucket_id='qinye-files' and (storage.foldername(name))[1]=(select auth.uid()::text));
create policy qinye_remove on storage.objects for delete to authenticated
 using (bucket_id='qinye-files' and (storage.foldername(name))[1]=(select auth.uid()::text));
