create type public.warning_severity as enum ('LOW','MODERATE','HIGH');

create table public.drugs (
  id uuid primary key default gen_random_uuid(),
  brand_name text not null check (btrim(brand_name) <> ''),
  dosage_form text not null,
  strength text not null,
  unit text not null,
  route text not null,
  default_usage_instruction text,
  registration_number text,
  is_active boolean not null default true,
  unique (brand_name, dosage_form, strength)
);

create table public.drug_ingredients (
  drug_id uuid not null references public.drugs(id) on delete cascade,
  ingredient_id uuid not null references public.active_ingredients(id),
  strength_amount text not null,
  primary key (drug_id, ingredient_id)
);
create index drug_ingredients_ingredient_idx on public.drug_ingredients (ingredient_id);

create table public.drug_interactions (
  id uuid primary key default gen_random_uuid(),
  ingredient_a_id uuid not null references public.active_ingredients(id),
  ingredient_b_id uuid not null references public.active_ingredients(id),
  severity public.warning_severity not null,
  mechanism text,
  clinical_management text,
  source text not null check (btrim(source) <> ''),
  check (ingredient_a_id < ingredient_b_id),
  unique (ingredient_a_id, ingredient_b_id)
);
create index drug_interactions_b_idx on public.drug_interactions (ingredient_b_id);

create table public.drug_condition_rules (
  id uuid primary key default gen_random_uuid(),
  ingredient_id uuid references public.active_ingredients(id),
  atc_prefix text check (atc_prefix ~ '^[A-Z]([0-9]{2}([A-Z]([A-Z]([0-9]{2})?)?)?)?$'),
  icd10_prefix text not null check (icd10_prefix ~ '^[A-Z][0-9]([0-9](\.[0-9A-Z]{1,2})?)?$'),
  severity public.warning_severity not null,
  note text not null check (btrim(note) <> ''),
  source text not null check (btrim(source) <> ''),
  check (num_nonnulls(ingredient_id, atc_prefix) = 1),
  unique nulls not distinct (ingredient_id, atc_prefix, icd10_prefix)
);

alter table public.drugs enable row level security;
alter table public.drug_ingredients enable row level security;
alter table public.drug_interactions enable row level security;
alter table public.drug_condition_rules enable row level security;

revoke all on public.drugs, public.drug_ingredients, public.drug_interactions, public.drug_condition_rules from anon, authenticated, service_role;
grant select, insert, update, delete on public.drugs, public.drug_ingredients, public.drug_interactions, public.drug_condition_rules to authenticated;

create policy drugs_select on public.drugs
  for select to authenticated using ((select private.app_role()) is not null);
create policy drugs_admin_insert on public.drugs
  for insert to authenticated with check ((select private.app_role()) = 'admin');
create policy drugs_admin_update on public.drugs
  for update to authenticated using ((select private.app_role()) = 'admin') with check ((select private.app_role()) = 'admin');
create policy drugs_admin_delete on public.drugs
  for delete to authenticated using ((select private.app_role()) = 'admin');
create policy drug_ingredients_select on public.drug_ingredients
  for select to authenticated using ((select private.app_role()) is not null);
create policy drug_ingredients_admin_insert on public.drug_ingredients
  for insert to authenticated with check ((select private.app_role()) = 'admin');
create policy drug_ingredients_admin_update on public.drug_ingredients
  for update to authenticated using ((select private.app_role()) = 'admin') with check ((select private.app_role()) = 'admin');
create policy drug_ingredients_admin_delete on public.drug_ingredients
  for delete to authenticated using ((select private.app_role()) = 'admin');
create policy drug_interactions_select on public.drug_interactions
  for select to authenticated using ((select private.app_role()) is not null);
create policy drug_interactions_admin_insert on public.drug_interactions
  for insert to authenticated with check ((select private.app_role()) = 'admin');
create policy drug_interactions_admin_update on public.drug_interactions
  for update to authenticated using ((select private.app_role()) = 'admin') with check ((select private.app_role()) = 'admin');
create policy drug_interactions_admin_delete on public.drug_interactions
  for delete to authenticated using ((select private.app_role()) = 'admin');
create policy drug_condition_rules_select on public.drug_condition_rules
  for select to authenticated using ((select private.app_role()) is not null);
create policy drug_condition_rules_admin_insert on public.drug_condition_rules
  for insert to authenticated with check ((select private.app_role()) = 'admin');
create policy drug_condition_rules_admin_update on public.drug_condition_rules
  for update to authenticated using ((select private.app_role()) = 'admin') with check ((select private.app_role()) = 'admin');
create policy drug_condition_rules_admin_delete on public.drug_condition_rules
  for delete to authenticated using ((select private.app_role()) = 'admin');

create function public.search_drugs(p_query text, p_limit int default 20)
returns table (id uuid, brand_name text, dosage_form text, strength text, unit text, route text, default_usage_instruction text, ingredients text[])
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
  select d.id, d.brand_name, d.dosage_form, d.strength, d.unit, d.route, d.default_usage_instruction, g.names
  from esc
  join public.drugs d on d.is_active
  cross join lateral (
    select coalesce(array_agg(a.name order by a.name), '{}') as names,
      coalesce(bool_or(private.normalize_search(a.name) like '%' || esc.e || '%'), false) as hit
    from public.drug_ingredients i
    join public.active_ingredients a on a.id = i.ingredient_id
    where i.drug_id = d.id
  ) g
  where g.hit or private.normalize_search(d.brand_name || ' ' || d.strength) like '%' || esc.e || '%'
  order by (private.normalize_search(d.brand_name) like esc.e || '%') desc,
    extensions.similarity(private.normalize_search(d.brand_name), esc.n) desc,
    d.brand_name, d.strength, d.id
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;
revoke execute on function public.search_drugs(text, int) from public, anon, service_role;
grant execute on function public.search_drugs(text, int) to authenticated;
