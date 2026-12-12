create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create table public.active_ingredients (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  atc_code text,
  description text
);

create table public.icd10_codes (
  code text primary key,
  name_vi text not null,
  name_en text,
  chapter text,
  allow_primary_diagnosis boolean not null default true,
  is_active boolean not null default true
);

create function private.normalize_search(p_text text) returns text
language sql
immutable
set search_path = ''
as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, btrim(regexp_replace(p_text, '\s+', ' ', 'g'))));
$$;
revoke execute on function private.normalize_search(text) from public, anon, service_role;
grant execute on function private.normalize_search(text) to authenticated;

create index icd10_codes_name_trgm_idx on public.icd10_codes
  using gin (private.normalize_search(name_vi) extensions.gin_trgm_ops);

create index icd10_codes_code_prefix_idx on public.icd10_codes (lower(code) text_pattern_ops);

alter table public.active_ingredients enable row level security;
alter table public.icd10_codes enable row level security;

revoke all on public.active_ingredients, public.icd10_codes from anon, authenticated, service_role;
grant select, insert, update, delete on public.active_ingredients, public.icd10_codes to authenticated;

create policy active_ingredients_select on public.active_ingredients
  for select to authenticated using ((select private.app_role()) is not null);
create policy active_ingredients_admin_insert on public.active_ingredients
  for insert to authenticated with check ((select private.app_role()) = 'admin');
create policy active_ingredients_admin_update on public.active_ingredients
  for update to authenticated using ((select private.app_role()) = 'admin') with check ((select private.app_role()) = 'admin');
create policy active_ingredients_admin_delete on public.active_ingredients
  for delete to authenticated using ((select private.app_role()) = 'admin');
create policy icd10_codes_select on public.icd10_codes
  for select to authenticated using ((select private.app_role()) is not null);
create policy icd10_codes_admin_insert on public.icd10_codes
  for insert to authenticated with check ((select private.app_role()) = 'admin');
create policy icd10_codes_admin_update on public.icd10_codes
  for update to authenticated using ((select private.app_role()) = 'admin') with check ((select private.app_role()) = 'admin');
create policy icd10_codes_admin_delete on public.icd10_codes
  for delete to authenticated using ((select private.app_role()) = 'admin');

create function public.search_icd10_codes(p_query text, p_limit int default 20)
returns table (code text, name_vi text, allow_primary_diagnosis boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with q as (
    select private.normalize_search(p_query) as n
  ), esc as (
    select n, replace(replace(replace(n, '\', '\\'), '%', '\%'), '_', '\_') as e from q where n <> '' and (select private.app_role()) is not null
  )
  select m.code, m.name_vi, m.allow_primary_diagnosis
  from (
    select c.code, c.name_vi, c.allow_primary_diagnosis
    from public.icd10_codes c, esc
    where c.is_active and lower(c.code) like esc.e || '%'
    union
    select c.code, c.name_vi, c.allow_primary_diagnosis
    from public.icd10_codes c, esc
    where c.is_active and private.normalize_search(c.name_vi) like '%' || esc.e || '%'
  ) m, esc
  order by (lower(m.code) like esc.e || '%') desc,
    extensions.similarity(private.normalize_search(m.name_vi), esc.n) desc,
    m.code
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;
revoke execute on function public.search_icd10_codes(text, int) from public, anon, service_role;
grant execute on function public.search_icd10_codes(text, int) to authenticated;

insert into public.active_ingredients (name, atc_code) values
('amoxicillin','J01CA04'),
('ampicillin','J01CA01'),
('benzylpenicillin','J01CE01'),
('phenoxymethylpenicillin','J01CE02'),
('cefalexin','J01DB01'),
('cefuroxime','J01DC02'),
('ceftriaxone','J01DD04'),
('cefixime','J01DD08'),
('sulfamethoxazole','J01EC01'),
('trimethoprim','J01EA01'),
('ciprofloxacin','J01MA02'),
('levofloxacin','J01MA12'),
('erythromycin','J01FA01'),
('azithromycin','J01FA10'),
('clarithromycin','J01FA09'),
('clindamycin','J01FF01'),
('tetracycline','J01AA07'),
('doxycycline','J01AA02'),
('metronidazole','J01XD01'),
('vancomycin','J01XA01'),
('acetylsalicylic acid','N02BA01'),
('paracetamol','N02BE01'),
('ibuprofen','M01AE01'),
('diclofenac','M01AB05'),
('naproxen','M01AE02'),
('meloxicam','M01AC06'),
('celecoxib','M01AH01'),
('codeine','R05DA04'),
('morphine','N02AA01'),
('tramadol','N02AX02'),
('allopurinol','M04AA01'),
('carbamazepine','N03AF01'),
('phenytoin','N03AB02'),
('lidocaine','N01BB02');
