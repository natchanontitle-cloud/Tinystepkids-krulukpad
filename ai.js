/* Tiny Step Kids shared AI helper (ai.js): the "Tiny Smart" chat that sits inside every main site.
 * recs.js loads this file by itself, so the shop (Tinystepkids-krulukpad), the developmental test (Tinysteptest)
 * and INNR16 (MBTI-TT) all get the same chat. Set window.TSK_AI_OFF=true before recs.js to turn it off on a page.
 *
 * How it works (agent loop, see CONTRACT.md "AI helper"):
 *   1. Read context: the result the page just showed (TSK_RECS.mount options: skill scores, INNR16 temperament,
 *      age), or the child age on this device (tsk-kid). Screening results never reach this file.
 *   2. Ask until it knows age + goal (code decides what is missing, never the LLM).
 *   3. Tool: TSK_RECS.pick() scores the shop catalog (age fit + skill fit + temperament).
 *   4. LLM (optional) writes the reply and chooses up to 3 of those candidates. It cannot add other products.
 *      The LLM runs in the shop's Apps Script (action 'chat', keys in Script Properties). With no Apps Script link,
 *      or if AI is off there, the same flow runs on rules only.
 *   5. Show cards: open the product in the shop (HUB#p=SKU) or add to cart (tsk-cart-v1). */
(function(){
'use strict';
if(window.TSK_AI_OFF||window.TSK_AI)return;
var R=window.TSK_RECS;if(!R)return;
var HUB=R.HUB,SK=['FM','EF','LG','LN','CR','SE'];
var SKN={FM:['fine motor','กล้ามเนื้อมือ'],EF:['focus','สมาธิ'],LG:['logic and math','ตรรกะและคณิต'],LN:['language','ภาษา'],CR:['creativity','ความคิดสร้างสรรค์'],SE:['social and feelings','อารมณ์และสังคม']};
var TYPEN={book:['book','หนังสือ'],boardgame:['board game','บอร์ดเกม'],ziplock:['activity kit','ชุดกิจกรรม'],worksheet:['Worksheet','Worksheet']};
var EMO={book:'📘',boardgame:'🎲',ziplock:'🧩',worksheet:'✏️'};
var CART='tsk-cart-v1';
var host=location.href;
var site=window.TSK_AI_SITE||(/tinysteptest/i.test(host)?'test':/mbti-tt/i.test(host)?'innr':'shop');
var onShop=site==='shop'&&!!document.getElementById('shop');

function ls(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lang(){if(ctx&&ctx.lang)return ctx.lang;var l=ls('tsk-lang');try{l=JSON.parse(l)}catch(e){}
  if(l==='en'||l==='th')return l;return (document.documentElement.lang||'th').slice(0,2)==='en'?'en':'th'}
function th(){return lang()!=='en'}
function T(en,t){return th()?t:en}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

/* ---------- context from the page ---------- */
var ctx=null; /* {skills, temper, ageY, lang} from the last result the page showed */
function seen(el,o){ctx={skills:o&&o.skills||null,temper:o&&o.temper||null,ageY:o&&o.ageY,lang:o&&o.lang,kid:o&&o.kid||null};fromCtx();invite(el);badge()}
function kidAge(){try{var k=(ctx&&ctx.kid)||R.getKid(),m=R.ageMonths(k);return m==null?null:m/12}catch(e){return null}}
function fromCtx(){
  var a=kidAge();if(a==null&&ctx&&typeof ctx.ageY==='number')a=ctx.ageY;
  if(a!=null&&slots.age==null)slots.age=Math.max(0,Math.round(a*2)/2);
  if(ctx&&ctx.skills){var have=SK.filter(function(k){return ctx.skills[k]!=null});
    if(have.length&&!slots.skills.length){slots.skills=have.sort(function(a,b){return ctx.skills[a]-ctx.skills[b]}).slice(0,2);slots.fromTest=true}}
  if(ctx&&ctx.temper)slots.temper=ctx.temper;
}
/* small button under the result's shop picks: "ask the AI" */
function invite(el){if(!el||el.querySelector('.tskai-inv'))return;
  var b=document.createElement('button');b.type='button';b.className='tskai-inv';
  b.innerHTML='💬 '+esc(T('Ask Tiny Smart which one fits best','ถามTiny Smart ว่าชิ้นไหนเหมาะกับลูกที่สุด'));
  b.onclick=function(){open(true)};el.appendChild(b)}

/* ---------- slots: what the chat still needs ---------- */
var slots={age:null,skills:[],all:false,gift:false,g:'',type:'',temper:null,fromTest:false,ws:false,theme:'',brand:false};
var SKWORD=[[/ซน|นั่งไม่ติด|นั่งไม่นาน|สมาธิ|วอกแวก|เหม่อ|วางแผน|ลืม|focus|attention|sit still|restless|hyper/i,'EF'],[/อาย|เพื่อน|อารมณ์|โมโห|โวยวาย|ดื้อ|แบ่งปัน|รอคิว|shy|friend|emotion|tantrum/i,'SE'],
 [/พูด|ภาษา|อ่าน|นิทาน|คำศัพท์|อังกฤษ|speak|talk|read|language|english/i,'LN'],[/คณิต|เลข|นับ|ตรรกะ|โค้ด|coding|math|number|logic/i,'LG'],
 [/วาด|ศิลปะ|สร้างสรรค์|ประดิษฐ์|draw|art|creativ/i,'CR'],[/กล้ามเนื้อ|จับดินสอ|ตัด|ร้อย|ระบาย|pencil|scissor|fine motor/i,'FM']];
function readSlots(q){
  if(/ถามเรื่องใหม่|เริ่มใหม่|start over|new question/i.test(q)){slots={age:null,skills:[],all:false,gift:false,g:'',type:'',temper:null,fromTest:false,ws:false,theme:'',brand:false};return 'reset'}
  var m;
  if(/ต่ำกว่า\s*2|under\s*2/i.test(q))slots.age=1;
  else if(m=/(\d{1,2})\s*[–-]\s*(\d{1,2})\s*(ขวบ|ปี|y)/i.exec(q))slots.age=Math.round((+m[1]+ +m[2])/2);
  else if(m=/(\d{1,2})\s*(ขวบขึ้นไป|\+)/.exec(q))slots.age=+m[1]+1;
  else if(m=/(\d{1,2})\s*(ขวบ|ปี|yo|years?|yrs?)/i.exec(q))slots.age=+m[1];
  else if(m=/(\d{1,2})\s*(เดือน|months?)/i.exec(q))slots.age=Math.max(1,Math.round(+m[1]/12));
  var said=[];SKWORD.forEach(function(w){if(w[0].test(q))said.push(w[1])});
  if(said.length){if(slots.fromTest){slots.skills=[];slots.fromTest=false}said.forEach(function(k){if(slots.skills.indexOf(k)<0)slots.skills.push(k)})}
  if(/รอบด้าน|all.?round|everything/i.test(q))slots.all=true;
  if(/ของขวัญ|gift/i.test(q))slots.gift=true;
  if(/เลือกให้เลย|ตามผล|pick for me|based on/i.test(q)&&(slots.temper||slots.skills.length))slots.all=slots.all||!slots.skills.length;
  slots.type=/หนังสือ|book/i.test(q)?'book':/บอร์ดเกม|board/i.test(q)?'boardgame':/worksheet|แบบฝึก/i.test(q)?'worksheet':/ชุดกิจกรรม|ของเล่น|kit|toy/i.test(q)?'ziplock':slots.type;
  /* a Worksheet made for this child: parents can only ASK; the shop's admin reviews and makes it */
  if(/ขอ ?worksheet ?เฉพาะ|worksheet ?(ของ|ให้|ตาม)?ลูก|ทำ ?worksheet|สร้าง ?(worksheet|เกม|แบบฝึก)|ออกแบบ ?(worksheet|เกม|แบบฝึก)|custom worksheet|made for my child/i.test(q))slots.ws=true;
  LIKES.forEach(function(w){if(w[0].test(q))slots.theme=w[1]});if(BRAND.test(q))slots.brand=true;
  if(/ลูกชาย|เด็กชาย|\bson\b|\bboy\b/i.test(q))slots.g='b';if(/ลูกสาว|เด็กหญิง|daughter|\bgirl\b/i.test(q))slots.g='g';
  return ''}
function missing(){return slots.age==null?'age':(!slots.skills.length&&!slots.all&&!slots.gift&&!slots.temper)?'goal':(slots.ws&&!slots.theme)?'like':''}
var LIKES=[[/ฮีโร่|ซูเปอร์|ซุปเปอร์|superhero|hero|spider|สไปเดอร์|marvel|มาร์เวล|batman|แบทแมน|superman|iron ?man|avengers|ultraman|อุลตร้าแมน/i,'hero'],
 [/ไดโน|dino|ทีเร็กซ์|t-?rex/i,'dino'],[/อวกาศ|จรวด|ดาว|space|rocket|planet/i,'space'],[/สัตว์|หมา|แมว|ช้าง|animal|dog|cat/i,'animals'],
 [/รถ|เครื่องบิน|เรือ|ยานพาหนะ|car|truck|train|vehicle/i,'vehicle'],[/ผลไม้|ผัก|fruit/i,'fruit'],[/ขนม|ไอศกรีม|เค้ก|snack|sweet/i,'snack']];
var BRAND=/spider|สไปเดอร์|marvel|มาร์เวล|batman|แบทแมน|superman|iron ?man|ไอรอนแมน|avengers|ultraman|อุลตร้าแมน|elsa|เอลซ่า|frozen|pokemon|โปเกม่อน|doraemon|โดราเอมอน/i;
var THN={hero:['our own heroes','ฮีโร่ของเรา'],dino:['dinosaurs','ไดโนเสาร์'],space:['space','อวกาศ'],animals:['animals','สัตว์'],vehicle:['vehicles','ยานพาหนะ'],fruit:['fruit','ผลไม้'],snack:['snacks','ขนม']};
/* request code the admin pastes or pulls from the Sheet: TSKW1.<age>.<skills>.<theme>.<id> (no child name) */
function reqCode(){var id=Math.random().toString(36).slice(2,7).toUpperCase(),sk=slots.skills.length?slots.skills.join('-'):'ALL';return 'TSKW1.'+slots.age+'.'+sk+'.'+(slots.theme||'animals')+'.'+id}
function sendRequest(){var code=reqCode(),u=apiUrl();
  var body={action:'wsreq',code:code,site:site,note:hist.filter(function(m){return m.r==='u'}).slice(-4).map(function(m){return m.t}).join(' / ').slice(0,400)};
  var p=u?fetch(u,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)}).then(function(r){return r.json()}).then(function(j){if(!j||!j.ok)throw new Error('no');return true}):Promise.reject(new Error('noapi'));
  return p.then(function(){return {code:code,saved:true}},function(){return {code:code,saved:false}})}
function orderLink(text){var o=(window.TSK_SHOP&&TSK_SHOP.order)||'https://m.me/tinystepkidsbykrulukpad';return o+(o.indexOf('?')<0?'?':'&')+'text='+encodeURIComponent(text)}
/* courses with Kru Lukpad (prices set by the shop; keep in sync with CONTRACT.md) */
var COURSES=[{k:'consult',th:'ปรึกษาครูลูกปัท 1 ชั่วโมงครึ่ง',en:'Consultation with Kru Lukpad, 1.5 hours',n:1,price:2000},
  {k:'group',th:'คอร์สกลุ่ม 15 ครั้ง (กลุ่มละไม่เกิน 3 คน)',en:'Group course, 15 sessions (max 3 children)',n:15,price:16500},
  {k:'solo',th:'คอร์สเดี่ยว 15 ครั้ง',en:'One-to-one course, 15 sessions',n:15,price:22500}];
var COURSE_Q=/คอร์ส|course|ปรึกษา|consult|ค่าเรียน|เรียนกับครู|เรียนพิเศษ|class|lesson|session|จองเรียน|ราคาเรียน/i;
function bht(n){return n.toLocaleString('en-US')+(th()?' บาท':' baht')}
function courseList(){return COURSES.map(function(c){return '• '+c[th()?'th':'en']+' '+bht(c.price)+(c.n>1?T(' (about '+bht(Math.round(c.price/c.n))+' per session)',' (เฉลี่ยครั้งละ '+bht(Math.round(c.price/c.n))+')'):'')}).join('\n')}
function courseReply(q){var pick=/กลุ่ม|group/i.test(q)?'group':/เดี่ยว|solo|one.?to.?one|ตัวต่อตัว/i.test(q)?'solo':/ปรึกษา|consult/i.test(q)?'consult':'';
  var head=T('Here are the courses with Kru Lukpad:','คอร์สกับครูลูกปัทมีแบบนี้ค่ะ');
  var tip=pick==='group'?T('Group classes help children practise sharing and taking turns.','คอร์สกลุ่มช่วยให้น้องได้ฝึกรอคอย แบ่งปัน และเล่นกับเพื่อนค่ะ'):
    pick==='solo'?T('One-to-one lets the teacher plan every session around your child.','คอร์สเดี่ยวครูวางแผนทุกครั้งให้ตรงกับน้องคนเดียวค่ะ'):
    T('Not sure which one? Start with a consultation and the teacher will suggest the right course.','ถ้ายังไม่แน่ใจ เริ่มจากปรึกษาครูก่อน ครูจะช่วยแนะนำคอร์สที่เหมาะกับน้องค่ะ');
  var c=COURSES.filter(function(x){return x.k===pick})[0];
  var msg=c?T('I would like to book: '+c.en+' ('+bht(c.price)+')','สนใจจอง '+c.th+' '+bht(c.price)+' ค่ะ'):T('I would like to ask about courses with Kru Lukpad','สนใจสอบถามคอร์สเรียนกับครูลูกปัทค่ะ');
  return {reply:head+'\n'+courseList()+'\n'+tip+T(' Tap below to book or ask about times in chat.',' กดปุ่มด้านล่างเพื่อจองหรือสอบถามวันเวลาทางแชทได้เลยค่ะ'),
    extra:'<div class="tskai-btns" style="margin-top:8px"><a href="'+esc(orderLink(msg))+'" target="_blank" rel="noopener">'+esc(c?T('Book this course','จองคอร์สนี้'):T('Book / ask in chat','จอง / สอบถามทางแชท'))+'</a></div>'}}
var URGENT=/ทำร้ายตัวเอง|อยากตาย|ฆ่าตัวตาย|ชัก|หายใจไม่ออก|ถูกทำร้าย|self.?harm|suicid|seizure/i;

/* ---------- tool: candidates from the shop catalog ---------- */
function candidates(n){
  var sk=null;
  if(ctx&&ctx.skills&&slots.fromTest)sk=ctx.skills;
  else if(slots.skills.length){sk={};SK.forEach(function(k){sk[k]=slots.skills.indexOf(k)>=0?20:75})}
  var r=R.pick({ageY:slots.age,skills:sk,temper:slots.temper});
  var pool=(r.all||r.toys.concat(r.sheets,r.more||[]));
  var seen={},out=[];
  pool.forEach(function(x){if(out.length>=n)return;var p=x.p;if(slots.type&&p.type!==slots.type)return;
    if(!slots.type&&p.type==='worksheet'&&out.filter(function(y){return y.p.type==='worksheet'}).length>=1)return;
    var ser=p.sku.replace(/\s*\d+$/,'');if(seen[ser])return;seen[ser]=1;out.push(x)});
  return out}
function nm(p){return th()?(p.name_th||p.name):(p.name||p.name_th)}

/* ---------- reply on rules (also the fallback when the LLM is not reachable) ---------- */
function kidWord(){return slots.g==='b'?T('your son','น้องผู้ชาย'):slots.g==='g'?T('your daughter','น้องผู้หญิง'):T('your child','น้อง')}
function ageTxt(){var y=Math.floor(slots.age),h=slots.age-y>=0.25;return th()?(y?y+' ขวบ':'ไม่ถึงขวบ')+(h&&y?'ครึ่ง':''):(h?y+'½':y)+' years old'}
var START=function(){return site==='innr'?[T('Pick for me from the result','เลือกให้เลยตามผลนิสัย'),T('Gift ideas','หาของขวัญ'),T('Focus','อยากฝึกสมาธิ'),T('Courses & prices','คอร์สเรียนและราคา')]:
  site==='test'?[T('Pick for me from the result','เลือกให้เลยตามผลประเมิน'),T('Books only','ขอแบบหนังสือ'),T('Board games','ขอแบบบอร์ดเกม'),T('Courses & prices','คอร์สเรียนและราคา')]:
  [T('Can\'t sit still','ลูกซน นั่งไม่ติด'),T('Shy, does not talk much','ลูกขี้อาย ไม่กล้าพูด'),T('Practise math','อยากฝึกคณิต'),T('Custom worksheet for my child','ขอ Worksheet เฉพาะลูก'),T('Courses & prices','คอร์สเรียนและราคา')]};
var AGES=function(){return th()?['ต่ำกว่า 2 ขวบ','2 ขวบ','3 ขวบ','4 ขวบ','5 ขวบ','6 ขวบ','7–9 ขวบ','10 ขวบขึ้นไป']:['under 2','2 years','3 years','4 years','5 years','6 years','7-9 years','10+ years']};
var GOALS=function(){return th()?['สมาธิ','อารมณ์และการเข้าหาเพื่อน','ภาษาและการพูด','คณิตและตรรกะ','ความคิดสร้างสรรค์','กล้ามเนื้อมือ','รอบด้าน']:['focus','feelings and friends','speaking and language','math and logic','creativity','fine motor','all-round']};
var DONE=function(){return th()?['ขอแบบหนังสือ','ขอแบบบอร์ดเกม','ขอ Worksheet เฉพาะลูก','คอร์สเรียนและราคา','ถามเรื่องใหม่']:['books','board games','Custom worksheet for my child','Courses & prices','start over']};
function ruleReply(need){
  if(need==='like')return {reply:T('What does your child love? I will ask the teacher to use it as the pictures, e.g. dinosaurs, space, heroes, animals.','น้องชอบอะไรคะ ครูจะใช้เป็นภาพในเกมให้น้องอยากทำ เช่น ไดโนเสาร์ อวกาศ ฮีโร่ สัตว์'),chips:th()?['ซูเปอร์ฮีโร่','ไดโนเสาร์','อวกาศ','สัตว์','รถ','ขนม']:['heroes','dinosaurs','space','animals','cars','snacks'],skus:[]};
  if(need==='age')return {reply:(slots.skills.length?T('Got it, I can help. ','เข้าใจค่ะ ครูช่วยเลือกให้ได้ '):T('Happy to help. ','ยินดีช่วยค่ะ '))+T('How old is your child? Each toy suits a different age.','ขอทราบอายุของลูกก่อนนะคะ ของเล่นแต่ละชิ้นเหมาะกับวัยต่างกันค่ะ'),chips:AGES(),skus:[]};
  if(need==='goal')return {reply:T('What would you like '+kidWord()+' ('+ageTxt()+') to get better at? Tap one or tell me in your own words.',kidWord()+' '+ageTxt()+' ตอนนี้อยากให้ลูกเก่งขึ้นเรื่องไหนเป็นพิเศษคะ เลือกได้เลย หรือพิมพ์เล่าก็ได้ค่ะ'),chips:GOALS(),skus:[]};
  var c=candidates(3),why=slots.skills.length?slots.skills.map(function(k){return SKN[k][th()?1:0]}).join(T(' and ',' และ ')):'';
  var basis=slots.fromTest?T(' Based on the test result, the areas to support are '+why+'.',' จากผลประเมิน ด้านที่ควรเสริมคือ'+why+' ค่ะ'):
    (slots.temper&&!slots.skills.length)?T(' I matched them to your child\'s play style from INNR16.',' ครูเลือกให้เข้ากับนิสัยการเล่นของน้องจากผล INNR16 ค่ะ'):why?T(' To build '+why+'.',' เพื่อเสริม'+why+' ค่ะ'):'';
  return {reply:T('For '+kidWord()+' ('+ageTxt()+') I suggest these '+c.length+'.'+basis+' Play together about 15 minutes a day.',
    'สำหรับ'+kidWord()+' '+ageTxt()+' ครูแนะนำ '+c.length+' ชิ้นนี้ค่ะ'+basis+' เล่นด้วยกันวันละ 15 นาทีจะเห็นผลดีที่สุดค่ะ'),chips:DONE(),skus:c.map(function(x){return x.p.sku}),c:c}}

/* ---------- LLM through the shop's Apps Script (optional) ---------- */
var aiOff=false;
function apiUrl(){var s=window.TSK_SHOP||{};if(s.api)return s.api;try{var a=JSON.parse(ls('wsgen3-adm')||'{}');return (a.sheet&&a.sheet.url)||''}catch(e){return ''}}
function engine(){return !aiOff&&apiUrl()?'llm':'rules'}
function askLLM(need,cands){
  var u=apiUrl();if(aiOff||!u)return Promise.reject(new Error('off'));
  var body={action:'chat',site:site,lang:lang(),need:need,
    courses:COURSES.map(function(c){return {name:c[th()?'th':'en'],sessions:c.n,priceTHB:c.price}}),
    known:{age:slots.age,focus:slots.skills,allRound:slots.all,gift:slots.gift,type:slots.type,kidWord:kidWord(),temper:slots.temper,fromTest:slots.fromTest},
    msgs:hist.slice(-8),
    cands:cands.map(function(x){return {sku:x.p.sku,name:nm(x.p),type:x.p.type,age:x.f.a+'-'+x.f.b,skills:x.why||[]}})};
  var ctl=window.AbortController?new AbortController():null,tm=setTimeout(function(){if(ctl)ctl.abort()},20000);
  return fetch(u,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body),signal:ctl&&ctl.signal})
    .then(function(r){return r.json()}).then(function(j){clearTimeout(tm);
      if(!j||j.error||typeof j.reply!=='string'){if(j&&/off|forbidden|unknown|limit/.test(String(j.error)))aiOff=true;throw new Error(j&&j.error||'bad')}
      return j})
    .catch(function(e){clearTimeout(tm);throw e})}

/* ---------- view ---------- */
var CSS='#tskai-fab{position:fixed;right:18px;bottom:18px;z-index:260;display:flex;align-items:center;gap:8px;background:#fff;color:#5b2fd6;border:2px solid #8B5CF6;border-radius:999px;padding:10px 16px 10px 12px;font:700 15px/1.2 inherit;font-family:inherit;box-shadow:0 10px 28px rgba(139,92,246,.30);cursor:pointer}'+
'#tskai-fab .tskai-dot{width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#AEE6F5,#8B5CF6);display:grid;place-items:center;font-size:16px}'+
'#tskai-fab .tskai-b{position:absolute;top:-6px;right:-4px;background:#FF9F43;color:#fff;font-size:11px;border-radius:999px;padding:2px 7px}'+
'#tskai-fab.up{bottom:84px}'+
'#tskai{position:fixed;right:18px;bottom:18px;z-index:410;width:min(400px,calc(100vw - 24px));height:min(620px,calc(100vh - 36px));background:#fff;border-radius:24px;box-shadow:0 20px 60px rgba(60,30,120,.28);display:flex;flex-direction:column;overflow:hidden;font-family:inherit;color:#2A2340;text-align:left}'+
'#tskai[hidden]{display:none}'+
'#tskai .tskai-h{background:linear-gradient(120deg,#AEE6F5,#d4f0ff 55%,#fef9ff);padding:12px 14px;display:flex;align-items:center;gap:10px}'+
'#tskai .tskai-h b{font-size:16px;display:block}#tskai .tskai-h small{font-size:12px;color:#4b5b66}'+
'#tskai .tskai-x{margin-left:auto;background:#fff;border:none;border-radius:50%;width:34px;height:34px;font-size:18px;cursor:pointer;color:#2A2340}'+
'#tskai .tskai-log{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#F8FBFE}'+
'#tskai .tskai-m{max-width:88%;padding:9px 12px;border-radius:16px;font-size:14.5px;line-height:1.5;white-space:pre-wrap;word-break:break-word}'+
'#tskai .tskai-m.b{background:#fff;border:1px solid #e8f4fd;align-self:flex-start;border-bottom-left-radius:6px}'+
'#tskai .tskai-m.u{background:#8B5CF6;color:#fff;align-self:flex-end;border-bottom-right-radius:6px}'+
'#tskai .tskai-cards{display:flex;flex-direction:column;gap:8px;margin-top:8px;white-space:normal}'+
'#tskai .tskai-c{display:flex;gap:10px;border:1px solid #e3eef6;border-radius:14px;padding:8px;background:#fff;align-items:center}'+
'#tskai .tskai-i{width:64px;height:64px;flex:none;border-radius:10px;background:#f2f7fb;display:grid;place-items:center;font-size:26px;overflow:hidden}'+
'#tskai .tskai-i img{width:100%!important;height:100%!important;object-fit:cover;margin:0!important;border-radius:0!important;max-width:none!important}'+
'#tskai .tskai-cb{min-width:0;display:flex;flex-direction:column;gap:2px}#tskai .tskai-cb b{font-size:14px;line-height:1.3}#tskai .tskai-cb small{font-size:12px;color:#4b5b66}'+
'#tskai .tskai-btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}'+
'#tskai .tskai-btns a,#tskai .tskai-btns button{font:inherit!important;font-size:12.5px!important;font-weight:700!important;padding:6px 11px!important;border-radius:999px!important;cursor:pointer;text-decoration:none!important;line-height:1.2!important;width:auto!important;min-height:0!important;margin:0!important;box-shadow:none!important}'+
'#tskai .tskai-btns a{background:#8B5CF6!important;color:#fff!important;border:1.5px solid #8B5CF6!important}'+
'#tskai .tskai-btns button{background:#fff!important;color:#6d3fe0!important;border:1.5px solid #8B5CF6!important}#tskai .tskai-btns button.in{background:#eee8ff!important}'+
'#tskai .tskai-q{display:flex;gap:6px;overflow-x:auto;padding:8px 12px;border-top:1px solid #eef3f8;background:#fff;scrollbar-width:none}'+
'#tskai .tskai-q button{flex:none;font:inherit!important;font-size:13px!important;padding:7px 12px!important;border-radius:999px!important;border:1.5px solid #cdb8ff!important;background:#F5F0FF!important;color:#5b2fd6!important;cursor:pointer;white-space:nowrap;width:auto!important;min-height:0!important;margin:0!important;box-shadow:none!important}'+
'#tskai form{display:flex;gap:8px;padding:10px 12px 12px;background:#fff}'+
'#tskai input{flex:1;min-width:0;font:inherit!important;font-size:15px!important;padding:10px 14px!important;border-radius:999px!important;border:1.5px solid #dcecf7!important;background:#fff!important;color:#2A2340!important;margin:0!important;height:auto!important;width:auto!important}'+
'#tskai form button{font:inherit!important;font-weight:700!important;padding:10px 16px!important;border-radius:999px!important;border:none!important;background:#8B5CF6!important;color:#fff!important;cursor:pointer;width:auto!important;margin:0!important;min-height:0!important}'+
'#tskai .tskai-n{font-size:11px;color:#6b7a86;padding:0 14px 8px;background:#fff}'+
'.tskai-inv{display:inline-flex;align-items:center;gap:6px;margin-top:12px!important;font:inherit!important;font-size:14px!important;font-weight:700!important;padding:10px 16px!important;border-radius:999px!important;border:2px solid #8B5CF6!important;background:#F5F0FF!important;color:#5b2fd6!important;cursor:pointer;width:auto!important;min-height:0!important;box-shadow:none!important}'+
'@media(max-width:560px){#tskai{inset:0;right:0;bottom:0;width:100%;height:100%;border-radius:0}#tskai-fab{padding:8px 14px 8px 8px;font-size:14px}body.tskai-on #tskai-fab{display:none}}';

var fab,box,logEl,chipsEl,inEl,hist=[],busy=false;
function build(){
  if(fab)return;
  var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  fab=document.createElement('button');fab.type='button';fab.id='tskai-fab';fab.setAttribute('aria-haspopup','dialog');fab.setAttribute('aria-expanded','false');
  fab.innerHTML='<span class="tskai-dot" aria-hidden="true">🐣</span><span>'+esc(T('Ask Tiny Smart','ถามTiny Smart'))+'</span>';
  if(document.getElementById('cartbtn'))fab.classList.add('up');
  fab.onclick=function(){box.hidden?open():close()};
  box=document.createElement('section');box.id='tskai';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label',T('Tiny Smart chat','แชทTiny Smart'));
  box.innerHTML='<div class="tskai-h"><span class="tskai-dot" style="width:38px;height:38px;border-radius:50%;background:#fff;display:grid;place-items:center;font-size:20px">🐣</span><div><b>'+esc(T('Tiny Smart','Tiny Smart'))+'</b><small class="tskai-e"></small></div><button type="button" class="tskai-x" aria-label="'+esc(T('Close','ปิด'))+'">×</button></div>'+
    '<div class="tskai-log" aria-live="polite"></div><div class="tskai-q"></div>'+
    '<form><input type="text" maxlength="400" autocomplete="off" placeholder="'+esc(T('Tell me about your child…','เล่าเรื่องลูกให้ครูฟัง…'))+'" aria-label="'+esc(T('Message','ข้อความ'))+'"><button type="submit">'+esc(T('Send','ส่ง'))+'</button></form>'+
    '<div class="tskai-n">'+esc(T('Please don\'t type real names or phone numbers. AI suggestions are a guide, not a diagnosis.','ไม่ต้องพิมพ์ชื่อจริงหรือเบอร์โทร คำแนะนำของ AI เป็นแนวทาง ไม่ใช่การวินิจฉัย'))+'</div>';
  document.body.appendChild(fab);document.body.appendChild(box);
  logEl=box.querySelector('.tskai-log');chipsEl=box.querySelector('.tskai-q');inEl=box.querySelector('input');
  box.querySelector('.tskai-x').onclick=close;
  box.querySelector('form').onsubmit=function(e){e.preventDefault();send(inEl.value)};
  chipsEl.onclick=function(e){var b=e.target.closest('[data-q]');if(b)send(b.getAttribute('data-q'))};
  logEl.onclick=function(e){var a=e.target.closest('[data-add]');if(a){var s=a.getAttribute('data-add'),on=!inCart(s);addCart(s,on);a.classList.toggle('in',on);a.textContent=on?T('In cart ✓','อยู่ในตะกร้าแล้ว ✓'):T('Add to cart','ใส่ตะกร้า');return}
    var p=e.target.closest('[data-pd]');if(p&&onShop){e.preventDefault();close();location.hash='p='+encodeURIComponent(p.getAttribute('data-pd'))}};
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!box.hidden)close()});
  badge();
}
function badge(){if(!fab)return;var old=fab.querySelector('.tskai-b');if(old)old.remove();
  if(ctx&&(ctx.skills||ctx.temper)&&!hist.length){var s=document.createElement('span');s.className='tskai-b';s.textContent=T('result ready','เห็นผลแล้ว');fab.appendChild(s)}}
function chips(list){chipsEl.innerHTML=(list||[]).map(function(q){return '<button type="button" data-q="'+esc(q)+'">'+esc(q)+'</button>'}).join('');chipsEl.scrollLeft=0}
function getCart(){try{var c=JSON.parse(ls(CART)||'[]');return Array.isArray(c)?c:[]}catch(e){return []}}
function inCart(s){return getCart().some(function(c){return c.sku===s})}
function addCart(s,on){var c=getCart().filter(function(x){return x.sku!==s});if(on)c.push({sku:s,qty:1});
  try{localStorage.setItem(CART,JSON.stringify(c))}catch(e){}
  /* the shop page listens for this to redraw its cart button */
  try{window.dispatchEvent(new StorageEvent('storage',{key:CART}))}catch(e){}}
function card(x){var p=x.p,f=x.f,img=p.img?(/^(data:|https?:)/.test(p.img)?p.img:HUB+p.img):'';
  var why=(x.why||[]).map(function(k){return SKN[k][th()?1:0]}).join(', ');
  var url=HUB+'#p='+encodeURIComponent(p.sku);
  return '<div class="tskai-c"><div class="tskai-i">'+(img?'<img src="'+esc(img)+'" alt="" loading="lazy">':(EMO[p.type]||'🎁'))+'</div><div class="tskai-cb"><b>'+esc(nm(p))+'</b>'+
    '<small>'+esc(TYPEN[p.type]?TYPEN[p.type][th()?1:0]:p.type)+' · '+esc(T('age ','อายุ '))+f.a+'–'+f.b+esc(T(' yrs',' ปี'))+(why?' · '+esc(T('builds ','เสริม'))+esc(why):'')+'</small>'+
    '<div class="tskai-btns"><a href="'+esc(url)+'" data-pd="'+esc(p.sku)+'"'+(onShop?'':' target="_blank" rel="noopener"')+'>'+esc(T('View','ดูสินค้า'))+'</a>'+
    '<button type="button" data-add="'+esc(p.sku)+'"'+(inCart(p.sku)?' class="in"':'')+'>'+esc(inCart(p.sku)?T('In cart ✓','อยู่ในตะกร้าแล้ว ✓'):T('Add to cart','ใส่ตะกร้า'))+'</button></div></div></div>'}
function add(r,t,cards,extra){hist.push({r:r,t:t});var el=document.createElement('div');el.className='tskai-m '+r;el.textContent=t;if(extra){var x=document.createElement('div');x.innerHTML=extra;el.appendChild(x)}
  if(cards&&cards.length){var w=document.createElement('div');w.className='tskai-cards';w.innerHTML=cards.map(card).join('');el.appendChild(w)}
  logEl.appendChild(el);logEl.scrollTop=r==='u'?logEl.scrollHeight:Math.max(0,el.offsetTop-logEl.offsetTop-8);return el}
function setEng(){box.querySelector('.tskai-e').textContent=engine()==='llm'?T('AI connected · picks from the shop','เชื่อม AI แล้ว · เลือกจากสินค้าในร้าน'):T('Smart rules · picks from the shop','โหมดกฎอัจฉริยะ · เลือกจากสินค้าในร้าน')}
function greet(){
  fromCtx();
  var f=slots.skills.map(function(k){return SKN[k][th()?1:0]}).join(T(' and ',' และ '));
  if(site==='test'&&slots.fromTest){add('b',T('Hi, I\'m Tiny Smart, Kru Lukpad\'s helper. I can see your child\'s test result. The areas to support most are '+f+'. Shall I pick toys and books for that?','สวัสดีค่ะ Tiny Smart ผู้ช่วยของครูลูกปัทค่ะ ครูเห็นผลประเมินของน้องแล้ว ด้านที่ควรเสริมมากที่สุดคือ'+f+' ให้ครูเลือกของเล่นและหนังสือที่ช่วยด้านนี้ไหมคะ'));chips(START())}
  else if(site==='innr'&&slots.temper){add('b',T('Hi, I\'m Tiny Smart, Kru Lukpad\'s helper. I can see your child\'s INNR16 play style. Shall I pick toys that suit how they like to play?','สวัสดีค่ะ Tiny Smart ผู้ช่วยของครูลูกปัทค่ะ ครูเห็นผลนิสัยการเล่นของน้องจาก INNR16 แล้ว ให้ครูเลือกของเล่นที่เข้ากับนิสัยน้องไหมคะ'));chips(START())}
  else{add('b',T('Hi, I\'m Tiny Smart, Kru Lukpad\'s helper. Tell me your child\'s age and what you\'d like them to get better at, and I\'ll pick toys, books and Worksheets from the shop.','สวัสดีค่ะ Tiny Smart ผู้ช่วยของครูลูกปัทค่ะ เล่าเรื่องลูกให้ครูฟังได้เลย เช่น อายุ และเรื่องที่อยากให้ลูกเก่งขึ้น ครูจะเลือกของเล่น หนังสือ และ Worksheet จากร้านให้ค่ะ'));chips(START())}
}
function open(fromInvite){build();box.hidden=false;document.body.classList.add('tskai-on');fab.setAttribute('aria-expanded','true');setEng();
  if(!hist.length){greet();badge()}
  if(fromInvite&&hist.length<=1&&(slots.fromTest||slots.temper)&&slots.age!=null){send(T('Pick for me from the result',site==='innr'?'เลือกให้เลยตามผลนิสัย':'เลือกให้เลยตามผลประเมิน'))}
  setTimeout(function(){try{inEl.focus({preventScroll:true})}catch(e){}},60)}
function close(){if(!box)return;box.hidden=true;document.body.classList.remove('tskai-on');fab.setAttribute('aria-expanded','false')}
function send(q){q=String(q||'').trim().slice(0,400);if(!q||busy)return;
  add('u',q);inEl.value='';chips([]);
  if(URGENT.test(q)){add('b',T('This sounds urgent. If your child is in danger call 1669 now. For mental-health support in Thailand call 1323 (24 hours). Please also see a doctor.','เรื่องนี้สำคัญมากค่ะ ถ้าน้องอยู่ในอันตรายโทร 1669 ทันที ถ้าต้องการคนรับฟังเรื่องสุขภาพจิตโทร 1323 ได้ตลอด 24 ชั่วโมง และควรพาน้องไปพบแพทย์นะคะ'));chips(DONE());return}
  if(COURSE_Q.test(q)||/คอร์สเรียนและราคา|Courses & prices/.test(q)){var cr=courseReply(q);add('b',cr.reply,null,cr.extra);chips(DONE());return}
  if(readSlots(q)==='reset'){add('b',T('Sure. Tell me about your child, or tap below.','ได้เลยค่ะ เล่าเรื่องลูกมาได้เลย หรือเลือกด้านล่างค่ะ'));chips(START());return}
  var need=missing();
  if(slots.ws&&!need){busy=true;var wq=add('b',T('Sending your request…','กำลังส่งคำขอ…'));hist.pop();
    sendRequest().then(function(r){wq.remove();var sk=slots.skills.map(function(k){return SKN[k][th()?1:0]}).join(T(' and ',' และ '))||T('all-round','รอบด้าน'),tn=(THN[slots.theme]||THN.animals)[th()?1:0];
      var msg=T('Request '+r.code+': a Worksheet for a '+ageTxt()+' child, to build '+sk+', with '+tn+' pictures.','ขอ Worksheet เฉพาะลูก รหัส '+r.code+' น้อง '+ageTxt()+' อยากฝึก'+sk+' ชอบ'+tn);
      var note=(slots.brand?T('Characters from films or cartoons are copyrighted, so the teacher will draw our own heroes instead. ','ตัวละครจากหนังหรือการ์ตูนมีลิขสิทธิ์ ครูจะใช้ฮีโร่ที่ออกแบบเองแทนนะคะ '):'');
      add('b',note+(r.saved?T('Sent to the teacher. Request code '+r.code+'. The teacher reviews it and makes the Worksheet, then lets you know. Nothing is charged until you confirm.','ส่งคำขอให้ครูแล้วค่ะ รหัสคำขอ '+r.code+' ครูจะตรวจและจัดทำ Worksheet ให้ แล้วแจ้งกลับนะคะ ยังไม่มีค่าใช้จ่ายจนกว่าคุณจะยืนยัน'):
        T('Almost done. Tap the button to send request '+r.code+' to the teacher in chat. The teacher reviews it and makes the Worksheet.','เกือบเสร็จแล้วค่ะ กดปุ่มด้านล่างเพื่อส่งคำขอรหัส '+r.code+' ให้ครูทางแชท ครูจะตรวจและจัดทำ Worksheet ให้ค่ะ')),null,
        '<div class="tskai-btns" style="margin-top:8px"><a href="'+esc(orderLink(msg))+'" target="_blank" rel="noopener">'+esc(r.saved?T('Chat with the teacher','คุยกับครูต่อ'):T('Send to the teacher','ส่งคำขอให้ครู'))+'</a></div>');
      slots.ws=false;chips(DONE());busy=false});return}
  var rule=ruleReply(need),cands=need?[]:candidates(6);
  busy=true;var w=add('b',T('Thinking…','กำลังคิด…'));hist.pop();
  (need==='like'?Promise.reject(new Error('rules')):askLLM(need,cands)).then(function(j){
    var by={};cands.forEach(function(x){by[x.p.sku]=x});
    var pick=need?[]:(Array.isArray(j.skus)?j.skus.map(String).filter(function(s){return by[s]}).slice(0,3).map(function(s){return by[s]}):[]);
    if(!need&&!pick.length)pick=rule.c||[];
    return {reply:j.reply.slice(0,700),cards:pick}})
  .catch(function(){return {reply:rule.reply,cards:rule.c||[]}})
  .then(function(o){w.remove();add('b',o.reply,o.cards);chips(rule.chips);busy=false;setEng()})}

window.TSK_AI={open:open,close:close,site:site,seen:seen};
function start(){build();if(R.last)try{seen(R.last.el,R.last.o)}catch(e){}}
if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
if(/(^|#)ai\b/.test(location.hash))setTimeout(function(){open()},300);
})();
