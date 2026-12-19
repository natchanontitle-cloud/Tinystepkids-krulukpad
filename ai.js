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
var typed=null;/* the language the parent types in wins, so Thai questions get Thai answers on an English page */
function lang(){if(typed)return typed;if(ctx&&ctx.lang)return ctx.lang;var l=ls('tsk-lang');try{l=JSON.parse(l)}catch(e){}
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
  b.innerHTML='💬 '+esc(T('Ask Tiny Smart which one fits best','ถาม Tiny Smart ว่าชิ้นไหนเหมาะกับลูกที่สุด'));
  b.onclick=function(){open(true)};el.appendChild(b);el.appendChild(handoffRow())}

/* ---------- slots: what the chat still needs ---------- */
var slots={age:null,skills:[],all:false,gift:false,g:'',type:'',temper:null,fromTest:false,ws:false,theme:'',brand:false,notes:[],talk:false,ptypes:null};
var SKWORD=[[/ซน|นั่งไม่ติด|นั่งไม่นาน|สมาธิ|วอกแวก|เหม่อ|วางแผน|ลืม|focus|attention|sit still|restless|hyper/i,'EF'],[/อาย|เพื่อน|อารมณ์|โมโห|โวยวาย|ดื้อ|แบ่งปัน|รอคิว|shy|friend|emotion|tantrum/i,'SE'],
 [/พูด|ภาษา|อ่าน|นิทาน|คำศัพท์|อังกฤษ|speak|talk|read|language|english/i,'LN'],[/คณิต|เลข|นับ|ตรรกะ|โค้ด|coding|math|number|logic/i,'LG'],
 [/วาด|ศิลปะ|สร้างสรรค์|ประดิษฐ์|draw|\bart\b|creativ/i,'CR'],[/กล้ามเนื้อ|จับดินสอ|ตัด|ร้อย|ระบาย|pencil|scissor|fine motor/i,'FM']];
/* worries parents mention that need a gentle word beyond toys (never a diagnosis) */
var CONCERNS=[[/ไวต่อแสง|แพ้แสง|แสงจ้า|ตาไม่สู้แสง|light.?sensitiv|bright light/i,'light',['Being sensitive to light is worth checking with an eye doctor. Until then, play in soft light, use matte paper and rest the eyes every 15 minutes.','เรื่องไวต่อแสง ควรพาน้องไปตรวจกับจักษุแพทย์นะคะ ระหว่างนี้ให้เล่นในที่แสงนวลไม่จ้า ใช้กระดาษผิวด้าน และพักสายตาทุก 15 นาทีค่ะ']],
  [/ไวต่อเสียง|เสียงดัง.*(ไม่ชอบ|กลัว)|ปิดหู|sound.?sensitiv|noise/i,'sound',['If loud sounds upset your child, keep play time quiet and short, and mention it to a doctor at the next check-up.','ถ้าน้องไม่ชอบเสียงดัง เล่นในที่เงียบ ช่วงสั้นๆ และเล่าให้หมอฟังตอนตรวจพัฒนาการครั้งหน้านะคะ']],
  [/เรียนเลขไม่ได้|ไม่เข้าใจ(ตัว)?เลข|นับเลขไม่ได้|ไม่ชอบเลข|คณิตไม่ได้|struggl\w* (with )?math|can.?t count/i,'math',['Start with real things before paper: count snacks, toys and stairs together, then move to the games below.','เรื่องตัวเลข เริ่มจากของจริงก่อนนะคะ เช่น นับขนม นับบันได นับของเล่น แล้วค่อยต่อด้วยเกมที่ครูเลือกให้ด้านล่างค่ะ']],
  [/พูดช้า|ยังไม่พูด|พูดไม่ชัด|late talk|speech delay/i,'speech',['For late talking, a check with a doctor or speech therapist helps. Read together daily and name things as you play.','เรื่องพูดช้า ควรปรึกษาหมอหรือนักแก้ไขการพูดนะคะ ระหว่างนี้อ่านนิทานด้วยกันทุกวัน และเรียกชื่อสิ่งของระหว่างเล่นค่ะ']],
  [/ไม่สบตา|ไม่หันตามชื่อ|eye contact/i,'social',['If your child rarely looks at you or turns to their name, please see a developmental doctor. The free development check on this site can help you prepare.','ถ้าน้องไม่ค่อยสบตาหรือไม่หันตามชื่อ ควรพาไปพบกุมารแพทย์พัฒนาการนะคะ ลองทำแบบประเมินพัฒนาการฟรีในเว็บนี้ไว้ก่อนได้ค่ะ']]];
function readConcerns(q){CONCERNS.forEach(function(c){if(c[0].test(q)&&slots.notes.indexOf(c[1])<0)slots.notes.push(c[1])})}
function concernText(){return slots.notes.map(function(k){var c=CONCERNS.filter(function(x){return x[1]===k})[0];return c?c[2][th()?1:0]:''}).filter(Boolean).join('\n')}
function readSlots(q){
  if(/ถามเรื่องใหม่|เริ่มใหม่|start over|new question/i.test(q)){slots=blank();return 'reset'}
  readConcerns(q);var m;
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
  var tys=[[/หนังสือ|book/i,'book'],[/บอร์ดเกม|board/i,'boardgame'],[/worksheet|แบบฝึก/i,'worksheet'],[/ชุดกิจกรรม|ของเล่น|kit|toy/i,'ziplock']].filter(function(t){return t[0].test(q)}).map(function(t){return t[1]});
  if(tys.length){slots.type=tys[0];slots.types=tys}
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
function orderLink(text){var o=(window.TSK_SHOP&&window.TSK_SHOP.order)||'https://m.me/tinystepkidsbykrulukpad';return o+(o.indexOf('?')<0?'?':'&')+'text='+encodeURIComponent(text)}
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
    links:[{t:c?T('Book this course','จองคอร์สนี้'):T('Book / ask in chat','จอง / สอบถามทางแชท'),u:orderLink(msg),chat:1}]}}
/* family talk tips: parent INNR16 type x child temperament, and parent x parent (rules, no AI needed) */
var TALK=(function(){
function L4(t){t=String(t||'').toUpperCase();return /^[EI][SN][TF][JP]$/.test(t)?t:''}
function kidTips(pt,k,kn){pt=L4(pt);if(!pt)return [];var E=pt[0]==='E',N=pt[1]==='N',Tt=pt[2]==='T',J=pt[3]==='J',o=[],v=function(x){return k&&k[x]!=null?k[x]:50};kn=kn||'ลูก';
 if(k){
  if(E&&v('soc')<45)o.push(kn+'เป็นคนคิดก่อนพูด ถามทีละคำถามแล้วรอ 5 วินาที อย่ารีบตอบแทน');
  if(!E&&v('soc')>=60)o.push(kn+'ชอบเล่าและชอบคุย ให้เวลาฟังวันละ 10 นาที ฟังอย่างเดียวก็พอ ไม่ต้องสอน');
  if(Tt&&v('emo')>=60)o.push('ตอน'+kn+'อารมณ์แรง รับความรู้สึกก่อน เช่น "หนูโกรธที่ต้องเลิกเล่นใช่ไหม" แล้วค่อยบอกเหตุผล');
  if(!Tt&&v('emo')>=60)o.push('ตอน'+kn+'ร้องไห้หรือโกรธ ใจเย็นให้ดูเป็นตัวอย่าง รับฟังได้ แต่กฎยังเหมือนเดิม');
  if(J&&v('ada')<45)o.push(kn+'ปรับตัวช้า บอกล่วงหน้า 5 นาทีก่อนเปลี่ยนกิจกรรม และใช้ตารางภาพประจำวัน');
  if(!J&&v('ada')<45)o.push(kn+'ต้องการความแน่นอน ทำกิจวัตรเวลาเดิมทุกวัน แม้ตัวเราจะชอบยืดหยุ่น');
  if(J&&v('ada')>=65)o.push(kn+'ปรับตัวเก่ง ให้เลือกเองบ้าง เช่น เลือกเสื้อหรือเลือกเกม ไม่ต้องคุมทุกขั้น');
  if(v('per')<45)o.push(N?'สั่งทีละข้อ ชัดๆ เป็นรูปธรรม เช่น "เก็บบล็อกใส่กล่องแดง" แทน "เก็บห้องให้เรียบร้อย"':'แบ่งงานเป็นขั้นสั้นๆ แล้วชมความพยายาม ไม่ใช่แค่ผลงาน');
  if(v('act')>=65)o.push('ให้'+kn+'ได้ขยับตัวก่อนนั่งทำ Worksheet หรือฟังนิทาน');
  if(E&&v('sen')>=65)o.push(kn+'ไวต่อเสียงและสิ่งรอบตัว พูดเสียงเบาลง และคุยเรื่องสำคัญในที่เงียบ');
 }
 o.push(Tt?'ชมให้ชัดว่า'+kn+'ทำอะไรดี เช่น "หนูรอคิวได้เก่งมาก" มากกว่าชี้จุดที่ต้องแก้':'ตั้งกฎบ้านสั้นๆ ไม่กี่ข้อ แล้วทำให้เหมือนเดิมทุกวัน ใจดีและหนักแน่นไปพร้อมกัน');
 if(o.length<3)o.push(E?'ชวน'+kn+'ทำกิจกรรมใหม่ๆ ด้วยกัน แต่เว้นช่วงเงียบให้พักด้วย':'ใช้จุดแข็งของคุณ คือเวลาสงบๆ อ่านนิทานหรือต่อบล็อกด้วยกันแบบไม่เร่ง');
 return o.slice(0,3)}
function pairTips(a,b,an,bn){a=L4(a);b=L4(b);if(!a||!b)return [];an=an||'คนแรก';bn=bn||'อีกคน';var o=[],who=function(i,ch){return a[i]===ch?an:bn};
 if(a[0]!==b[0])o.push(who(0,'E')+' (ชอบคิดออกเสียง) ให้เวลา'+who(0,'I')+'คิดก่อนตอบ เรื่องสำคัญคุยตอนลูกหลับ ไม่ต้องตัดสินใจทันที');
 if(a[1]!==b[1])o.push(who(1,'N')+'เล่าภาพรวมและเป้าหมาย '+who(1,'S')+'ช่วยลงรายละเอียดว่าทำอะไรวันไหน แบ่งบทบาทให้ชัด');
 if(a[2]!==b[2])o.push(who(2,'T')+'รับความรู้สึกของ'+who(2,'F')+'ก่อนเสนอทางแก้ ส่วน'+who(2,'F')+'บอกสิ่งที่ต้องการตรงๆ ไม่ต้องให้อีกฝ่ายเดา');
 if(a[3]!==b[3])o.push('ตกลงกฎบ้าน 3 ข้อร่วมกัน เช่น เวลานอน เวลาจอ ขนม '+who(3,'J')+'ดูแลตาราง '+who(3,'P')+'ดูแลเวลาเล่นอิสระ');
 if(a[2]===b[2])o.push(a[2]==='T'?'ทั้งคู่ใช้เหตุผลเก่ง อย่าลืมชมลูกและชมกันเองให้ได้ยิน':'ทั้งคู่ใจดี ตกลงกันให้ชัดว่าใครเป็นคนพูดเรื่องกฎ จะได้ไม่ใจอ่อนทั้งคู่');
 if(a[3]===b[3])o.push(a[3]==='J'?'ทั้งคู่ชอบวางแผน เผื่อเวลาเล่นอิสระให้ลูกบ้าง':'ทั้งคู่ยืดหยุ่น ตั้งกิจวัตรหลัก 2-3 อย่างให้ลูกทำเหมือนเดิมทุกวัน');
 o=o.slice(0,3);o.push('ถ้าเห็นไม่ตรงกัน คุยกันลับหลังลูก ต่อหน้าลูกพูดเป็นทีมเดียวกัน');
 return o}
return {kid:kidTips,pair:pairTips,type:L4}})();
var INNR_URL='https://natchanontitle-cloud.github.io/MBTI-TT/';
var TALK_Q=/สื่อสาร|คุยกับลูก|คุยกันในบ้าน|พ่อกับแม่|พ่อแม่คุย|type ?พ่อแม่|ทะเลาะ|เข้าใจลูก|communicat|talk (to|with) (my )?(child|kid|partner)/i;
function readTypes(q){var out=[],re=/(พ่อ|แม่|ดาด|มัม|dad|mom|mum)?\s*(?:เป็น|is)?\s*\b([EIei][SNsn][TFtf][JPjp])\b/g,m;
  while((m=re.exec(q))&&out.length<2){var t=m[2].toUpperCase(),w=m[1]||'';var who=/พ่อ|dad/i.test(w)?'พ่อ':/แม่|mom|mum|มัม/i.test(w)?'แม่':'';out.push({t:t,who:who})}return out}
function talkReply(){var ps=slots.ptypes,k=slots.temper,kn='น้อง',lines=[];
  ps.forEach(function(p,i){var nm=p.who||('คนที่เป็น '+p.t);lines.push('👤 '+(p.who?p.who+' ('+p.t+')':nm)+' คุยกับ'+kn+':');TALK.kid(p.t,k,kn).forEach(function(x){lines.push('• '+x)})});
  if(ps.length>1){var an=ps[0].who||('คนที่เป็น '+ps[0].t),bn=ps[1].who||('คนที่เป็น '+ps[1].t);if(an===bn){an='คนที่เป็น '+ps[0].t;bn='คนที่เป็น '+ps[1].t}
    lines.push('');lines.push('💞 '+an+' กับ'+bn+' ('+ps[0].t+' × '+ps[1].t+'):');TALK.pair(ps[0].t,ps[1].t,an,bn).forEach(function(x){lines.push('• '+x)})}
  if(!k)lines.push('\nถ้าให้'+kn+'ทำ INNR16 โหมดลูกก่อน ครูจะปรับคำแนะนำให้ตรงนิสัยของ'+kn+'มากขึ้นค่ะ');
  return lines.join('\n')}
var URGENT=/ทำร้ายตัวเอง|อยากตาย|ฆ่าตัวตาย|ชัก|หายใจไม่ออก|ถูกทำร้าย|self.?harm|suicid|seizure/i;

/* ---------- tool: candidates from the shop catalog ---------- */
function candidates(n){
  var sk=null;
  if(ctx&&ctx.skills&&slots.fromTest)sk=ctx.skills;
  else if(slots.skills.length){sk={};SK.forEach(function(k){sk[k]=slots.skills.indexOf(k)>=0?20:75})}
  var r=R.pick({ageY:slots.age,skills:sk,temper:slots.temper});
  var pool=(r.all||r.toys.concat(r.sheets,r.more||[]));
  var seen={},out=[];
  function tOk(p){var t=slots.types&&slots.types.length?slots.types:(slots.type?[slots.type]:[]);return !t.length||t.indexOf(p.type)>=0}
  var many=slots.types&&slots.types.length>1;
  var cap=many?Math.ceil(Math.min(n,3)/slots.types.length):99;
  pool.forEach(function(x){if(out.length>=n)return;var p=x.p;if(!tOk(p))return;
    if(many&&out.filter(function(y){return y.p.type===p.type}).length>=cap&&out.length<Math.min(n,3))return;
    if((!slots.type||many)&&p.type==='worksheet'&&out.filter(function(y){return y.p.type==='worksheet'}).length>=1)return;
    var ser=p.sku.replace(/\s*\d+$/,'');if(seen[ser])return;seen[ser]=1;out.push(x)});
  /* never recommend 0: relax the series rule, then the type the parent asked for */
  function fill(ok){pool.forEach(function(x){if(out.length>=n||out.indexOf(x)>=0||!ok(x))return;out.push(x)})}
  fill(function(x){return tOk(x.p)});
  if(out.length<Math.min(n,3))fill(function(){return true});
  return out}
function nm(p){return th()?(p.name_th||p.name):(p.name||p.name_th)}

/* ---------- reply on rules (also the fallback when the LLM is not reachable) ---------- */
function kidWord(){return slots.g==='b'?T('your son','น้องผู้ชาย'):slots.g==='g'?T('your daughter','น้องผู้หญิง'):T('your child','น้อง')}
function ageTxt(){var y=Math.floor(slots.age),h=slots.age-y>=0.25;return th()?(y?y+' ขวบ':'ไม่ถึงขวบ')+(h&&y?'ครึ่ง':''):(h?y+'½':y)+' years old'}
var START=function(){var sum=(ctx&&(ctx.skills||ctx.temper))?[T('Summarise the result','สรุปผลของน้อง')]:[];return sum.concat(START0())};
var START0=function(){return site==='innr'?[T('Pick for me from the result','เลือกให้เลยตามผลนิสัย'),T('Gift ideas','หาของขวัญ'),T('Focus','อยากฝึกสมาธิ'),T('How to talk with my child','คุยกับลูกตาม type พ่อแม่'),T('Courses & prices','คอร์สเรียนและราคา')]:
  site==='test'?[T('Pick for me from the result','เลือกให้เลยตามผลประเมิน'),T('Books only','ขอแบบหนังสือ'),T('Board games','ขอแบบบอร์ดเกม'),T('Courses & prices','คอร์สเรียนและราคา')]:
  [T('Can\'t sit still','ลูกซน นั่งไม่ติด'),T('Shy, does not talk much','ลูกขี้อาย ไม่กล้าพูด'),T('Practise math','อยากฝึกคณิต'),T('Custom worksheet for my child','ขอ Worksheet เฉพาะลูก'),T('Courses & prices','คอร์สเรียนและราคา')]};
var AGES=function(){return th()?['ต่ำกว่า 2 ขวบ','2 ขวบ','3 ขวบ','4 ขวบ','5 ขวบ','6 ขวบ','7–9 ขวบ','10 ขวบขึ้นไป']:['under 2','2 years','3 years','4 years','5 years','6 years','7-9 years','10+ years']};
var GOALS=function(){return th()?['สมาธิ','อารมณ์และการเข้าหาเพื่อน','ภาษาและการพูด','คณิตและตรรกะ','ความคิดสร้างสรรค์','กล้ามเนื้อมือ','รอบด้าน']:['focus','feelings and friends','speaking and language','math and logic','creativity','fine motor','all-round']};
var DONE=function(){return th()?['ขอแบบหนังสือ','ขอแบบบอร์ดเกม','ขอ Worksheet เฉพาะลูก','คอร์สเรียนและราคา','คุยกับลูกตาม type พ่อแม่','ถามเรื่องใหม่']:['books','board games','Custom worksheet for my child','Courses & prices','start over']};
function ruleReply(need){
  if(need==='like')return {reply:T('What does your child love? I will ask the teacher to use it as the pictures, e.g. dinosaurs, space, heroes, animals.','น้องชอบอะไรคะ ครูจะใช้เป็นภาพในเกมให้น้องอยากทำ เช่น ไดโนเสาร์ อวกาศ ฮีโร่ สัตว์'),chips:th()?['ซูเปอร์ฮีโร่','ไดโนเสาร์','อวกาศ','สัตว์','รถ','ขนม']:['heroes','dinosaurs','space','animals','cars','snacks'],skus:[]};
  if(need==='age')return {reply:(concernText()?concernText()+'\n':'')+(slots.skills.length?T('Got it, I can help. ','เข้าใจค่ะ ครูช่วยเลือกให้ได้ '):T('Happy to help. ','ยินดีช่วยค่ะ '))+T('How old is your child? Each toy suits a different age.','ขอทราบอายุของลูกก่อนนะคะ ของเล่นแต่ละชิ้นเหมาะกับวัยต่างกันค่ะ'),chips:AGES(),skus:[]};
  if(need==='goal')return {reply:T('What would you like '+kidWord()+' ('+ageTxt()+') to get better at? Tap one or tell me in your own words.',kidWord()+' '+ageTxt()+' ตอนนี้อยากให้ลูกเก่งขึ้นเรื่องไหนเป็นพิเศษคะ เลือกได้เลย หรือพิมพ์เล่าก็ได้ค่ะ'),chips:GOALS(),skus:[]};
  var c=candidates(3);if(!c.length)return {reply:T('I could not load the shop list just now. Tap below and the teacher will pick for you in chat.','ตอนนี้ครูยังโหลดรายการสินค้าไม่ได้ กดปุ่มด้านล่าง แล้วครูจะเลือกให้ทางแชทนะคะ'),chips:DONE(),skus:[],c:[],links:[{t:T('Ask the teacher','ถามครูทางแชท'),u:orderLink(T('Please help me pick toys for my '+ageTxt()+' child','ช่วยเลือกของเล่นให้ลูก '+ageTxt()+' หน่อยค่ะ')),chat:1}]};
  var why=slots.skills.length?slots.skills.map(function(k){return SKN[k][th()?1:0]}).join(T(' and ',' และ ')):'';
  var basis=slots.fromTest?T('From the test result, the areas to build are '+why+'.','จากผลประเมิน ด้านที่ควรเสริมคือ'+why):
    (slots.temper&&!slots.skills.length)?T('I matched them to your child\'s play style from INNR16.','เลือกให้เข้ากับนิสัยการเล่นของน้องจากผล INNR16'):why?T('They build '+why+'.','เน้นฝึก'+why):T('They suit this age and build several skills at once.','เหมาะกับวัยนี้และฝึกได้หลายด้านพร้อมกัน');
  var cn=concernText();
  return {reply:T('Here are '+c.length+' picks for '+kidWord()+' ('+ageTxt()+'). '+basis+(cn?'\n'+cn:'')+'\nPlaying together about 15 minutes a day is enough.',
    'ครูเลือกมาให้ '+c.length+' ชิ้น สำหรับ'+kidWord()+'วัย '+ageTxt()+' '+basis+'ค่ะ'+(cn?'\n'+cn:'')+'\nเล่นด้วยกันวันละ 15 นาทีก็พอค่ะ'),chips:DONE(),skus:c.map(function(x){return x.p.sku}),c:c}}

/* ---------- LLM through the shop's Apps Script (optional) ---------- */
var aiOff=false;
function apiUrl(){var s=window.TSK_SHOP||{};if(s.api)return s.api;try{var c=JSON.parse(ls('tsk-shop-v1')||'{}');if(c&&c.api)return c.api}catch(e){}try{var a=JSON.parse(ls('wsgen3-adm')||'{}');return (a.sheet&&a.sheet.url)||''}catch(e){return ''}}
/* AI chat can live in its own Apps Script (window.TSK_SHOP.ai); otherwise the shop's script answers chat too */
function aiUrl(){var s=window.TSK_SHOP||{};if(s.ai)return s.ai;try{var c=JSON.parse(ls('tsk-shop-v1')||'{}');if(c&&c.ai)return c.ai}catch(e){}return apiUrl()}
function engine(){return !aiOff&&aiUrl()?'llm':'rules'}
function askLLM(need,cands,again){
  var u=aiUrl();if(aiOff||!u)return Promise.reject(new Error('off'));
  var sh=window.TSK_SHOP||{},lc={};try{lc=JSON.parse(ls('tsk-shop-v1')||'{}')||{}}catch(e){}
  var body={action:'chat',site:site,lang:lang(),need:need,provider:sh.aiProv||lc.aiProv||'',model:sh.aiModel||lc.aiModel||'',
    courses:COURSES.map(function(c){return {name:c[th()?'th':'en'],sessions:c.n,priceTHB:c.price}}),
    known:{concerns:slots.notes,age:slots.age,focus:slots.skills,allRound:slots.all,gift:slots.gift,type:slots.type,kidWord:kidWord(),temper:slots.temper,fromTest:slots.fromTest},
    msgs:hist.slice(-8),
    cands:cands.map(function(x){return {sku:x.p.sku,name:nm(x.p),type:x.p.type,age:x.f.a+'-'+x.f.b,skills:x.why||[]}})};
  var ctl=window.AbortController?new AbortController():null,tm=setTimeout(function(){if(ctl)ctl.abort()},30000);
  return fetch(u,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body),signal:ctl&&ctl.signal})
    .then(function(r){return r.json()}).then(function(j){clearTimeout(tm);
      if(!j||j.error||typeof j.reply!=='string'){if(j&&/off|forbidden|unknown|limit/.test(String(j.error)))aiOff=true;throw new Error(j&&j.error||'bad')}
      return j})
    .catch(function(e){clearTimeout(tm);if(!again&&!aiOff&&/demand|overload|try again|unavailable|busy/i.test(String(e&&e.message)))return new Promise(function(ok){setTimeout(ok,1500)}).then(function(){return askLLM(need,cands,true)});throw e})}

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
'#tskai .tskai-q.multi button[data-m]::before{content:"";display:inline-block;width:12px;height:12px;margin-right:6px;border:1.5px solid #8B5CF6;border-radius:4px;vertical-align:-1px}'+
'#tskai .tskai-q button[data-m].on{background:#8B5CF6!important;color:#fff!important;border-color:#8B5CF6!important}'+
'#tskai .tskai-q button[data-m].on::before{content:"✓";border-color:#fff;color:#fff;font-size:10px;line-height:11px;text-align:center}'+
'#tskai .tskai-q button.tskai-ok{background:#8B5CF6!important;color:#fff!important;border-color:#8B5CF6!important;font-weight:700!important}'+
'#tskai .tskai-q button.tskai-ok:disabled{opacity:.45;cursor:default}'+
'#tskai a.tskai-cart{display:block;margin:8px 0 2px;padding:10px 12px;border-radius:14px;background:#FFF4D6;color:#5b3a00!important;font-weight:700;text-decoration:none;font-size:14px}'+
'#tskai form{display:flex;gap:8px;padding:10px 12px 12px;background:#fff}'+
'#tskai input{flex:1;min-width:0;font:inherit!important;font-size:15px!important;padding:10px 14px!important;border-radius:999px!important;border:1.5px solid #dcecf7!important;background:#fff!important;color:#2A2340!important;margin:0!important;height:auto!important;width:auto!important}'+
'#tskai form button{font:inherit!important;font-weight:700!important;padding:10px 16px!important;border-radius:999px!important;border:none!important;background:#8B5CF6!important;color:#fff!important;cursor:pointer;width:auto!important;margin:0!important;min-height:0!important}'+
'#tskai .tskai-n{font-size:11px;color:#6b7a86;padding:0 14px 8px;background:#fff}'+
'.tskai-ho{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:8px;font-size:13px;color:#4b5b66}#tskai .tskai-ho{margin:0;padding:0 14px 10px;background:#fff;font-size:12px}'+
'.tskai-ho button{font:inherit!important;font-size:12.5px!important;font-weight:700!important;padding:5px 12px!important;border-radius:999px!important;cursor:pointer;width:auto!important;min-height:0!important;margin:0!important;line-height:1.2!important;box-shadow:none!important;color:#fff!important;border:0!important}'+
'.tskai-ho .l{background:#06C755!important}.tskai-ho .f{background:#0866FF!important}#tskai .tskai-btns a.ho-line{background:#06C755!important;border-color:#06C755!important}#tskai .tskai-btns a.ho-fb{background:#0866FF!important;border-color:#0866FF!important}'+
'#tskai .tskai-rk{font-size:11.5px;font-weight:800;color:#6d3fe0}'+'#tskai .tskai-st{font-size:13px;color:#4b5b66;line-height:1.6}#tskai .tskai-how{margin-top:8px;font-size:12px;color:#4b5b66}#tskai .tskai-how summary{cursor:pointer;font-weight:700;color:#6d3fe0}'+
'#tskai .tskai-sg{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}#tskai .tskai-sg button{all:unset;cursor:pointer;background:#fff;border:1.5px solid #e3dcfb;border-radius:14px;padding:9px 10px;font-size:13px;line-height:1.35;color:#24323c}#tskai .tskai-sg button:hover{border-color:#8B5CF6}#tskai .tskai-sg small{display:block;font-size:11px;font-weight:800;color:#6d3fe0;margin-bottom:2px}'+
'.tskai-toast{position:fixed;left:50%;bottom:130px;transform:translateX(-50%);z-index:2147483647;background:#24323c;color:#fff;padding:10px 16px;border-radius:12px;font-size:14px;max-width:90vw;white-space:pre-wrap}'+
'.tskai-inv{display:inline-flex;align-items:center;gap:6px;margin-top:12px!important;font:inherit!important;font-size:14px!important;font-weight:700!important;padding:10px 16px!important;border-radius:999px!important;border:2px solid #8B5CF6!important;background:#F5F0FF!important;color:#5b2fd6!important;cursor:pointer;width:auto!important;min-height:0!important;box-shadow:none!important}'+
'@media(max-width:560px){#tskai{inset:0;right:0;bottom:0;width:100%;height:100%;border-radius:0}#tskai-fab{padding:8px 14px 8px 8px;font-size:14px}body.tskai-on #tskai-fab{display:none}}';

var fab,box,logEl,chipsEl,inEl,hist=[],busy=false;
function build(){
  if(fab)return;
  var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  fab=document.createElement('button');fab.type='button';fab.id='tskai-fab';fab.setAttribute('aria-haspopup','dialog');fab.setAttribute('aria-expanded','false');
  fab.innerHTML='<span class="tskai-dot" aria-hidden="true">🐣</span><span>'+esc(T('Ask Tiny Smart','ถาม Tiny Smart'))+'</span>';
  if(document.getElementById('cartbtn'))fab.classList.add('up');
  fab.onclick=function(){box.hidden?open():close()};
  box=document.createElement('section');box.id='tskai';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label',T('Tiny Smart chat','แชทTiny Smart'));
  box.innerHTML='<div class="tskai-h"><span class="tskai-dot" style="width:38px;height:38px;border-radius:50%;background:#fff;display:grid;place-items:center;font-size:20px">🐣</span><div><b>'+esc(T('Tiny Smart','Tiny Smart'))+'</b><small class="tskai-e"></small></div><button type="button" class="tskai-x" aria-label="'+esc(T('Close','ปิด'))+'">×</button></div>'+
    '<div class="tskai-log" aria-live="polite"></div><div class="tskai-q"></div>'+
    '<form><input type="text" maxlength="400" autocomplete="off" placeholder="'+esc(T('Tell me about your child…','เล่าเรื่องลูกให้ครูฟัง…'))+'" aria-label="'+esc(T('Message','ข้อความ'))+'"><button type="submit">'+esc(T('Send','ส่ง'))+'</button></form>'+
    '<div class="tskai-n">'+esc(T('Please don\'t type real names or phone numbers. AI suggestions are a guide, not a diagnosis.','ไม่ต้องพิมพ์ชื่อจริงหรือเบอร์โทร คำแนะนำของ AI เป็นแนวทาง ไม่ใช่การวินิจฉัย'))+'</div>';
  box.appendChild(handoffRow());
  document.body.appendChild(fab);document.body.appendChild(box);
  logEl=box.querySelector('.tskai-log');chipsEl=box.querySelector('.tskai-q');inEl=box.querySelector('input');
  box.querySelector('.tskai-x').onclick=close;
  box.querySelector('form').onsubmit=function(e){e.preventDefault();send(inEl.value)};
  chipsEl.onclick=chipTap;
  logEl.onclick=function(e){var sq=e.target.closest('.tskai-sg [data-q]');if(sq){send(sq.getAttribute('data-q'));return}var a=e.target.closest('[data-add]');if(a){var s=a.getAttribute('data-add'),on=!inCart(s);addCart(s,on);a.classList.toggle('in',on);a.textContent=on?T('In cart ✓','อยู่ในตะกร้าแล้ว ✓'):T('Add to cart','ใส่ตะกร้า');return}
    var h=e.target.closest('[data-ho]');if(h){e.preventDefault();h.getAttribute('data-ho')==='line'?goLine():goFb();return}
    var p=e.target.closest('[data-pd]');if(p&&onShop){e.preventDefault();close();location.hash='p='+encodeURIComponent(p.getAttribute('data-pd'))}};
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!box.hidden)close()});
  badge();
}
function badge(){if(!fab)return;var old=fab.querySelector('.tskai-b');if(old)old.remove();
  if(ctx&&(ctx.skills||ctx.temper)&&!hist.length){var s=document.createElement('span');s.className='tskai-b';s.textContent=T('result ready','เห็นผลแล้ว');fab.appendChild(s)}}
/* goal, kind and likes chips can be ticked together; 'all-round', 'any kind', 'not sure' still answer at once */
var ONE=/^(รอบด้าน|แบบไหนก็ได้|ไม่แน่ใจ|สรุปผลของน้อง|all-round|any kind|not sure|Summarise the result)$/;
function multiSet(){return GOALS().concat(PREF(),LIKEC())}
function chips(list){list=list||[];var ms=multiSet(),multi=list.length>2&&list.filter(function(q){return ms.indexOf(q)>=0&&!ONE.test(q)}).length>=2;
  chipsEl.classList.toggle('multi',multi);
  chipsEl.innerHTML=(multi?'<button type="button" class="tskai-ok" data-ok disabled>'+esc(T('Done ✓','ตกลง ✓'))+'</button>':'')+list.map(function(q){var m=multi&&ms.indexOf(q)>=0&&!ONE.test(q);return '<button type="button" '+(m?'data-m':'data-q')+'="'+esc(q)+'">'+esc(q)+'</button>'}).join('');chipsEl.scrollLeft=0}
function chipTap(e){var ok=e.target.closest('[data-ok]');if(ok){var sel=[].map.call(chipsEl.querySelectorAll('[data-m].on'),function(b){return b.getAttribute('data-m')});if(sel.length)send(sel.join(T(', ',' และ ')));return}
  var m=e.target.closest('[data-m]');if(m){m.classList.toggle('on');m.setAttribute('aria-pressed',m.classList.contains('on'));var n=chipsEl.querySelectorAll('[data-m].on').length,okb=chipsEl.querySelector('[data-ok]');okb.disabled=!n;okb.textContent=n?T('Done ('+n+') ✓','ตกลง ('+n+') ✓'):T('Done ✓','ตกลง ✓');return}
  var b=e.target.closest('[data-q]');if(b)send(b.getAttribute('data-q'))}
function getCart(){try{var c=JSON.parse(ls(CART)||'[]');return Array.isArray(c)?c:[]}catch(e){return []}}
function inCart(s){return getCart().some(function(c){return c.sku===s})}
function addCart(s,on){var c=getCart().filter(function(x){return x.sku!==s});if(on)c.push({sku:s,qty:1});
  try{localStorage.setItem(CART,JSON.stringify(c))}catch(e){}
  /* the shop page listens for this to redraw its cart button */
  try{window.dispatchEvent(new StorageEvent('storage',{key:CART}))}catch(e){}}
/* Nat: the picks go straight into the basket, the parent only has to confirm (or untick) */
function autoCart(cards){var n=0;(cards||[]).forEach(function(x){if(x&&x.p&&!inCart(x.p.sku)){addCart(x.p.sku,true);n++}});return n}
function cartNote(cards){if(!cards||!cards.length)return '';autoCart(cards);var n=getCart().length;
  return '<a class="tskai-cart" href="'+HUB+'#cart">🛒 '+esc(T('Added to your basket ('+n+' items). Untick anything you don\'t want, then confirm →','ใส่ตะกร้าให้แล้ว '+n+' ชิ้น ไม่เอาชิ้นไหนกดเอาออกได้ แล้วกดยืนยันสั่งซื้อ →'))+'</a>'}
function card(x,rank){var p=x.p,f=x.f,img=p.img?(/^(data:|https?:)/.test(p.img)?p.img:HUB+p.img):'';
  var why=(x.why||[]).map(function(k){return SKN[k][th()?1:0]}).join(', ');
  var url=HUB+'#p='+encodeURIComponent(p.sku);
  return '<div class="tskai-c"><div class="tskai-i">'+(img?'<img src="'+esc(img)+'" alt="" loading="lazy">':(EMO[p.type]||'🎁'))+'</div><div class="tskai-cb">'+(rank?'<span class="tskai-rk">'+(['🥇','🥈','🥉'][rank-1]||'')+' '+esc(T('No. '+rank,'อันดับ '+rank))+'</span>':'')+'<b>'+esc(nm(p))+'</b>'+
    '<small>'+esc(TYPEN[p.type]?TYPEN[p.type][th()?1:0]:p.type)+' · '+esc(T('age ','อายุ '))+f.a+'–'+f.b+esc(T(' yrs',' ปี'))+(why?' · '+esc(T('builds ','เสริม'))+esc(why):'')+'</small>'+
    '<div class="tskai-btns"><a href="'+esc(url)+'" data-pd="'+esc(p.sku)+'"'+(onShop?'':' target="_blank" rel="noopener"')+'>'+esc(T('View','ดูสินค้า'))+'</a>'+
    '<button type="button" data-add="'+esc(p.sku)+'"'+(inCart(p.sku)?' class="in"':'')+'>'+esc(inCart(p.sku)?T('In cart ✓','อยู่ในตะกร้าแล้ว ✓'):T('Add to cart','ใส่ตะกร้า'))+'</button></div></div></div>'}
function add(r,t,cards,extra){hist.push({r:r,t:t});var el=document.createElement('div');el.className='tskai-m '+r;el.textContent=t;if(extra){var x=document.createElement('div');x.innerHTML=extra;el.appendChild(x)}
  if(cards&&cards.length){var w=document.createElement('div');w.className='tskai-cards';w.innerHTML=cards.map(function(x,i){return card(x,i+1)}).join('');el.appendChild(w)}
  logEl.appendChild(el);logEl.scrollTop=r==='u'?logEl.scrollHeight:Math.max(0,el.offsetTop-logEl.offsetTop-8);return el}
function setEng(){box.querySelector('.tskai-e').textContent=engine()==='llm'?T('AI connected · picks from the shop','เชื่อม AI แล้ว · เลือกจากสินค้าในร้าน'):T('Smart rules · picks from the shop','โหมดกฎอัจฉริยะ · เลือกจากสินค้าในร้าน')}
function greetText(){
  fromCtx();
  var f=slots.skills.map(function(k){return SKN[k][th()?1:0]}).join(T(' and ',' และ '));
  if(site==='test'&&slots.fromTest)return {reply:T('Hi, I\'m Tiny Smart, Kru Lukpad\'s helper. I can see your child\'s test result. The areas to support most are '+f+'. Shall I pick toys and books for that?','สวัสดีค่ะ Tiny Smart ผู้ช่วยของครูลูกปัทค่ะ ครูเห็นผลประเมินของน้องแล้ว ด้านที่ควรเสริมมากที่สุดคือ'+f+' ให้ครูเลือกของเล่นและหนังสือที่ช่วยด้านนี้ไหมคะ'),chips:START()};
  if(site==='innr'&&slots.temper)return {reply:T('Hi, I\'m Tiny Smart, Kru Lukpad\'s helper. I can see your child\'s INNR16 play style. Shall I pick toys that suit how they like to play?','สวัสดีค่ะ Tiny Smart ผู้ช่วยของครูลูกปัทค่ะ ครูเห็นผลนิสัยการเล่นของน้องจาก INNR16 แล้ว ให้ครูเลือกของเล่นที่เข้ากับนิสัยน้องไหมคะ'),chips:START()};
  return {reply:T('Hi, I\'m Tiny Smart, Kru Lukpad\'s helper. Tell me your child\'s age and what you\'d like them to get better at, and I\'ll pick toys, books and Worksheets from the shop.','สวัสดีค่ะ Tiny Smart ผู้ช่วยของครูลูกปัทค่ะ เล่าเรื่องลูกให้ครูฟังได้เลย เช่น อายุ และเรื่องที่อยากให้ลูกเก่งขึ้น ครูจะเลือกของเล่น หนังสือ และ Worksheet จากร้านให้ค่ะ'),chips:START()};
}
function greet(){var g=greetText(),sg=SUGGEST();
  add('b',g.reply,null,'<div class="tskai-sg">'+sg.map(function(c){return '<button type="button" data-q="'+esc(c[1])+'"><small>'+esc(c[0])+'</small>'+esc(c[1])+'</button>'}).join('')+'</div>');chips(g.chips)}
/* start cards: a label and an example the parent can tap */
var SUGGEST=function(){var r=slots.fromTest||slots.temper;return th()?
  (r?[['สรุปผล','สรุปผลของน้อง']]:[]).concat([[r?'จากผลของน้อง':'หาของเล่น',r?pickWord():'ลูก 4 ขวบ นั่งไม่ติด'],['อยากได้แบบ','ขอแบบหนังสือ'],['ฝึกทักษะ','อยากฝึกคณิต'],['Worksheet','ขอ Worksheet เฉพาะลูก'],['เรียนกับครู','คอร์สเรียนและราคา'],['ครอบครัว','คุยกับลูกตาม type พ่อแม่']]).slice(0,6):
  (r?[['Summary','Summarise the result']]:[]).concat([[r?'From the result':'Find toys',r?pickWord():'4 years old, can\'t sit still'],['Kind','books'],['Skills','Practise math'],['Worksheet','Custom worksheet for my child'],['Classes','Courses & prices'],['Family','How to talk with my child']]).slice(0,6)};
function pickWord(){return T('Pick for me from the result',site==='innr'?'เลือกให้เลยตามผลนิสัย':'เลือกให้เลยตามผลประเมิน')}
function open(fromInvite){build();box.hidden=false;document.body.classList.add('tskai-on');fab.setAttribute('aria-expanded','true');setEng();
  if(!hist.length){greet();badge()}
  if(fromInvite&&hist.length<=1&&(slots.fromTest||slots.temper)&&slots.age!=null){send(pickWord())}
  setTimeout(function(){try{inEl.focus({preventScroll:true})}catch(e){}},60)}
function close(){if(!box)return;box.hidden=true;document.body.classList.remove('tskai-on');fab.setAttribute('aria-expanded','false')}
/* ---------- one turn of the chat, without the page ----------
 * turn(q) decides what to do; finish() and wsDone() build the reply. send() below draws it in the web chat,
 * and the LINE / Messenger bot (bot/ folder) runs the same code headless in the shop's Apps Script. */
function blank(){return {age:null,skills:[],all:false,gift:false,g:'',type:'',temper:null,fromTest:false,ws:false,theme:'',brand:false,notes:[],talk:false,ptypes:null,types:null,prefAsked:false,likeAsked:false,likeTxt:'',rid:''}}
/* "summarise my child's result" in plain words (never a diagnosis) */
var SUM_Q=/สรุป|อธิบายผล|แปลผล|ผล(ประเมิน|ทดสอบ)?(ของ(น้อง|ลูก))?(เป็น)?(ยังไง|อย่างไร|ว่าไง|หมายความว่า)|summar|explain (the |my )?result|what does the result mean/i;
var TIP={FM:['Play with play-dough, threading beads and tearing paper.','ปั้นดินน้ำมัน ร้อยลูกปัด ฉีกกระดาษ ช่วยให้มือแข็งแรง'],EF:['Short games with turns and simple rules, 10 minutes at a time.','เล่นเกมที่ต้องรอคิวและมีกติกาง่ายๆ ครั้งละ 10 นาที'],
  LG:['Count and sort real things: snacks, socks, toy cars.','นับและแยกของจริง เช่น ขนม ถุงเท้า รถของเล่น'],LN:['Read a story together every day and ask "what happens next?"','อ่านนิทานด้วยกันทุกวัน แล้วถามว่า "ต่อไปจะเป็นยังไง"'],
  CR:['Free drawing and building with no right answer.','วาดรูปอิสระ ต่อบล็อกแบบไม่มีถูกผิด'],SE:['Name feelings together and practise sharing in play.','ช่วยน้องเรียกชื่ออารมณ์ และฝึกแบ่งปันระหว่างเล่น']};
var TEMP={act:[['very active, learns by moving','ชอบขยับตัว เรียนรู้ผ่านการเคลื่อนไหว'],['calm, enjoys sitting play','นิ่ง ชอบเล่นแบบนั่งทำ']],ada:[['adapts quickly to change','ปรับตัวกับสิ่งใหม่ได้เร็ว'],['needs time with change, likes routine','ต้องใช้เวลาปรับตัว ชอบกิจวัตรเดิม']],
  emo:[['feels things strongly','อารมณ์แรง รู้สึกเต็มที่'],['steady and easy-going','อารมณ์มั่นคง สบายๆ']],sen:[['notices sounds, light and textures','ไวต่อเสียง แสง และสัมผัส'],['not bothered by noise or mess','ไม่ค่อยรำคาญเสียงหรือความวุ่นวาย']],
  soc:[['loves playing with others','ชอบเล่นกับคนอื่น'],['prefers playing alone or with one friend','ชอบเล่นคนเดียวหรือกับเพื่อนสนิทคนเดียว']],per:[['sticks with a task','ทำอะไรได้นาน ไม่ยอมแพ้ง่าย'],['moves on quickly, likes short tasks','เปลี่ยนกิจกรรมเร็ว ชอบงานสั้นๆ']]};
function summaryReply(){var sk=ctx&&ctx.skills,tp=ctx&&ctx.temper,L=[];
  if(!sk&&!tp)return {reply:T('I can\'t see a result yet. Take the free development check (or INNR16 child mode) and I will explain it in plain words.','ตอนนี้ Tiny Smart ยังไม่เห็นผลของน้องค่ะ ลองทำแบบประเมินพัฒนาการฟรี (หรือ INNR16 โหมดลูก) ก่อน แล้ว Tiny Smart จะสรุปผลเป็นภาษาง่ายๆ ให้ค่ะ'),
    links:[{t:T('Free development check','ทำแบบประเมินฟรี'),u:'https://natchanontitle-cloud.github.io/Tinysteptest/'},{t:'INNR16',u:INNR_URL}],chips:START()};
  if(sk){var ks=SK.filter(function(k){return sk[k]!=null}),nm_=function(k){return SKN[k][th()?1:0]+' ('+Math.round(sk[k])+')'};
    var good=ks.filter(function(k){return sk[k]>=70}),mid=ks.filter(function(k){return sk[k]>=50&&sk[k]<70}),low=ks.filter(function(k){return sk[k]<50}).sort(function(a,b){return sk[a]-sk[b]});
    L.push(T('Summary of '+kidWord()+'\'s result'+(slots.age!=null?' ('+ageTxt()+')':'')+', scores out of 100:','สรุปผลประเมินของ'+kidWord()+(slots.age!=null?' (วัย '+ageTxt()+')':'')+' คะแนนเต็ม 100 ค่ะ'));
    if(good.length)L.push('🌟 '+T('Strong: ','ทำได้ดี: ')+good.map(nm_).join(', '));
    if(mid.length)L.push('🙂 '+T('On track: ','ตามวัย: ')+mid.map(nm_).join(', '));
    if(low.length){L.push('🌱 '+T('Worth supporting: ','ควรเสริม: ')+low.map(nm_).join(', '));
      low.slice(0,2).forEach(function(k){L.push('   • '+SKN[k][th()?1:0]+': '+TIP[k][th()?1:0])})}
    else L.push(T('No area is low right now. Keep playing together to keep it up.','ยังไม่มีด้านไหนต่ำ เล่นด้วยกันสม่ำเสมอเพื่อรักษาไว้นะคะ'))}
  if(tp){var ds=['act','ada','emo','sen','soc','per'].filter(function(k){return tp[k]!=null&&Math.abs(tp[k]-50)>=15});
    if(ds.length){L.push((sk?'\n':'')+'🎈 '+T('Play style (INNR16): ','สไตล์การเล่นจาก INNR16: ')+ds.map(function(k){return TEMP[k][tp[k]>=50?0:1][th()?1:0]}).join(T('; ',' · ')))}
    else L.push('🎈 '+T('Play style (INNR16): balanced, enjoys many kinds of play.','สไตล์การเล่นจาก INNR16: สมดุล เล่นได้หลายแบบ'))}
  L.push('\n'+T('This is a guide from the test, not a diagnosis. If something worries you, please see a paediatrician.','ผลนี้เป็นแนวทางจากแบบทดสอบ ไม่ใช่การวินิจฉัย ถ้ากังวลเรื่องไหน ปรึกษากุมารแพทย์ได้นะคะ'));
  return {reply:L.join('\n'),chips:[pickWord()].concat(DONE()).slice(0,6)}}
/* ---------- everyday questions answered without the AI (rules mode is what most visitors get) ---------- */
var TEST_URL='https://natchanontitle-cloud.github.io/Tinysteptest/';
function chatLinks(msg){return [{t:'💚 LINE',u:'https://line.me/ti/p/gGR4BdBC1w'},{t:'💙 Messenger',u:orderLink(msg||T('Hello, I have a question','สวัสดีค่ะ มีเรื่องอยากสอบถามค่ะ'))}]}
/* Thai / English words parents use for products, mapped to words in product names */
var PWORD=[[/แทนแกรม|tangram/i,/tangram/i],[/ซูโดกุ|sudoku/i,/sudoku/i],[/เขาวงกต|maze/i,/maze/i],[/นิทาน|story/i,/story/i],[/ระบายสี|colou?ring|painting/i,/colou?r|paint/i],
  [/ตัดแปะ|ตัด ?ติด|cut/i,/cut/i],[/จิ๊กซอ|จิกซอ|jigsaw|puzzle/i,/jigsaw/i],[/อังกฤษ|english|vocab|คำศัพท์/i,/english|vocab|alphabet/i],[/ไม้ไอติม|popsicle/i,/popsicle/i],
  [/บอร์ดเกม|board ?game/i,/boardgame|cardgame|game$/i],[/การ์ด|card/i,/card/i],[/ตาชั่ง|น้ำหนัก|weight/i,/weight/i],[/ลากเส้น|tracing/i,/tracing/i],[/โค้ด|coding/i,/coding/i],
  [/นาฬิกา|clock/i,/clock/i],[/เงิน|money/i,/money/i],[/เศษส่วน|fraction/i,/fraction/i],[/ตรรกะ|logic/i,/logic/i],[/การฟัง|ฟัง|listening/i,/การฟัง|listen/i],[/รูปทรง|shape/i,/shape/i],[/จับคู่|matching/i,/match/i]];
function findProducts(q){var ps=(window.TSK_PRODUCTS||[]).filter(function(p){return p&&!p.hide}),lq=q.toLowerCase(),hit=[];
  ps.forEach(function(p){var n=(p.name||'').toLowerCase(),nt=(p.name_th||'').toLowerCase(),sk=p.sku.toLowerCase(),ok=false;
    if(sk.length>=3&&new RegExp('(^|[^a-z0-9])'+sk.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^a-z0-9])').test(lq))ok=true;
    if(!ok&&n.length>=5&&lq.indexOf(n)>=0)ok=true;if(!ok&&nt.length>=3&&lq.indexOf(nt)>=0)ok=true;
    if(!ok)PWORD.forEach(function(w){if(w[0].test(q)&&w[1].test(p.name+' '+(p.name_th||'')))ok=true});
    if(ok)hit.push(p)});
  return hit}
function asCards(list){var age=slots.age!=null?slots.age:5;var all={};try{R.pick({ageY:age}).all.forEach(function(x){all[x.p.sku]=x})}catch(e){}
  return list.map(function(p){return all[p.sku]||{p:p,f:R.guess(p.sku),why:[]}})}
var FAQ=[
 [/^(สวัสดี|หวัดดี|ดีจ้า|ดีค่ะ|ดีครับ|hello|hi|hey)(\s.{0,12})?$/i,function(){var g=greetText();return {reply:g.reply,chips:g.chips}}],
 [/^(ขอบคุณ|ขอบใจ|thank|thx|ok|โอเค|ได้เลย)/i,function(){return {reply:T('You\'re welcome! Anything else about your child, toys or Worksheets, just ask.','ยินดีค่ะ 😊 มีเรื่องอื่นเกี่ยวกับน้อง ของเล่น หรือ Worksheet ถามต่อได้เลยนะคะ'),chips:DONE()}}],
 [/ทำอะไรได้|ช่วยอะไรได้|ใช้ยังไง|what can you do|how do(es)? (this|you) work|^help$/i,function(){return {reply:T('I can:\n• summarise your child\'s test result\n• pick toys, books and Worksheets by age and skills, ranked 1-2-3\n• answer how to order, pay and get delivery\n• tell you about courses with Kru Lukpad\n• give tips for talking with your child by INNR16 type\n• pass a custom Worksheet request to the teacher',
   'Tiny Smart ช่วยได้แบบนี้ค่ะ\n• สรุปผลประเมินของน้องเป็นภาษาง่ายๆ\n• เลือกของเล่น หนังสือ Worksheet ตามวัยและทักษะ เรียงอันดับ 1-2-3\n• ตอบวิธีสั่งซื้อ ชำระเงิน และจัดส่ง\n• บอกคอร์สเรียนกับครูลูกปัทและราคา\n• แนะนำวิธีคุยกับลูกตาม type INNR16 ของพ่อแม่\n• ส่งคำขอ Worksheet เฉพาะลูกให้ครู'),chips:START()}}],
 [/ครูลูกปัท|tiny ?steps? ?kids|ร้าน(นี้)?(คือ|ขาย|ทำ)|เป็นใคร|who are you|about (you|the shop)/i,function(){return {reply:T('Tiny Step Kids by Kru Lukpad helps children grow through play: toys, books and Worksheets matched to each child\'s development, plus courses with the teacher. Our checks follow CDC milestones (2-6 years) and SDQ (7-15 years). I\'m Tiny Smart, the shop\'s helper.',
   'Tiny Step Kids by ครูลูกปัท ช่วยให้เด็กพัฒนาผ่านการเล่นค่ะ มีของเล่น หนังสือ และ Worksheet ที่เลือกให้ตรงกับพัฒนาการของเด็กแต่ละคน และมีคอร์สเรียนกับครู แบบประเมินอ้างอิง CDC Milestones (2–6 ปี) และ SDQ (7–15 ปี) ส่วน Tiny Smart คือผู้ช่วยของร้านค่ะ'),
   links:[{t:T('Free development check','ทำแบบประเมินฟรี'),u:TEST_URL}],chips:START()}}],
 [/สั่ง(ซื้อ|ของ)?.{0,6}(ยังไง|อย่างไร|ที่ไหน|ได้ไหม|ได้มั้ย)|วิธีสั่ง|ซื้อ(ยังไง|ที่ไหน|ได้ที่)|how (do i |to |can i )?(order|buy)/i,function(){return {reply:T('How to order:\n1. Tap "Add to cart" on the products you like\n2. Open the cart, fill in name, phone and address\n3. Pay and attach the slip, then send\nWe check the payment and ship. Online Worksheets open in "My orders" after the check. You can also order in chat.',
   'วิธีสั่งซื้อค่ะ\n1. กด "ใส่ตะกร้า" ที่สินค้าที่ชอบ\n2. เปิดตะกร้า กรอกชื่อ เบอร์โทร และที่อยู่\n3. ชำระเงิน แนบสลิป แล้วกดส่ง\nทีมตรวจยอดแล้วจัดส่งให้ ส่วน Worksheet แบบออนไลน์ จะเปิดพิมพ์ได้ใน "คำสั่งซื้อของฉัน" หลังตรวจยอดค่ะ หรือจะสั่งทางแชทก็ได้นะคะ'),
   links:[{t:T('Go to the shop','ไปที่ร้าน'),u:R.HUB+'#shop'}].concat(chatLinks(T('I would like to order','สนใจสั่งซื้อค่ะ'))),chips:DONE()}}],
 [/จ่าย|โอน|ชำระ|พร้อมเพย์|promptpay|เก็บเงินปลายทาง|ปลายทาง|\bpay|payment|transfer/i,function(){var pay=window.TSK_SHOP&&window.TSK_SHOP.pay;return {reply:(pay?T('How to pay:\n','วิธีชำระเงินค่ะ\n')+pay:T('Payment details appear in the cart when you order, or the teacher sends them in chat.','รายละเอียดการชำระเงินจะขึ้นในตะกร้าตอนสั่งซื้อ หรือครูจะส่งให้ทางแชทค่ะ'))+T('\nAfter paying, attach the slip in the cart so we can check it quickly.','\nโอนแล้วแนบสลิปในตะกร้า ทีมจะตรวจให้เร็วขึ้นค่ะ'),links:chatLinks(T('Asking about payment','สอบถามเรื่องการชำระเงินค่ะ')),chips:DONE()}}],
 [/ค่าส่ง|จัดส่ง|ส่ง(ของ|สินค้า)?(กี่วัน|ยังไง|ฟรี|ทาง|ถึง)|กี่วัน(ถึง|ได้)|เลขพัสดุ|tracking|shipping|delivery|deliver/i,function(){return {reply:T('Physical items are posted after we check your payment; the tracking number appears in "My orders". Online Worksheets need no shipping: print them from "My orders". For delivery cost and time to your area, ask the teacher in chat.',
   'สินค้าที่เป็นของจริง ทีมจะจัดส่งหลังตรวจยอดเงิน และใส่เลขพัสดุไว้ใน "คำสั่งซื้อของฉัน" ค่ะ ส่วน Worksheet ออนไลน์ไม่ต้องรอส่ง พิมพ์ได้เองจาก "คำสั่งซื้อของฉัน" ค่าส่งและระยะเวลาไปถึงบ้าน สอบถามครูทางแชทได้เลยค่ะ'),links:chatLinks(T('Asking about delivery','สอบถามเรื่องการจัดส่งค่ะ')),chips:DONE()}}],
 [/ติดต่อ|เบอร์โทร|ไลน์|line ?id|เพจ|facebook|เฟส|contact|ทักครู|คุยกับครู|คุยกับคน|แอดมิน|admin/i,function(){return {reply:T('You can reach Kru Lukpad\'s team here:','ติดต่อทีมครูลูกปัทได้ทางนี้เลยค่ะ'),links:chatLinks(),chips:DONE()}}],
 [/(FM|EF|LG|LN|CR|SE)\b|ทักษะ.{0,10}(อะไร|หมายถึง|มีกี่|ด้านไหน)|6 ?ด้าน|six skills/i,function(){return {reply:T('We look at 6 skills:\n• FM fine motor (hands, pencil, scissors)\n• EF focus and planning\n• LG logic and math\n• LN language\n• CR creativity\n• SE feelings and getting along',
   'ร้านดู 6 ทักษะค่ะ\n• FM กล้ามเนื้อมือ (จับดินสอ ใช้กรรไกร)\n• EF สมาธิและการวางแผน\n• LG ตรรกะและคณิต\n• LN ภาษา\n• CR ความคิดสร้างสรรค์\n• SE อารมณ์และการเข้าสังคม'),chips:START()}}],
 [/worksheet.{0,12}(คือ|อะไร|ยังไง|พิมพ์|ปริ้น|print)|(พิมพ์|ปริ้น).{0,8}(worksheet|แบบฝึก)|what (is|are) (a )?worksheet/i,function(){return {reply:T('Worksheets are printable activity sets made for each age and skill. Physical sets are posted to you; online sets open in "My orders" after payment and you print them at home. The teacher can also make a set just for your child.',
   'Worksheet คือชุดกิจกรรมสำหรับพิมพ์ ทำตามวัยและทักษะค่ะ แบบส่งของจะจัดส่งให้ถึงบ้าน แบบออนไลน์จะเปิดพิมพ์ได้ใน "คำสั่งซื้อของฉัน" หลังชำระเงิน และครูทำชุดเฉพาะของน้องได้ด้วยค่ะ'),chips:DONE()}}],
 [/^(แบบประเมิน|แบบทดสอบ|ทำแบบ|ประเมินพัฒนาการ|ทดสอบ|assessment|test)|ทำแบบ(ประเมิน|ทดสอบ)|ทำ(การ)?ทดสอบ|อยาก(ให้ลูก)?(ทำ)?(ทดสอบ|ประเมิน)|ประเมินลูก|ทดสอบ(ให้)?ลูก|แบบประเมิน.{0,8}(ที่ไหน|ยังไง|ฟรี)/i,function(){return {reply:T('The development check is free and takes about 10 minutes. INNR16 child mode shows how your child likes to play. After either one I can explain the result and pick toys.',
   'แบบประเมินพัฒนาการฟรี ใช้เวลาประมาณ 10 นาทีค่ะ ส่วน INNR16 โหมดลูก จะบอกสไตล์การเล่นของน้อง ทำเสร็จแล้ว Tiny Smart สรุปผลและเลือกของเล่นให้ได้เลยค่ะ'),links:[{t:T('Free development check','ทำแบบประเมินฟรี'),u:TEST_URL},{t:'INNR16',u:INNR_URL}],chips:DONE()}}]
];
function faq(q){for(var i=0;i<FAQ.length;i++)if(FAQ[i][0].test(q))return FAQ[i][1](q);
  /* a product they named: show it with price */
  if(!/อายุ|ขวบ|ปี|เดือน|อยากฝึก|อยากให้/.test(q)){var hit=findProducts(q);
    if(hit.length&&hit.length<=12){var cs=asCards(hit.slice(0,4)),priced=hit.filter(function(p){return p.price}).length;
      return {reply:T('Yes, we have '+hit.length+' item'+(hit.length>1?'s':'')+' like that. '+(priced?'Prices are on the cards.':'Prices are not online yet: tap to ask the teacher.'),'มีค่ะ ร้านมี '+hit.length+' ชิ้นที่ตรงกัน '+(priced?'ราคาอยู่บนการ์ดเลยค่ะ':'ราคายังไม่ได้ลงเว็บ กดถามครูทางแชทได้เลยค่ะ'))+T(' Tell me your child\'s age and I will say which fits best.',' บอกอายุน้องมาได้ เดี๋ยวช่วยดูว่าชิ้นไหนเหมาะที่สุดค่ะ'),
        cards:cs,links:priced?null:chatLinks(T('Asking the price of ','ขอสอบถามราคา ')+hit.slice(0,4).map(function(p){return p.name}).join(', ')),chips:DONE()}}}
  return null}
/* A parent describing behaviour (anger, not listening, hurting self...) gets listened to first:
   reflect, one or two things to try, an ABC-style follow-up, the free check, and a professional when the child gets hurt.
   Products come only when the parent asks. Never a diagnosis. */
var BEHAVE=[[/ดื้อ|ไม่ฟัง|ไม่เชื่อฟัง|ต่อต้าน|won.?t listen|defian|stubborn/i,['not listening','ดื้อ ไม่ค่อยฟัง']],
  [/ไม่ได้ดั[่ง]ใจ|ไม่ได้อย่างใจ|โมโห|อาละวาด|กรี๊ด|ร้องไห้ไม่หยุด|ลงไปนอนดิ้น|ขว้าง|โยนของ|tantrum|meltdown|angry|temper/i,['big anger when things don\'t go their way','โมโหหรืออาละวาดเวลาไม่ได้ดั่งใจ']],
  [/คุมอารมณ์(ตัวเอง)?ไม่|อารมณ์ร้อน|อารมณ์แปรปรวน|อารมณ์ขึ้นลง|can.?t control (his|her|their) (emotions|feelings)/i,['finding it hard to calm down','ยังคุมอารมณ์ตัวเองได้ไม่ค่อยดี']],
  [/ถามซ้ำ|พูดซ้ำ|ทำซ้ำๆ|repeat(s|ed)? (the same )?question/i,['asking the same question again and again','ถามคำถามซ้ำๆ']],
  [/ไม่นิ่ง|อยู่ไม่สุข|สมาธิสั้น|วอกแวกมาก|hyper/i,['hard to stay still','อยู่ไม่นิ่ง']],
  [/ตีเพื่อน|กัดเพื่อน|ผลักเพื่อน|ตีคนอื่น|ทำร้ายคนอื่น|hits? (other|friends)|bites? (other|friends)/i,['hurting others when upset','ตีหรือทำร้ายคนอื่นเวลาไม่พอใจ']],
  [/ทำร้าย(ร่างกาย|ตัวเอง)|ตีตัวเอง|โขกหัว|เอาหัวโขก|กัดตัวเอง|หยิกตัวเอง|ข่วนตัวเอง|hurts? (him|her|them)sel|hits? (him|her|them)sel|bang(s|ing)? (his|her|their) head/i,['hurting themselves when angry','ทำร้ายร่างกายตัวเองเวลาโกรธ'],'self']];
var ABC=function(){return th()?['มักเกิดตอนถูกห้าม','ตอนเหนื่อยหรือหิว','ตอนต้องเลิกเล่น','เกิดได้ทุกเวลา','ทำแบบประเมินอารมณ์และพฤติกรรม','ดูของเล่นช่วยเรื่องอารมณ์']:['Usually when told no','When tired or hungry','When play has to stop','Any time','Take the emotion & behaviour check','Show toys for feelings']};
function behave(q){
  if(slots.lastQ==='abc'){slots.lastQ='';
    if(/ดูของเล่น|ของเล่นช่วย|show toys/i.test(q)){if(slots.skills.indexOf('SE')<0)slots.skills.push('SE');return null}
    if(/ทำแบบประเมิน|take the/i.test(q))return {reply:T('The free check takes about 10 minutes. The result shows what to support first and stays on your device.','แบบประเมินใช้เวลาประมาณ 10 นาทีค่ะ ผลจะบอกว่าควรช่วยเรื่องไหนก่อน และเก็บไว้ในเครื่องของคุณเท่านั้น'),links:[{t:T('Open the free check','เปิดแบบประเมินฟรี'),u:TEST_URL}],chips:[T('Show toys for feelings','ดูของเล่นช่วยเรื่องอารมณ์'),T('Courses & prices','คอร์สเรียนและราคา')]};
    var tip=/ห้าม|told no|no\b/i.test(q)?T('When you have to say no, offer two choices you are fine with ("red cup or blue cup?") and say what they CAN do. Stay calm and keep the rule the same every time.','เวลาต้องห้าม ลองให้เลือก 2 ทางที่เรารับได้ เช่น "แก้วแดงหรือแก้วฟ้า" และบอกสิ่งที่ "ทำได้" แทนคำว่า "ห้าม" พูดเสียงนิ่งๆ และใช้กฎเดิมทุกครั้งค่ะ')
      :/เหนื่อย|หิว|ง่วง|tired|hungry/i.test(q)?T('Feelings explode more when tired or hungry. Keep meals and naps at regular times, and keep big asks for after a snack or a rest.','เด็กอารมณ์ระเบิดง่ายขึ้นตอนเหนื่อยหรือหิว ลองจัดเวลากินและนอนให้สม่ำเสมอ และเลี่ยงขอให้ทำเรื่องยากตอนก่อนกินหรือก่อนนอนค่ะ')
      :/เลิกเล่น|หยุดเล่น|stop/i.test(q)?T('Give a warning before play ends: "5 more minutes", then a timer the child can see. A small "goodbye toys" routine helps too.','บอกล่วงหน้าก่อนเลิกเล่น เช่น "อีก 5 นาทีนะ" แล้วตั้งนาฬิกาให้น้องเห็น ทำพิธีเล็กๆ อย่าง "บ๊ายบายของเล่น" ช่วยให้เปลี่ยนกิจกรรมง่ายขึ้นค่ะ')
      :T('Write down for one week when it happens, what came just before, and what happened after. Patterns usually show up, and it helps a lot if you talk to a specialist.','ลองจดสัก 1 สัปดาห์ค่ะ ว่าเกิดตอนไหน ก่อนหน้านั้นเกิดอะไร และหลังจากนั้นเราทำยังไง มักจะเห็นรูปแบบ และช่วยได้มากเวลาไปปรึกษาผู้เชี่ยวชาญค่ะ');
    return {reply:T('I see. ','เข้าใจแล้วค่ะ ')+tip+'\n'+T('If it keeps happening, Kru Lukpad offers a 1.5-hour consultation for families.','ถ้ายังเกิดบ่อย ครูลูกปัทมีบริการปรึกษาครอบครัว 1.5 ชั่วโมงค่ะ'),
      links:[{t:T('Free emotion & behaviour check','แบบประเมินอารมณ์และพฤติกรรม (ฟรี)'),u:TEST_URL}].concat(chatLinks(T('I would like advice about my child\'s behaviour','อยากปรึกษาเรื่องพฤติกรรมลูกค่ะ'))),
      chips:[T('Show toys for feelings','ดูของเล่นช่วยเรื่องอารมณ์'),T('Courses & prices','คอร์สเรียนและราคา'),T('start over','ถามเรื่องใหม่')]}}
  var hits=BEHAVE.filter(function(b){return b[0].test(q)});
  if(!hits.length)return null;
  readSlots(q);if(slots.skills.indexOf('SE')<0)slots.skills.push('SE');slots.behave=true;slots.lastQ='abc';
  var self=hits.some(function(b){return b[2]==='self'}),age=slots.age!=null?ageTxt():'';
  var what=hits.map(function(b){return b[1][th()?1:0]}).join(T(', ',' '));
  var r=T('Thank you for sharing. Your child '+(age?'('+age+') ':'')+'is '+what+'. Many families go through this, and it does not mean you are doing anything wrong.',
          'ขอบคุณที่เล่าให้ฟังนะคะ '+(age?'น้อง '+age+' ':'น้อง')+what+' หลายบ้านก็เจอเรื่องแบบนี้ค่ะ ไม่ได้แปลว่าคุณพ่อคุณแม่ทำอะไรผิดนะคะ')+'\n'+
    T('Two things that often help: name the feeling first ("you are angry because…"), then the limit, in a calm voice. And keep a short calm-down routine, like 5 deep breaths together.',
      'ที่มักช่วยได้คือ บอกความรู้สึกน้องก่อน เช่น "หนูโกรธเพราะ…" แล้วค่อยบอกกติกาด้วยเสียงนิ่งๆ และมีวิธีสงบใจสั้นๆ ที่ทำด้วยกันทุกครั้ง เช่น หายใจลึกๆ 5 ครั้งค่ะ');
  if(self)r+='\n'+T('Because your child hurts themselves when angry, please talk to a paediatrician or child psychologist. Until then, stay close so they don\'t get hurt, move hard objects away, and stay calm.',
    'เรื่องที่น้องทำร้ายร่างกายตัวเองเวลาโกรธ ควรปรึกษากุมารแพทย์พัฒนาการหรือนักจิตวิทยาเด็กนะคะ ระหว่างนี้เวลาน้องโกรธ ให้อยู่ใกล้ๆ กันไม่ให้เจ็บ เก็บของแข็งออกห่าง และพูดเสียงเบาๆ ค่ะ');
  r+='\n'+T('So I can help better: when does it usually happen?','ขอถามเพิ่มอีกนิดนะคะ ส่วนใหญ่เกิดตอนไหนคะ');
  return {reply:r,links:[{t:T('Free emotion & behaviour check','แบบประเมินอารมณ์และพฤติกรรม (ฟรี)'),u:TEST_URL}],chips:ABC()}}
/* the message gave nothing the chat can use: say what Tiny Smart can do instead of asking the age again */
var KNOWN=/เลือก|ตามผล|หนังสือ|บอร์ดเกม|worksheet|ชุดกิจกรรม|ของเล่น|ของขวัญ|รอบด้าน|แบบไหนก็ได้|ไม่แน่ใจ|เพิ่มข้อมูล|ถามเรื่องใหม่|pick|book|board|toy|gift|any kind|not sure/i;
function notUnderstood(q){var ai=engine()==='llm';
  return {reply:T('Sorry, I can\'t answer that one'+(ai?'':' yet')+'. Here is what I can help with, or ask the teacher in chat:','ขอโทษค่ะ เรื่องนี้ Tiny Smart ยังตอบไม่ได้ ลองเลือกเรื่องที่ช่วยได้ด้านล่าง หรือถามครูทางแชทได้เลยค่ะ'),
    links:chatLinks(q),chips:[T('What can you do?','Tiny Smart ช่วยอะไรได้บ้าง')].concat(START()).slice(0,6)}}
function turn(q){
  if(/[\u0E00-\u0E7F]/.test(q))typed='th';else if(/\s/.test(q)&&/^[a-z ,.?!']{6,}$/i.test(q))typed='en';
  if(URGENT.test(q))return {reply:T('This sounds urgent. If your child is in danger call 1669 now. For mental-health support in Thailand call 1323 (24 hours). Please also see a doctor.','เรื่องนี้สำคัญมากค่ะ ถ้าน้องอยู่ในอันตรายโทร 1669 ทันที ถ้าต้องการคนรับฟังเรื่องสุขภาพจิตโทร 1323 ได้ตลอด 24 ชั่วโมง และควรพาน้องไปพบแพทย์นะคะ'),chips:DONE(),urgent:true};
  if(SUM_Q.test(q)&&!/worksheet/i.test(q)){fromCtx();var sr=summaryReply();return {reply:sr.reply,links:sr.links,chips:sr.chips}}
  if(COURSE_Q.test(q)||/คอร์สเรียนและราคา|Courses & prices/.test(q)){var cr=courseReply(q);return {reply:cr.reply,links:cr.links,chips:DONE()}}
  if(TALK_Q.test(q)||slots.talk||(/[EIei][SNsn][TFtf][JPjp]/.test(q)&&/พ่อ|แม่|ลูก|dad|mom/i.test(q))){var tp=readTypes(q);slots.talk=true;if(tp.length)slots.ptypes=tp;
    if(!slots.ptypes||!slots.ptypes.length)return {reply:T('Happy to help. Which INNR16 type are you (and your partner)? Type e.g. "dad ESTJ, mum INFP".','ได้เลยค่ะ ครูจะแนะนำวิธีคุยกับลูก และวิธีคุยกันระหว่างพ่อกับแม่ ตาม type INNR16 ของแต่ละคน พิมพ์ได้เลย เช่น "พ่อ ESTJ แม่ INFP"'),
      links:[{t:T('Don\'t know yet? Take INNR16','ยังไม่รู้ type ไปทำ INNR16'),u:INNR_URL}],chips:[]};
    var tr=talkReply();slots.talk=false;slots.ptypes=null;return {reply:tr,chips:DONE()}}
  var bh=behave(q);if(bh)return bh;
  var fq=(slots.lastQ==='pref'||slots.lastQ==='like')?null:faq(q);if(fq)return fq;
  var before=JSON.stringify(slots);
  if(readSlots(q)==='reset')return {reply:T('Sure. Tell me about your child, or tap below.','ได้เลยค่ะ เล่าเรื่องลูกมาได้เลย หรือเลือกด้านล่างค่ะ'),chips:START()};
  if(engine()!=='llm'&&JSON.stringify(slots)===before&&!slots.lastQ&&!KNOWN.test(q)&&!/^\d{1,2}$/.test(q))return notUnderstood(q);
  var need=missing();
  if(slots.ws&&!need)return {ws:true};
  /* the shop's admin picks the products (window.TSK_SHOP.picks !== 'ai'): ask two more things, then send a report to the admin */
  if(!need&&adminPicks()){
    if(/เพิ่มข้อมูลให้ครู|add more for the teacher/i.test(q))return {reply:T('Sure, type anything the teacher should know (what your child enjoys, budget, what you already have). I will add it to the report.','ได้เลยค่ะ เล่าเพิ่มได้เลย เช่น น้องชอบเล่นอะไร งบประมาณ หรือของที่มีอยู่แล้ว ครูจะแนบไปในรายงานให้ค่ะ'),chips:[]};
    if(slots.likeAsked&&!slots.theme&&!slots.likeTxt&&slots.lastQ==='like'){slots.likeTxt=clean(q).slice(0,80)}
    if(slots.lastQ!=='abc')slots.lastQ='';
    if(!slots.type&&!slots.prefAsked){slots.prefAsked=true;slots.lastQ='pref';return {reply:T('Got it. What kind would you like? Then I can pick the right ones.','รับทราบค่ะ อยากได้ของแบบไหนคะ จะได้เลือกให้ตรงใจ'),chips:PREF().concat(ctx&&(ctx.skills||ctx.temper)?[T('Summarise the result','สรุปผลของน้อง')]:[])}}
    if(!slots.theme&&!slots.likeAsked){slots.likeAsked=true;slots.lastQ='like';return {reply:T('Last question: what does your child love right now? e.g. dinosaurs, cars, drawing.','ข้อสุดท้ายค่ะ ตอนนี้น้องชอบอะไรเป็นพิเศษคะ เช่น ไดโนเสาร์ รถ วาดรูป ร้องเพลง'),chips:LIKEC()}}
    return {report:true,rule:ruleReply(''),need:'',cands:candidates(8),llm:true,chips:AFTER()};
  }
  var rule=ruleReply(need);
  return {rule:rule,need:need,cands:need?[]:candidates(6),llm:need!=='like',chips:rule.chips};
}
/* j = the LLM answer {reply,skus} or null when the LLM is off or failed (then the rules answer) */
function finish(r,j){var rule=r.rule;
  if(!j||typeof j.reply!=='string')return {reply:rule.reply,cards:rule.c||[],links:rule.links,all:r.cands};
  var by={};r.cands.forEach(function(x){by[x.p.sku]=x});
  var pick=r.need?[]:(Array.isArray(j.skus)?j.skus.map(String).filter(function(s){return by[s]}).slice(0,3).map(function(s){return by[s]}):[]);
  if(!r.need&&!pick.length)pick=rule.c||[];
  return {reply:j.reply.slice(0,700),cards:pick,links:pick.length?null:rule.links,all:r.cands}}
/* after a Worksheet request: s = {code, saved} */
function wsDone(s){var sk=slots.skills.map(function(k){return SKN[k][th()?1:0]}).join(T(' and ',' และ '))||T('all-round','รอบด้าน'),tn=(THN[slots.theme]||THN.animals)[th()?1:0];
  var msg=T('Request '+s.code+': a Worksheet for a '+ageTxt()+' child, to build '+sk+', with '+tn+' pictures.','ขอ Worksheet เฉพาะลูก รหัส '+s.code+' น้อง '+ageTxt()+' อยากฝึก'+sk+' ชอบ'+tn);
  var note=(slots.brand?T('Characters from films or cartoons are copyrighted, so the teacher will draw our own heroes instead. ','ตัวละครจากหนังหรือการ์ตูนมีลิขสิทธิ์ ครูจะใช้ฮีโร่ที่ออกแบบเองแทนนะคะ '):'');
  slots.ws=false;
  return {reply:note+(s.saved?T('Sent to the teacher. Request code '+s.code+'. The teacher reviews it and makes the Worksheet, then lets you know. Nothing is charged until you confirm.','ส่งคำขอให้ครูแล้วค่ะ รหัสคำขอ '+s.code+' ครูจะตรวจและจัดทำ Worksheet ให้ แล้วแจ้งกลับนะคะ ยังไม่มีค่าใช้จ่ายจนกว่าคุณจะยืนยัน'):
      T('Almost done. Tap the button to send request '+s.code+' to the teacher in chat. The teacher reviews it and makes the Worksheet.','เกือบเสร็จแล้วค่ะ กดปุ่มด้านล่างเพื่อส่งคำขอรหัส '+s.code+' ให้ครูทางแชท ครูจะตรวจและจัดทำ Worksheet ให้ค่ะ')),
    links:[{t:s.saved?T('Chat with the teacher','คุยกับครูต่อ'):T('Send to the teacher','ส่งคำขอให้ครู'),u:orderLink(msg),chat:1}],chips:DONE(),msg:msg}}
/* 'both' (default, Nat 19 Dec): parents see ranked picks now AND the admin gets a report; 'admin': admin only; 'ai': no report */
function pmode(){return R.picksMode?R.picksMode():'both'}
function adminPicks(){return pmode()!=='ai'}
var LIKEC=function(){return th()?['ไดโนเสาร์','รถ','สัตว์','วาดรูป','อวกาศ','ไม่แน่ใจ']:['dinosaurs','cars','animals','drawing','space','not sure']};
var PREF=function(){return th()?['หนังสือ','บอร์ดเกม','ชุดกิจกรรม','Worksheet','แบบไหนก็ได้']:['books','board games','activity kits','Worksheets','any kind']};
var AFTER=function(){return th()?['เพิ่มข้อมูลให้ครู','คอร์สเรียนและราคา','คุยกับลูกตาม type พ่อแม่','ถามเรื่องใหม่']:['Add more for the teacher','Courses & prices','start over']};
/* strip phone numbers, e-mails and long digit runs before anything leaves the page */
function clean(t){return String(t||'').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,'[email]').replace(/0\d{1,2}[- ]?\d{3}[- ]?\d{4}/g,'[phone]').replace(/\d{9,}/g,'[number]')}
function newRid(){var c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',o='';for(var i=0;i<6;i++)o+=c[Math.floor(Math.random()*c.length)];return 'TSKR-'+o}
/* report for the admin (Sheet tab ai_reports): what the AI learnt + its shortlist + a draft message the admin can edit */
function reportData(f,ch){if(!slots.rid)slots.rid=newRid();
  var sk=ctx&&ctx.skills,lines=[];
  lines.push(T('Child: ','เด็ก: ')+kidWord()+' '+(slots.age!=null?ageTxt():T('age unknown','ไม่ทราบอายุ')));
  if(sk){lines.push(T('Test scores (0-100, low = needs support): ','คะแนนผลประเมิน (0-100 ต่ำ = ควรเสริม): ')+SK.filter(function(k){return sk[k]!=null}).map(function(k){return SKN[k][th()?1:0]+' '+Math.round(sk[k])}).join(', '))}
  if(slots.temper)lines.push(T('INNR16 play style: ','นิสัยการเล่น INNR16: ')+['act','ada','emo','sen','soc','per'].map(function(k){return k+' '+(slots.temper[k]!=null?Math.round(slots.temper[k]):'-')}).join(', '));
  lines.push(T('Build: ','อยากเสริม: ')+(slots.skills.length?slots.skills.map(function(k){return SKN[k][th()?1:0]}).join(', '):slots.all?T('all-round','รอบด้าน'):slots.gift?T('gift','ของขวัญ'):'-'));
  lines.push(T('Wants: ','อยากได้แบบ: ')+(slots.type?(TYPEN[slots.type]||[slots.type,slots.type])[th()?1:0]:T('any kind','แบบไหนก็ได้'))+T(' · Loves: ',' · น้องชอบ: ')+(slots.theme?(THN[slots.theme]||[slots.theme,slots.theme])[th()?1:0]:(slots.likeTxt||'-')));
  if(slots.notes.length)lines.push(T('Worries: ','เรื่องที่ผู้ปกครองกังวล: ')+slots.notes.join(', '));
  var asks=hist.filter(function(m){return m.r==='u'}).slice(-6).map(function(m){return clean(m.t).slice(0,200)});
  return {action:'report',id:slots.rid,ch:ch||'web',site:site,code:handoffCode(),summary:lines.join('\n').slice(0,1500),asks:asks,
    draft:clean(f.reply||'').slice(0,700),ai:(f.cards||[]).map(function(x){return x.p.sku}).slice(0,3),
    short:(f.all||[]).slice(0,8).map(function(x){return {sku:x.p.sku,name:nm(x.p),type:x.p.type,age:x.f.a+'-'+x.f.b,why:x.why||[]}})}}
function reportReply(rd,saved,inChat){
  if(pmode()==='both'){if(saved)slots.sent=true;
    return {reply:saved?T('I have also sent this to Kru Lukpad (report '+rd.id+'). The teacher may suggest more in chat.','Tiny Smart ส่งข้อมูลนี้ให้ครูลูกปัทด้วยแล้ว (รหัส '+rd.id+') ครูอาจแนะนำเพิ่มให้ในแชทนะคะ'):'',
      chips:AFTER(),links:inChat||!saved?null:[{t:T('Get the teacher\'s reply in LINE','รับคำแนะนำจากครูใน LINE'),u:'#line',ho:'line'},{t:'Messenger',u:'#fb',ho:'fb'}]}}
  if(saved&&slots.sent)return {reply:T('Added to report '+rd.id+' for the teacher. ','เพิ่มข้อมูลในรายงาน '+rd.id+' ให้ครูแล้วค่ะ ')+(inChat?T('The teacher will reply in this chat.','ครูจะตอบกลับในแชทนี้นะคะ'):''),chips:AFTER(),links:inChat?null:[{t:'LINE',u:'#line',ho:'line'},{t:'Messenger',u:'#fb',ho:'fb'}]};
  if(saved)slots.sent=true;
  var head=saved?T('Thank you. I have sent everything to Kru Lukpad (report '+rd.id+'). ','ขอบคุณค่ะ Tiny Smart ส่งข้อมูลของน้องให้ครูลูกปัทแล้ว (รหัส '+rd.id+') '):T('Almost done. ','เกือบเสร็จแล้วค่ะ ');
  if(inChat)return {reply:head+T('The teacher will pick the toys that fit best and reply in this chat. You can add more details any time.','ครูจะเลือกของเล่นที่เหมาะกับน้องที่สุด แล้วตอบกลับในแชทนี้นะคะ ถ้ามีอะไรอยากเล่าเพิ่ม พิมพ์บอกได้ตลอดค่ะ'),chips:AFTER()};
  return {reply:head+(saved?T('Tap LINE or Messenger below so the teacher can send the picks to you there.','กด LINE หรือ Messenger ด้านล่าง เพื่อให้ครูส่งของเล่นที่เลือกให้ไปที่แชทของคุณนะคะ'):
      T('Tap LINE or Messenger below to send this to the teacher, who will pick the toys for you.','กด LINE หรือ Messenger ด้านล่าง เพื่อส่งข้อมูลนี้ให้ครู แล้วครูจะเลือกของเล่นให้ค่ะ')),
    links:[{t:'LINE',u:'#line',ho:'line'},{t:'Messenger',u:'#fb',ho:'fb'}],chips:AFTER(),rd:rd,saved:saved}}
function linksHtml(l){return l&&l.length?'<div class="tskai-btns" style="margin-top:8px">'+l.map(function(a){return a.ho?'<a href="'+esc(a.u)+'" data-ho="'+a.ho+'" class="ho-'+a.ho+'">'+esc(a.t)+'</a>':'<a href="'+esc(a.u)+'" target="_blank" rel="noopener">'+esc(a.t)+'</a>'}).join('')+'</div>':null}
function relabel(){if(!box)return;var i=box.querySelector('form input'),bt=box.querySelector('form button'),n=box.querySelector('.tskai-n');
  if(i)i.placeholder=T('Tell me about your child…','เล่าเรื่องลูกให้ครูฟัง…');if(bt)bt.textContent=T('Send','ส่ง');
  if(n)n.textContent=T('Please don\'t type real names or phone numbers. AI suggestions are a guide, not a diagnosis.','ไม่ต้องพิมพ์ชื่อจริงหรือเบอร์โทร คำแนะนำของ AI เป็นแนวทาง ไม่ใช่การวินิจฉัย')}
function send(q){q=String(q||'').trim().slice(0,400);if(!q||busy)return;
  add('u',q);inEl.value='';chips([]);
  var r=turn(q);relabel();
  if(r.ws){busy=true;var wq=add('b',T('Sending your request…','กำลังส่งคำขอ…'));hist.pop();
    sendRequest().then(function(s){wq.remove();var d=wsDone(s);add('b',d.reply,null,linksHtml(d.links));chips(d.chips);busy=false});return}
  if(!r.rule){add('b',r.reply,r.cards||null,linksHtml(r.links));chips(r.chips||[]);return}
  if(r.report){busy=true;var wr=add('b','');hist.pop();var sp=steps(wr,r);
    sp.next(engine()==='llm'?T('Asking the AI to choose and explain…','ให้ AI ช่วยเลือกและเขียนเหตุผล…'):T('Choosing with the shop\'s rules…','เลือกตามกฎของร้าน…'));
    askLLM('',r.cands).then(function(j){return finish(r,j)},function(){return finish(r,null)}).then(function(f){var rd=reportData(f,'web');lastReport=rd;
      sp.next(T('Writing a report for Kru Lukpad…','เขียนรายงานส่งให้ครูลูกปัท…'));
      return saveReport(rd).then(function(){return true},function(){return false}).then(function(ok){var done=sp.done();wr.remove();var o=reportReply(rd,ok,false);
        if(pmode()==='both'){var cn=cartNote(f.cards);add('b',f.reply+(o.reply?'\n\n'+o.reply:''),f.cards,done+cn+(linksHtml(o.links)||''))}else add('b',o.reply,null,done+(linksHtml(o.links)||''));chips(o.chips);busy=false})});return}
  busy=true;var w=add('b','');hist.pop();var sp=r.need?null:steps(w,r);if(!sp)w.textContent=T('Thinking…','กำลังคิด…');
  if(sp&&r.llm)sp.next(engine()==='llm'?T('Asking the AI to choose and explain…','ให้ AI ช่วยเลือกและเขียนเหตุผล…'):T('Choosing with the shop\'s rules…','เลือกตามกฎของร้าน…'));
  (r.llm?askLLM(r.need,r.cands):Promise.reject(new Error('rules'))).then(function(j){return finish(r,j)},function(){return finish(r,null)})
  .then(function(o){var done=sp?sp.done():'';w.remove();var cn=(!r.need&&o.cards&&o.cards.length&&pmode()!=='admin')?cartNote(o.cards):'';add('b',o.reply,o.cards,done+cn+(linksHtml(o.links)||''));chips(r.chips);busy=false;setEng()})}
/* what the AI is doing right now, in plain words; stays as a small "how I picked" line under the answer */
function steps(el,r){var list=[],sk=slots.skills.map(function(k){return SKN[k][th()?1:0]}).join(T(' and ',' และ'));
  var fit=0;try{fit=R.pick({ageY:slots.age!=null?slots.age:5}).fit}catch(e){}
  list.push(slots.fromTest?T('Reading your child\'s result: build '+sk,'อ่านผลของน้อง: ควรเสริม'+sk):slots.temper&&!sk?T('Reading the INNR16 play style','อ่านสไตล์การเล่นจาก INNR16'):T('Reading what you told me'+(sk?': '+sk:''),'อ่านสิ่งที่เล่ามา'+(sk?': อยากเสริม'+sk:'')));
  list.push(T('Looking through the shop: '+fit+' items fit age '+ageTxt(),'ค้นสินค้าในร้าน: มี '+fit+' ชิ้นที่เหมาะกับวัย '+ageTxt())+(slots.type?T(', '+(TYPEN[slots.type]||['',''])[0]+' only',' เฉพาะ'+(TYPEN[slots.type]||['',''])[1]):''));
  list.push(T('Ranking '+r.cands.length+' best matches','จัดอันดับ '+r.cands.length+' ชิ้นที่ตรงที่สุด'));
  function draw(){el.innerHTML='<div class="tskai-st">'+list.map(function(t,i){return '<div>'+(i<list.length-1?'✓':'⏳')+' '+esc(t)+'</div>'}).join('')+'</div>'}
  draw();
  return {next:function(t){list.push(t);draw()},done:function(){return '<details class="tskai-how"><summary>🧠 '+esc(T('How I picked','Tiny Smart ทำอะไรไปบ้าง'))+'</summary>'+list.map(function(t){return '<div>✓ '+esc(t.replace(/…$/,''))+'</div>'}).join('')+'</details>'}}}

/* ---------- continue in LINE or Messenger (CONTRACT.md "Chat handoff", code TSKC1) ----------
 * The parent's message carries only a code: site, age in months, gender word, 6 skill scores, 6 temperament scores.
 * No name, no screening results. The shop's bot (bot/ folder) reads the code and carries on the same chat. */
var LINE_ADD='https://line.me/ti/p/gGR4BdBC1w';
function n3(v){return v==null||v===''||isNaN(v)?'x':String(Math.max(0,Math.min(100,Math.round(+v))))}
function handoffCode(){var c=ctx||{},a=kidAge();if(a==null&&slots.age!=null)a=slots.age;
  var sk=c.skills?SK.map(function(k){return n3(c.skills[k])}).join('-'):'x';if(sk==='x-x-x-x-x-x')sk='x';
  var tp=c.temper?['act','ada','emo','sen','soc','per'].map(function(k){return n3(c.temper[k])}).join('-'):'x';if(tp==='x-x-x-x-x-x')tp='x';
  var k=c.kid||(R.getKid&&R.getKid())||{},g=k.g==='b'||k.g==='g'?k.g:(slots.g||'x');
  return 'TSKC1.'+({test:'t',innr:'i'}[site]||'s')+'.'+(a!=null?'m'+Math.round(a*12):'x')+'.'+g+'.'+sk+'.'+tp}
var lastReport=null;
function saveReport(rd){var u=apiUrl();if(!u)return Promise.reject(new Error('noapi'));
  return fetch(u,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(rd)}).then(function(r){return r.json()}).then(function(j){if(!j||!j.ok)throw new Error(j&&j.error||'no');return j})}
function handoffText(){var c=handoffCode(),r=ctx&&(ctx.skills||ctx.temper);
  if(lastReport)return T('Hi Tiny Smart, I sent my child\'s details to the teacher. Please reply here.','สวัสดีค่ะ ส่งข้อมูลของลูกให้ครูแล้ว รอครูเลือกของเล่นให้ในแชทนี้ค่ะ')+'\n'+T('Report: ','รหัสรายงาน: ')+lastReport.id+'\n'+T('Result code: ','รหัสผล: ')+c+'\n\n'+lastReport.summary;
  return (r?T('Hi Tiny Smart, please carry on from my child\'s result and suggest toys.','สวัสดีค่ะ Tiny Smart ขอคุยต่อจากผลของลูก และให้ช่วยแนะนำของเล่นค่ะ'):
    T('Hi Tiny Smart, please help me pick toys for my child.','สวัสดีค่ะ Tiny Smart ช่วยแนะนำของเล่นให้ลูกหน่อยค่ะ'))+'\n'+T('Result code: ','รหัสผล: ')+c}
function lineUrl(text){var id=String((window.TSK_SHOP&&window.TSK_SHOP.line)||'').trim();
  if(/^@[\w.\-]{2,40}$/.test(id))return 'https://line.me/R/oaMessage/'+encodeURIComponent(id)+'/?'+encodeURIComponent(text);return ''}
function fbUrl(text){var o=(window.TSK_SHOP&&window.TSK_SHOP.order)||'https://m.me/tinystepkidsbykrulukpad';if(!/m\.me\//.test(o))o='https://m.me/tinystepkidsbykrulukpad';
  o=o.split('?')[0];return o+'?ref='+encodeURIComponent(handoffCode())+'&text='+encodeURIComponent(text)}
function copyText(t){try{if(navigator.clipboard)return navigator.clipboard.writeText(t)}catch(e){}return Promise.reject()}
function toastMsg(t){var d=document.createElement('div');d.className='tskai-toast';d.textContent=t;document.body.appendChild(d);setTimeout(function(){d.remove()},4200)}
function goLine(){var t=handoffText(),u=lineUrl(t);if(u){window.open(u,'_blank','noopener');return}
  /* no LINE OA id set yet: copy the message, open the add-friend link, parent pastes it */
  copyText(t).then(function(){toastMsg(T('Message copied. Paste it in the LINE chat.','คัดลอกข้อความแล้ว วางในแชท LINE ได้เลยค่ะ'))},function(){toastMsg(t)});
  window.open(LINE_ADD,'_blank','noopener')}
function goFb(){window.open(fbUrl(handoffText()),'_blank','noopener')}
function handoffRow(){var d=document.createElement('div');d.className='tskai-ho';
  d.innerHTML='<span>'+esc(T('Or carry on in','หรือคุยต่อใน'))+'</span><button type="button" data-ho="line" class="l">LINE</button><button type="button" data-ho="fb" class="f">Messenger</button>';
  d.onclick=function(e){var b=e.target.closest('[data-ho]');if(!b)return;b.getAttribute('data-ho')==='line'?goLine():goFb()};return d}

/* ---------- headless core for the LINE / Messenger bot (Apps Script loads products.js + recs.js + ai.js) ---------- */
var core={
  load:function(st,o){st=st||{};slots=Object.assign(blank(),st.slots||{});hist=(st.hist||[]).slice(-10);ctx=st.ctx||null;if(st.site)site=st.site;if(o&&o.lang)ctx=Object.assign({},ctx||{},{lang:o.lang})},
  save:function(){return {slots:slots,hist:hist.slice(-10),ctx:ctx,site:site}},
  seen:function(o){ctx={skills:o.skills||null,temper:o.temper||null,ageY:o.ageY,lang:o.lang,kid:o.kid||null};slots=blank();hist=[];if(o.site)site=o.site;fromCtx();return greetText()},
  say:function(r,t){hist.push({r:r,t:String(t||'').slice(0,700)})},
  greet:greetText,turn:turn,finish:finish,wsDone:wsDone,reqCode:reqCode,pickWord:pickWord,
  reportData:reportData,reportReply:reportReply,setRid:function(id){slots.rid=id},rid:function(){return slots.rid},
  cardFor:function(sku){var p=(window.TSK_PRODUCTS||[]).filter(function(x){return x.sku===sku})[0];if(!p)return null;var x=R.pick({ageY:slots.age!=null?slots.age:5}).all.filter(function(y){return y.p.sku===sku})[0];return core.card(x||{p:p,f:R.guess(sku),why:[]})},
  ready:function(){return slots.age!=null&&!!(slots.fromTest||slots.temper)},
  llmBody:function(r){return {site:site,lang:lang(),need:r.need,
    courses:COURSES.map(function(c){return {name:c[th()?'th':'en'],sessions:c.n,priceTHB:c.price}}),
    known:{concerns:slots.notes,age:slots.age,focus:slots.skills,allRound:slots.all,gift:slots.gift,type:slots.type,kidWord:kidWord(),temper:slots.temper,fromTest:slots.fromTest},
    msgs:hist.slice(-8),cands:r.cands.map(function(x){return {sku:x.p.sku,name:nm(x.p),type:x.p.type,age:x.f.a+'-'+x.f.b,skills:x.why||[]}})}},
  card:function(x){var p=x.p,img=p.img?(/^https?:/.test(p.img)?p.img:(/^data:/.test(p.img)?'':HUB+p.img)):'';
    return {sku:p.sku,name:nm(p),type:TYPEN[p.type]?TYPEN[p.type][th()?1:0]:p.type,age:x.f.a+'–'+x.f.b,price:p.price||'',img:img,
      why:(x.why||[]).map(function(k){return SKN[k][th()?1:0]}).join(', '),url:HUB+'#p='+encodeURIComponent(p.sku)}},
  site:function(){return site},mode:pmode
};
if(window.TSK_AI_HEADLESS){window.TSK_AI={core:core};return}

window.TSK_AI={open:open,handoff:{code:handoffCode,text:handoffText,line:goLine,fb:goFb},close:close,site:site,seen:seen,ask:function(q){open();setTimeout(function(){send(q)},120)}};
function start(){build();if(R.last)try{seen(R.last.el,R.last.o)}catch(e){}}
if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
if(/(^|#)ai\b/.test(location.hash))setTimeout(function(){open()},300);
})();
