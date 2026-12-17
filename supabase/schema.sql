-- Moñito: esquema de base de datos para Supabase (Postgres 15+)
-- Pégalo completo en Supabase > SQL Editor > New query > Run.
--
-- Seguridad:
--   * Nadie lee ni escribe las tablas directamente: RLS activado y sin políticas.
--   * Todo pasa por funciones. Los visitantes solo ven cuántos regalos hay y cómo están envueltos.
--   * Remitente y carta solo se devuelven a quien tiene la llave del árbol.
--   * La llave se guarda como hash SHA-256: ni con acceso a la tabla se puede recuperar.
--   * Todos los regalos se abren el 25 de diciembre, en la zona horaria del dueño. Ni un día antes.

create table if not exists public.trees (
  id             text primary key,
  name           text not null check (char_length(name) between 1 and 40),
  open_date      date not null,
  style          text not null default 'pine',
  tz             text not null default 'UTC',
  owner_key_hash text not null,
  created_at     timestamptz not null default now()
);

create table if not exists public.gifts (
  id         uuid primary key default gen_random_uuid(),
  tree_id    text not null references public.trees(id) on delete cascade,
  from_name  text not null check (char_length(from_name) between 1 and 30),
  message    text not null check (char_length(message) between 3 and 600),
  color      text not null check (color ~ '^#[0-9a-fA-F]{6}$'),
  ribbon     text not null check (ribbon ~ '^#[0-9a-fA-F]{6}$'),
  pattern    text not null check (pattern in ('solid','stripes','dots','checks','stars','zig')),
  surprise   text not null check (surprise in ('confetti','hearts','snow','fireworks','stars')),
  opened     boolean not null default false,
  created_at timestamptz not null default now()
);

-- v2: forma y acabado de la caja (seguro de correr sobre una base ya creada)
alter table public.gifts add column if not exists shape  text not null default 'cube'  check (shape in ('cube','tall','flat','round'));
alter table public.gifts add column if not exists finish text not null default 'matte' check (finish in ('matte','gloss','metal','holo'));

-- v3: diseño del árbol que elige el dueño (seguro de correr sobre una base ya creada)
alter table public.trees add column if not exists look_shape   text not null default 'classic' check (look_shape in ('classic','slim','plump','layered'));
alter table public.trees add column if not exists look_foliage text not null default '#1d5a44' check (look_foliage ~ '^#[0-9a-fA-F]{6}$');
alter table public.trees add column if not exists look_topper  text not null default 'star'    check (look_topper in ('star','bow','heart','moon'));
alter table public.trees add column if not exists look_lights  text not null default 'warm'    check (look_lights in ('warm','multi','cold','pink'));

-- v4: todos los árboles se abren en Navidad. Los que tenían otra fecha pasan al 25 de diciembre siguiente.
update public.trees set open_date = case
    when open_date <= make_date(extract(year from open_date)::int, 12, 25) then make_date(extract(year from open_date)::int, 12, 25)
    else make_date(extract(year from open_date)::int + 1, 12, 25) end
  where to_char(open_date, 'MM-DD') <> '12-25';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'trees_open_navidad') then
    alter table public.trees add constraint trees_open_navidad check (to_char(open_date, 'MM-DD') = '12-25');
  end if;
end $$;

create index if not exists gifts_tree_idx on public.gifts(tree_id, created_at);
create index if not exists trees_created_idx on public.trees(created_at);

alter table public.trees enable row level security;
alter table public.gifts enable row level security;
revoke all on public.trees, public.gifts from anon, authenticated;

-- ---------- helpers ----------
create or replace function public._hash_key(p_key text) returns text
language sql immutable set search_path = public, pg_catalog as $$
  select encode(sha256(convert_to(coalesce(p_key,''), 'UTF8')), 'hex')
$$;

create or replace function public._is_owner(p_tree text, p_key text) returns boolean
language sql stable security definer set search_path = public, pg_catalog as $$
  select exists(select 1 from trees where id = upper(p_tree) and owner_key_hash = _hash_key(p_key))
$$;

create or replace function public._is_open(t public.trees) returns boolean
language sql stable set search_path = public, pg_catalog as $$
  select (now() at time zone t.tz)::date >= t.open_date
$$;

-- el próximo 25 de diciembre (hoy, si hoy es Navidad) en esa zona horaria
create or replace function public._next_navidad(p_tz text) returns date
language sql stable set search_path = public, pg_catalog as $$
  select case when (now() at time zone p_tz)::date <= make_date(extract(year from (now() at time zone p_tz))::int, 12, 25)
    then make_date(extract(year from (now() at time zone p_tz))::int, 12, 25)
    else make_date(extract(year from (now() at time zone p_tz))::int + 1, 12, 25) end
$$;

-- ---------- crear árbol ----------
-- p_open_date se ignora: se conserva solo para que las versiones viejas de la página sigan funcionando.
create or replace function public.create_tree(p_name text, p_open_date date, p_style text, p_tz text)
returns json language plpgsql volatile security definer set search_path = public, pg_catalog as $$
declare
  v_id text; v_key text; v_tz text; v_style text;
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  p_name := btrim(coalesce(p_name,''));
  if char_length(p_name) < 1 or char_length(p_name) > 40 then raise exception 'nombre_invalido'; end if;
  v_tz := case when exists(select 1 from pg_timezone_names where name = p_tz) then p_tz else 'UTC' end;
  v_style := case when p_style in ('pine','snowy','blush','night') then p_style else 'pine' end;
  -- freno anti-abuso: como mucho 120 árboles por minuto en todo el sitio
  if (select count(*) from trees where created_at > now() - interval '1 minute') >= 120 then
    raise exception 'demasiadas_solicitudes';
  end if;
  loop
    v_id := '';
    for i in 1..6 loop
      v_id := v_id || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists(select 1 from trees where id = v_id);
  end loop;
  v_key := replace(gen_random_uuid()::text, '-', '');
  insert into trees(id, name, open_date, style, tz, owner_key_hash)
    values (v_id, p_name, _next_navidad(v_tz), v_style, v_tz, _hash_key(v_key));
  return json_build_object('id', v_id, 'owner_key', v_key);
end $$;

-- ---------- ver árbol (público: sin cartas) ----------
create or replace function public.get_tree(p_id text)
returns json language sql stable security definer set search_path = public, pg_catalog as $$
  select json_build_object(
    'id', t.id, 'name', t.name, 'open_date', t.open_date, 'style', t.style, 'tz', t.tz,
    'look', json_build_object('shape', t.look_shape, 'foliage', t.look_foliage, 'topper', t.look_topper, 'lights', t.look_lights),
    'is_open', _is_open(t),
    'gifts', coalesce((
      select json_agg(json_build_object('id', g.id, 'shape', g.shape, 'finish', g.finish, 'color', g.color, 'ribbon', g.ribbon,
             'pattern', g.pattern, 'opened', g.opened, 'created_at', g.created_at) order by g.created_at)
      from gifts g where g.tree_id = t.id), '[]'::json))
  from trees t where t.id = upper(btrim(p_id))
$$;

-- ---------- dejar regalo ----------
drop function if exists public.add_gift(text,text,text,text,text,text,text);
create or replace function public.add_gift(p_tree text, p_from text, p_message text,
  p_shape text, p_finish text, p_color text, p_ribbon text, p_pattern text, p_surprise text)
returns uuid language plpgsql volatile security definer set search_path = public, pg_catalog as $$
declare v_id uuid; v_tree text := upper(btrim(p_tree));
begin
  if not exists(select 1 from trees where id = v_tree) then raise exception 'arbol_no_existe'; end if;
  if (select count(*) from gifts where tree_id = v_tree) >= 500 then raise exception 'arbol_lleno'; end if;
  if (select count(*) from gifts where tree_id = v_tree and created_at > now() - interval '1 minute') >= 15 then
    raise exception 'demasiadas_solicitudes';
  end if;
  insert into gifts(tree_id, from_name, message, shape, finish, color, ribbon, pattern, surprise)
    values (v_tree, btrim(p_from), btrim(p_message), coalesce(p_shape,'cube'), coalesce(p_finish,'matte'), p_color, p_ribbon, p_pattern, p_surprise)
    returning id into v_id;
  return v_id;
end $$;

-- ---------- solo dueño ----------
create or replace function public.check_owner(p_tree text, p_key text)
returns boolean language sql stable security definer set search_path = public, pg_catalog as $$
  select _is_owner(p_tree, p_key)
$$;

-- p_early se ignora: ya no se puede abrir antes de Navidad.
create or replace function public.owner_gifts(p_tree text, p_key text, p_early boolean default false)
returns json language plpgsql stable security definer set search_path = public, pg_catalog as $$
declare t trees;
begin
  if not _is_owner(p_tree, p_key) then raise exception 'llave_invalida'; end if;
  select * into t from trees where id = upper(p_tree);
  if not _is_open(t) then raise exception 'aun_cerrado'; end if;
  return coalesce((select json_agg(json_build_object('id', g.id, 'from', g.from_name, 'message', g.message,
      'shape', g.shape, 'finish', g.finish, 'color', g.color, 'ribbon', g.ribbon, 'pattern', g.pattern, 'surprise', g.surprise,
      'opened', g.opened, 'created_at', g.created_at) order by g.created_at)
    from gifts g where g.tree_id = t.id), '[]'::json);
end $$;

create or replace function public.mark_opened(p_tree text, p_key text, p_gift uuid)
returns void language plpgsql volatile security definer set search_path = public, pg_catalog as $$
begin
  if not _is_owner(p_tree, p_key) then raise exception 'llave_invalida'; end if;
  if not exists(select 1 from trees t where t.id = upper(p_tree) and _is_open(t)) then raise exception 'aun_cerrado'; end if;
  update gifts set opened = true where id = p_gift and tree_id = upper(p_tree);
end $$;

create or replace function public.delete_gift(p_tree text, p_key text, p_gift uuid)
returns void language plpgsql volatile security definer set search_path = public, pg_catalog as $$
begin
  if not _is_owner(p_tree, p_key) then raise exception 'llave_invalida'; end if;
  delete from gifts where id = p_gift and tree_id = upper(p_tree);
end $$;

-- ---------- personalizar árbol (solo el dueño) ----------
create or replace function public.set_tree_look(p_tree text, p_key text, p_style text, p_shape text, p_foliage text, p_topper text, p_lights text)
returns void language plpgsql volatile security definer set search_path = public, pg_catalog as $$
begin
  if not _is_owner(p_tree, p_key) then raise exception 'llave_invalida'; end if;
  if p_style not in ('pine','snowy','blush','night') then raise exception 'estilo_invalido'; end if;
  update trees set style = p_style, look_shape = p_shape, look_foliage = lower(p_foliage), look_topper = p_topper, look_lights = p_lights
   where id = upper(btrim(p_tree));
end $$;

-- ---------- permisos ----------
revoke all on function public._hash_key(text), public._is_owner(text,text), public._is_open(public.trees), public._next_navidad(text) from public, anon, authenticated;
revoke all on function public.set_tree_look(text,text,text,text,text,text,text) from public;
grant execute on function public.set_tree_look(text,text,text,text,text,text,text) to anon, authenticated;
revoke all on function public.create_tree(text,date,text,text), public.get_tree(text),
  public.add_gift(text,text,text,text,text,text,text,text,text), public.check_owner(text,text),
  public.owner_gifts(text,text,boolean), public.mark_opened(text,text,uuid),
  public.delete_gift(text,text,uuid) from public;
grant execute on function public.create_tree(text,date,text,text), public.get_tree(text),
  public.add_gift(text,text,text,text,text,text,text,text,text), public.check_owner(text,text),
  public.owner_gifts(text,text,boolean), public.mark_opened(text,text,uuid),
  public.delete_gift(text,text,uuid) to anon, authenticated;

-- =====================================================================
-- v5: foto, audio o video de paga (seguro de correr sobre una base ya creada)
--   * El archivo vive en un bucket privado ("media"); nadie lo lee directo.
--   * Un regalo con archivo queda oculto ("pending") hasta que el pago se confirma.
--   * Solo la función del servidor (service_role) crea pedidos y da enlaces temporales.
--   * El dueño solo puede verlo desde el 25 de diciembre; el 1 de febrero se borra.
-- =====================================================================
alter table public.gifts add column if not exists media_kind   text check (media_kind in ('photo','audio','video'));
alter table public.gifts add column if not exists media_status text check (media_status in ('pending','ready','purged'));
alter table public.gifts add column if not exists media_path   text;
alter table public.gifts add column if not exists media_mime   text;

-- con foto, audio o video la carta puede quedar vacía
do $$ begin
  if exists (select 1 from pg_constraint where conname = 'gifts_message_check') then
    alter table public.gifts drop constraint gifts_message_check;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'gifts_message_len') then
    alter table public.gifts add constraint gifts_message_len
      check (char_length(message) <= 600 and (char_length(message) >= 3 or media_kind is not null));
  end if;
end $$;

create table if not exists public.orders (
  id                  uuid primary key default gen_random_uuid(),
  tree_id             text not null references public.trees(id) on delete cascade,
  gift_id             uuid not null references public.gifts(id) on delete cascade,
  kind                text not null check (kind in ('photo','audio','video')),
  amount              numeric(8,2) not null,
  currency            text not null default 'MXN',
  provider            text not null check (provider in ('mercadopago','stripe')),
  status              text not null default 'pending' check (status in ('pending','paid')),
  provider_payment_id text,
  created_at          timestamptz not null default now(),
  paid_at             timestamptz
);
create index if not exists orders_status_idx on public.orders(status, created_at);
create index if not exists orders_gift_idx on public.orders(gift_id);
alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;
-- la función de servidor (service_role) lee el estado del pedido directamente
grant select on public.orders to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 4194304, array['image/jpeg','image/webp','image/png','audio/*','video/*'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- los regalos con pago pendiente no se ven bajo el árbol
create or replace function public.get_tree(p_id text)
returns json language sql stable security definer set search_path = public, pg_catalog as $$
  select json_build_object(
    'id', t.id, 'name', t.name, 'open_date', t.open_date, 'style', t.style, 'tz', t.tz,
    'look', json_build_object('shape', t.look_shape, 'foliage', t.look_foliage, 'topper', t.look_topper, 'lights', t.look_lights),
    'is_open', _is_open(t),
    'gifts', coalesce((
      select json_agg(json_build_object('id', g.id, 'shape', g.shape, 'finish', g.finish, 'color', g.color, 'ribbon', g.ribbon,
             'pattern', g.pattern, 'opened', g.opened, 'created_at', g.created_at) order by g.created_at)
      from gifts g where g.tree_id = t.id and coalesce(g.media_status, 'ready') <> 'pending'), '[]'::json))
  from trees t where t.id = upper(btrim(p_id))
$$;

create or replace function public.owner_gifts(p_tree text, p_key text, p_early boolean default false)
returns json language plpgsql stable security definer set search_path = public, pg_catalog as $$
declare t trees;
begin
  if not _is_owner(p_tree, p_key) then raise exception 'llave_invalida'; end if;
  select * into t from trees where id = upper(p_tree);
  if not _is_open(t) then raise exception 'aun_cerrado'; end if;
  return coalesce((select json_agg(json_build_object('id', g.id, 'from', g.from_name, 'message', g.message,
      'shape', g.shape, 'finish', g.finish, 'color', g.color, 'ribbon', g.ribbon, 'pattern', g.pattern, 'surprise', g.surprise,
      'media', case when g.media_status = 'ready' then g.media_kind end, 'media_gone', g.media_status = 'purged',
      'opened', g.opened, 'created_at', g.created_at) order by g.created_at)
    from gifts g where g.tree_id = t.id and coalesce(g.media_status, 'ready') <> 'pending'), '[]'::json);
end $$;

-- crea el regalo oculto y su pedido (solo el servidor)
create or replace function public._media_order(p_tree text, p_from text, p_message text, p_shape text, p_finish text,
  p_color text, p_ribbon text, p_pattern text, p_surprise text, p_kind text, p_mime text, p_amount numeric, p_provider text)
returns json language plpgsql volatile security definer set search_path = public, pg_catalog as $$
declare v_tree text := upper(btrim(p_tree)); v_gift uuid; v_order uuid; v_path text;
begin
  if not exists(select 1 from trees where id = v_tree) then raise exception 'arbol_no_existe'; end if;
  if (select count(*) from gifts where tree_id = v_tree) >= 500 then raise exception 'arbol_lleno'; end if;
  if (select count(*) from gifts where tree_id = v_tree and created_at > now() - interval '1 minute') >= 15
     or (select count(*) from orders where created_at > now() - interval '1 minute') >= 60 then
    raise exception 'demasiadas_solicitudes';
  end if;
  if p_kind not in ('photo','audio','video') then raise exception 'tipo_invalido'; end if;
  insert into gifts(tree_id, from_name, message, shape, finish, color, ribbon, pattern, surprise, media_kind, media_status, media_mime)
    values (v_tree, btrim(p_from), btrim(coalesce(p_message,'')), coalesce(p_shape,'cube'), coalesce(p_finish,'matte'),
            p_color, p_ribbon, p_pattern, p_surprise, p_kind, 'pending', p_mime)
    returning id into v_gift;
  v_path := v_tree || '/' || v_gift::text;
  update gifts set media_path = v_path where id = v_gift;
  insert into orders(tree_id, gift_id, kind, amount, provider) values (v_tree, v_gift, p_kind, p_amount, p_provider)
    returning id into v_order;
  return json_build_object('order_id', v_order, 'gift_id', v_gift, 'path', v_path);
end $$;

-- marca el pedido pagado; el regalo aparece solo si el archivo ya está guardado
create or replace function public._media_paid(p_order uuid, p_payment text, p_amount numeric, p_has_file boolean)
returns json language plpgsql volatile security definer set search_path = public, pg_catalog as $$
begin
  update orders set status = 'paid', paid_at = now(), provider_payment_id = p_payment
    where id = p_order and status = 'pending' and p_amount >= amount;
  if p_has_file then
    update gifts g set media_status = 'ready', created_at = now()
      from orders o where o.id = p_order and o.status = 'paid' and g.id = o.gift_id and g.media_status = 'pending';
  end if;
  return (select json_build_object('status', o.status, 'tree', o.tree_id, 'gift', o.gift_id, 'kind', o.kind)
          from orders o where o.id = p_order);
end $$;

-- ruta del archivo para el dueño, solo desde Navidad
create or replace function public._media_access(p_tree text, p_key text, p_gift uuid)
returns json language plpgsql stable security definer set search_path = public, pg_catalog as $$
declare t trees;
begin
  if not _is_owner(p_tree, p_key) then raise exception 'llave_invalida'; end if;
  select * into t from trees where id = upper(p_tree);
  if not _is_open(t) then raise exception 'aun_cerrado'; end if;
  return (select json_build_object('path', media_path, 'mime', media_mime, 'kind', media_kind)
          from gifts where id = p_gift and tree_id = t.id and media_status = 'ready');
end $$;

-- pedidos sin pagar después de 6 horas: se borran (devuelve los archivos a quitar)
create or replace function public._media_expire() returns text[]
language plpgsql volatile security definer set search_path = public, pg_catalog as $$
declare v text[];
begin
  with dead as (
    delete from gifts g using orders o
     where o.gift_id = g.id and o.status = 'pending' and g.media_status = 'pending' and o.created_at < now() - interval '6 hours'
    returning g.media_path)
  select coalesce(array_agg(media_path), '{}') into v from dead;
  return v;
end $$;

-- el 1 de febrero después de Navidad se borran fotos, audios y videos (la carta se queda)
create or replace function public._media_purge() returns text[]
language plpgsql volatile security definer set search_path = public, pg_catalog as $$
declare v text[];
begin
  with old as (
    select g.id, g.media_path from gifts g join trees t on t.id = g.tree_id
     where g.media_status = 'ready' and g.media_path is not null and now() >= (t.open_date + 38)::timestamptz
     limit 500),
  upd as (update gifts g set media_status = 'purged', media_path = null from old where g.id = old.id returning old.media_path)
  select coalesce(array_agg(media_path), '{}') into v from upd;
  return v;
end $$;

revoke all on function public._media_order(text,text,text,text,text,text,text,text,text,text,text,numeric,text),
  public._media_paid(uuid,text,numeric,boolean), public._media_access(text,text,uuid),
  public._media_expire(), public._media_purge() from public, anon, authenticated;
grant execute on function public._media_order(text,text,text,text,text,text,text,text,text,text,text,numeric,text),
  public._media_paid(uuid,text,numeric,boolean), public._media_access(text,text,uuid),
  public._media_expire(), public._media_purge() to service_role;
grant execute on function public._is_owner(text,text), public._hash_key(text), public._is_open(public.trees) to service_role;

-- ============================================================
-- v6: Stripe como segunda forma de pago
-- ============================================================
alter table public.orders add column if not exists provider_ref text;  -- id de la sesión de Stripe (cs_...)

create or replace function public._media_ref(p_order uuid, p_ref text)
returns void language sql volatile security definer set search_path = public, pg_catalog as $$
  update orders set provider_ref = p_ref where id = p_order and status = 'pending';
$$;
revoke all on function public._media_ref(uuid,text) from public, anon, authenticated;
grant execute on function public._media_ref(uuid,text) to service_role;

-- ============================================================
-- v7: limpieza automática cada hora (Supabase Cron + pg_net)
-- ============================================================
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('monito-limpieza', '17 * * * *', $cron$
  select net.http_post(
    url := 'https://iaccjufpxiyynkkiylvm.supabase.co/functions/v1/media',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{"action":"cleanup"}'::jsonb)
$cron$);

-- ============================================================
-- v8: revisión de contenido (filtro de palabras, revisión con IA y reportes)
-- ============================================================
alter table public.gifts add column if not exists mod_status    text check (mod_status in ('ok','flagged'));
alter table public.gifts add column if not exists mod_reason    text;
alter table public.gifts add column if not exists reported_at   timestamptz;
alter table public.gifts add column if not exists report_reason text;
create index if not exists gifts_mod_idx on public.gifts(mod_status, created_at) where mod_status is null;

-- Filtro de palabras. La misma lista vive en js/filtro.js: si cambias una, cambia la otra.
-- Normaliza acentos, números usados como letras (p3nd3j0), letras repetidas (puuuta) y letras separadas (p u t a).
create or replace function public._bad_text(p text) returns boolean
language plpgsql immutable set search_path = pg_catalog as $$
declare t text;
begin
  t := translate(lower(coalesce(p, '')), 'áàäâéèëêíìïîóòöôúùüûñ4@3€1!|05$7', 'aaaaeeeeiiiioooouuuunaaeeiiioosst');
  t := ' ' || regexp_replace(t, '[^a-z]+', ' ', 'g') || ' ';
  t := regexp_replace(t, '([a-z])\1+', '\1', 'g');
  t := regexp_replace(t, '\m([a-z]) (?=[a-z]\M)', '\1', 'g');
  return t ~ ('\m(putas?|putos?|putitas?|putitos?|vergas?|vergota|penes?|vaginas?|culos?|culer[oa]s?|ojete|panochas?|tetas|tetotas'
    || '|coger|cogert[ea]|cogerm[ea]|cogem[oa]s|cogiendo|cojer|cojert[ea]|sexo|sexual|porno|porn|nudes|desnud[oa]s?|encuerad[oa]s?|mamadas?|chupamela|chupala'
    || '|jotos?|maricon|maricones|maricas?|pendej[oa]s?|pendejadas?|idiotas?|estupid[oa]s?|imbeciles?|imbecil|mierdas?'
    || '|chinga|chingas|chingada|chingado|chingadera|chingues|chingate|chingen|chingatumadre|malparid[oa]s?|retrasad[oa]s?|mongol[oa]s?'
    || '|violar|violacion|violador|violad[oa]|suicidate|suicidio|matate|muerete|matarte|pedofil[oa]s?|nazis?)\M');
end $$;

-- se aplica a todo lo que entra, venga de la página o del servidor
create or replace function public._check_text() returns trigger
language plpgsql set search_path = public, pg_catalog as $$
begin
  if TG_TABLE_NAME = 'trees' then
    if _bad_text(new.name) then raise exception 'texto_no_permitido'; end if;
  elsif _bad_text(new.from_name || ' ' || new.message) then
    raise exception 'texto_no_permitido';
  end if;
  return new;
end $$;
drop trigger if exists gifts_check_text on public.gifts;
create trigger gifts_check_text before insert or update of from_name, message on public.gifts
  for each row execute function public._check_text();
drop trigger if exists trees_check_text on public.trees;
create trigger trees_check_text before insert or update of name on public.trees
  for each row execute function public._check_text();

-- los regalos marcados por la revisión o reportados por su dueño ya no aparecen
create or replace function public.get_tree(p_id text)
returns json language sql stable security definer set search_path = public, pg_catalog as $$
  select json_build_object(
    'id', t.id, 'name', t.name, 'open_date', t.open_date, 'style', t.style, 'tz', t.tz,
    'look', json_build_object('shape', t.look_shape, 'foliage', t.look_foliage, 'topper', t.look_topper, 'lights', t.look_lights),
    'is_open', _is_open(t),
    'gifts', coalesce((
      select json_agg(json_build_object('id', g.id, 'shape', g.shape, 'finish', g.finish, 'color', g.color, 'ribbon', g.ribbon,
             'pattern', g.pattern, 'opened', g.opened, 'created_at', g.created_at) order by g.created_at)
      from gifts g where g.tree_id = t.id and coalesce(g.media_status, 'ready') <> 'pending'
        and g.mod_status is distinct from 'flagged' and g.reported_at is null), '[]'::json))
  from trees t where t.id = upper(btrim(p_id))
$$;

create or replace function public.owner_gifts(p_tree text, p_key text, p_early boolean default false)
returns json language plpgsql stable security definer set search_path = public, pg_catalog as $$
declare t trees;
begin
  if not _is_owner(p_tree, p_key) then raise exception 'llave_invalida'; end if;
  select * into t from trees where id = upper(p_tree);
  if not _is_open(t) then raise exception 'aun_cerrado'; end if;
  return coalesce((select json_agg(json_build_object('id', g.id, 'from', g.from_name, 'message', g.message,
      'shape', g.shape, 'finish', g.finish, 'color', g.color, 'ribbon', g.ribbon, 'pattern', g.pattern, 'surprise', g.surprise,
      'media', case when g.media_status = 'ready' then g.media_kind end, 'media_gone', g.media_status = 'purged',
      'opened', g.opened, 'created_at', g.created_at) order by g.created_at)
    from gifts g where g.tree_id = t.id and coalesce(g.media_status, 'ready') <> 'pending'
      and g.mod_status is distinct from 'flagged' and g.reported_at is null), '[]'::json);
end $$;

-- el dueño reporta un regalo: deja de verse y queda para revisión
create or replace function public.report_gift(p_tree text, p_key text, p_gift uuid, p_reason text)
returns void language plpgsql volatile security definer set search_path = public, pg_catalog as $$
begin
  if not _is_owner(p_tree, p_key) then raise exception 'llave_invalida'; end if;
  update gifts set reported_at = now(), report_reason = left(btrim(coalesce(p_reason, '')), 200)
    where id = p_gift and tree_id = upper(p_tree) and reported_at is null;
end $$;
grant execute on function public.report_gift(text,text,uuid,text) to anon, authenticated;

-- solo el servidor: regalos por revisar, guardar el resultado y cancelar un pedido rechazado
create or replace function public._mod_queue(p_limit int)
returns table(id uuid, tree_id text, from_name text, message text, media_kind text, media_status text, media_path text, media_mime text)
language sql stable security definer set search_path = public, pg_catalog as $$
  select g.id, g.tree_id, g.from_name, g.message, g.media_kind, g.media_status, g.media_path, g.media_mime
    from gifts g where g.mod_status is null and coalesce(g.media_status, 'ready') = 'ready'
    order by g.created_at limit greatest(1, least(p_limit, 100))
$$;
create or replace function public._mod_set(p_gift uuid, p_status text, p_reason text)
returns void language sql volatile security definer set search_path = public, pg_catalog as $$
  update gifts set mod_status = p_status, mod_reason = left(p_reason, 300) where id = p_gift;
$$;
create or replace function public._media_cancel(p_order uuid)
returns text language plpgsql volatile security definer set search_path = public, pg_catalog as $$
declare v_path text;
begin
  delete from gifts g using orders o where o.id = p_order and o.status = 'pending' and g.id = o.gift_id
    returning g.media_path into v_path;
  return v_path;
end $$;
create or replace function public._media_gift(p_order uuid)
returns json language sql stable security definer set search_path = public, pg_catalog as $$
  select json_build_object('gift', g.id, 'from', g.from_name, 'message', g.message, 'kind', g.media_kind,
         'path', g.media_path, 'mime', g.media_mime, 'status', o.status)
    from orders o join gifts g on g.id = o.gift_id where o.id = p_order
$$;
revoke all on function public._mod_queue(int), public._mod_set(uuid,text,text), public._media_cancel(uuid), public._media_gift(uuid)
  from public, anon, authenticated;
grant execute on function public._mod_queue(int), public._mod_set(uuid,text,text), public._media_cancel(uuid), public._media_gift(uuid)
  to service_role;

-- para revisar a mano: regalos marcados por la IA o reportados (Table Editor > revision)
create or replace view public.revision with (security_invoker = true) as
  select g.id, g.tree_id, g.created_at, g.from_name, g.message, g.media_kind, g.mod_status, g.mod_reason, g.reported_at, g.report_reason,
         o.status as pago, o.provider, o.amount, o.provider_payment_id
    from gifts g left join orders o on o.gift_id = g.id
   where g.mod_status = 'flagged' or g.reported_at is not null
   order by coalesce(g.reported_at, g.created_at) desc;
revoke all on public.revision from anon, authenticated;

-- la limpieza (y la revisión con IA) corre cada 10 minutos
select cron.unschedule('monito-limpieza') where exists (select 1 from cron.job where jobname = 'monito-limpieza');
select cron.schedule('monito-limpieza', '*/10 * * * *', $cron$
  select net.http_post(
    url := 'https://iaccjufpxiyynkkiylvm.supabase.co/functions/v1/media',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{"action":"cleanup"}'::jsonb)
$cron$);

-- ---------- cambiar la llave secreta ----------
-- Si el dueño publicó su enlace secreto por error, genera una llave nueva: la anterior deja de servir en todos lados.
create or replace function public.rotate_owner_key(p_tree text, p_key text)
returns text language plpgsql volatile security definer set search_path = public, pg_catalog as $$
declare v_key text;
begin
  if not _is_owner(p_tree, p_key) then raise exception 'llave_invalida'; end if;
  v_key := replace(gen_random_uuid()::text, '-', '');
  update trees set owner_key_hash = _hash_key(v_key) where id = upper(p_tree);
  return v_key;
end $$;
revoke all on function public.rotate_owner_key(text,text) from public;
grant execute on function public.rotate_owner_key(text,text) to anon, authenticated;
