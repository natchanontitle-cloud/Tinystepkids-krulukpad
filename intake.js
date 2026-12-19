/* Tiny Step Kids pre-shop intake (intake.js), loaded by index.html.
 * Invites parents to take the free assessment first, or answer 6 quick questions:
 * birth month/year + optional gender, goals/concerns, what the child likes, play style, who plays, budget.
 * Answers stay on this device (localStorage 'tsk-intake', child age in 'tsk-kid', likes copied to 'tsk-hub'.intake).
 * No names or phone numbers are asked; the free note is stripped of phone numbers and emails.
 * Answers tune the shop picks (recs.js), the Worksheet theme request (Tiny Smart) and the child's card character. */
(function(){
'use strict';
var KEY='tsk-intake',TEST='https://natchanontitle-cloud.github.io/Tinysteptest/';
var G=function(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},S=function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
var lang=function(){return document.body&&document.body.classList.contains('th')?'th':'en'};
var T=function(e,t){return lang()==='en'?e:t};
var SKILLS=[['EF','Focus','สมาธิ ใจจดจ่อ'],['SE','Feelings & friends','อารมณ์และการเข้าสังคม'],['LN','Language','ภาษา การพูด'],['LG','Logic & numbers','ตรรกะ ตัวเลข'],['FM','Hands','กล้ามเนื้อมือ การเขียน'],['CR','Creativity','ความคิดสร้างสรรค์']];
var LIKES=[['animals','Animals','สัตว์','🐻'],['dino','Dinosaurs','ไดโนเสาร์','🦖'],['space','Space','อวกาศ','🚀'],['hero','Heroes','ฮีโร่','🦸'],['vehicle','Vehicles','รถ ยานพาหนะ','🚗'],['fruit','Fruit','ผลไม้','🍓'],['snack','Snacks','ขนม','🍪']];
var COLORS=[['#F87171','แดง','Red'],['#FB923C','ส้ม','Orange'],['#FACC15','เหลือง','Yellow'],['#4ADE80','เขียว','Green'],['#38BDF8','ฟ้า','Blue'],['#A78BFA','ม่วง','Purple'],['#F472B6','ชมพู','Pink']];
var PLAY=[['move','Always on the move','ขยับตัวตลอด'],['sit','Sits and plays for long','นั่งเล่นได้นาน'],['friends','Loves playing with others','ชอบเล่นกับคนอื่น'],['alone','Happy playing alone','เล่นคนเดียวได้'],['notice','Notices small things','ช่างสังเกต'],['warm','Takes time with new people','ใช้เวลากับคนใหม่']];
var WITH=[['alone','On their own','เล่นคนเดียว'],['parent','With a parent','กับพ่อแม่'],['sib','With brothers/sisters','กับพี่น้อง'],['group','With friends / a group','กับเพื่อนหรือกลุ่ม']];
var BUD=[['300','Up to 300 THB','ไม่เกิน 300 บาท'],['800','Up to 800 THB','ไม่เกิน 800 บาท'],['2000','Up to 2,000 THB','ไม่เกิน 2,000 บาท'],['','No limit','ไม่จำกัด']];
var MON=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'],MONE=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var clean=function(s){return String(s||'').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,'[อีเมล]').replace(/(\+?\d[\d\s-]{7,}\d)/g,'[เบอร์]').slice(0,200)};
var CSS='.tki{background:linear-gradient(180deg,#e9f7fd,#fff);border:1.5px solid #cdebf8;border-radius:24px;padding:20px;margin:0 0 22px;color:#23384A;font-family:inherit;text-align:left}'+
'.tki h3{font-family:Mitr,"Fredoka One",sans-serif;font-weight:500;font-size:21px;margin:0 0 4px}.tki .s{color:#4b6275;font-size:14.5px;margin:0 0 12px}'+
'.tki .two{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:640px){.tki .two{grid-template-columns:1fr}}'+
'.tki .opt{background:#fff;border:1px solid #d9eef8;border-radius:18px;padding:14px 16px;display:flex;flex-direction:column;gap:6px}.tki .opt b{font-size:16px}.tki .opt small{color:#4b6275;font-size:13.5px}'+
'.tki .rec{display:inline-block;align-self:flex-start;font-size:11.5px;font-weight:700;background:#1679AD;color:#fff;border-radius:999px;padding:2px 10px}'+
'.tki .btn{display:inline-block;align-self:flex-start;text-decoration:none;cursor:pointer;background:#1679AD;color:#fff!important;border:1.5px solid #1679AD;font:inherit;font-weight:700;font-size:14px;border-radius:999px;padding:8px 18px;margin-top:4px}'+
'.tki .btn.alt{background:#fff;color:#1679AD!important}.tki .q{margin:14px 0 0}.tki .q>b{display:block;font-size:15px;margin-bottom:6px}.tki .q>b small{font-weight:400;color:#6b7f8f}'+
'.tki .ch{display:flex;flex-wrap:wrap;gap:6px}.tki .ch button{font:inherit;font-size:13.5px;padding:6px 12px;border-radius:999px;border:1px solid #cfe3ee;background:#fff;color:#23384A;cursor:pointer;width:auto;min-height:0;margin:0;line-height:1.3;box-shadow:none}'+
'.tki .ch button[aria-pressed="true"]{background:#1679AD;border-color:#1679AD;color:#fff}.tki .ch .c{width:30px;height:30px;padding:0;border:2px solid #fff;box-shadow:0 0 0 1px #cfe3ee}.tki .ch .c[aria-pressed="true"]{box-shadow:0 0 0 3px #1679AD}'+
'.tki select,.tki textarea{font:inherit;padding:7px 10px;border-radius:12px;border:1px solid #cfe3ee;background:#fff;color:#23384A;width:auto;margin:0}.tki textarea{width:100%;min-height:58px;box-sizing:border-box}'+
'.tki .lock{font-size:12px;color:#6b7f8f;margin-top:10px}.tki .sum{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 4px}.tki .sum span{background:#fff;border:1px solid #d9eef8;border-radius:999px;padding:3px 10px;font-size:13px}'+
'.tki .bar{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}';
var st=null,mode='';
function load(){st=G(KEY)||{skills:[],likes:[],color:'',play:[],with:'',budget:null,note:''};var k=G('tsk-kid')||{};st.bm=k.bm!=null?k.bm:'';st.by=k.by||'';st.g=k.g||''}
function save(){var o={skills:st.skills,likes:st.likes,color:st.color,play:st.play,with:st.with,budget:st.budget,note:clean(st.note),at:new Date().toISOString()};S(KEY,o);
 S('tsk-kid',{bm:st.bm,by:st.by,g:st.g});var h=G('tsk-hub')||{};h.intake={likes:st.likes,color:st.color,play:st.play,at:o.at};S('tsk-hub',h)}
function ageY(){if(!st.by)return null;var d=new Date(),m=(d.getFullYear()*12+d.getMonth())-(+st.by*12+(st.bm!==''?+st.bm:6));return m<0?null:m/12}
function temper(){var t=null,P=function(k,v){t=t||{};t[k]=v};st.play.forEach(function(p){if(p==='move')P('act',80);if(p==='sit'){P('per',80);if(!t||t.act==null)P('act',35)}if(p==='friends')P('soc',80);if(p==='alone'&&(!t||t.soc==null))P('soc',35);if(p==='notice')P('sen',75);if(p==='warm'){P('ada',35);if(!t||t.soc==null)P('soc',40)}});return t}
function skills(){if(!st.skills.length)return null;var o={};SKILLS.forEach(function(s){o[s[0]]=st.skills.indexOf(s[0])>=0?30:65});return o}
function chips(list,key,multi,lab){return '<div class="ch" role="group">'+list.map(function(x){var on=multi?st[key].indexOf(x[0])>=0:st[key]===x[0];return '<button type="button" data-k="'+key+'" data-v="'+esc(x[0])+'"'+(multi?' data-m="1"':'')+' aria-pressed="'+on+'">'+(x[3]?x[3]+' ':'')+esc(lab(x))+'</button>'}).join('')+'</div>'}
function form(){var yr=new Date().getFullYear(),ys=[];for(var y=yr;y>=yr-16;y--)ys.push(y);var th=lang()!=='en',L=function(x){return th?x[2]:x[1]};
 return '<h3>'+T('Tell us about your child (1 minute)','บอกเราเกี่ยวกับน้อง (1 นาที)')+'</h3><p class="s">'+T('Every question is optional. We use it to pick toys, Worksheet themes and your child\'s card character.','ข้ามข้อไหนก็ได้ เราใช้คำตอบเลือกของเล่น ธีม Worksheet และตัวละครบนการ์ดของน้อง')+'</p>'+
 '<div class="q"><b>1. '+T('Born','น้องเกิดเดือน/ปี')+' <small>'+T('and gender (optional)','และเพศ (ไม่บังคับ)')+'</small></b><div class="ch"><select data-s="bm"><option value="">'+T('Month','เดือน')+'</option>'+(th?MON:MONE).map(function(m,i){return '<option value="'+i+'"'+(String(st.bm)===String(i)?' selected':'')+'>'+m+'</option>'}).join('')+'</select>'+
 '<select data-s="by"><option value="">'+T('Year','ปี')+'</option>'+ys.map(function(y){return '<option value="'+y+'"'+(+st.by===y?' selected':'')+'>'+(th?y+543:y)+'</option>'}).join('')+'</select>'+
 [['b','Boy','ชาย'],['g','Girl','หญิง'],['','Prefer not to say','ไม่ระบุ']].map(function(g){return '<button type="button" data-k="g" data-v="'+g[0]+'" aria-pressed="'+(st.g===g[0])+'">'+L(g)+'</button>'}).join('')+'</div></div>'+
 '<div class="q"><b>2. '+T('What would you like to build, or what worries you?','อยากเสริมด้านไหน หรือกังวลเรื่องอะไร')+' <small>'+T('pick any','เลือกได้หลายข้อ')+'</small></b>'+chips(SKILLS,'skills',1,L)+'<textarea data-s="note" maxlength="200" placeholder="'+T('e.g. can\'t sit still for long, shy with new friends','เช่น นั่งได้ไม่นาน ยังเขินเพื่อนใหม่ (ไม่ต้องใส่ชื่อจริงหรือเบอร์โทร)')+'" style="margin-top:8px">'+esc(st.note)+'</textarea></div>'+
 '<div class="q"><b>3. '+T('What does your child love?','น้องชอบอะไร')+' <small>'+T('used for the character and Worksheet theme','ใช้สร้างตัวละครและธีม Worksheet')+'</small></b>'+chips(LIKES,'likes',1,L)+
 '<div class="ch" style="margin-top:8px">'+COLORS.map(function(c){return '<button type="button" class="c" data-k="color" data-v="'+c[0]+'" aria-pressed="'+(st.color===c[0])+'" aria-label="'+(th?'สีโปรด '+c[1]:'Favourite colour '+c[2])+'" style="background:'+c[0]+'"></button>'}).join('')+'<small style="align-self:center;color:#6b7f8f">'+T('favourite colour','สีโปรด')+'</small></div></div>'+
 '<div class="q"><b>4. '+T('How does your child play?','น้องเล่นแบบไหน')+'</b>'+chips(PLAY,'play',1,L)+'</div>'+
 '<div class="q"><b>5. '+T('Who usually plays with them?','ส่วนใหญ่เล่นกับใคร')+'</b>'+chips(WITH,'with',0,L)+'</div>'+
 '<div class="q"><b>6. '+T('Budget per item','งบต่อชิ้นประมาณ')+'</b>'+chips(BUD,'budget',0,L)+'</div>'+
 '<div class="bar"><button type="button" class="btn" data-a="done">'+T('See picks for my child','ดูของที่เหมาะกับน้อง')+'</button><button type="button" class="btn alt" data-a="close">'+T('Not now','ไว้ทีหลัง')+'</button></div>'+
 '<p class="lock">🔒 '+T('Kept on this device only. We never ask for names or phone numbers. Gender changes wording only.','เก็บไว้ในเครื่องนี้เท่านั้น ไม่ถามชื่อจริงหรือเบอร์โทร และเพศมีผลแค่คำเรียก ไม่มีผลกับของที่แนะนำ')+'</p>'}
function intro(){var has=G(KEY);return '<h3>'+T('Before you shop: get to know your child first','ก่อนเลือกซื้อ รู้จักน้องก่อนสักนิด')+'</h3><p class="s">'+T('So we can pick the right toys, Worksheets and character for your child.','เพื่อให้เราจัดของ แนะนำ Worksheet และสร้างตัวละครของน้องได้ตรงตัว')+'</p><div class="two">'+
 '<div class="opt"><span class="rec">'+T('Recommended','แนะนำ')+'</span><b>📋 '+T('Free development check (10 min)','ทำแบบประเมินพัฒนาการฟรี (10 นาที)')+'</b><small>'+T('Most accurate: see which of 6 skills to build, then get matching picks.','แม่นที่สุด รู้ว่าด้านไหนเด่น ด้านไหนควรเสริม แล้วได้ของที่ตรงจุด')+'</small><a class="btn" href="'+TEST+'">'+T('Start the check','เริ่มประเมินฟรี')+'</a></div>'+
 '<div class="opt"><b>💬 '+T('Answer 6 quick questions (1 min)','ตอบ 6 ข้อสั้นๆ (1 นาที)')+'</b><small>'+T('Age, goals, what they love, play style, who plays, budget.','อายุ เป้าหมาย สิ่งที่ชอบ สไตล์การเล่น เล่นกับใคร และงบ')+'</small><button type="button" class="btn alt" data-a="form">'+(has?T('Edit my answers','แก้คำตอบ'):T('Tell us about my child','บอกเกี่ยวกับน้อง'))+'</button></div></div>'}
function result(){var th=lang()!=='en',a=ageY(),nm=function(list,v){var x=list.filter(function(i){return i[0]===v})[0];return x?(th?x[2]:x[1]):''};
 var tags=[a!=null?T('Age ','วัย ')+Math.floor(a)+T(' yrs',' ปี'):'',].concat(st.skills.map(function(k){return '🎯 '+nm(SKILLS,k)}),st.likes.map(function(k){return '❤️ '+nm(LIKES,k)}),st.play.map(function(k){return nm(PLAY,k)}),[st.with?nm(WITH,st.with):'',st.budget!=null&&st.budget!==''?nm(BUD,st.budget):'']).filter(Boolean);
 var like=st.likes[0],lk=LIKES.filter(function(x){return x[0]===like})[0];
 return '<h3>'+T('Picks for your child','ของที่เหมาะกับน้อง')+'</h3><div class="sum">'+tags.map(function(t){return '<span>'+esc(t)+'</span>'}).join('')+'</div>'+
 '<div class="bar"><button type="button" class="btn alt" data-a="form">'+T('Edit answers','แก้คำตอบ')+'</button>'+(lk?'<button type="button" class="btn" data-a="ws">✏️ '+T('Request a '+lk[1]+' Worksheet','ขอ Worksheet ธีม'+lk[2])+'</button>':'')+'<a class="btn alt" href="'+TEST+'">📋 '+T('Do the free check for better picks','ทำแบบประเมินฟรีเพื่อให้แม่นขึ้น')+'</a></div>'+
 (lk?'<p class="lock">'+lk[3]+' '+T('We\'ll use '+lk[1].toLowerCase()+' for your child\'s card character and Worksheet theme. A teacher checks every Worksheet first.','ครูจะใช้ธีม'+lk[2]+'กับตัวละครบนการ์ดและ Worksheet ของน้อง ทุกชุดครูตรวจก่อนส่ง')+'</p>':'')+'<div id="tkiR"></div>'}
function draw(){var box=document.getElementById('tki');if(!box)return;load();var has=G(KEY);
 box.innerHTML=mode==='form'?form():(has&&mode!=='intro'?result():intro());
 if(box.querySelector('#tkiR')&&window.TSK_RECS){var a=ageY();TSK_RECS.mount(box.querySelector('#tkiR'),{lang:lang(),skills:skills(),temper:temper(),ageY:a!=null?a:5,editable:false,fromIntake:true,budget:st.budget?+st.budget:null,playWith:st.with})}}
function wsAsk(){var a=ageY(),lk=LIKES.filter(function(x){return x[0]===st.likes[0]})[0],sk=st.skills.map(function(k){return SKILLS.filter(function(s){return s[0]===k})[0][2]}).join(' และ ');
 var q='ขอ Worksheet เฉพาะลูก ธีม'+(lk?lk[2]:'สัตว์')+' สำหรับน้อง'+(a!=null?' '+Math.max(1,Math.floor(a))+' ขวบ':'')+(sk?' อยากฝึก'+sk:' ฝึกรอบด้าน');
 if(window.TSK_AI&&TSK_AI.ask)TSK_AI.ask(q)}
function init(){var shop=document.getElementById('shop');if(!shop||document.getElementById('tki'))return;
 var st0=document.createElement('style');st0.textContent=CSS;document.head.appendChild(st0);
 var box=document.createElement('div');box.id='tki';box.className='tki';var anchor=shop.querySelector('#ptype');anchor.parentNode.insertBefore(box,anchor);
 box.addEventListener('click',function(e){var b=e.target.closest('button,[data-a]');if(!b||!box.contains(b))return;var d=b.dataset;
  if(d.a==='form'){mode='form';draw();box.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(d.a==='close'){mode='intro';draw();return}
  if(d.a==='done'){save();mode='';draw();box.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(d.a==='ws'){wsAsk();return}
  if(d.k){var k=d.k,v=d.v;if(d.m){var i=st[k].indexOf(v);i<0?st[k].push(v):st[k].splice(i,1)}else st[k]=st[k]===v&&k!=='g'?(k==='budget'?null:''):v;
   b.parentNode.querySelectorAll('[data-k="'+k+'"]').forEach(function(x){x.setAttribute('aria-pressed',d.m?st[k].indexOf(x.dataset.v)>=0:st[k]===x.dataset.v)})}});
 box.addEventListener('input',function(e){var k=e.target.dataset&&e.target.dataset.s;if(k)st[k]=e.target.value});
 box.addEventListener('change',function(e){var k=e.target.dataset&&e.target.dataset.s;if(k)st[k]=e.target.value});
 load();draw();
 var route=function(){if(/(^|#)intake\b/.test(location.hash)){mode='form';draw();setTimeout(function(){box.scrollIntoView({block:'start'})},60)}};window.addEventListener('hashchange',route);route();
 document.addEventListener('click',function(e){if(e.target.closest('.lang-btn'))setTimeout(draw,30)});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.TSK_INTAKE={get:function(){return G(KEY)},open:function(){mode='form';draw()}};
})();
