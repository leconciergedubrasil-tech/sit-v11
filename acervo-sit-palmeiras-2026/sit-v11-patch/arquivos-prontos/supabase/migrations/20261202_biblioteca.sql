-- SIT Library Admin — tabelas, histórico e acesso restrito a administradores.
-- Aplicar no projeto Supabase do SIT. Não executado nesta sessão (sem acesso ao banco).
-- Regra de acesso: somente usuários autenticados com app_metadata.role = 'admin'.

create table if not exists public.sit_library_items (
  source_id          text primary key check (source_id ~ '^SIT-L[0-9]{3}$'),
  title              text not null check (length(trim(title)) > 0),
  authors            text not null check (length(trim(authors)) > 0),
  year               int  check (year between 1400 and 2100),
  edition            text,
  isbn_doi           text,
  discipline         text,
  document_type      text not null default 'livro'
                     check (document_type in ('livro','artigo','protocolo','tese','código')),
  application        text,
  acquisition_status text not null default 'A localizar',
  priority           text check (priority in ('máxima','alta','média','baixa')),
  duplicate_of       text references public.sit_library_items(source_id),
  pending_note       text,
  file_received      boolean not null default false,
  file_format        text,
  file_location      text,
  repository_path    text,
  sha256             text check (sha256 is null or sha256 ~ '^[0-9a-f]{64}$'),
  reading_status     text not null default 'Não iniciado'
                     check (reading_status in ('Não iniciado','Parcial','Integral')),
  methodology_status text not null default 'Não avaliado'
                     check (methodology_status in ('Não avaliado','Em avaliação','Avaliado')),
  evidence_grade     text check (evidence_grade in ('A','B','C','D')),
  sit_relation       text,
  updated_at         timestamptz not null default now()
);

create table if not exists public.sit_library_events (
  id          bigint generated always as identity primary key,
  source_id   text not null references public.sit_library_items(source_id),
  event       text not null,
  from_value  text,
  to_value    text,
  actor       text,
  created_at  timestamptz not null default now()
);

-- Ordem oficial dos estados de aquisição (espelha biblioteca-core.js).
create or replace function public.sit_library_status_rank(s text)
returns int language sql immutable as $$
  select case s
    when 'A localizar' then 1 when 'Localizado' then 2 when 'A adquirir' then 3
    when 'Recebido' then 4 when 'Catalogado' then 5 when 'Em leitura' then 6
    when 'Estudado' then 7 else null end
$$;

-- Impede pular etapas ou voltar; registra cada mudança no histórico.
create or replace function public.sit_library_on_status()
returns trigger language plpgsql as $$
declare ra int; rb int;
begin
  if new.acquisition_status is distinct from old.acquisition_status then
    ra := public.sit_library_status_rank(old.acquisition_status);
    rb := public.sit_library_status_rank(new.acquisition_status);
    if ra is null or rb is null or rb <> ra + 1 then
      raise exception 'transição inválida: % -> %', old.acquisition_status, new.acquisition_status
        using errcode = 'check_violation';
    end if;
    insert into public.sit_library_events(source_id, event, from_value, to_value, actor)
    values (new.source_id, 'status', old.acquisition_status, new.acquisition_status,
            coalesce(auth.jwt() ->> 'email', 'desconhecido'));
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists sit_library_status_trg on public.sit_library_items;
create trigger sit_library_status_trg
  before update on public.sit_library_items
  for each row execute function public.sit_library_on_status();

-- Histórico é só de leitura e de inserção pelo trigger: nada de update ou delete.
alter table public.sit_library_items  enable row level security;
alter table public.sit_library_events enable row level security;

drop policy if exists sit_library_items_admin on public.sit_library_items;
create policy sit_library_items_admin on public.sit_library_items
  for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists sit_library_events_read on public.sit_library_events;
create policy sit_library_events_read on public.sit_library_events
  for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Anon não tem política alguma: sem acesso a nenhuma das duas tabelas.
revoke all on public.sit_library_items  from anon;
revoke all on public.sit_library_events from anon;
