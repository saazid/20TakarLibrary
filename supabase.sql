-- নিচের ইমেইলটি আপনার অ্যাডমিন ইমেইল না হলে বদলে নিন
create function is_admin() returns boolean language sql stable as
$$ select coalesce(auth.jwt()->>'email','') = '20takarlibrary@gmail.com' $$;

create table books(id uuid primary key, section text not null, name text not null, cover text not null,
  can_sell boolean not null default false, created_at timestamptz default now());
create table requests(id uuid primary key, name text not null check(length(name)<=80),
  gmail text not null check(gmail like '%@gmail.com'), book_id uuid references books on delete cascade,
  status text not null default 'pending', created_at timestamptz not null default now());

alter table books enable row level security;
alter table requests enable row level security;
create policy read_books on books for select using (true);
create policy admin_books on books for all using (is_admin()) with check (is_admin());
create policy new_req on requests for insert with check
  (status='pending' and exists(select 1 from books b where b.id=book_id and b.can_sell));
create policy admin_req on requests for all using (is_admin()) with check (is_admin());
revoke insert on requests from anon;
grant insert(id,name,gmail,book_id) on requests to anon;

create function req_status(rid uuid) returns table(status text, created_at timestamptz)
language sql security definer set search_path=public as
$$ select status, created_at from requests where id=rid $$;

insert into storage.buckets(id,name,public) values('covers','covers',true);
create policy admin_covers on storage.objects for all
  using (bucket_id='covers' and is_admin()) with check (bucket_id='covers' and is_admin());
