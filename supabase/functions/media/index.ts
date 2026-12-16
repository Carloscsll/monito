// Moñito · función "media" (Supabase Edge Function)
// Crea pedidos de foto/audio/video, confirma pagos (Mercado Pago o Stripe) y da enlaces temporales al dueño.
// Secretos (Edge Functions > Secrets): MP_ACCESS_TOKEN y/o STRIPE_SECRET_KEY.  OPENAI_API_KEY para revisar contenido con IA.  Opcional: SITE_URLS (separadas por coma).
// Al desplegar: desactiva "Verify JWT" (la página usa la clave publishable y los avisos de pago no mandan JWT).
// Los avisos (webhooks) nunca se creen tal cual: siempre se vuelve a preguntar el pago a Mercado Pago o a Stripe.
import { createClient } from 'npm:@supabase/supabase-js@2';

const SB_URL = Deno.env.get('SUPABASE_URL')!;
let SERVICE = '';
try { SERVICE = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || '' } catch { /* */ }
if (!SERVICE) SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const MP = Deno.env.get('MP_ACCESS_TOKEN') || '';
const STRIPE = Deno.env.get('STRIPE_SECRET_KEY') || '';
const OPENAI = Deno.env.get('OPENAI_API_KEY') || '';
const SITES = (Deno.env.get('SITE_URLS') || 'https://monito-dph.pages.dev').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean);
const db = createClient(SB_URL, SERVICE, { auth: { persistSession: false } });
const BUCKET = 'media';
const MAX = 4 * 1024 * 1024;
const PRICE: Record<string, number> = { photo: 10, audio: 15, video: 25 };
const TITLE: Record<string, string> = { photo: 'Foto en tu regalo de Moñito', audio: 'Audio en tu regalo de Moñito', video: 'Video en tu regalo de Moñito' };
const MIME: Record<string, RegExp> = { photo: /^image\/(jpeg|webp|png)$/, audio: /^audio\/(mp4|webm|ogg|mpeg|aac|x-m4a)$/, video: /^video\/(mp4|webm|quicktime)$/ };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KNOWN = ['texto_no_permitido', 'arbol_no_existe', 'arbol_lleno', 'demasiadas_solicitudes', 'llave_invalida', 'aun_cerrado', 'tipo_invalido'];

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const fail = (e: unknown, status = 400) => {
  const m = String((e as Error)?.message || e);
  const k = KNOWN.find(k => m.includes(k));
  if (!k) console.error(m);
  return json({ error: k || 'error_servidor' }, k ? status : 500);
};

const bg = (p: Promise<unknown>) => { const w = (globalThis as any).EdgeRuntime?.waitUntil; w ? w.call((globalThis as any).EdgeRuntime, p) : p.catch(console.error) };

// ---------- revisión de contenido con IA (OpenAI, modelo de moderación gratuito) ----------
// Devuelve null si no se pudo revisar (sin clave o error): en ese caso se vuelve a intentar después.
const STRICT = ['sexual', 'sexual/minors', 'hate', 'hate/threatening', 'harassment/threatening', 'self-harm', 'self-harm/intent',
  'self-harm/instructions', 'violence/graphic', 'illicit/violent'];
async function moderate(input: unknown[]): Promise<string | null> {
  if (!OPENAI || !input.length) return OPENAI ? '' : null;
  const r = await fetch('https://api.openai.com/v1/moderations', {
    method: 'POST', headers: { Authorization: `Bearer ${OPENAI}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'omni-moderation-latest', input }),
  });
  if (!r.ok) { console.error('moderation', r.status, (await r.text()).slice(0, 300)); return null }
  const res = (await r.json()).results?.[0]; if (!res) return null;
  const c = res.categories || {}, sc = res.category_scores || {};
  const hit = STRICT.filter(k => c[k]);
  if ((sc['harassment'] || 0) > .7) hit.push('harassment');
  if ((sc['violence'] || 0) > .85) hit.push('violence');
  return hit.join(',');  // '' = todo bien
}
const modText = (from: string, message: string) => moderate([{ type: 'text', text: `${from}\n${message}`.trim() }]);
const modImage = (url: string) => moderate([{ type: 'image_url', image_url: { url } }]);
async function transcribe(path: string, mime: string): Promise<string | null> {
  if (!OPENAI) return null;
  const { data, error } = await db.storage.from(BUCKET).download(path); if (error || !data) return null;
  const ext = ({ 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'm4a', 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'video/mp4': 'mp4', 'video/webm': 'webm' } as Record<string, string>)[mime];
  if (!ext) return null;
  const f = new FormData(); f.append('model', 'gpt-4o-mini-transcribe'); f.append('language', 'es'); f.append('file', new File([data], 'regalo.' + ext, { type: mime }));
  const r = await fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${OPENAI}` }, body: f });
  if (!r.ok) { console.error('transcribe', r.status, (await r.text()).slice(0, 200)); return null }
  return String((await r.json()).text || '');
}
// Revisa un regalo completo. frames: imágenes del video que manda la página (data:image/jpeg).
async function reviewGift(g: { from: string; message: string; kind?: string; path?: string; mime?: string }, frames: string[] = []): Promise<string | null> {
  const parts: (string | null)[] = [await modText(g.from, g.message)];
  if (g.kind === 'photo' && g.path) {
    const { data } = await db.storage.from(BUCKET).createSignedUrl(g.path, 300);
    parts.push(data?.signedUrl ? await modImage(data.signedUrl) : null);
  }
  if ((g.kind === 'audio' || g.kind === 'video') && g.path && g.mime) {
    const said = await transcribe(g.path, g.mime);
    if (said !== null && said.trim()) parts.push(await modText('', said));
  }
  for (const fr of frames.slice(0, 3)) parts.push(await modImage(fr));
  const bad = parts.filter(x => x).join(',');
  if (bad) return bad;
  return parts.includes(null) ? null : '';
}
// cada 10 minutos: revisa lo que no se pudo revisar al enviarse (cartas, y regalos cuyo aviso llegó sin revisión)
async function sweep() {
  if (!OPENAI) return;
  const { data } = await db.rpc('_mod_queue', { p_limit: 40 });
  for (const g of (data || []) as any[]) {
    const bad = await reviewGift({ from: g.from_name, message: g.message, kind: g.media_kind, path: g.media_path, mime: g.media_mime });
    if (bad === null) continue;
    await db.rpc('_mod_set', { p_gift: g.id, p_status: bad ? 'flagged' : 'ok', p_reason: bad || null });
    if (bad) console.warn('regalo marcado', g.id, bad);
  }
}

async function cleanup() {
  for (const fn of ['_media_expire', '_media_purge']) {
    const { data } = await db.rpc(fn);
    const paths = (data || []).filter(Boolean) as string[];
    if (paths.length) await db.storage.from(BUCKET).remove(paths);
  }
}

async function mpPayment(id: string) {
  const r = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${MP}` } });
  return r.ok ? await r.json() : null;
}

// Marca pagado un pedido ya verificado con el proveedor y libera el regalo si el archivo está guardado.
async function settle(order: string, payment: string, amount: number) {
  const { data: o, error: oErr } = await db.from('orders').select('status, gift_id, tree_id').eq('id', order).maybeSingle();
  if (oErr) { console.error('orders', oErr.message); return }
  if (!o || o.status !== 'pending') return;
  const { error: missing } = await db.storage.from(BUCKET).createSignedUrl(`${o.tree_id}/${o.gift_id}`, 60);
  const { error } = await db.rpc('_media_paid', { p_order: order, p_payment: payment, p_amount: amount, p_has_file: !missing });
  if (error) console.error(error.message);
}

// Pago de Mercado Pago tal como lo devuelve su API (nunca lo que diga el navegador).
async function applyPayment(p: any) {
  const order = String(p?.external_reference || '');
  if (!UUID.test(order) || p.status !== 'approved' || p.currency_id !== 'MXN') return;
  await settle(order, String(p.id), Number(p.transaction_amount));
}

// Sesión de Stripe Checkout tal como la devuelve su API.
async function stripeSession(id: string) {
  if (!STRIPE || !/^cs_[A-Za-z0-9_]+$/.test(id)) return null;
  const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${id}`, { headers: { Authorization: `Bearer ${STRIPE}` } });
  return r.ok ? await r.json() : null;
}
async function applyStripe(cs: any) {
  const order = String(cs?.client_reference_id || '');
  if (!UUID.test(order) || cs.payment_status !== 'paid' || String(cs.currency).toLowerCase() !== 'mxn') return;
  await settle(order, String(cs.payment_intent || cs.id), Number(cs.amount_total) / 100);
}

async function orderStatus(order: string, paymentId?: string, sid?: string) {
  let { data: o, error: oErr } = await db.from('orders').select('status, tree_id, gift_id, kind, provider, provider_ref').eq('id', order).maybeSingle();
  if (oErr) { console.error('orders', oErr.message); throw new Error('error_servidor') }
  if (!o) return { status: 'unknown' };
  if (o.status === 'pending' && o.provider === 'stripe') {
    const cs = await stripeSession(sid || o.provider_ref || '');
    if (cs && String(cs.client_reference_id) === order) await applyStripe(cs);
    ({ data: o } = await db.from('orders').select('status, tree_id, gift_id, kind, provider, provider_ref').eq('id', order).maybeSingle());
  } else if (o.status === 'pending' && MP) {
    if (paymentId && /^\d{1,20}$/.test(paymentId)) {
      const p = await mpPayment(paymentId);
      if (p && String(p.external_reference) === order) await applyPayment(p);
    } else {
      const r = await fetch(`https://api.mercadopago.com/v1/payments/search?external_reference=${order}&sort=date_created&criteria=desc`, { headers: { Authorization: `Bearer ${MP}` } });
      const list = r.ok ? (await r.json()).results || [] : [];
      const ok = list.find((p: any) => p.status === 'approved');
      if (ok) await applyPayment(ok);
    }
    ({ data: o } = await db.from('orders').select('status, tree_id, gift_id, kind, provider, provider_ref').eq('id', order).maybeSingle());
  }
  return { status: o!.status, tree: o!.tree_id, gift: o!.gift_id, kind: o!.kind };
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const url = new URL(req.url);

  // Aviso de Mercado Pago (webhook). Siempre respondemos 200 para que no reintente sin fin.
  if (url.searchParams.get('webhook') === 'mp') {
    try {
      const body = await req.json().catch(() => ({}));
      const type = body?.type || url.searchParams.get('type') || url.searchParams.get('topic');
      const id = body?.data?.id || url.searchParams.get('data.id') || url.searchParams.get('id');
      if (type === 'payment' && id && MP) { const p = await mpPayment(String(id)); if (p) await applyPayment(p) }
    } catch (e) { console.error(e) }
    return json({ ok: true });
  }
  if (url.searchParams.get('webhook') === 'stripe') {
    try {
      const ev = await req.json().catch(() => ({}));
      const id = ev?.data?.object?.object === 'checkout.session' ? String(ev.data.object.id) : '';
      if (id && /^checkout\.session\./.test(String(ev.type))) { const cs = await stripeSession(id); if (cs) await applyStripe(cs) }
    } catch (e) { console.error(e) }
    return json({ received: true });
  }

  if (req.method !== 'POST') return json({ error: 'metodo' }, 405);
  let b: any;
  try { b = await req.json() } catch { return json({ error: 'json' }, 400) }

  try {
    // la llama Supabase Cron cada hora: borra pedidos sin pagar y, desde el 1 de febrero, los archivos
    if (b.action === 'cleanup') { await cleanup(); await sweep(); return json({ ok: true }) }

    // revisión rápida de la carta antes de enviarla (la base de datos vuelve a revisar con su filtro y la IA otra vez después)
    if (b.action === 'check') {
      const bad = await modText(String(b.from || '').slice(0, 30), String(b.message || '').slice(0, 600));
      return json({ ok: !bad });
    }

    // revisa la foto, el audio o el video ya subido, antes de mandar a pagar; si no pasa, se cancela y no se cobra
    if (b.action === 'precheck') {
      const order = String(b.order || '');
      if (!UUID.test(order)) return json({ error: 'pedido_invalido' }, 400);
      const { data: g } = await db.rpc('_media_gift', { p_order: order });
      if (!g || g.status !== 'pending') return json({ error: 'pedido_invalido' }, 400);
      const frames = (Array.isArray(b.frames) ? b.frames : []).filter((f: unknown) => typeof f === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f) && f.length < 400_000);
      const bad = await reviewGift({ from: g.from, message: g.message, kind: g.kind, path: g.path, mime: g.mime }, g.kind === 'video' ? frames : []);
      if (bad) {
        const { data: path } = await db.rpc('_media_cancel', { p_order: order });
        if (path) await db.storage.from(BUCKET).remove([path]);
        console.warn('pedido rechazado', order, bad);
        return json({ ok: false });
      }
      if (bad === '') await db.rpc('_mod_set', { p_gift: g.gift, p_status: 'ok', p_reason: null });
      return json({ ok: true });
    }

    if (b.action === 'config') return json({ providers: [MP && 'mercadopago', STRIPE && 'stripe'].filter(Boolean) });

    if (b.action === 'order') {
      const provider = b.provider === 'stripe' ? 'stripe' : 'mercadopago';
      if (!(provider === 'stripe' ? STRIPE : MP)) return json({ error: 'pagos_no_configurados' }, 503);
      const kind = String(b.kind), mime = String(b.mime || '').split(';')[0].trim().toLowerCase(), size = Number(b.size);
      if (!PRICE[kind] || !MIME[kind].test(mime)) return json({ error: 'tipo_invalido' }, 400);
      if (!(size > 0 && size <= MAX)) return json({ error: 'archivo_pesado' }, 400);
      const from = String(b.from || '').trim().slice(0, 30), message = String(b.message || '').trim().slice(0, 600);
      if (!from) return json({ error: 'falta_firma' }, 400);
      const site = SITES.includes(String(b.site || '').replace(/\/+$/, '')) ? String(b.site).replace(/\/+$/, '') : SITES[0];
      bg(cleanup());

      const { data: o, error } = await db.rpc('_media_order', {
        p_tree: String(b.tree || ''), p_from: from, p_message: message, p_shape: b.shape, p_finish: b.finish,
        p_color: b.color, p_ribbon: b.ribbon, p_pattern: b.pattern, p_surprise: b.surprise,
        p_kind: kind, p_mime: mime, p_amount: PRICE[kind], p_provider: provider,
      });
      if (error) return fail(error);

      const { data: up, error: upErr } = await db.storage.from(BUCKET).createSignedUploadUrl(o.path, { upsert: true });
      if (upErr) return fail(upErr);

      const back = `${site}/?pago=${o.order_id}`;
      const done = (pay: string) => json({ order: o.order_id, gift: o.gift_id, price: PRICE[kind], upload: up.signedUrl, pay });

      if (provider === 'stripe') {
        const f = new URLSearchParams({
          mode: 'payment', client_reference_id: o.order_id, locale: 'es-419',
          success_url: `${back}&sid={CHECKOUT_SESSION_ID}`, cancel_url: `${back}&status=cancel`,
          'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'mxn',
          'line_items[0][price_data][unit_amount]': String(PRICE[kind] * 100),
          'line_items[0][price_data][product_data][name]': TITLE[kind],
          'line_items[0][price_data][product_data][description]': 'Regalo digital que se abre el 25 de diciembre',
          'payment_method_types[0]': 'card', 'metadata[order]': o.order_id,
          'payment_intent_data[metadata][order]': o.order_id,
          expires_at: String(Math.floor(Date.now() / 1000) + 3600),
        });
        const sr = await fetch('https://api.stripe.com/v1/checkout/sessions', {
          method: 'POST', body: f,
          headers: { Authorization: `Bearer ${STRIPE}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Idempotency-Key': o.order_id },
        });
        const cs = await sr.json().catch(() => null);
        if (!sr.ok || !cs?.url) { console.error('Stripe', sr.status, JSON.stringify(cs?.error || cs)); return json({ error: 'pago_no_disponible' }, 502) }
        await db.rpc('_media_ref', { p_order: o.order_id, p_ref: cs.id });
        return done(cs.url);
      }

      const pr = await fetch('https://api.mercadopago.com/checkout/preferences', {
        method: 'POST',
        headers: { Authorization: `Bearer ${MP}`, 'Content-Type': 'application/json', 'X-Idempotency-Key': o.order_id },
        body: JSON.stringify({
          items: [{ id: kind, title: TITLE[kind], description: 'Regalo digital que se abre el 25 de diciembre', quantity: 1, unit_price: PRICE[kind], currency_id: 'MXN', category_id: 'others' }],
          external_reference: o.order_id,
          back_urls: { success: back, pending: back, failure: back },
          auto_return: 'approved',
          notification_url: `${SB_URL}/functions/v1/media?webhook=mp&source_news=webhooks`,
          statement_descriptor: 'MONITO',
          payment_methods: { excluded_payment_types: [{ id: 'ticket' }, { id: 'atm' }], installments: 1 },
          expires: true,
          expiration_date_to: new Date(Date.now() + 2 * 3600e3).toISOString(),
        }),
      });
      const pref = await pr.json().catch(() => null);
      if (!pr.ok || !pref?.init_point) { console.error('MP', pr.status, JSON.stringify(pref)); return json({ error: 'pago_no_disponible' }, 502) }

      return done(pref.init_point);
    }

    if (b.action === 'status') {
      const order = String(b.order || '');
      if (!UUID.test(order)) return json({ error: 'pedido_invalido' }, 400);
      return json(await orderStatus(order, b.payment_id ? String(b.payment_id) : undefined, b.sid ? String(b.sid) : undefined));
    }

    if (b.action === 'view') {
      const gift = String(b.gift || '');
      if (!UUID.test(gift)) return json({ error: 'regalo_invalido' }, 400);
      const { data, error } = await db.rpc('_media_access', { p_tree: String(b.tree || ''), p_key: String(b.key || ''), p_gift: gift });
      if (error) return fail(error, 403);
      if (!data?.path) return json({ error: 'sin_archivo' }, 404);
      const { data: s, error: sErr } = await db.storage.from(BUCKET).createSignedUrl(data.path, 3600);
      if (sErr) return fail(sErr, 404);
      bg(cleanup());
      return json({ url: s.signedUrl, mime: data.mime, kind: data.kind });
    }

    return json({ error: 'accion_desconocida' }, 400);
  } catch (e) {
    return fail(e, 500);
  }
});
