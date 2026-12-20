-- Rode uma vez em Supabase > SQL Editor, em um projeto novo.
-- Uma linha por aluno. Cada aluno só enxerga e altera a própria linha.
create table public.progresso (
  aluno uuid primary key references auth.users (id) on delete cascade,
  dados jsonb not null check (pg_column_size(dados) < 2000000),
  atualizado timestamptz not null default now()
);
alter table public.progresso enable row level security;
grant select, insert, update on public.progresso to authenticated;

create policy "ver o proprio" on public.progresso for select to authenticated using ((select auth.uid()) = aluno);
create policy "criar o proprio" on public.progresso for insert to authenticated with check ((select auth.uid()) = aluno);
create policy "mudar o proprio" on public.progresso for update to authenticated using ((select auth.uid()) = aluno) with check ((select auth.uid()) = aluno);
