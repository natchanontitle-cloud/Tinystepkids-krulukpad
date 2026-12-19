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
 *      if (b.action === 'report') return out_(report_(b));          // web chat sends a report (public, no key)
 *      if (b.action === 'reports') return out_(reports_(b));        // back office list (ADMIN_KEY)
 *      if (b.action === 'setreport') return out_(setreport_(b));    // admin picks + sends (ADMIN_KEY)
 *
 * Admin picks (Nat, 19 Dec 2026): the AI does NOT send products to the parent. It asks follow-up questions, then writes a
 * report to Sheet tab ai_reports (summary, parent's words, AI shortlist, draft message). The admin ticks the products in
 * the back office (#admin > AI reports) and sends; the Worker pushes the message + cards into the parent's LINE / Messenger.
 * 2) Script Properties:
 *      BOT_KEY            long random text, the same value as BOT_KEY in the Worker (not ADMIN_KEY, not AGENT_KEY)
 *      BOT_DAILY_LIMIT    bot turns per day for the whole shop (default 500)
 *      REPORT_DAILY_LIMIT reports per day (default 200)
 *      WORKER_URL         the Worker link, e.g. https://tiny-smart.<name>.workers.dev (lets "send" push into LINE / Messenger)
 *      SITE_BASE          optional, default https://natchanontitle-cloud.github.io/Tinystepkids-krulukpad/
 *      (AI_PUBLIC, CHAT_PROVIDER and the LLM key from llm-gateway.gs turn on AI replies; otherwise rules only)
 * 3) Deploy > Manage deployments > edit > New version (same /exec link).
 *
 * Privacy: uid is a hash made by the Worker (never the LINE / Facebook id). The chat state (child age, scores,
 * last 10 lines) stays only in CacheService for 6 hours. The Sheet gets only the report (tab ai_reports: scores, the
 * parent's last words with phone numbers / e-mails removed, picks) and Worksheet requests (ws_requests).
 * The reply address (rt) is encrypted by the Worker; only the Worker can turn it back into a LINE / Facebook id.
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
  var rid = (/TSKR-[A-Z0-9]{6}/.exec(text) || [])[0];
  if (rid && b.rt) {
    var linked = reportLink_(rid, b.rt, b.ch);
    if (code) { code.o.lang = lang; C.seen(code.o); }
    else C.load(st.s, { lang: lang });
    if (linked) { C.setRid(rid); C.say('u', text.slice(0, 200)); cache.put('ridu:' + rid, uid, BOT_TTL); }
    st.code = code ? code.raw : st.code; st.codeAt = now;
    var lt = linked ? (lang === 'en' ? 'Got it, report ' + rid + ' is with the teacher, who will reply in this chat.' : 'ได้รับแล้วค่ะ รายงาน ' + rid + ' อยู่กับครูลูกปัทแล้ว ครูจะเลือกของเล่นแล้วตอบกลับในแชทนี้นะคะ ถ้ามีอะไรอยากเล่าเพิ่มพิมพ์ได้เลยค่ะ')
      : (lang === 'en' ? 'I could not find report ' + rid + ', but I can help here.' : 'ยังหารายงาน ' + rid + ' ไม่เจอ แต่ Tiny Smart ช่วยต่อตรงนี้ได้ค่ะ');
    C.say('b', lt); st.s = C.save(); save();
    return { msgs: [{ text: lt, chips: linked ? ['คุยกับครู'] : C.greet().chips }] };
  }
  if (code) {
    /* Messenger can deliver the same code twice (m.me ref + the prefilled text): answer once */
    if (st.code === code.raw && now - (st.codeAt || 0) < 10 * 60 * 1000) return { msgs: [] };
    code.o.lang = lang;
    var gr = C.seen(code.o);
    st.code = code.raw; st.codeAt = now;
    if (C.ready()) {
      var o = botRun_(C, C.pickWord(), b);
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
  out.push(botRun_(C, q, b));
  st.s = C.save(); save();
  return { msgs: out };
}

/* one turn through the website's chat brain (ai.js core) */
function botRun_(C, q, b) {
  C.say('u', q);
  var r = C.turn(q), o;
  if (r.report) {
    var jr = null;
    if (typeof chat_ === 'function') { try { var ar = chat_(C.llmBody(r)); if (ar && !ar.error) jr = ar; } catch (e) { jr = null; } }
    var fr = C.finish(r, jr);
    var rd = C.reportData(fr, (b && b.ch) || 'line');
    var sv = report_(rd, (b && b.rt) || '');
    if (b && b.uid) CacheService.getScriptCache().put('ridu:' + rd.id, String(b.uid), BOT_TTL);
    var rr = C.reportReply(rd, !!(sv && sv.ok), true);
    /* 'both' (default): the parent sees the ranked picks now, the admin also gets the report */
    if (C.mode() === 'both') o = { text: '🧠 อ่านผลของน้อง ✓ ค้นของในร้านที่เหมาะกับวัย ✓ จัดอันดับ ✓\n\n' + fr.reply + (rr.reply ? '\n\n' + rr.reply : ''),
      cards: (fr.cards || []).map(function (x, i) { var c = C.card(x); c.name = 'อันดับ ' + (i + 1) + ' · ' + c.name; return c; }), chips: rr.chips };
    else o = { text: rr.reply, chips: rr.chips };
  } else if (r.ws) {
    var code = C.reqCode();
    var s = typeof wsreq_ === 'function' ? wsreq_({ code: code, site: C.site(), note: q }) : { ok: false };
    var d = C.wsDone({ code: code, saved: !!(s && s.ok) });
    o = { text: d.reply, links: d.links, chips: d.chips };
  } else if (!r.rule) {
    o = { text: r.reply, links: r.links, chips: r.chips, cards: (r.cards || []).map(C.card) };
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

/* ---------- AI reports for the admin (Sheet tab ai_reports) ---------- */
var REP_COLS = ['at', 'id', 'ch', 'site', 'code', 'summary', 'asks', 'short', 'ai_picks', 'draft', 'status', 'picks', 'message', 'rt', 'sent_at', 'by'];
function repTab_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('ai_reports');
  if (!sh) { sh = ss.insertSheet('ai_reports'); sh.appendRow(REP_COLS); sh.setFrozenRows(1); }
  return sh;
}
function repClean_(t, n) { return String(t || '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]').replace(/0\d{1,2}[- ]?\d{3}[- ]?\d{4}/g, '[phone]').replace(/\d{9,}/g, '[number]').slice(0, n); }
function repRow_(sh, id) {
  var f = sh.getRange(2, 2, Math.max(1, sh.getLastRow() - 1), 1).createTextFinder(id).matchEntireCell(true).findNext();
  return f ? f.getRow() : 0;
}
/* rt: only from bot_ (encrypted by the Worker). The public web action never sets it. */
function report_(b, rt) {
  var P = PropertiesService.getScriptProperties();
  var id = String(b.id || '');
  if (!/^TSKR-[A-Z0-9]{6}$/.test(id)) return { ok: false, error: 'bad_id' };
  var day = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMdd'), cache = CacheService.getScriptCache();
  var n = Number(cache.get('rep' + day) || 0);
  if (n >= Number(P.getProperty('REPORT_DAILY_LIMIT') || 200)) return { ok: false, error: 'daily_limit' };
  cache.put('rep' + day, String(n + 1), 21600);
  var short = (b.short || []).slice(0, 8).map(function (x) { return { sku: String(x.sku).slice(0, 30), name: String(x.name).slice(0, 80), type: String(x.type).slice(0, 12), age: String(x.age).slice(0, 10), why: (x.why || []).slice(0, 3).map(String) }; });
  var asks = (b.asks || []).slice(-6).map(function (t) { return repClean_(t, 200); });
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = repTab_(), row = repRow_(sh, id);
    var vals = [new Date(), id, String(b.ch || 'web').slice(0, 6), String(b.site || '').slice(0, 6), String(b.code || '').slice(0, 80),
      repClean_(b.summary, 1500), JSON.stringify(asks), JSON.stringify(short), (b.ai || []).slice(0, 3).map(String).join(','), repClean_(b.draft, 700)];
    if (row) {
      var old = sh.getRange(row, 1, 1, REP_COLS.length).getValues()[0];
      sh.getRange(row, 1, 1, 10).setValues([vals]);
      if (old[10] !== 'new') sh.getRange(row, 11).setValue('new');   // the parent added more: back to the admin's list
      if (rt && !old[13]) sh.getRange(row, 14).setValue(String(rt).slice(0, 400));
    } else {
      sh.appendRow(vals.concat(['new', '', '', String(rt || '').slice(0, 400), '', '']));
    }
  } finally { lock.releaseLock(); }
  return { ok: true, id: id };
}
/* parent came from the web chat into LINE / Messenger with a TSKR id: remember where to reply */
function reportLink_(id, rt, ch) {
  var sh = repTab_(), row = repRow_(sh, id);
  if (!row) return false;
  var cur = sh.getRange(row, 14).getValue();
  if (!cur) { sh.getRange(row, 14).setValue(String(rt).slice(0, 400)); sh.getRange(row, 3).setValue(String(ch || '').slice(0, 6)); }
  return true;
}
function reports_(b) {
  var P = PropertiesService.getScriptProperties();
  if (!P.getProperty('ADMIN_KEY') || b.adminKey !== P.getProperty('ADMIN_KEY')) return { ok: false, error: 'admin' };
  var v = repTab_().getDataRange().getValues(), rows = [];
  for (var i = v.length - 1; i >= 1 && rows.length < 80; i--) {
    var r = {}; REP_COLS.forEach(function (k, j) { r[k] = v[i][j]; });
    if (!b.all && r.status !== 'new') continue;
    r.canPush = !!r.rt; delete r.rt;
    try { r.asks = JSON.parse(r.asks || '[]'); } catch (e) { r.asks = []; }
    try { r.short = JSON.parse(r.short || '[]'); } catch (e) { r.short = []; }
    rows.push(r);
  }
  return { ok: true, rows: rows, push: !!P.getProperty('WORKER_URL') };
}
/* admin: {id, picks:[sku], message, status:'sent'|'done'|'closed', by} ; 'sent' pushes into the parent's chat when it can */
function setreport_(b) {
  var P = PropertiesService.getScriptProperties();
  if (!P.getProperty('ADMIN_KEY') || b.adminKey !== P.getProperty('ADMIN_KEY')) return { ok: false, error: 'admin' };
  if (['sent', 'done', 'closed'].indexOf(b.status) < 0) return { ok: false, error: 'bad_status' };
  var sh = repTab_(), row = repRow_(sh, String(b.id || ''));
  if (!row) return { ok: false, error: 'not_found' };
  var picks = (b.picks || []).slice(0, 6).map(function (s) { return String(s).slice(0, 30); });
  var msg = String(b.message || '').slice(0, 1500);
  var rt = sh.getRange(row, 14).getValue(), pushed = false, pushErr = '';
  if (b.status === 'sent' && b.push !== false) {
    if (!rt) pushErr = 'no_chat';
    else if (!P.getProperty('WORKER_URL')) pushErr = 'no_worker';
    else {
      try {
        var C = botCore_(), cards = picks.map(function (s) { return C.cardFor(s); }).filter(Boolean);
        var r = UrlFetchApp.fetch(P.getProperty('WORKER_URL').replace(/\/$/, '') + '/push', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
          payload: JSON.stringify({ key: P.getProperty('BOT_KEY'), rt: rt, msgs: [{ text: msg, cards: cards, chips: ['คุยกับครู', 'Tiny Smart'] }] }) });
        var j = {}; try { j = JSON.parse(r.getContentText() || '{}'); } catch (e) {}
        pushed = r.getResponseCode() === 200 && j.ok === true; if (!pushed) pushErr = String(j.error || ('HTTP ' + r.getResponseCode())).slice(0, 200);
      } catch (err) { pushErr = String(err.message || err).slice(0, 200); }
    }
  }
  /* the teacher is in the conversation now: keep the bot quiet for a while in that chat */
  if (pushed) {
    var cache = CacheService.getScriptCache(), u = cache.get('ridu:' + b.id);
    if (u) { var st = {}; try { st = JSON.parse(cache.get('bots:' + u) || '{}') || {}; } catch (e) {} st.mute = Date.now() + BOT_MUTE_MS; cache.put('bots:' + u, JSON.stringify(st), BOT_TTL); }
  }
  sh.getRange(row, 11, 1, 3).setValues([[b.status, picks.join(','), msg]]);
  sh.getRange(row, 15, 1, 2).setValues([[b.status === 'sent' ? new Date() : sh.getRange(row, 15).getValue(), String(b.by || '').slice(0, 40)]]);
  return { ok: true, pushed: pushed, pushErr: pushErr };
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
