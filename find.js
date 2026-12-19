/* One search for every test (INNR16 + Tinysteptest).
   Parents type what worries them, tick concerns, or both. Rules pick the tests that fit the age and
   the words, and say why. Nothing typed here leaves the device. */
(function(){
'use strict';
var TT='https://natchanontitle-cloud.github.io/Tinysteptest/';
var MB='https://natchanontitle-cloud.github.io/MBTI-TT/';
function L(th,en){return '<span data-lang="th">'+th+'</span><span data-lang="en">'+en+'</span>'}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

/* tests: a-b = child age range in years (null = any age, adult test) */
var TESTS={
 innr:{ic:'💖',th:'INNR16 นิสัยพื้นฐานของลูก',en:'INNR16 child temperament',a:0,b:18,url:MB,
   wth:'รู้ว่าลูกรับโลกแบบไหน ได้การ์ดตัวละครของน้อง และวิธีเล่นที่เข้ากับนิสัย',wen:'How your child takes in the world, a character card and play tips'},
 innrp:{ic:'👨‍👩‍👧',th:'INNR16 ของพ่อแม่',en:'INNR16 for parents',a:null,url:MB,
   wth:'รู้ type ของตัวเอง เพื่อคุยกับลูกและคุยกันเองได้ง่ายขึ้น',wen:'Know your own type to talk with your child and partner'},
 dev:{ic:'📈',th:'พัฒนาการตามวัย',en:'Development by age',a:0,b:18,url:TT+'#t=dev',
   wth:'กล้ามเนื้อ ภาษา ความคิด สังคม เทียบกับเด็กวัยเดียวกัน',wen:'Movement, language, thinking and social skills for the age'},
 autism:{ic:'🌱',th:'คัดกรองออทิสติก',en:'Autism screening',a:1,b:6,url:TT+'#t=autism',
   wth:'การสบตา การชี้ การหันตามชื่อ การเล่นกับคนอื่น',wen:'Eye contact, pointing, responding to name, social play'},
 adhd:{ic:'🧩',th:'สมาธิและการอยู่นิ่ง (ADHD)',en:'Attention and activity (ADHD)',a:4,b:18,url:TT+'#t=adhd',
   wth:'สมาธิ ความซน การรอคอย',wen:'Attention, activity level and waiting'},
 cog:{ic:'🧠',th:'EF ทักษะสมองส่วนหน้า',en:'EF executive function',a:2,b:18,url:TT+'#t=cog',
   wth:'คุมอารมณ์ วางแผน ความจำใช้งาน ยืดหยุ่นความคิด',wen:'Self-control, planning, working memory, flexible thinking'},
 sdq:{ic:'🎭',th:'อารมณ์และพฤติกรรม (SDQ)',en:'Emotions and behaviour (SDQ)',a:4,b:17,url:TT+'#t=sdq',
   wth:'อารมณ์ พฤติกรรม เพื่อน และจุดแข็งทางสังคม',wen:'Emotions, behaviour, friends and social strengths'},
 attach:{ic:'💛',th:'ความผูกพันลูกกับพ่อแม่',en:'Parent-child bonding',a:0,b:18,url:TT+'#t=attach',
   wth:'ความผูกพัน การแยกจากพ่อแม่',wen:'Bonding and separation'},
 parentmh:{ic:'💙',th:'สุขภาพใจของพ่อแม่',en:'Parent mental health',a:null,url:TT+'#t=parentmh',
   wth:'ความเครียด ความเศร้า ความกังวลของตัวเอง',wen:'Your own stress, low mood and worry'},
 parentstress:{ic:'😮‍💨',th:'ความเครียดจากการเลี้ยงลูก',en:'Parenting stress',a:null,url:TT+'#t=parentstress',
   wth:'ความเหนื่อยจากบทบาทพ่อแม่',wen:'Strain from the parenting role'},
 familyfunc:{ic:'🏡',th:'การทำงานร่วมกันของครอบครัว',en:'How the family works together',a:null,url:TT+'#t=familyfunc',
   wth:'การสื่อสาร บทบาท และการช่วยกันในบ้าน',wen:'Communication, roles and teamwork at home'}
};
/* concerns: chip + words that mean it + tests it points to */
var CONCERNS=[
 {id:'attention',ic:'🎯',th:'ซน สมาธิสั้น อยู่ไม่นิ่ง',en:'Restless, short attention',t:['adhd','cog'],
  re:/ซน|สมาธิ|วอกแวก|อยู่ไม่นิ่ง|นั่งไม่ติด|นั่งไม่นาน|นั่งได้ไม่นาน|ใจลอย|เหม่อ|ขี้ลืม|ไม่ฟัง|ไม่จดจ่อ|attention|hyper|restless|focus/i},
 {id:'emotion',ic:'😤',th:'อารมณ์แรง โวยวาย คุมตัวเองยาก',en:'Big emotions, tantrums',t:['cog','sdq'],
  re:/อารมณ์|โมโห|โวยวาย|ร้องไห้|กรี๊ด|ขว้าง|อาละวาด|หงุดหงิด|รอคิว|รอไม่ได้|ไม่ได้ดั่งใจ|แพ้แล้ว|tantrum|angry|meltdown/i},
 {id:'social',ic:'👥',th:'ไม่สบตา ไม่ชี้ เรียกไม่หัน',en:'Little eye contact or pointing',t:['autism','dev'],
  re:/ไม่สบตา|ไม่ชี้|เรียกไม่หัน|ไม่หันตาม|เล่นคนเดียว|ไม่สนใจคน|พูดซ้ำ|ทำซ้ำ|เรียงของ|หมุน|eye contact|pointing|autis/i},
 {id:'delay',ic:'📈',th:'พูดช้า เดินช้า ทำอะไรไม่ทันวัย',en:'Late talking or walking',t:['dev'],
  re:/พูดช้า|ยังไม่พูด|พูดไม่ชัด|เดินช้า|ยังไม่เดิน|ช้ากว่า|ล่าช้า|ไม่ทันวัย|ไม่สมวัย|จับดินสอ|กล้ามเนื้อ|ภาษา|delay|late talk|speech/i},
 {id:'friends',ic:'🧸',th:'ขี้อาย ไม่ค่อยมีเพื่อน',en:'Shy, few friends',t:['sdq','innr'],
  re:/ขี้อาย|อาย|ไม่กล้า|เพื่อน|เข้าสังคม|แยกตัว|shy|friend/i},
 {id:'behave',ic:'🌪️',th:'ดื้อ ก้าวร้าว พฤติกรรมไม่แน่ใจ',en:'Defiant or aggressive',t:['sdq','adhd'],
  re:/ดื้อ|ต่อต้าน|ก้าวร้าว|ตีคน|ตีเพื่อน|กัด|พฤติกรรม|เกเร|defian|aggress|behavio/i},
 {id:'bond',ic:'💛',th:'ติดพ่อแม่ งอแงเวลาแยกจาก',en:'Clingy, hard to separate',t:['attach','innr'],
  re:/ติดแม่|ติดพ่อ|แยกจาก|งอแง|ไม่ยอมไปโรงเรียน|ไม่ยอมไปเรียน|ขี้กลัว|กลัว|separat|clingy/i},
 {id:'know',ic:'💖',th:'อยากรู้จักนิสัยลูก ควรเล่นอะไร',en:'Know my child, what to play',t:['innr','dev'],
  re:/นิสัย|ตัวตน|บุคลิก|ชอบอะไร|ของเล่น|ของขวัญ|เล่นอะไร|ถนัด|จุดแข็ง|temperament|personality|toy|play/i},
 {id:'talk',ic:'🗣️',th:'คุยกับลูกหรือคู่ไม่เข้าใจกัน',en:'Hard to talk with child or partner',t:['innrp','familyfunc'],
  re:/คุยกับลูก|สื่อสาร|ไม่เข้าใจกัน|คุยไม่รู้เรื่อง|ทะเลาะ|สามี|ภรรยา|แฟน|คู่|ครอบครัว|talk|communicat|partner|family/i},
 {id:'me',ic:'💙',th:'ตัวเองเครียด เหนื่อย หมดไฟ',en:'I feel stressed or worn out',t:['parentstress','parentmh'],
  re:/เครียด|เหนื่อย|หมดไฟ|ไม่ไหว|ซึมเศร้า|นอนไม่หลับ|ท้อ|stress|tired|burn|depress|anxious/i}
];
var URGENT=/ทำร้ายตัวเอง|อยากตาย|ฆ่าตัว|ชัก|ถดถอย|เคยพูดได้แล้ว|พูดได้แล้วหาย|self.?harm|suicid|seizure|regress/i;
var picked={};

function ageOf(){var v=document.getElementById('fdAge').value;return v===''?null:+v}
function run(){
 var txt=(document.getElementById('fdText').value||'').slice(0,500),age=ageOf(),score={},why={};
 function add(t,n,w){score[t]=(score[t]||0)+n;(why[t]=why[t]||[]);if(w&&why[t].indexOf(w)<0)why[t].push(w)}
 CONCERNS.forEach(function(c){
  var hit=picked[c.id],m=txt&&c.re.exec(txt);
  if(!hit&&!m)return;
  var w=m?'“'+m[0]+'”':c.th;
  c.t.forEach(function(t,i){add(t,(hit?3:0)+(m?3:0)-i*.5,w)})});
 if(age!=null&&age<3){add('dev',1)}
 var out=Object.keys(score).filter(function(id){var t=TESTS[id];return t.a==null||age==null||(age>=t.a&&age<=t.b)})
  .sort(function(a,b){return score[b]-score[a]}).slice(0,5);
 if(out.indexOf('innr')<0&&(age==null||age<=18)){if(out.length>=5)out.pop();out.push('innr')}
 var skipped=Object.keys(score).filter(function(id){var t=TESTS[id];return t.a!=null&&age!=null&&(age<t.a||age>t.b)&&score[id]>=2});
 var res=document.getElementById('fdOut'),any=txt.trim()||Object.keys(picked).some(function(k){return picked[k]});
 if(!any){res.innerHTML='<p class="fd-hint">'+L('พิมพ์เล่าเรื่องลูก หรือแตะเรื่องที่กังวลอย่างน้อย 1 ข้อ','Type a few words or tap at least one worry')+'</p>';return}
 var h='';
 if(URGENT.test(txt))h+='<div class="fd-urgent">'+L('สิ่งที่เล่ามาควรปรึกษาแพทย์โดยเร็ว ถ้าเกี่ยวกับการทำร้ายตัวเอง โทรสายด่วนสุขภาพจิต 1323 ได้ตลอด 24 ชม.','Please see a doctor soon. For self-harm, call the Thai mental health line 1323 (24 h).')+'</div>';
 h+='<h3 class="fd-rt">'+L('แบบประเมินที่เหมาะกับน้อง'+(age!=null?' ('+(age<1?'ต่ำกว่า 1':age)+' ปี)':''),'Tests that fit'+(age!=null?' (age '+age+')':''))+'</h3><div class="fd-cards">';
 out.forEach(function(id,i){var t=TESTS[id],w=(why[id]||[]).slice(0,3).join(', ');
  h+='<a class="fd-card" href="'+t.url+'" target="_blank" rel="noopener"><span class="fd-n">'+(i+1)+'</span><span class="fd-ic">'+t.ic+'</span><span class="fd-b"><b>'+L(t.th,t.en)+'</b><small>'+L(t.wth,t.wen)+'</small>'+
   (w?'<em>'+L('เพราะ: '+esc(w),'Because: '+esc(w))+'</em>':id==='innr'?'<em>'+L('แนะนำทุกคน ใช้สร้างการ์ดและเลือกของเล่น','Suggested for everyone: card and toy picks')+'</em>':'')+
   '</span><span class="fd-go">'+L('เริ่ม','Start')+' →</span></a>'});
 h+='</div>';
 if(skipped.length)h+='<p class="fd-hint">'+L('ไม่ได้แนะนำ ','Left out ')+skipped.map(function(id){return L(TESTS[id].th,TESTS[id].en)}).join(', ')+L(' เพราะยังไม่ตรงกับวัยของน้อง',' because it does not fit the age')+'</p>';
 h+='<p class="fd-hint">'+L('ผลคัดกรองไม่ใช่การวินิจฉัย และเก็บอยู่ในเครื่องของคุณเท่านั้น อยากคุยต่อ ถาม Tiny Smart มุมขวาล่างได้เลย','Screening is not a diagnosis and stays on your device. Ask Tiny Smart (bottom right) to talk more.')+'</p>';
 res.innerHTML=h;
 try{localStorage.setItem('tsk-find',JSON.stringify({age:age,c:Object.keys(picked).filter(function(k){return picked[k]}),t:out,at:Date.now()}))}catch(e){}
 res.scrollIntoView({behavior:'smooth',block:'nearest'});
}
function mount(){
 var s=document.getElementById('find');if(!s)return;
 var ages='<option value="">'+'อายุของน้อง / Age'+'</option><option value="0">ต่ำกว่า 1 ปี / under 1</option>';
 for(var i=1;i<=18;i++)ages+='<option value="'+i+'">'+i+' ปี / '+i+' y</option>';
 s.innerHTML='<div class="section-inner"><div class="section-center"><div class="tag tag-b">'+L('เริ่มตรงนี้','Start here')+'</div>'+
  '<div class="section-title">'+L('ลูกเป็นแบบไหน <span>เล่าให้เราฟัง</span>','Tell us about <span>your child</span>')+'</div>'+
  '<p class="fd-lead">'+L('พิมพ์เล่าเรื่องลูก แตะเรื่องที่กังวล หรือทำทั้งสองอย่าง ระบบจะคัดแบบประเมินจาก INNR16 และแบบประเมินพัฒนาการที่เหมาะกับวัยให้','Type, tap your worries, or both. We pick the right INNR16 and development tests for the age.')+'</p></div>'+
  '<div class="fd-box"><div class="fd-row"><select id="fdAge" aria-label="อายุของน้อง">'+ages+'</select>'+
  '<input id="fdText" maxlength="500" placeholder="เช่น ลูก 4 ขวบ ซนมาก นั่งได้ไม่นาน ไม่ได้ดั่งใจจะโวยวาย" aria-label="เล่าเรื่องลูก">'+
  '<button type="button" id="fdGo" class="fd-btn">'+L('ค้นหาแบบประเมิน','Find tests')+'</button></div>'+
  '<div class="fd-chips" id="fdChips">'+CONCERNS.map(function(c){return '<button type="button" class="fd-chip" data-c="'+c.id+'" aria-pressed="false">'+c.ic+' '+L(c.th,c.en)+'</button>'}).join('')+'</div>'+
  '<div id="fdOut" aria-live="polite"></div></div></div>';
 var txt=document.getElementById('fdText'),ageSel=document.getElementById('fdAge');
 txt.addEventListener('input',function(){var m=/(\d{1,2})\s*(ขวบ|ปี|y)/.exec(txt.value);if(m&&+m[1]<=18&&ageSel.value==='')ageSel.value=String(+m[1])});
 txt.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();run()}});
 document.getElementById('fdGo').onclick=run;
 document.getElementById('fdChips').onclick=function(e){var b=e.target.closest('[data-c]');if(!b)return;var id=b.getAttribute('data-c');picked[id]=!picked[id];b.setAttribute('aria-pressed',picked[id]?'true':'false');b.classList.toggle('on',!!picked[id]);if(document.getElementById('fdOut').innerHTML)run()};
 ageSel.onchange=function(){if(document.getElementById('fdOut').innerHTML)run()};
 try{var k=JSON.parse(localStorage.getItem('tsk-kid')||'null');if(k&&k.by){var y=new Date().getFullYear()-k.by;if(y>=0&&y<=18)ageSel.value=String(y)}}catch(e){}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
window.TSK_FIND={run:run,TESTS:TESTS,CONCERNS:CONCERNS};
})();
