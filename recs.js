/* Tiny Step Kids shared recommender (recs.js).
 * Shows recommended toys and Worksheet sets from the shop catalog (products.js) on result pages
 * of the developmental test (Tinysteptest) and INNR16 child mode (MBTI-TT).
 *
 *   TSK_RECS.mount(el, {lang:'th'|'en', skills:{FM..SE:0-100}|null, temper:{act,ada,emo,sen,soc,per:0-100}|null,
 *                       ageY:fallback age in years, kid:{bm,by,g}|null, editable:true})
 *
 * Child info (birth month/year, optional gender) stays on this device only (localStorage 'tsk-kid').
 * Gender changes wording only, never which products are picked.
 * Product age/skills come from products.js when the admin has filled them; otherwise GUESS below.
 * See CONTRACT.md section "Recommendations". */
(function(){
'use strict';
var HUB='https://natchanontitle-cloud.github.io/Tinystepkids-krulukpad/';
var SK=['FM','EF','LG','LN','CR','SE'];
var SKN={FM:['fine motor','กล้ามเนื้อมือ'],EF:['focus and planning','สมาธิและการวางแผน'],LG:['logic and math','ตรรกะและคณิต'],LN:['language','ภาษา'],CR:['creativity','ความคิดสร้างสรรค์'],SE:['social and feelings','อารมณ์และสังคม']};
var MON=[['Jan','ม.ค.'],['Feb','ก.พ.'],['Mar','มี.ค.'],['Apr','เม.ย.'],['May','พ.ค.'],['Jun','มิ.ย.'],['Jul','ก.ค.'],['Aug','ส.ค.'],['Sep','ก.ย.'],['Oct','ต.ค.'],['Nov','พ.ย.'],['Dec','ธ.ค.']];
var KIDKEY='tsk-kid';

/* Guess per SKU until the admin fills age_min/age_max/skills in the back office.
 * [regex on SKU, age min, age max, skill weights 1-5 FM EF LG LN CR SE, years added per level number] */
var GUESS=[
 [/^B-H$|^B-OCC$|^B-SQ$/,2,6,[2,3,3,4,2,3]],[/^B-MB$|^B-THM$/,3,7,[3,5,3,1,2,1]],[/^B-ST$/,1,6,[1,2,1,5,3,4]],[/^B-PT$/,2,6,[4,2,1,1,5,2]],
 [/^BG-SHBG$/,2,5,[2,3,4,2,3,3]],[/^BG-AM$/,2,6,[1,4,3,2,1,4]],[/^BG-RD$/,3,7,[2,4,3,2,2,4]],[/^BG-WG$/,3,7,[2,3,5,1,1,3]],[/^BG-HC$/,2,6,[1,3,2,4,1,4]],
 [/^CC GAME$/,2,5,[4,2,2,1,4,2]],[/^BABY PS$/,1,3,[5,2,2,1,3,1]],[/^PS$/,3,7,[5,3,2,1,4,1]],[/^BABY TAN$/,2,4,[4,3,4,1,3,1]],[/^TAN$/,4,10,[3,4,5,1,4,1]],
 [/^M STICK$/,4,8,[3,3,5,1,2,1]],[/^BUILD STICK$/,3,8,[4,3,3,1,5,2]],[/^SHAPE BUILD$/,3,7,[4,3,4,1,5,1]],
 [/^W-CT(\d)$/,3,5,[5,3,2,1,4,1],1],[/^W-ฟัง(\d)$/,3,5,[1,4,2,5,1,2],1],[/^W-BE(\d)$/,2,4,[4,2,3,2,2,1],0.5],
 [/^W-CO(\d)$/,3,5,[2,3,5,1,1,1],1],[/^W-MT(\d)$/,5,7,[1,3,5,1,1,1],1],[/^W-WG(\d)$/,4,6,[1,3,5,1,1,1],1],[/^W-MP(\d)$/,6,8,[1,4,5,3,1,1],1],
 [/^W-MU\d$/,7,10,[1,3,5,1,1,1]],[/^W-CL$/,6,9,[1,4,5,1,1,1]],[/^W-FC$/,7,10,[1,3,5,1,2,1]],[/^W-MN$/,6,9,[1,3,5,2,1,3]],[/^W-CH$/,7,10,[1,4,5,2,1,1]],[/^W-MC$/,7,10,[1,4,5,2,1,1]],
 [/^W-IQ M(\d)$/,5,7,[1,4,5,1,2,1],1],[/^W-BC\d$/,4,7,[1,5,4,1,2,1]],[/^W-CODING(\d)$/,4,6,[1,5,4,1,2,1],1],[/^W-FL(\d)$/,6,8,[1,5,5,1,2,1],1],
 [/^W-TH$|^W-TH VO$/,4,7,[3,2,1,5,1,1]],[/^W-TR(\d)$/,3,5,[5,3,1,3,1,1],1],[/^W-SH$/,2,4,[3,2,3,2,4,1]],[/^W-FV$|^W-BD$/,2,5,[2,2,2,5,2,2]],
 [/^W-MAZE(\d)$/,3,6,[4,5,3,1,1,1],1],[/^W-DP(\d)$/,4,7,[1,4,5,1,1,1],1],[/^W-DT$/,3,6,[5,3,4,1,1,1]],[/^W-IQ(\d+)$/,3,5,[2,4,5,1,2,1],0.6],
 [/^W-COLOR$/,2,6,[4,2,1,1,5,2]],[/^W-JIG$/,3,7,[3,4,4,1,3,1]],[/^W-SU(\d)$/,4,7,[1,5,5,1,1,1],1.5],[/^W-BB$/,4,8,[2,4,4,1,5,1]],[/^W-TAN(\d)$/,4,8,[2,4,5,1,4,1],1.5],
 [/^W-EN$|^W-VO(\d)$|^W-BV(\d)$/,3,7,[2,2,1,5,1,1]],[/^W-SS(\d)$/,5,8,[1,4,5,2,1,1],1],[/^W-IQ READ(\d)$/,6,9,[1,4,3,5,1,1],1],[/^W-LG\d$/,6,10,[1,5,5,1,2,1]]
];
function guess(sku){
  for(var i=0;i<GUESS.length;i++){var g=GUESS[i],m=g[0].exec(sku);if(!m)continue;
    var lv=+(m[1]||m[2]||1)||1,add=(g[4]||0)*(lv-1);return {a:Math.round((g[1]+add)*2)/2,b:Math.round((g[2]+add)*2)/2,sk:g[3]}}
  return {a:3,b:8,sk:[2,2,2,2,2,2]};
}
function prof(p){var g=guess(p.sku);
  var a=(p.age_min!=null&&p.age_min!=='')?+p.age_min:g.a,b=(p.age_max!=null&&p.age_max!=='')?+p.age_max:(p.age_min!=null&&p.age_min!==''?a+4:g.b);
  /* ages typed in months by mistake (e.g. 36-72) */
  if(a>18)a=a/12;if(b>18)b=b/12;if(!(a>=0))a=g.a;if(!(b>=a))b=a+4;
  var sk=Array.isArray(p.skills)&&p.skills.length?SK.map(function(k){return p.skills.indexOf(k)>=0?5:1}):g.sk;
  return {a:a,b:b,sk:sk}}

/* ---------- products ---------- */
function products(){
  var base=(window.TSK_PRODUCTS||[]).slice(),ed={};
  try{ed=JSON.parse(localStorage.getItem('tsk-products-v1')||'{}')||{}}catch(e){}
  base=base.concat(ed.added||[]).map(function(p){return Object.assign({},p,(ed.over||{})[p.sku]||{})});
  return base.filter(function(p){return p&&p.sku&&!p.hide&&!p.review});
}
var loading=null;
function ready(cb){
  if(window.TSK_PRODUCTS)return cb();
  if(!loading){loading=[];var s=document.createElement('script');s.src=HUB+'products.js';
    s.onload=s.onerror=function(){var q=loading;loading=null;q.forEach(function(f){f()})};document.head.appendChild(s)}
  loading.push(cb);
}

/* ---------- child info (device only) ---------- */
function getKid(){try{return JSON.parse(localStorage.getItem(KIDKEY)||'null')}catch(e){return null}}
function setKid(k){try{localStorage.setItem(KIDKEY,JSON.stringify(k))}catch(e){}}
function ageMonths(k){if(!k||!k.by)return null;var d=new Date(),m=(d.getFullYear()*12+d.getMonth())-(+k.by*12+(k.bm!=null&&k.bm!==''?+k.bm:6));return m<0?null:m}
function ageText(m,th){var y=Math.floor(m/12),r=m%12;return th?((y?y+' ปี ':'')+(r?r+' เดือน':'')).trim()||'ไม่ถึง 1 เดือน':((y?y+(y>1?' yrs ':' yr '):'')+(r?r+' mo':'')).trim()||'under 1 mo'}

/* ---------- cart (same format as hub.js: localStorage 'tsk-cart-v1' = [{sku,qty}]) ---------- */
var CART='tsk-cart-v1';
function getCart(){try{var c=JSON.parse(localStorage.getItem(CART)||'[]');return Array.isArray(c)?c:[]}catch(e){return []}}
function inCart(s){return getCart().some(function(c){return c.sku===s})}
function addCart(s,on){var c=getCart().filter(function(x){return x.sku!==s});if(on){var old=getCart().filter(function(x){return x.sku===s})[0];c.push(old||{sku:s,qty:1})}try{localStorage.setItem(CART,JSON.stringify(c))}catch(e){}}

/* ---------- scoring ---------- */
function pick(o){
  var age=o.ageY,list=products();
  var w=SK.map(function(k){var v=o.skills&&o.skills[k];return v==null?0.55:0.25+0.75*(100-v)/100});
  var t=o.temper,z=function(k){return t&&t[k]!=null?(t[k]-50)/50:0},tb={book:0,boardgame:0,ziplock:0,worksheet:0};
  if(t){
    var act=z('act'),per=z('per'),soc=z('soc'),sen=z('sen'),emo=z('emo');
    w[0]+=0.25*act;w[4]+=0.2*act;w[2]+=-0.1*act;w[3]+=-0.1*act;
    w[1]+=0.15*per;w[2]+=0.1*per;tb.boardgame+=-0.08*per;tb.ziplock+=-0.06*per;
    w[5]+=0.2*soc+0.15*emo;tb.boardgame+=0.12*soc;tb.worksheet+=-0.05*soc;
    tb.book+=0.08*sen;tb.worksheet+=0.05*sen;tb.boardgame+=-0.05*sen;
    w=w.map(function(x){return Math.max(0.1,x)});
  }
  var seen={};
  var sc=list.map(function(p){var f=prof(p),s=0,n=0;
    f.sk.forEach(function(v,i){s+=v*w[i];n+=v});
    var d=age<f.a?f.a-age:age>f.b?age-f.b:0;
    return {p:p,f:f,d:d,sc:s/n+(tb[p.type]||0)-0.35*d+(p.img?0.15:0)+(p.price?0.02:0),
      why:SK.map(function(k,i){return [k,f.sk[i]*w[i]]}).sort(function(a,b){return b[1]-a[1]}).slice(0,2).map(function(x){return x[0]})}})
   .sort(function(a,b){return b.sc-a.sc});
  /* never come back empty: widen the age window until there are at least 6 items (out-of-age items still score lower) */
  var lim=1.5;while(lim<20&&sc.filter(function(x){return x.d<=lim}).length<6)lim+=1.5;
  if(lim<20)sc=sc.filter(function(x){return x.d<=lim});
  function top(types,n){var out=[];
    for(var i=0;i<sc.length&&out.length<n;i++){var x=sc[i];if(types.indexOf(x.p.type)<0)continue;
      var ser=x.p.sku.replace(/\s*\d+$/,'');if(seen[ser])continue;seen[ser]=1;out.push(x)}return out}
  var toys=top(['boardgame','ziplock','book'],3),sheets=top(['worksheet'],3);
  /* skills that need support most (only when real skill scores exist) */
  var focus=o.skills?SK.filter(function(k){return o.skills[k]!=null}).sort(function(a,b){return o.skills[a]-o.skills[b]}).slice(0,2):[];
  /* one more pick for each other skill, in case parents want to build other areas too */
  var more=SK.filter(function(k){return focus.indexOf(k)<0}).map(function(k){var i=SK.indexOf(k),best=null;
    list.forEach(function(p){var f=prof(p),ser=p.sku.replace(/\s*\d+$/,'');if(seen[ser]||f.sk[i]<4)return;var d=age<f.a?f.a-age:age>f.b?age-f.b:0;if(d>1.5)return;
      var v=f.sk[i]-0.6*d+(p.img?0.6:0)+(p.price?0.05:0);if(!best||v>best.v)best={v:v,p:p,f:f,d:d}});
    if(!best)return null;seen[best.p.sku.replace(/\s*\d+$/,'')]=1;return {p:best.p,f:best.f,d:best.d,why:[k],k:k}}).filter(Boolean);
  return {toys:toys,sheets:sheets,focus:focus,more:more,all:sc,total:list.length,fit:sc.filter(function(x){return x.d===0}).length};
}

/* ---------- no product fits -> ask the teacher's AI for a custom Worksheet (CONTRACT: ws_requests, note "AUTO") ----------
 * Fires when real skill scores exist and no in-age product trains the weakest skill well (skill score 4+), or nothing fits the age.
 * Sends only age + skill codes (TSKW1 code), never the child's name. Once per device per age/skills for 14 days. */
function gapOf(r,age,o){if(!o.skills||!r.focus.length)return null;var i=SK.indexOf(r.focus[0]);
  var good=r.all.some(function(x){return x.d===0&&x.f.sk[i]>=4});return good&&r.fit?null:r.focus}
function apiUrl(){var s=window.TSK_SHOP||{};if(s.api)return s.api;try{var c=JSON.parse(localStorage.getItem('tsk-shop-v1')||'{}');return (c&&c.api)||''}catch(e){return ''}}
function autoReq(gap,age,st){var a=Math.max(1,Math.min(16,Math.round(age))),sig=a+'.'+gap.join('-'),seen={};
  try{seen=JSON.parse(localStorage.getItem('tsk-autoreq')||'{}')||{}}catch(e){}
  if(seen[sig]&&Date.now()-seen[sig].t<14*864e5){st.code=seen[sig].c;st.sent=true;return}
  var u=apiUrl();if(!u)return;
  var code='TSKW1.'+a+'.'+gap.join('-')+'.animals.'+Math.random().toString(36).slice(2,7).toUpperCase();st.code=code;
  fetch(u,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'wsreq',code:code,site:'auto',note:'AUTO: ไม่มีสินค้าที่ตรงกับวัย '+a+' ปี ด้าน '+gap.join(', ')})})
   .then(function(r){return r.json()}).then(function(j){if(j&&j.ok){st.sent=true;seen[sig]={t:Date.now(),c:code};try{localStorage.setItem('tsk-autoreq',JSON.stringify(seen))}catch(e){}if(st.redraw)st.redraw()}}).catch(function(){})}

/* ---------- view ---------- */
var CSS='.tskr{font:inherit;color:#24323c;margin-top:14px;text-align:left}.tskr h4{margin:0 0 4px;font-size:17px}.tskr .tskr-s{font-size:13px;color:#4b5b66;margin:0 0 10px}'+
'.tskr-kid{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#f5faff;border:1px solid #dcecf7;border-radius:14px;padding:10px 12px;margin-bottom:12px;font-size:13.5px}'+
'.tskr-kid select{font:inherit;padding:6px 8px;border-radius:10px;border:1px solid #cfe3ee;background:#fff;color:#24323c}'+
'.tskr-g{display:inline-flex;gap:4px}.tskr-g button{font:inherit;font-size:13px;padding:6px 10px;border-radius:999px;border:1px solid #cfe3ee;background:#fff;color:#24323c;cursor:pointer}'+
'.tskr-g button[aria-pressed="true"]{background:#8B5CF6;border-color:#8B5CF6;color:#fff}.tskr-lock{flex-basis:100%;font-size:11.5px;color:#6b7a86}'+
'.tskr h5{margin:12px 0 6px;font-size:14.5px}.tskr-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}'+
'@media(max-width:560px){.tskr-row{grid-template-columns:1fr}.tskr-c{flex-direction:row!important}.tskr-c .tskr-i{width:88px!important;height:88px!important;aspect-ratio:auto!important;flex:none}}'+
'.tskr-c{display:flex;flex-direction:column;border:1px solid #e3eef6;border-radius:16px;overflow:hidden;background:#fff;text-decoration:none;color:inherit}'+
'.tskr-i{width:100%;aspect-ratio:1/1;background:#f2f7fb;display:flex;align-items:center;justify-content:center;font-size:34px}'+
'.tskr-i img{width:100%;height:100%;object-fit:cover}.tskr-b{padding:8px 10px 10px;display:flex;flex-direction:column;gap:3px;min-width:0}'+
'.tskr-b b{font-size:14px;line-height:1.3}.tskr-b small{font-size:12px;color:#4b5b66;line-height:1.35}.tskr-p{font-weight:700;color:#6d3fe0;font-size:13.5px}'+
'.tskr-go{display:inline-block;margin-top:12px;background:#8B5CF6;color:#fff!important;text-decoration:none;padding:10px 18px;border-radius:999px;font-weight:700;font-size:14px}'+
'.tskr-n{font-size:11.5px;color:#6b7a86;margin:8px 0 0}'+
'.tskr-rk{align-self:flex-start;font-size:12px;font-weight:800;color:#6d3fe0;background:#f1ebff;border-radius:999px;padding:2px 9px}.tskr-rk.r1{background:#fff2c2;color:#7a5200}'+
'.tskr .tskr-why{color:#24323c;background:#f5faff;border-radius:8px;padding:4px 6px;margin-top:2px}'+
'.tskr-how{background:#fff;border:1px solid #e3eef6;border-radius:14px;padding:8px 12px;margin:0 0 10px;font-size:13.5px}.tskr-how summary{cursor:pointer;font-weight:700}.tskr-how ol{margin:8px 0 2px 18px;padding:0}.tskr-how li{margin:3px 0}'+
'.tskr-set{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:14px 0 4px;padding:12px 14px;border-radius:16px;background:linear-gradient(120deg,#f5f0ff,#eaf7ff);border:1px solid #e0d6fb}.tskr-set b{flex-basis:100%;font-size:15px}.tskr-set small{flex:1;min-width:180px;color:#4b5b66}'+
'.tskr-f{font-size:13.5px;margin:0 0 10px;background:#fff7e6;border:1px solid #ffe2a8;border-radius:12px;padding:8px 12px}.tskr-tag{align-self:flex-start;font-size:11.5px;font-weight:700;color:#0f766e;background:#e6f7f4;border-radius:999px;padding:2px 8px}'+
'.tskr-more{grid-template-columns:repeat(4,minmax(0,1fr))}@media(max-width:560px){.tskr-more{grid-template-columns:1fr}}'+
/* guard against host page styles */
'.tskr .tskr-kid select{width:auto!important;display:inline-block!important;margin:0!important;min-height:0!important;height:auto!important;flex:0 0 auto}'+
'.tskr .tskr-g button{width:auto!important;min-width:0!important;min-height:0!important;height:auto!important;margin:0!important;box-shadow:none!important;line-height:1.3!important}'+
'.tskr .tskr-i{overflow:hidden;padding:0!important;margin:0!important}.tskr .tskr-i img{width:100%!important;height:100%!important;max-width:none!important;object-fit:cover;object-position:top;border-radius:0!important;margin:0!important;display:block}'+
'.tskr .tskr-c a{text-decoration:none!important;color:inherit}.tskr-btns{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}'+
'.tskr .tskr-add,.tskr .tskr-buy{font:inherit!important;font-size:13px!important;font-weight:700!important;padding:7px 12px!important;border-radius:999px!important;cursor:pointer;width:auto!important;min-height:0!important;margin:0!important;line-height:1.2!important;box-shadow:none!important;text-align:center}'+
'.tskr .tskr-add{background:#fff!important;color:#6d3fe0!important;border:1.5px solid #8B5CF6!important}.tskr .tskr-add.in{background:#eee8ff!important}'+
'.tskr a.tskr-buy{background:#8B5CF6!important;color:#fff!important;border:1.5px solid #8B5CF6}.tskr .tskr-go.alt{background:#fff!important;color:#6d3fe0!important;border:1.5px solid #8B5CF6}';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
var EMO={book:'📘',boardgame:'🎲',ziplock:'🧩',worksheet:'✏️'};

/* who picks the products: 'both' (default: parents see ranked picks, the admin also gets a report), 'admin', 'ai' */
function picksMode(){var m=window.TSK_SHOP&&window.TSK_SHOP.picks;return m==='admin'||m==='ai'?m:'both'}
function mount(el,o){
  if(!el)return;o=o||{};
  /* the AI chat (ai.js) reads the latest result shown on this page */
  TSK_RECS.last={el:el,o:o};if(window.TSK_AI&&TSK_AI.seen)try{TSK_AI.seen(el,o)}catch(e){}
  if(!document.getElementById('tskr-css')){var st=document.createElement('style');st.id='tskr-css';st.textContent=CSS;document.head.appendChild(st)}
  var th=(o.lang||'th')!=='en',T=function(e,t){return th?t:e};
  var kid=o.kid||getKid()||{};
  var box=document.createElement('div');box.className='tskr';el.appendChild(box);
  var auto={redraw:function(){draw()}};
  function draw(){
    var m=ageMonths(kid),age=m!=null?m/12:(o.ageY!=null?o.ageY:5),r=pick({ageY:age,skills:o.skills,temper:o.temper});
    var gap=gapOf(r,age,o);if(gap&&!auto.code&&o.autoReq!==false)autoReq(gap,age,auto);
    var autoBox=gap&&auto.sent?'<p class="tskr-f">🧑‍🏫 '+T('The shop has nothing that fits '+gap.map(function(k){return SKN[k][0]}).join(' and ')+' at this age yet, so the teacher\'s AI is drafting a custom Worksheet. The teacher checks it first, then it appears in the shop. Code ','ร้านยังไม่มีชุดที่ตรงกับด้าน'+gap.map(function(k){return SKN[k][1]}).join(' และ ')+'สำหรับวัยนี้ ครูให้ AI ร่าง Worksheet เฉพาะน้องแล้ว ครูจะตรวจก่อนแล้วนำขึ้นร้าน รหัสคำขอ ')+'<b>'+esc(auto.code)+'</b></p>':'';
    var who=kid.g==='b'?T('your boy','น้องผู้ชาย'):kid.g==='g'?T('your girl','น้องผู้หญิง'):T('your child','น้อง');
    var yr=new Date().getFullYear(),ys=[];for(var y=yr;y>=yr-18;y--)ys.push(y);
    var card=function(x,lab,rank,why){var p=x.p,f=x.f,nm=th&&p.name_th?p.name_th:p.name,pi=p.img||(p.samples||[])[0]||'',img=pi?(/^(data:|https?:)/.test(pi)?pi:HUB+pi):'',u=HUB+'#p='+encodeURIComponent(p.sku),free=p.sale==='free',inc=inCart(p.sku);
      return '<div class="tskr-c"><a class="tskr-i" href="'+u+'" target="_blank" rel="noopener">'+(img?'<img src="'+esc(img)+'" alt="" loading="lazy">':(EMO[p.type]||'🎁'))+'</a>'+
      '<div class="tskr-b">'+(rank?'<span class="tskr-rk r'+rank+'">'+(['🥇','🥈','🥉'][rank-1]||'')+' '+T('No. '+rank,'อันดับ '+rank)+'</span>':'')+(lab?'<span class="tskr-tag">'+T('Builds ','ด้าน')+lab+'</span>':'')+'<a href="'+u+'" target="_blank" rel="noopener"><b>'+esc(nm)+'</b></a><small>'+T('Ages ','วัย ')+f.a+'–'+f.b+T(' yrs',' ปี')+' · '+T('builds ','เสริม')+x.why.map(function(k){return SKN[k][th?1:0]}).join(T(' and ',' และ'))+'</small>'+(why?'<small class="tskr-why">💡 '+esc(why)+'</small>':'')+
      '<span class="tskr-p">'+(free?T('Free','ฟรี'):p.price?Number(p.price).toLocaleString()+T(' THB',' บาท'):T('Ask for price','สอบถามราคา'))+'</span>'+
      '<div class="tskr-btns">'+(free?'<a class="tskr-buy" href="'+u+'" target="_blank" rel="noopener">'+T('Use free','ใช้ฟรี')+'</a>':
        '<button type="button" class="tskr-add'+(inc?' in':'')+'" data-add="'+esc(p.sku)+'">'+(inc?T('✓ In cart','✓ ในตะกร้า'):T('Add to cart','ใส่ตะกร้า'))+'</button><a class="tskr-buy" data-buy="'+esc(p.sku)+'" href="'+HUB+'#cart" target="_blank" rel="noopener">'+T('Order now','สั่งเลย')+'</a>')+'</div></div></div>'};
    var n=getCart().length,mode=picksMode();
    /* plain-words reason for each pick */
    var reason=function(x){var hit=x.why.filter(function(k){return r.focus.indexOf(k)>=0}),w=(hit.length?hit:x.why).map(function(k){return SKN[k][th?1:0]}).join(T(' and ',' และ'));
      return (hit.length?T('Builds '+w+', the area your child needs most. ','ช่วยเสริม'+w+' ซึ่งเป็นด้านที่น้องควรเสริมที่สุด '):T('Practises '+w+'. ','ได้ฝึก'+w+' '))+(x.d===0?T('Right for this age.','เหมาะกับวัยนี้พอดี'):T('A little outside this age, still fine.','ห่างจากวัยนี้เล็กน้อย ยังเล่นได้'))};
    var ranked=function(list){return list.map(function(x,i){return card(x,null,i+1,reason(x))}).join('')};
    /* what Tiny Smart did, in plain words */
    var sk=o.skills?SK.filter(function(k){return o.skills[k]!=null}).sort(function(a,b){return o.skills[a]-o.skills[b]}):[];
    var how='<details class="tskr-how"><summary>🧠 '+T('How Tiny Smart picked these','Tiny Smart เลือกให้อย่างไร')+'</summary><ol>'+
      '<li>'+(sk.length?T('Read the result: the lowest areas are ','อ่านผลของน้อง: ด้านที่คะแนนต่ำสุดคือ ')+sk.slice(0,2).map(function(k){return SKN[k][th?1:0]+' ('+Math.round(o.skills[k])+'/100)'}).join(T(' and ',' และ ')):o.temper?T('Read your child\'s play style from INNR16 (active, social, calm…).','อ่านสไตล์การเล่นของน้องจาก INNR16 เช่น ชอบขยับตัว ชอบเล่นกับเพื่อน หรือชอบเล่นเงียบๆ'):T('No scores yet, so I looked at age only.','ยังไม่มีคะแนน จึงดูจากวัยอย่างเดียว'))+'</li>'+
      '<li>'+T('Looked at all '+r.total+' items in the shop and kept the '+r.fit+' that fit age '+(m!=null?ageText(m,th):age+' yrs')+'.','ดูสินค้าทั้งร้าน '+r.total+' ชิ้น เหลือ '+r.fit+' ชิ้นที่เหมาะกับวัย '+(m!=null?ageText(m,th):age+' ปี'))+'</li>'+
      '<li>'+T('Scored each one by how much it trains those areas, then ranked them.','ให้คะแนนแต่ละชิ้นว่าช่วยฝึกด้านที่ควรเสริมได้มากแค่ไหน แล้วเรียงอันดับ')+'</li>'+
      '<li>'+T('Skipped repeats from the same series and put items with real photos first.','ไม่เลือกรุ่นซ้ำกัน และให้ชิ้นที่มีรูปจริงขึ้นก่อน')+'</li>'+
      '<li>'+T('Picked one more for each other skill, in case you want to build those too.','เลือกเพิ่มด้านละ 1 ชิ้น เผื่ออยากพัฒนาด้านอื่นด้วย')+'</li></ol></details>';
    /* the starter set: #1 toy + #1 Worksheet (+ #1 extra) in one tap */
    var set=[r.toys[0],r.sheets[0],r.more[0]].filter(Boolean),setSum=set.reduce(function(a,x){return a+(+x.p.price||0)},0),setAll=set.every(function(x){return +x.p.price});
    var setBox=set.length>1?'<div class="tskr-set"><b>🎒 '+T('Starter set for ','ชุดเริ่มต้นสำหรับ')+who+'</b><small>'+set.map(function(x){return esc(th&&x.p.name_th?x.p.name_th:x.p.name)}).join(' + ')+'</small>'+
      '<span class="tskr-p">'+(setAll?T('Total ','รวม ')+setSum.toLocaleString()+T(' THB',' บาท'):T('Ask for price','สอบถามราคา'))+'</span>'+
      '<button type="button" class="tskr-buy" data-set="'+esc(set.map(function(x){return x.p.sku}).join('|'))+'">'+T('Add the whole set to cart','ใส่ตะกร้าทั้งชุด')+'</button></div>':'';
    if(mode==='admin'){box.innerHTML='<h4>🎁 '+T('Kru Lukpad will pick toys for ','ครูลูกปัทจะช่วยเลือกของเล่นให้')+who+'</h4><p class="tskr-s">'+T('Tell Tiny Smart a little more and the teacher picks the best toys and Worksheets for your child.','เล่าให้ Tiny Smart ฟังอีกนิด แล้วครูจะเลือกของเล่นและ Worksheet ที่เหมาะกับน้องที่สุดให้ค่ะ')+'</p>'+how;return}
    box.innerHTML='<h4>🎁 '+T('Toys and Worksheets picked for ','ของเล่นและ Worksheet ที่เหมาะกับ')+who+(m!=null?T(', age ',' วัย ')+ageText(m,th):'')+'</h4>'+
     (r.focus.length?'<p class="tskr-f">🎯 '+T('From the result, build up: ','จากผลทดสอบ ควรเสริม: ')+r.focus.map(function(k){return '<b>'+SKN[k][th?1:0]+'</b>'}).join(T(' and ',' และ '))+'</p>':'')+autoBox+'<p class="tskr-s">'+(o.temper&&!o.skills?T('Picked by age and how your child likes to play.','เลือกจากวัยและสไตล์การเล่นของน้อง'):T('Picked by age, with more weight on the skills that need support.','เลือกจากวัย และเน้นทักษะที่ควรเสริม'))+'</p>'+
     (o.editable!==false?'<div class="tskr-kid"><span>'+T('Born','เกิดเดือน')+'</span><select data-k="bm"><option value="">'+T('Month','เดือน')+'</option>'+MON.map(function(x,i){return '<option value="'+i+'"'+(String(kid.bm)===String(i)?' selected':'')+'>'+x[th?1:0]+'</option>'}).join('')+'</select>'+
      '<select data-k="by"><option value="">'+T('Year','ปี')+'</option>'+ys.map(function(y){return '<option value="'+y+'"'+(+kid.by===y?' selected':'')+'>'+(th?y+543:y)+'</option>'}).join('')+'</select>'+
      (TSK_RECS.GENDER?'<span class="tskr-g" role="group" aria-label="'+T('Gender (optional)','เพศ (ไม่บังคับ)')+'">'+[['b','Boy','ชาย'],['g','Girl','หญิง'],['','Prefer not to say','ไม่ระบุ']].map(function(g){return '<button type="button" data-g="'+g[0]+'" aria-pressed="'+((kid.g||'')===g[0])+'">'+g[th?2:1]+'</button>'}).join('')+'</span>':'')+
      '<span class="tskr-lock">🔒 '+T('Optional. Kept on this device only, never sent anywhere. Gender does not change what we suggest.','ไม่บังคับ เก็บไว้ในเครื่องนี้เท่านั้น ไม่ส่งไปที่ไหน และเพศไม่มีผลกับของที่แนะนำ')+'</span></div>':'')+
     how+
     (r.toys.length?'<h5>'+T('Toys and games, ranked','ของเล่นและเกม เรียงตามอันดับ')+'</h5><div class="tskr-row">'+ranked(r.toys)+'</div>':'')+
     (r.sheets.length?'<h5>'+T('Worksheet sets, ranked','ชุด Worksheet เรียงตามอันดับ')+'</h5><div class="tskr-row">'+ranked(r.sheets)+'</div>':'')+
     setBox+
     (r.more.length?'<h5>'+T('More picks, to build other skills too','สินค้าแนะนำเพิ่มเติม เผื่ออยากพัฒนาด้านอื่น')+'</h5><div class="tskr-row tskr-more">'+r.more.map(function(x){return card(x,SKN[x.k][th?1:0])}).join('')+'</div>':'')+
     (!r.toys.length&&!r.sheets.length?'<p class="tskr-s">'+T('No products for this age yet. Ask us in chat.','ยังไม่มีสินค้าสำหรับวัยนี้ สอบถามทางแชทได้เลย')+'</p>':'')+
     (n?'<a class="tskr-go" href="'+HUB+'#cart" target="_blank" rel="noopener">🛒 '+T('Go to cart and order','ไปที่ตะกร้าและสั่งซื้อ')+' ('+n+')</a> ':'')+'<a class="tskr-go'+(n?' alt':'')+'" href="'+HUB+'#shop" target="_blank" rel="noopener">'+T('See everything in the shop','ดูสินค้าทั้งหมดในร้าน')+'</a>'+
     '<p class="tskr-n">'+T('Suggestions use age and scores only. They are not a diagnosis or treatment.','คำแนะนำนี้ดูจากวัยและคะแนนเท่านั้น ไม่ใช่การวินิจฉัยหรือการรักษา')+'</p>';
  }
  box.addEventListener('change',function(e){var k=e.target.dataset&&e.target.dataset.k;if(!k)return;kid[k]=e.target.value;if(!o.kid)setKid(kid);if(o.onKid)o.onKid(kid);draw()});
  box.addEventListener('click',function(e){var a=e.target.closest('[data-add]');if(a){addCart(a.dataset.add,!inCart(a.dataset.add));draw();return}var st=e.target.closest('[data-set]');if(st){st.dataset.set.split('|').forEach(function(s){addCart(s,true)});draw();return}var y=e.target.closest('[data-buy]');if(y){addCart(y.dataset.buy,true);setTimeout(draw,0);return}var b=e.target.closest('[data-g]');if(!b)return;kid.g=b.dataset.g;if(!o.kid)setKid(kid);if(o.onKid)o.onKid(kid);draw()});
  box.innerHTML='<p class="tskr-s">…</p>';
  ready(draw);
  return box;
}
window.TSK_RECS={mount:mount,picksMode:picksMode,pick:function(o){return pick(o)},guess:guess,getKid:getKid,setKid:setKid,ageMonths:ageMonths,GENDER:true,HUB:HUB};
/* the shared "Tiny Smart" chat lives in ai.js; every site that loads recs.js gets it (set window.TSK_AI_OFF=true to skip) */
if(!window.TSK_AI_OFF&&!document.querySelector('script[data-tsk-ai]')){var ai=document.createElement('script');ai.src=HUB+'ai.js';ai.async=true;ai.setAttribute('data-tsk-ai','');(document.head||document.documentElement).appendChild(ai)}
})();
