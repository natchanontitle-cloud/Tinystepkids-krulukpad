/* Tiny Smart bridge for LINE OA + Facebook Messenger (Cloudflare Worker, free plan is enough).
 *
 *   LINE webhook URL       https://<worker>.workers.dev/line
 *   Messenger callback URL https://<worker>.workers.dev/fb     (verify token = FB_VERIFY)
 *
 * Why a Worker and not Apps Script directly: LINE and Meta sign every webhook in a request header
 * (x-line-signature, x-hub-signature-256). Apps Script cannot read request headers, so it cannot check them.
 * This Worker checks the signature, answers 200 at once, then asks the shop's Apps Script ({action:'bot'},
 * bot/tiny-smart-bot.gs) what to say, and sends the reply with the LINE / Messenger API.
 *
 * Settings > Variables and Secrets (type "Secret" for all of these):
 *   GAS_URL         the shop's Apps Script web app link (.../exec)
 *   BOT_KEY         same value as Script Property BOT_KEY
 *   LINE_SECRET     LINE Developers > Messaging API channel > Basic settings > Channel secret
 *   LINE_TOKEN      LINE Developers > Messaging API > Channel access token (long-lived)
 *   FB_APP_SECRET   Meta app > App settings > Basic > App secret
 *   FB_PAGE_TOKEN   Meta app > Messenger > Page access token for the Tiny Step Kids page
 *   FB_VERIFY       any text you choose, typed again in Meta's webhook "Verify token" box
 *   (optional) FB_GRAPH  Graph API version, default v23.0
 * Only the channels whose secrets are set are switched on.
 *
 * Privacy: the LINE / Facebook user id is hashed (SHA-256 with BOT_KEY) before it goes to Apps Script.
 */
const HUB = 'https://natchanontitle-cloud.github.io/Tinystepkids-krulukpad/';

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === '/fb' && req.method === 'GET') {
      const p = url.searchParams;
      if (env.FB_VERIFY && p.get('hub.mode') === 'subscribe' && p.get('hub.verify_token') === env.FB_VERIFY)
        return new Response(p.get('hub.challenge') || '', { status: 200 });
      return new Response('forbidden', { status: 403 });
    }
    if (req.method !== 'POST') return new Response('Tiny Smart bridge is running', { status: 200 });
    const raw = await req.text();
    if (url.pathname === '/line') {
      if (!env.LINE_SECRET || !env.LINE_TOKEN) return new Response('off', { status: 404 });
      const sig = req.headers.get('x-line-signature') || '';
      if (!(await hmacOk(env.LINE_SECRET, raw, sig, 'base64'))) return new Response('bad signature', { status: 401 });
      ctx.waitUntil(onLine(JSON.parse(raw), env).catch(e => console.log('line', e && e.stack || e)));
      return new Response('ok');
    }
    if (url.pathname === '/fb') {
      if (!env.FB_APP_SECRET || !env.FB_PAGE_TOKEN) return new Response('off', { status: 404 });
      const sig = (req.headers.get('x-hub-signature-256') || '').replace(/^sha256=/, '');
      if (!(await hmacOk(env.FB_APP_SECRET, raw, sig, 'hex'))) return new Response('bad signature', { status: 401 });
      ctx.waitUntil(onFb(JSON.parse(raw), env).catch(e => console.log('fb', e && e.stack || e)));
      return new Response('EVENT_RECEIVED');
    }
    return new Response('not found', { status: 404 });
  }
};

/* ---------- helpers ---------- */
async function hmacOk(secret, body, sig, enc) {
  if (!sig) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body)));
  const want = enc === 'hex' ? [...mac].map(b => b.toString(16).padStart(2, '0')).join('') : btoa(String.fromCharCode(...mac));
  if (want.length !== sig.length) return false;
  let d = 0; for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  return d === 0;
}
async function hashId(env, ch, id) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ch + ':' + id + ':' + env.BOT_KEY)));
  return [...h].slice(0, 20).map(b => b.toString(16).padStart(2, '0')).join('');
}
async function askBrain(env, o) {
  const r = await fetch(env.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(Object.assign({ action: 'bot', key: env.BOT_KEY }, o)), redirect: 'follow' });
  const t = await r.text();
  try { return JSON.parse(t); } catch (e) { console.log('gas said', t.slice(0, 300)); return { msgs: [] }; }
}
const cut = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const cardSub = c => [c.type, (c.age ? 'อายุ ' + c.age + ' ปี' : ''), (c.price ? c.price + ' บาท' : ''), (c.why ? 'เสริม' + c.why : '')].filter(Boolean).join(' · ');

/* ---------- LINE ---------- */
async function onLine(body, env) {
  for (const ev of body.events || []) {
    if (!ev.replyToken || !ev.source || !ev.source.userId) continue;
    let text = '', follow = false;
    if (ev.type === 'message' && ev.message && ev.message.type === 'text') text = ev.message.text;
    else if (ev.type === 'postback') text = (ev.postback && ev.postback.data) || '';
    else if (ev.type === 'follow') follow = true;
    else continue;
    if (ev.source.type === 'user')
      fetch('https://api.line.me/v2/bot/chat/loading/start', { method: 'POST', headers: lineH(env), body: JSON.stringify({ chatId: ev.source.userId, loadingSeconds: 20 }) }).catch(() => {});
    const uid = await hashId(env, 'line', ev.source.userId);
    const res = await askBrain(env, { ch: 'line', uid, text, follow, lang: 'th' });
    const msgs = toLine(res.msgs || []);
    if (!msgs.length) continue;
    const r = await fetch('https://api.line.me/v2/bot/message/reply', { method: 'POST', headers: lineH(env), body: JSON.stringify({ replyToken: ev.replyToken, messages: msgs.slice(0, 5) }) });
    if (!r.ok) console.log('line reply', r.status, await r.text());
  }
}
const lineH = env => ({ 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.LINE_TOKEN });
function toLine(list) {
  const out = []; let chips = [];
  for (const m of list) {
    if (m.text) out.push({ type: 'text', text: cut(m.text, 4900) });
    if (m.cards && m.cards.length) out.push({ type: 'flex', altText: cut('ของที่ครูเลือกให้: ' + m.cards.map(c => c.name).join(', '), 380),
      contents: { type: 'carousel', contents: m.cards.slice(0, 10).map(c => ({ type: 'bubble', size: 'kilo',
        body: { type: 'box', layout: 'vertical', spacing: 'sm', contents: [
          { type: 'text', text: cut(c.name, 80), weight: 'bold', wrap: true, color: '#24323c' },
          { type: 'text', text: cut(cardSub(c) || ' ', 160), size: 'xs', wrap: true, color: '#4b5b66' }] },
        footer: { type: 'box', layout: 'vertical', contents: [{ type: 'button', style: 'primary', color: '#8B5CF6', height: 'sm',
          action: { type: 'uri', label: 'ดูสินค้า / สั่งซื้อ', uri: c.url || HUB } }] } })) } });
    if (m.links && m.links.length) out.push({ type: 'template', altText: cut(m.links.map(l => l.t).join(', '), 380),
      template: { type: 'buttons', text: 'เปิดลิงก์', actions: m.links.slice(0, 4).map(l => ({ type: 'uri', label: cut(l.t, 20), uri: l.u })) } });
    if (m.chips && m.chips.length) chips = m.chips;
  }
  if (out.length && chips.length) out[Math.min(out.length, 5) - 1].quickReply = { items: chips.slice(0, 13).map(q => ({ type: 'action', action: { type: 'message', label: cut(q, 20), text: cut(q, 300) } })) };
  return out;
}

/* ---------- Messenger ---------- */
async function onFb(body, env) {
  if (body.object !== 'page') return;
  for (const entry of body.entry || []) for (const ev of entry.messaging || []) {
    const psid = ev.sender && ev.sender.id; if (!psid) continue;
    let text = '', ref = '';
    if (ev.message) { if (ev.message.is_echo) continue; text = (ev.message.quick_reply && ev.message.quick_reply.payload) || ev.message.text || ''; if (!text) continue; }
    else if (ev.postback) { text = ev.postback.payload === 'GET_STARTED' ? '' : (ev.postback.payload || ''); ref = (ev.postback.referral && ev.postback.referral.ref) || ''; }
    else if (ev.referral) ref = ev.referral.ref || '';
    else continue;
    await fbSend(env, { recipient: { id: psid }, sender_action: 'typing_on' }).catch(() => {});
    const uid = await hashId(env, 'fb', psid);
    const res = await askBrain(env, { ch: 'fb', uid, text, ref, follow: !text && !ref, lang: 'th' });
    const msgs = toFb(res.msgs || []);
    for (const m of msgs) await fbSend(env, { recipient: { id: psid }, messaging_type: 'RESPONSE', message: m });
  }
}
async function fbSend(env, payload) {
  const v = env.FB_GRAPH || 'v23.0';
  const r = await fetch('https://graph.facebook.com/' + v + '/me/messages?access_token=' + encodeURIComponent(env.FB_PAGE_TOKEN),
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  if (!r.ok) console.log('fb send', r.status, await r.text());
}
function toFb(list) {
  const out = []; let chips = [];
  for (const m of list) {
    if (m.text) {
      /* Messenger text is max 2000 characters */
      for (let s = String(m.text); s.length; s = s.slice(1990)) out.push({ text: s.slice(0, 1990) });
    }
    if (m.cards && m.cards.length) out.push({ attachment: { type: 'template', payload: { template_type: 'generic',
      elements: m.cards.slice(0, 10).map(c => ({ title: cut(c.name, 80), subtitle: cut(cardSub(c), 80),
        default_action: { type: 'web_url', url: c.url || HUB }, buttons: [{ type: 'web_url', url: c.url || HUB, title: 'ดูสินค้า / สั่งซื้อ' }] })) } } });
    if (m.links && m.links.length) out.push({ attachment: { type: 'template', payload: { template_type: 'button', text: 'เปิดลิงก์',
      buttons: m.links.slice(0, 3).map(l => ({ type: 'web_url', url: l.u, title: cut(l.t, 20) })) } } });
    if (m.chips && m.chips.length) chips = m.chips;
  }
  if (out.length && chips.length) out[out.length - 1].quick_replies = chips.slice(0, 13).map(q => ({ content_type: 'text', title: cut(q, 20), payload: cut(q, 1000) }));
  return out;
}
