-- Apply only after reviewing policies in a dedicated Supabase project.
create table public.workspaces(id uuid primary key default gen_random_uuid(), name text not null, owner_id uuid not null references auth.users(id), created_at timestamptz not null default now());
create table public.workspace_members(workspace_id uuid not null references public.workspaces(id) on delete cascade,user_id uuid not null references auth.users(id),role text not null check(role in ('owner','manager','viewer')),primary key(workspace_id,user_id));
create index workspace_members_user_idx on public.workspace_members(user_id,workspace_id);
create table public.entries(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.workspaces(id),kind text not null check(kind in ('income','expense','debt','repayment','capital','request')),title text not null,amount numeric(16,2) not null check(amount>0),entry_date date not null default current_date,created_by uuid not null default auth.uid() references auth.users(id),created_at timestamptz not null default now());
create index entries_workspace_date_idx on public.entries(workspace_id,entry_date desc,id);
create index entries_workspace_kind_date_idx on public.entries(workspace_id,kind,entry_date desc);
create index workspaces_owner_idx on public.workspaces(owner_id);
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.entries enable row level security;
create function public.is_workspace_member(w uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.workspace_members m where m.workspace_id=w and m.user_id=auth.uid()) or exists(select 1 from public.workspaces s where s.id=w and s.owner_id=auth.uid()) $$;
create function public.can_record(w uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.workspace_members m where m.workspace_id=w and m.user_id=auth.uid() and m.role in ('owner','manager')) or exists(select 1 from public.workspaces s where s.id=w and s.owner_id=auth.uid()) $$;
revoke all on function public.is_workspace_member(uuid),public.can_record(uuid) from public;
grant execute on function public.is_workspace_member(uuid),public.can_record(uuid) to authenticated;
create policy workspace_read on public.workspaces for select to authenticated using(public.is_workspace_member(id));
create policy workspace_create on public.workspaces for insert to authenticated with check(owner_id=auth.uid());
create policy membership_read on public.workspace_members for select to authenticated using(public.is_workspace_member(workspace_id));
create policy entries_read on public.entries for select to authenticated using(public.is_workspace_member(workspace_id));
create policy entries_insert on public.entries for insert to authenticated with check(public.can_record(workspace_id) and created_by=auth.uid() and kind in ('income','expense','capital','debt'));
-- Repayments, approvals and membership invitations require transactional RPCs in the next migration. No client update/delete policies.
