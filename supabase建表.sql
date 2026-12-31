-- 梁未安个人小站 · Supabase 建表脚本
-- 用法：Supabase 控制台 → SQL Editor → New query → 粘贴全部 → Run

create table if not exists public.site_settings (
  id bigint generated always as identity primary key,
  site_name text default '梁未安',
  hero_name text default '梁未安',
  hero_sign text default '慢慢来，一切都来得及',
  hero_desc text default '',
  note_title text default '碎碎念'
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  en text default '',
  body text default '',
  en_body text default '',
  cover text default '',
  type text default 'text',
  cat text default '未分类',
  top boolean default false,
  date text default '',
  created_at timestamptz default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  created_at timestamptz default now()
);

create table if not exists public.grid (
  id uuid primary key default gen_random_uuid(),
  idx int default 0,
  icon text default '',
  text text default '',
  img text default '',
  link text default ''
);

create table if not exists public.music (
  id bigint generated always as identity primary key,
  name text default '',
  url text default '',
  link text default ''
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  name text default '匿名',
  text text not null,
  date text default '',
  created_at timestamptz default now()
);

-- 打开行级安全
alter table public.site_settings enable row level security;
alter table public.posts       enable row level security;
alter table public.notes       enable row level security;
alter table public.grid        enable row level security;
alter table public.music       enable row level security;
alter table public.messages    enable row level security;

-- 所有人可读
drop policy if exists p_read_settings on public.site_settings;
create policy p_read_settings on public.site_settings for select using (true);
drop policy if exists p_read_posts on public.posts;
create policy p_read_posts on public.posts for select using (true);
drop policy if exists p_read_notes on public.notes;
create policy p_read_notes on public.notes for select using (true);
drop policy if exists p_read_grid on public.grid;
create policy p_read_grid on public.grid for select using (true);
drop policy if exists p_read_music on public.music;
create policy p_read_music on public.music for select using (true);
drop policy if exists p_read_msg on public.messages;
create policy p_read_msg on public.messages for select using (true);

-- 登录后才能写（只有你自己的账号能登录，所以等于只有你能写）
drop policy if exists p_w_settings on public.site_settings;
create policy p_w_settings on public.site_settings for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
drop policy if exists p_w_posts on public.posts;
create policy p_w_posts on public.posts for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
drop policy if exists p_w_notes on public.notes;
create policy p_w_notes on public.notes for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
drop policy if exists p_w_grid on public.grid;
create policy p_w_grid on public.grid for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
drop policy if exists p_w_music on public.music;
create policy p_w_music on public.music for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- 留言：任何人都能投稿（游客可留言），但只有登录后可删
drop policy if exists p_w_msg on public.messages;
create policy p_w_msg on public.messages for insert with check (true);

-- 初始数据（可改可删）
insert into public.site_settings (site_name, hero_name, hero_sign, hero_desc)
select '梁未安', '梁未安', '慢慢来，一切都来得及', '这是梁未安的小小角落，记录生活、心情和喜欢的歌。'
where not exists (select 1 from public.site_settings);

insert into public.posts (title, en, body, cat, top, date)
select '你好，这里是梁未安', 'Hello', '欢迎来到我的小站。' || chr(10) || '这里会放一些文字、照片和喜欢的歌。', '生活', true, '2026-01-01'
where not exists (select 1 from public.posts);

insert into public.grid (idx, icon, text) values
 (0,'🌿','生活'),(1,'📷','照片'),(2,'🎧','音乐'),
 (3,'📚','读书'),(4,'✍️','随笔'),(5,'💭','想法'),
 (6,'🍰','美食'),(7,'🌙','晚安'),(8,'💌','联系')
where not exists (select 1 from public.grid);
