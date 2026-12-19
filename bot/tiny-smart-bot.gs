/* Tiny Smart bot for LINE OA and Facebook Messenger (paste into the shop's Apps Script, next to llm-gateway.gs).
 *
 * The parent finishes a test, taps "LINE" or "Messenger" under the result, and sends a message that carries a
 * TSKC1 code (CONTRACT.md "Chat handoff"). The Cloudflare Worker in bot/worker.js checks LINE's / Meta's signature,
 * then posts {action:'bot', key, ch, uid, text, ref, lang} here. This file runs the SAME chat brain as the website:
 * it loads products.js + recs.js + ai.js from the shop's GitHub Pages and calls TSK_AI.core headless, so the web chat,
 * LINE and Messenger always ask the same questions and pick from the same catalog. The LLM step is chat_() from
 * llm-gateway.gs (only chooses from the candidate list); without it the bot answers on rules.
 *
 * 1) In doPost(e), under the 'chat' line, add:
 *      if (b.action === 'bot') return out_(bot_(b));
 * 2) Script Properties:
 *      BOT_KEY            long random text, the same value as BOT_KEY in the Worker (not ADMIN_KEY, not AGENT_KEY)
 *      BOT_DAILY_LIMIT    bot turns per day for the whole shop (default 500)
 *      SITE_BASE          optional, default https://natchanontitle-cloud.github.io/Tinystepkids-krulukpad/
 *      (AI_PUBLIC, CHAT_PROVIDER and the LLM key from llm-gateway.gs turn on AI replies; otherwise rules only)
 * 3) Deploy > Manage deployments > edit > New version (same /exec link).
 *
 * Privacy: uid is a hash made by the Worker (never the LINE / Facebook id). The chat state (child age, scores,
 * last 10 lines) stays only in CacheService for 6 hours, then is gone. Nothing is written to the Sheet,
 * except a Worksheet request (ws_requests) when the parent asks for one.
 */
var BOT_TTL = 21600;               // 6 hours, the CacheService maximum
var BOT_MUTE_MS = 12 * 3600 * 1000; // after "คุยกับครู" the bot stays quiet for 12 hours (the teacher answers by hand)
var HUMAN_Q = /^(ขอ)?(คุย|ติดต่อ|ปรึกษา)(กับ)?(ครู|คน|แอดมิน|เจ้าหน้าที่)|^แอดมิน|^admin\b|talk to (a |the )?(teacher|human|person|staff)/i;
var WAKE_Q = /tiny ?smart|ทายนี่ ?สมาร์ท/i;

function bot_(b) {
  var P = PropertiesService.getScriptProperties();
  var g = function (k) { return P.getProperty(k) || ''; };
  if (!g('BOT_KEY') || b.key !== g('BOT_KEY')) return { error: 'forbidden' };
  var uid = String(b.uid || '').replace(/[^a-f0-9]/g, '').slice(0, 64);
  if (uid.length < 16) return { error: 'bad_uid' };
  var cache = CacheService.getScriptCache(), now = Date.now();
  var day = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMdd');
  var n = Number(cache.get('bot' + day) || 0);
  if (n >= Number(g('BOT_DAILY_LIMIT') || 500)) return { msgs: [{ text: 'ตอนนี้มีคนคุยกับ Tiny Smart เยอะมาก ครูจะตอบในแชทนี้เองนะคะ' }], human: true };
  cache.put('bot' + day, String(n + 1), 21600);

  var key = 'bots:' + uid, st = {};
  try { st = JSON.parse(cache.get(key) || '{}') || {}; } catch (e) { st = {}; }
  var text = String(b.text || '').trim().slice(0, 400), lang = b.lang === 'en' ? 'en' : 'th';
  var code = parseTSKC1_(text) || parseTSKC1_(b.ref);
  function save() { cache.put(key, JSON.stringify(st), BOT_TTL); }

  /* parent asked for a person: hand over, stay quiet until they call Tiny Smart again */
  if (text && HUMAN_Q.test(text)) {
    st.mute = now + BOT_MUTE_MS; save();
    return { human: true, msgs: [{ text: lang === 'en' ? 'Sure. I have passed this to the teacher, who will reply in this chat. Type "Tiny Smart" any time if you want me back.' :
      'ได้เลยค่ะ ครูรับเรื่องแล้ว จะตอบในแชทนี้โดยเร็วนะคะ ระหว่างนี้ Tiny Smart จะเงียบไว้ก่อน พิมพ์ "Tiny Smart" เมื่ออยากให้ช่วยต่อได้เลยค่ะ' }] };
  }
  if (st.mute && st.mute > now && !code && !WAKE_Q.test(text)) return { msgs: [] };
  if (st.mute && (code || WAKE_Q.test(text))) st.mute = 0;

  var C;
  try { C = botCore_(); } catch (err) {
    return { msgs: [{ text: 'ขอโทษค่ะ ตอนนี้ระบบแนะนำของเล่นยังไม่พร้อม ครูจะตอบในแชทนี้เองนะคะ' }], human: true, error: 'core: ' + String(err.message || err).slice(0, 120) };
  }
  var out = [];
  if (code) {
    /* Messenger can deliver the same code twice (m.me ref + the prefilled text): answer once */
    if (st.code === code.raw && now - (st.codeAt || 0) < 10 * 60 * 1000) return { msgs: [] };
    code.o.lang = lang;
    var gr = C.seen(code.o);
    st.code = code.raw; st.codeAt = now;
    if (C.ready()) {
      var o = botRun_(C, C.pickWord());
      o.text = (lang === 'en' ? 'Hi, I\'m Tiny Smart. I got your child\'s result.' : 'สวัสดีค่ะ Tiny Smart ได้รับผลของน้องแล้วค่ะ') + '\n' + o.text;
      out.push(o);
    } else { C.say('b', gr.reply); out.push({ text: gr.reply, chips: gr.chips }); }
    st.s = C.save(); save();
    return { msgs: out };
  }
  C.load(st.s, { lang: lang });
  if (!text || b.follow) {
    var gt = C.greet(); C.say('b', gt.reply);
    st.s = C.save(); save(); return { msgs: [{ text: gt.reply, chips: gt.chips }] };
  }
  var q = text.replace(WAKE_Q, '').replace(/^[\s,.!]+/, '').trim();
  if (!q) { var gw = C.greet(); C.say('b', gw.reply); st.s = C.save(); save(); return { msgs: [{ text: gw.reply, chips: gw.chips }] }; }
  out.push(botRun_(C, q));
  st.s = C.save(); save();
  return { msgs: out };
}

/* one turn through the website's chat brain (ai.js core) */
function botRun_(C, q, auto) {
  C.say('u', q);
  var r = C.turn(q), o;
  if (r.ws) {
    var code = C.reqCode();
    var s = typeof wsreq_ === 'function' ? wsreq_({ code: code, site: C.site(), note: q }) : { ok: false };
    var d = C.wsDone({ code: code, saved: !!(s && s.ok) });
    o = { text: d.reply, links: d.links, chips: d.chips };
  } else if (!r.rule) {
    o = { text: r.reply, links: r.links, chips: r.chips };
  } else {
    var j = null;
    if (r.llm && typeof chat_ === 'function') {
      try { var a = chat_(C.llmBody(r)); if (a && !a.error) j = a; } catch (e) { j = null; }
    }
    var f = C.finish(r, j);
    o = { text: f.reply, cards: (f.cards || []).map(C.card), links: f.links, chips: r.chips };
  }
  C.say('b', o.text);
  /* links that only say "open the chat" make no sense inside the chat: turn them into a "talk to the teacher" chip */
  var chat = (o.links || []).filter(function (l) { return l.chat; });
  o.links = (o.links || []).filter(function (l) { return !l.chat; });
  if (chat.length) o.chips = ['คุยกับครู'].concat(o.chips || []);
  return o;
}

/* TSKC1.<t|i|s>.<m<months>|x>.<b|g|x>.<FM-EF-LG-LN-CR-SE|x>.<act-ada-emo-sen-soc-per|x> */
function parseTSKC1_(s) {
  var m = /TSKC1\.([tis])\.(m\d{1,3}|x)\.([bgx])\.((?:\d{1,3}|x)(?:-(?:\d{1,3}|x)){5}|x)\.((?:\d{1,3}|x)(?:-(?:\d{1,3}|x)){5}|x)/.exec(String(s || ''));
  if (!m) return null;
  function six(v, keys) {
    if (v === 'x') return null;
    var p = v.split('-'), o = {}, any = false;
    keys.forEach(function (k, i) { if (p[i] !== 'x') { o[k] = Math.min(100, +p[i]); any = true; } });
    return any ? o : null;
  }
  var months = m[2] === 'x' ? null : Math.min(216, +m[2].slice(1));
  var o = { site: { t: 'test', i: 'innr', s: 'shop' }[m[1]], skills: six(m[4], ['FM', 'EF', 'LG', 'LN', 'CR', 'SE']),
    temper: six(m[5], ['act', 'ada', 'emo', 'sen', 'soc', 'per']), ageY: months == null ? undefined : months / 12,
    kid: m[3] === 'x' ? null : { g: m[3] } };
  return { raw: m[0], o: o };
}

/* load the website's own products.js + recs.js + ai.js (cached 10 minutes) and return TSK_AI.core */
function botCore_() {
  var base = PropertiesService.getScriptProperties().getProperty('SITE_BASE') || 'https://natchanontitle-cloud.github.io/Tinystepkids-krulukpad/';
  var cache = CacheService.getScriptCache();
  var src = ['products.js', 'recs.js', 'ai.js'].map(function (f) {
    var k = 'botsrc:' + f, t = cache.get(k);
    if (!t) {
      var r = UrlFetchApp.fetch(base + f + '?v=' + Math.floor(Date.now() / 600000), { muteHttpExceptions: true });
      if (r.getResponseCode() !== 200) throw new Error(f + ' HTTP ' + r.getResponseCode());
      t = r.getContentText('UTF-8');
      try { cache.put(k, t, 600); } catch (e) { /* over 100 KB: just don't cache */ }
    }
    return t;
  });
  var win = { TSK_AI_HEADLESS: true };
  var noop = function () {};
  var doc = { querySelector: function () { return {}; }, getElementById: function () { return null; }, documentElement: { lang: 'th' },
    head: { appendChild: noop }, body: null, createElement: function () { return { setAttribute: noop, appendChild: noop }; }, addEventListener: noop };
  var store = { getItem: function () { return null; }, setItem: noop, removeItem: noop };
  var loc = { href: base, hash: '' };
  /* eslint-disable-next-line no-new-func */
  new Function('window', 'document', 'localStorage', 'sessionStorage', 'location', 'navigator', src.join('\n;\n'))(win, doc, store, store, loc, {});
  if (!win.TSK_AI || !win.TSK_AI.core) throw new Error('ai.js has no headless core');
  return win.TSK_AI.core;
}
