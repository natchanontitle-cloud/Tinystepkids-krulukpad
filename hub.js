/* Tiny Steps Kids hub: shop, cart and checkout (customers) + back office (#admin).
 * Products: window.TSK_PRODUCTS from products.js. Admin edits stay on the admin's device
 * (localStorage 'tsk-products-v1') until published as a new products.js.
 * Orders go to the shared Google Sheet through the Apps Script web app (TSK_SHOP.api),
 * tab shop_orders. See CONTRACT.md section 2. */
(function(){
'use strict';
var APP='https://natchanontitle-cloud.github.io/Tinystep-toy/';
var TEST='https://natchanontitle-cloud.github.io/Tinysteptest/';
var INNR='https://natchanontitle-cloud.github.io/MBTI-TT/';
var ADMIN_H=1064678636; /* same admin login as the worksheet app */
var KEY='tsk-products-v1', CFGKEY='tsk-shop-v1', CART='tsk-cart-v1', MINE='tsk-myorders-v1';
var SHOP=Object.assign({order:'https://m.me/tinystepkidsbykrulukpad',api:'',pay:'',line:'',ai:'',aiProv:'',aiModel:''},window.TSK_SHOP||{});
var SK=['FM','EF','LG','LN','CR','SE'];
var SKN={FM:['Fine motor','กล้ามเนื้อมือ'],EF:['Focus & planning','สมาธิและการวางแผน'],LG:['Logic & math','ตรรกะและคณิต'],LN:['Language','ภาษา'],CR:['Creativity','ความคิดสร้างสรรค์'],SE:['Social & emotional','อารมณ์และสังคม']};
var TYPES={book:['Books','หนังสือ','📘','#eaf4ff'],boardgame:['Board games','บอร์ดเกม','🎲','#fff4e6'],ziplock:['Play kits','ชุดเกมเล่นมือ','🧩','#eafbf3'],worksheet:['Worksheets','Worksheet','✏️','#f5f0ff']};
/* how an item is sold: ship = we send a copy, online = unlocked after payment, free = open for everyone */
var SALE={ship:['📦 Shipped to you','📦 ส่งถึงบ้าน'],online:['🔓 Online: print it yourself after payment','🔓 ออนไลน์ พิมพ์เองหลังโอน'],free:['🎁 Free','🎁 ใช้ฟรี']};
var STATUS={new:['Checking payment','รอตรวจการโอน','#fff7ed','#c2410c'],paid:['Paid, preparing','ชำระแล้ว กำลังเตรียมส่ง','#eff6ff','#1d4ed8'],shipped:['Shipped','ส่งแล้ว','#f0fdf4','#15803d'],done:['Done (online unlocked)','เสร็จแล้ว (ปลดล็อคแล้ว)','#f0fdf4','#15803d'],cancel:['Cancelled','ยกเลิก','#f4f4f5','#71717a']};
var $=function(s,r){return (r||document).querySelector(s)};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var T=function(en,th){return '<span data-lang="en">'+en+'</span><span data-lang="th">'+th+'</span>'};
var th=function(){return document.body.classList.contains('th')};
var L=function(en,th_){return th()?th_:en};
var hash=function(s){var h=2166136261;for(var i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
var load=function(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
var store=function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
var SS={get:function(k){try{return sessionStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{sessionStorage.setItem(k,v)}catch(e){}},del:function(k){try{sessionStorage.removeItem(k)}catch(e){}}};
/* "Remember me on this device": localStorage tsk-keep {u:1 member, a:1 staff} restores the session flags in every tab (the worksheet app reads it too) */
function keepGet(){try{return JSON.parse(localStorage.getItem('tsk-keep')||'{}')||{}}catch(e){return {}}}
function keepSet(k,on){try{var o=keepGet();if(on)o[k]=on===true?1:on;else delete o[k];Object.keys(o).length?localStorage.setItem('tsk-keep',JSON.stringify(o)):localStorage.removeItem('tsk-keep')}catch(e){}}
(function(){var k=keepGet();if(k.u&&!SS.get('tsk-user'))SS.set('tsk-user','1');if(k.a&&!SS.get('tsk-admin')){SS.set('tsk-admin','1');if(k.s)SS.set('tsk-staff',k.s)}})();
var baht=function(n){return '฿'+Number(n||0).toLocaleString()};

/* ---------- data ---------- */
var edits=load(KEY,{over:{},added:[]});
Object.assign(SHOP,load(CFGKEY,{}));
function member(){var a=load('wsgen3-adm',{});return a.acct&&a.uin&&SS.get('tsk-user')==='1'?a.acct:null}
function api(){if(SHOP.api)return SHOP.api;var a=load('wsgen3-adm',{});return (a.sheet&&a.sheet.url)||''}
function all(){
  var base=(window.TSK_PRODUCTS||[]).concat(edits.added||[]);
  return base.map(function(p){return Object.assign({},p,edits.over[p.sku]||{})});
}
function bySku(s){return all().filter(function(p){return p.sku===s})[0]}
/* on sale = shown and passed the teacher check. review: 'wait' new item waiting for Admin (ครู), 'fix' sent back; pend = new sample pictures for a live item */
function live(p){return p&&!p.hide&&!p.review}
var RQ='tsk-review-v1';
/* the Worksheet studio (same site) drops sample pictures in localStorage tsk-review-v1 [{sku,name,type,samples,by,at,set}]; fold them into the product edits */
function takeQueue(){var q=load(RQ,[]);if(!Array.isArray(q)||!q.length)return 0;var n=0;
  q.forEach(function(x){if(!x||!x.sku||!Array.isArray(x.samples)||!x.samples.length)return;var sku=String(x.sku).trim().slice(0,40),p=bySku(sku),info={by:x.by||'',at:x.at||new Date().toISOString(),set:x.set||''};
    if(!p){edits.added.push({sku:sku,name:String(x.name||sku).slice(0,80),type:TYPES[x.type]?x.type:'worksheet'});setField(sku,'review','wait')}
    if(!p||p.review){setField(sku,'samples',x.samples.slice(0,6));setField(sku,'review','wait');setField(sku,'rinfo',info);setField(sku,'pend',null)}
    else setField(sku,'pend',Object.assign({samples:x.samples.slice(0,6)},info));n++});
  try{localStorage.removeItem(RQ)}catch(e){}saveEdits();return n}
function toReview(){return all().filter(function(p){return p.review||(p.pend&&p.pend.samples)})}
function saleOf(p){return SALE[p.sale]?p.sale:'ship'}
function saveEdits(){store(KEY,edits)}
function setField(sku,k,v){(edits.over[sku]=edits.over[sku]||{})[k]=v;saveEdits()}
function sorted(p){return (p.skills||[]).length||(p.tags||[]).length}
/* AI for Tiny Smart: provider + model go to llm-gateway with each chat; keys stay in Script Properties */
var AIPROV=[['','Default (set in Apps Script)','ตามที่ตั้งใน Apps Script'],['gemini','Google Gemini','Google Gemini'],['anthropic','Anthropic Claude','Anthropic Claude'],['openai','OpenAI GPT','OpenAI GPT'],['grok','xAI Grok','xAI Grok'],['compat','Other (OpenAI-compatible)','อื่นๆ (แบบ OpenAI)']];
function aiPick(){var p=$('#boprov')?$('#boprov').value:'',m=$('#bomodel')?$('#bomodel').value.trim():'';return {p:p,m:/^[\w.\-:\/]{2,80}$/.test(m)?m:''}}
function aiLink(){var u=$('#boaiurl')?$('#boaiurl').value.trim():'';return u||SHOP.ai||api()}
function aiCall(u,body){return fetch(u,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)}).then(function(r){return r.json()})}
function aiTest(){var u=aiLink(),out=$('#boaires'),k=aiPick(),t0=Date.now();if(!out)return;
  if(!u){out.textContent=L('Put the AI chat link above first.','ใส่ลิงก์ AI แชทด้านบนก่อนค่ะ');return}
  out.textContent=L('Checking which AIs have a key…','กำลังเช็กว่ามีคีย์ AI เจ้าไหนบ้าง…');
  aiCall(u,{action:'chat',info:true}).then(function(i){
    if(!i||!i.ok){out.textContent=L('The script did not answer: ','สคริปต์ตอบกลับไม่ได้: ')+((i&&i.error)||'?')+(i&&i.error==='off'?L(' (set AI_PUBLIC = on)',' (ใส่ AI_PUBLIC = on ใน Script Properties)'):L(' · paste the latest llm-gateway.gs and deploy a new version',' · วาง llm-gateway.gs ฉบับล่าสุดแล้ว Deploy เวอร์ชันใหม่'));return}
    var dl=$('#bomodels');if(dl)dl.innerHTML=i.providers.map(function(p){return '<option value="'+esc(p.model)+'">'+esc(p.id)+'</option>'}).join('');
    var have=i.providers.map(function(p){return p.id+(p.model?' ('+p.model+')':'')}).join(', ')||L('none','ยังไม่มี');
    out.innerHTML=esc(L('Keys found: ','มีคีย์: ')+have+L(' · default: ',' · ค่าตั้งต้น: ')+i.chosen)+'<br>'+esc(L('Asking a test question…','กำลังลองถามจริง…'));
    return aiCall(u,{action:'chat',site:'shop',lang:th()?'th':'en',need:'',provider:k.p,model:k.m,known:{age:4},msgs:[{r:'u',t:L('Test: one short tip to play with a 4-year-old.','ทดสอบ: ขอเคล็ดลับเล่นกับลูก 4 ขวบ 1 ประโยค')}],cands:[]}).then(function(j){
      var sec=((Date.now()-t0)/1000).toFixed(1);
      if(!j||j.error){out.innerHTML=esc(L('Keys found: ','มีคีย์: ')+have)+'<br>❌ '+esc(String((j&&j.error)||'?').slice(0,160))+(j&&j.tried?'<br><small>'+esc(j.tried.join(' · '))+'</small>':'');return}
      out.innerHTML=esc(L('Keys found: ','มีคีย์: ')+have)+'<br>✅ '+esc(L('Answered by ','ตอบโดย ')+j.provider+(j.model?' · '+j.model:'')+' · '+sec+L(' s',' วินาที')+(j.fallback?L(' (the chosen AI was busy, so another one answered)',' (เจ้าที่เลือกไม่ว่าง เลยใช้เจ้าอื่นแทน)'):''))+'<br>“'+esc(j.reply)+'”'})
  }).catch(function(){out.textContent=L('Could not reach the script. Check the link.','ติดต่อสคริปต์ไม่ได้ ตรวจลิงก์อีกครั้งค่ะ')})}
document.addEventListener('click',function(e){if(e.target&&e.target.id==='boaitest')aiTest()});
function post(body){var u=api();if(!u)return Promise.reject(new Error('noapi'));
  return fetch(u,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)}).then(function(r){return r.json()})}

/* ---------- cart ---------- */
var cart=load(CART,[]);
function saveCart(){store(CART,cart);drawCartBtn()}
function inCart(s){return cart.some(function(c){return c.sku===s})}
function qtyOf(s){var c=cart.filter(function(x){return x.sku===s})[0];return c?(c.qty||1):0}
/* buy control: shipped items get a − n + stepper once in the cart; online items are one copy per account */
function buyCtl(p){var sale=saleOf(p),s=esc(p.sku);
  if(sale==='free')return '<button class="pbuy free" data-free="'+s+'">'+T('Use free','ใช้ฟรี')+'</button>';
  if(sale==='ship'&&inCart(p.sku))return '<span class="qty pqty"><button type="button" data-cq="-1" data-sku="'+s+'" aria-label="less">−</button><b>'+qtyOf(p.sku)+'</b><button type="button" data-cq="1" data-sku="'+s+'" aria-label="more">+</button></span>';
  return '<button class="pbuy'+(inCart(p.sku)?' in':'')+'" data-add="'+s+'">'+(inCart(p.sku)?T('✓ In cart','✓ ในตะกร้า'):T('Add to cart','ใส่ตะกร้า'))+'</button>'}
function cartItems(){return cart.map(function(c){var p=bySku(c.sku);return live(p)&&saleOf(p)!=='free'?{p:p,qty:saleOf(p)==='online'?1:c.qty||1}:null}).filter(Boolean)}
function cartTotal(){return cartItems().reduce(function(a,i){return a+(+i.p.price||0)*i.qty},0)}
/* what a product develops: admin's skills first, else the same estimate recs.js uses */
function skLevels(p){if(p.skills&&p.skills.length)return{sk:SK.map(function(k){return p.skills.indexOf(k)>=0?5:1}),est:false};
  var R=window.TSK_RECS;if(R&&R.guess){var g=R.guess(p.sku);return{sk:g.sk,a:g.a,b:g.b,est:true}}return null}
function skRows(p){var L=skLevels(p);if(!L)return[];return SK.map(function(k,i){return{k:k,v:L.sk[i]}}).sort(function(a,b){return b.v-a.v})}
function skTop(p){return skRows(p).filter(function(r){return r.v>=4}).slice(0,2).map(function(r){return T(SKN[r.k][0],SKN[r.k][1])}).join(' · ')}
function skBars(p){var L=skLevels(p),rows=skRows(p);if(!rows.length)return'';
  return '<div class="pdev"><b>'+T('What it develops','พัฒนาด้านไหนบ้าง')+'</b>'+rows.map(function(r){return '<div class="pdev-r"><span>'+T(SKN[r.k][0],SKN[r.k][1])+'</span><i><em style="width:'+(r.v*20)+'%"></em></i><small>'+r.v+'/5</small></div>'}).join('')+
   (L.est?'<small class="pdev-n">'+T('Estimated from the product type until the shop adds details.','ประมาณจากประเภทสินค้า จนกว่าร้านจะกรอกข้อมูลจริง')+'</small>':'')+'</div>'}
function drawCartBtn(){var b=$('#cartbtn');if(!b)return;var n=cartItems().reduce(function(a,i){return a+i.qty},0),m=load(MINE,[]).length;
  b.hidden=!n&&!m;b.innerHTML='🛒 '+(n?T('Cart','ตะกร้า')+' <b>'+n+'</b>':T('My orders','คำสั่งซื้อของฉัน'))}

/* ---------- shop ---------- */
var st={type:'all',skill:'',age:'',q:'',n:24};
function pname(p){return th()&&p.name_th?p.name_th:p.name}
function pimg(p){return p.img||(p.samples&&p.samples[0])||''}
function card(p){
  var t=TYPES[p.type]||TYPES.worksheet,sale=saleOf(p);
  var age=(p.age_min!=null&&p.age_min!=='')?(p.age_min+(p.age_max?'–'+p.age_max:'+')+' '+T('yrs','ปี')):'';
  var tags=(p.skills||[]).map(function(s){return '<span>'+T(SKN[s][0],SKN[s][1])+'</span>'}).join('')+((p.tags||[]).indexOf('allround')>=0?'<span>All-around</span>':'');
  var btn=buyCtl(p);
  var price=sale==='free'?'<span class="pp">'+T('Free','ฟรี')+'</span>':p.price?'<span class="pp">'+baht(p.price)+'</span>':'<span class="pp ask">'+T('Ask for price','สอบถามราคา')+'</span>';
  return '<article class="pc" data-pd="'+esc(p.sku)+'"><div class="pimg" style="background:'+t[3]+'">'+(pimg(p)?'<img src="'+esc(pimg(p))+'" alt="" loading="lazy">':t[2])+'<em>'+T(t[0],t[1])+'</em></div>'+
   '<div class="pb"><div class="pn">'+esc(pname(p))+'<small>'+esc(p.sku)+(age?' · '+age:'')+'</small></div><div class="psale s-'+sale+'">'+T(SALE[sale][0],SALE[sale][1])+'</div>'+(tags?'<div class="ptags">'+tags+'</div>':'')+
   (p.desc?'<p class="pdesc">'+esc(p.desc)+'</p>':'')+'<div class="pfoot">'+price+btn+'</div></div></article>';
}
function drawShop(){
  var g=$('#pgrid');if(!g)return;
  var list=all().filter(live);
  $('#pskill').hidden=!list.some(function(p){return (p.skills||[]).length});
  $('#page').hidden=!list.some(function(p){return p.age_min!=null&&p.age_min!==''});
  var q=st.q.trim().toLowerCase();
  var f=list.filter(function(p){
    if(st.type!=='all'&&p.type!==st.type)return false;
    if(st.skill&&(p.skills||[]).indexOf(st.skill)<0)return false;
    if(st.age!==''){var a=+st.age,lo=+(p.age_min||0),hi=p.age_max!=null&&p.age_max!==''?+p.age_max:99;if(a<lo||a>hi)return false}
    if(q&&(p.name+' '+(p.name_th||'')+' '+p.sku).toLowerCase().indexOf(q)<0)return false;
    return true});
  g.innerHTML=f.length?f.slice(0,st.n).map(card).join(''):'<p class="pempty">'+T('Nothing matches yet. Try another filter.','ยังไม่มีสินค้าที่ตรงกัน ลองเลือกตัวกรองอื่นนะคะ')+'</p>';
  $('#pmore').hidden=f.length<=st.n;
  document.querySelectorAll('#ptype .chip').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.t===st.type))});
}
function initShop(){
  var bar=$('#ptype');if(!bar)return;
  var counts={};all().forEach(function(p){if(live(p))counts[p.type]=(counts[p.type]||0)+1});
  bar.innerHTML='<button class="chip" data-t="all">'+T('All','ทั้งหมด')+'</button>'+Object.keys(TYPES).filter(function(k){return counts[k]}).map(function(k){return '<button class="chip" data-t="'+k+'">'+TYPES[k][2]+' '+T(TYPES[k][0],TYPES[k][1])+' ('+counts[k]+')</button>'}).join('');
  $('#pskill').innerHTML='<option value="">'+L('All skills','ทุกด้านพัฒนาการ')+'</option>'+SK.map(function(s){return '<option value="'+s+'">'+L(SKN[s][0],SKN[s][1])+'</option>'}).join('');
  $('#page').innerHTML='<option value="">'+L('Any age','ทุกช่วงอายุ')+'</option>'+[1,2,3,4,5,6,7,8,9,10,12,15].map(function(a){return '<option value="'+a+'">'+L('Age '+a,'อายุ '+a+' ปี')+'</option>'}).join('');
  $('#pskill').value=st.skill;$('#page').value=st.age;
  drawShop();drawCartBtn();
}
function toast(m){var t=document.createElement('div');t.className='toast';t.textContent=m;document.body.appendChild(t);setTimeout(function(){t.remove()},3200)}

/* ---------- checkout drawer ---------- */
var co={step:'cart',slip:'',busy:false,msg:''};
function openCo(step){co.step=step||(cartItems().length?'cart':'mine');co.msg='';$('#co').hidden=false;document.body.style.overflow='hidden';drawCo()}
function closeCo(){$('#co').hidden=true;document.body.style.overflow='';drawShop()}
function drawCo(){
  var el=$('#co'),items=cartItems(),ship=items.some(function(i){return saleOf(i.p)==='ship'}),unpriced=items.some(function(i){return !i.p.price}),needLogin=items.some(function(i){return saleOf(i.p)==='online'})&&!member();
  var head='<div class="co-head"><b>'+(co.step==='mine'?T('My orders','คำสั่งซื้อของฉัน'):co.step==='chat'?T('Almost done','เกือบเสร็จแล้ว'):co.step==='done'?T('Order sent','ส่งคำสั่งซื้อแล้ว'):T('Your cart','ตะกร้าสินค้า'))+'</b><button class="co-x" data-co="close" aria-label="close">✕</button></div>';
  var body='';
  if(co.step==='cart'){
    body=!items.length?'<p class="pempty">'+T('Your cart is empty.','ยังไม่มีสินค้าในตะกร้า')+'</p>':
     '<div class="co-items">'+items.map(function(i){var s=saleOf(i.p);var top=skTop(i.p);return '<div class="co-it"><div class="co-n" data-pd="'+esc(i.p.sku)+'" role="button" tabindex="0"><b>'+esc(pname(i.p))+'</b><small>'+esc(i.p.sku)+' · '+T(SALE[s][0],SALE[s][1])+'</small>'+(top?'<small class="co-sk">'+T('Develops: ','พัฒนา: ')+top+'</small>':'')+'<small class="co-more">'+T('Tap for details','แตะดูว่าพัฒนาด้านไหน')+' ›</small></div>'+
       (s==='ship'?'<span class="qty"><button data-q="-1" data-sku="'+esc(i.p.sku)+'">−</button>'+i.qty+'<button data-q="1" data-sku="'+esc(i.p.sku)+'">+</button></span>':'<span class="qty">1</span>')+
       '<span class="co-p">'+(i.p.price?baht(i.p.price*i.qty):'—')+'</span><button class="co-rm" data-rm="'+esc(i.p.sku)+'" aria-label="remove">🗑</button></div>'}).join('')+'</div>'+
     '<div class="co-total">'+T('Total','รวม')+' <b>'+(unpriced&&!cartTotal()?T('Price in chat','รอแจ้งราคา'):baht(cartTotal())+(unpriced?' +':''))+'</b>'+(unpriced?'<small>'+T('Some prices will be confirmed in chat.','บางรายการทีมงานจะแจ้งราคาในแชท')+'</small>':'')+'</div>'+
     (needLogin?'<div class="co-login"><b>🔓 '+T('Online worksheets need an account','Worksheet ออนไลน์ต้องมีบัญชีก่อน')+'</b><p>'+T('After payment you print them yourself from your account. Sign in or sign up, then come back to this cart.','หลังโอนแล้ว ลูกค้าพิมพ์เองได้จากบัญชีของตัวเอง เข้าสู่ระบบหรือสมัครก่อน แล้วระบบจะพากลับมาที่ตะกร้านี้')+'</p><a class="co-go" href="#login" data-login="in" data-back="cart">'+T('Sign in / Sign up','เข้าสู่ระบบ / สมัครสมาชิก')+'</a></div>':'')+
     (needLogin?'':'<form id="cof" class="co-form" autocomplete="on">'+
      '<label><span>'+T('Full name','ชื่อ-นามสกุล')+' *</span><input name="name" required autocomplete="name"></label>'+
      '<label><span>'+T('Phone','เบอร์โทร')+' *</span><input name="phone" required inputmode="tel" autocomplete="tel" pattern="[0-9 +\\-]{9,}"></label>'+
      '<label>'+T('LINE ID or email (optional)','LINE ID หรืออีเมล (ไม่บังคับ)')+'<input name="contact"></label>'+
      (ship?'<label><span>'+T('Delivery address','ที่อยู่จัดส่ง')+' *</span><textarea name="address" rows="3" required autocomplete="street-address" placeholder="'+L('House no., road, sub-district, district, province, postcode','บ้านเลขที่ ถนน ตำบล อำเภอ จังหวัด รหัสไปรษณีย์')+'"></textarea></label>':'')+
      '<label>'+T('Note','หมายเหตุ')+'<input name="note"></label>'+
      '<div class="co-pay"><b>'+T('How to pay','วิธีชำระเงิน')+'</b><div>'+(SHOP.pay?esc(SHOP.pay).replace(/\n/g,'<br>'):T('We will send payment details in chat.','ทีมงานจะส่งเลขบัญชีให้ในแชท'))+'</div>'+
       '<label class="co-slip">'+T('Attach transfer slip','แนบสลิปโอนเงิน')+'<input type="file" id="coslip" accept="image/*"></label>'+(co.slip?'<img class="co-slipimg" src="'+co.slip+'" alt="slip">':'')+'</div>'+
      '<label class="co-ok"><input type="checkbox" name="ok" required> '+T('I agree that Tiny Steps Kids keeps my name, phone and address to deliver this order.','ยินยอมให้ Tiny Steps Kids เก็บชื่อ เบอร์โทร และที่อยู่ เพื่อจัดส่งคำสั่งซื้อนี้')+'</label>'+
      '<div class="bo-err">'+esc(co.msg)+'</div>'+
      '<button class="co-go"'+(co.busy?' disabled':'')+'>'+(co.busy?T('Sending…','กำลังส่ง…'):T('Place order','ยืนยันสั่งซื้อ'))+'</button></form>');
  }else if(co.step==='chat'){
    var lineU=SHOP.line?'https://line.me/R/oaMessage/'+encodeURIComponent(SHOP.line)+'/?'+encodeURIComponent(co.chat):'https://line.me/ti/p/gGR4BdBC1w',
        fbU=SHOP.order+(SHOP.order.indexOf('?')<0?'?':'&')+'text='+encodeURIComponent(co.chat);
    body='<div class="co-done"><div style="font-size:40px">📝</div><h3>'+T('One last step: send your order in chat','ขั้นสุดท้าย ส่งรายการนี้ทางแชทค่ะ')+'</h3><p>'+T('Tap LINE or Messenger. The order is copied already, just paste and send. We reply with the price and payment details.','กดปุ่ม LINE หรือ Messenger ด้านล่าง รายการคัดลอกไว้ให้แล้ว วางแล้วกดส่งได้เลย ทีมงานจะแจ้งราคาและเลขบัญชีกลับค่ะ')+'</p>'+
      '<textarea class="co-chat" readonly rows="7">'+esc(co.chat)+'</textarea>'+
      '<a class="co-go co-line" href="'+esc(lineU)+'" target="_blank" rel="noopener" data-copyo>💚 '+T('Send in LINE','ส่งทาง LINE')+'</a>'+
      '<a class="co-go co-fb" href="'+esc(fbU)+'" target="_blank" rel="noopener" data-copyo>💙 '+T('Send in Messenger','ส่งทาง Messenger')+'</a>'+
      '<button class="bo-btn" data-copyo>📋 '+T('Copy again','คัดลอกอีกครั้ง')+'</button></div>';
  }else if(co.step==='done'){
    body='<div class="co-done"><div style="font-size:46px">🎉</div><p>'+T('Order number','เลขคำสั่งซื้อ')+'</p><h3>'+esc(co.id)+'</h3><p>'+T('We will check your payment and update the status. Online worksheets can be printed from My orders after the check.','ทีมงานจะตรวจการโอนแล้วอัปเดตสถานะให้ Worksheet ออนไลน์จะกดพิมพ์ได้ในหน้า คำสั่งซื้อของฉัน หลังตรวจเสร็จ')+'</p><button class="co-go" data-co="mine">'+T('See my orders','ดูคำสั่งซื้อของฉัน')+'</button></div>';
  }else{
    var mine=load(MINE,[]);
    body=!mine.length?'<p class="pempty">'+T('No orders on this device yet.','ยังไม่มีคำสั่งซื้อในเครื่องนี้')+'</p>':mine.map(function(o){var s=o.st&&STATUS[o.st.status];
      return '<div class="co-ord"><div class="co-ordh"><b>'+esc(o.id)+'</b><small>'+new Date(o.at).toLocaleDateString(th()?'th-TH':'en-GB')+'</small>'+(s?'<span class="stt" style="background:'+s[2]+';color:'+s[3]+'">'+T(s[0],s[1])+'</span>':'')+'</div>'+
       (o.st&&o.st.tracking?'<div class="co-trk">'+T('Tracking','เลขพัสดุ')+': <b>'+esc(o.st.tracking)+'</b></div>':'')+
       (o.st?o.st.items.map(function(i){return '<div class="co-oi">'+esc(i.name)+' ×'+i.qty+(i.url&&!member()?' <small>🔒 '+T('sign in to print','เข้าสู่ระบบเพื่อพิมพ์')+'</small>':i.url?' <a class="co-dl" href="'+esc(i.url)+'" target="_blank" rel="noopener">'+T('Open / print','เปิด / พิมพ์')+'</a>':i.sale==='online'?' <small>🔒 '+T('unlocks after payment check','ปลดล็อคหลังตรวจการโอน')+'</small>':'')+'</div>'}).join(''):'')+
       (o.chat?'<small>'+T('Sent in chat. We reply there.','ส่งทางแชทแล้ว ทีมงานจะตอบในแชทค่ะ')+'</small></div>':'<button class="bo-btn" data-check="'+esc(o.id)+'">'+T('Check status','เช็กสถานะ')+'</button></div>')}).join('');
    if(cartItems().length)body+='<button class="co-go" data-co="cart" style="margin-top:12px">'+T('Back to cart','กลับไปตะกร้า')+'</button>';
  }
  el.innerHTML='<div class="co-panel" role="dialog" aria-modal="true">'+head+'<div class="co-body">'+body+'</div></div>';
}
function shrink(file){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var s=Math.min(1,1200/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.8))};im.onerror=rej;im.src=r.result};r.onerror=rej;r.readAsDataURL(file)})}
function orderText(o){return [L('Order','คำสั่งซื้อ')+(o.id?' '+o.id:''),o.name+' · '+o.phone,o.address||''].concat(o.items.map(function(i,k){return (k+1)+'. ['+i.sku+'] '+i.name+' ×'+i.qty+(i.price?' '+baht(i.price*i.qty):'')})).concat([L('Total','รวม')+' '+(o.total?baht(o.total)+(o.items.some(function(i){return !i.price})?' + '+L('items to price','รายการรอแจ้งราคา'):''):L('price to be confirmed in chat','รอทีมงานแจ้งราคา'))]).join('\n')}
function submitOrder(f){
  var items=cartItems();if(!items.length)return;
  var o={name:f.name.value.trim(),phone:f.phone.value.trim(),contact:f.contact.value.trim(),address:f.address?f.address.value.trim():'',note:f.note.value.trim(),
    items:items.map(function(i){return {sku:i.p.sku,name:i.p.name,qty:i.qty,price:+i.p.price||0,sale:saleOf(i.p)}}),total:cartTotal(),slip:co.slip,member:(member()||{}).code||''};
  if(!api()){ /* no shared sheet yet: the order is finished in chat, with a clear last step instead of a silent copy */
    o.id='TSK-'+Date.now().toString(36).slice(-5).toUpperCase();co.chat=orderText(o);co.step='chat';
    try{navigator.clipboard.writeText(co.chat)}catch(e){}
    var mine=load(MINE,[]);mine.unshift({id:o.id,phone4:o.phone.replace(/\D/g,'').slice(-4),at:Date.now(),chat:1});store(MINE,mine.slice(0,20));
    cart=[];co.slip='';saveCart();drawCo();return}
  co.busy=true;co.msg='';drawCo();
  post({action:'order',order:o}).then(function(j){co.busy=false;
    if(!j||!j.ok){co.msg=L('Could not send. Please try again or contact us in chat.','ส่งไม่สำเร็จ ลองใหม่อีกครั้ง หรือทักแชททีมงานได้เลยค่ะ');drawCo();return}
    var mine=load(MINE,[]);mine.unshift({id:j.id,phone4:o.phone.replace(/\D/g,'').slice(-4),at:Date.now()});store(MINE,mine.slice(0,20));
    cart=[];co.slip='';saveCart();co.id=j.id;co.step='done';drawCo()})
   .catch(function(){co.busy=false;co.msg=L('Could not send. Please try again or contact us in chat.','ส่งไม่สำเร็จ ลองใหม่อีกครั้ง หรือทักแชททีมงานได้เลยค่ะ');drawCo()});
}
function checkOrder(id){var mine=load(MINE,[]),o=mine.filter(function(x){return x.id===id})[0];if(!o)return;
  post({action:'myorder',id:id,phone4:o.phone4}).then(function(j){if(!j.ok){toast(L('Order not found yet.','ยังไม่พบคำสั่งซื้อนี้'));return}o.st=j;store(MINE,mine);drawCo()}).catch(function(){toast(L('Could not check right now.','เช็กสถานะไม่ได้ตอนนี้'))})}

/* ---------- customer events ---------- */
document.addEventListener('click',function(e){
  var c=e.target.closest('#ptype .chip');if(c){st.type=c.dataset.t;st.n=24;drawShop();return}
  var a=e.target.closest('[data-add]');if(a){var s=a.dataset.add;if(inCart(s))cart=cart.filter(function(x){return x.sku!==s});else{cart.push({sku:s,qty:1});toast(L('Added to cart','ใส่ตะกร้าแล้ว'))}saveCart();drawShop();if($('#pd')&&!$('#pd').hidden)openPd(s);return}
  var cq=e.target.closest('[data-cq]');if(cq){var s2=cq.dataset.sku;cart=cart.map(function(x){if(x.sku===s2)x.qty=Math.min(99,(x.qty||1)+(+cq.dataset.cq));return x}).filter(function(x){return x.qty>0});saveCart();drawShop();if($('#pd')&&!$('#pd').hidden)openPd(s2);return}
  if(e.target.closest('[data-pdcart]')){closePd();openCo('cart');return}
  var fr=e.target.closest('[data-free]');if(fr){var p=bySku(fr.dataset.free);if(p&&p.file)window.open(p.file,'_blank','noopener');else{toast(L('Ask us in chat for this free item.','ทักแชทเพื่อรับของฟรีชิ้นนี้ได้เลยค่ะ'));window.open(SHOP.order,'_blank','noopener')}return}
  if(e.target.closest('#cartbtn')){openCo();return}
  if(e.target.closest('[data-copyo]')&&co.chat){try{navigator.clipboard.writeText(co.chat)}catch(x){}var ta=$('.co-chat');if(ta){ta.select()}toast(L('Order copied. Paste it in the chat.','คัดลอกรายการแล้ว วางในแชทแล้วกดส่งได้เลยค่ะ'));if(e.target.closest('button'))return}
  var k=e.target.closest('[data-co]');if(k){if(k.dataset.co==='close')closeCo();else{co.step=k.dataset.co;drawCo()}return}
  if(e.target.id==='co'){closeCo();return}
  var q=e.target.closest('[data-q]');if(q){cart.forEach(function(x){if(x.sku===q.dataset.sku)x.qty=Math.max(1,Math.min(99,(x.qty||1)+(+q.dataset.q)))});saveCart();drawCo();return}
  var rm=e.target.closest('[data-rm]');if(rm){cart=cart.filter(function(x){return x.sku!==rm.dataset.rm});saveCart();drawCo();return}
  var ck=e.target.closest('[data-check]');if(ck){checkOrder(ck.dataset.check);return}
  if(e.target.id==='pmore'){st.n+=24;drawShop()}
});
document.addEventListener('submit',function(e){if(e.target.id==='cof'){e.preventDefault();submitOrder(e.target)}});
document.addEventListener('input',function(e){if(e.target.id==='pq'){st.q=e.target.value;st.n=24;drawShop()}});
document.addEventListener('change',function(e){
  if(e.target.id==='pskill'){st.skill=e.target.value;drawShop()}if(e.target.id==='page'){st.age=e.target.value;drawShop()}
  if(e.target.id==='coslip'&&e.target.files[0]){var f=$('#cof'),keep={};['name','phone','contact','address','note'].forEach(function(n){if(f[n])keep[n]=f[n].value});
    shrink(e.target.files[0]).then(function(d){co.slip=d;drawCo();var g=$('#cof');Object.keys(keep).forEach(function(n){if(g[n])g[n].value=keep[n]})}).catch(function(){toast(L('Could not read that picture.','อ่านรูปนี้ไม่ได้'))})}
});

/* language: keep the visitor's choice */
var _set=window.setLang;
window.setLang=function(l){if(_set)_set(l);store('tsk-lang',l);try{var ap=appState();if(ap.lang!==l){ap.lang=l;store('wsgen3-adm',ap)}}catch(e){}initShop();if(!$('#bo').hidden)drawBo();if(!$('#co').hidden)drawCo()};

/* ---------- back office ---------- */
var bo={tab:'home',q:'',type:'all',todo:false,ost:'new',orders:null,files:{},omsg:'',reps:null,rmsg:'',rall:false,rpush:false,rsel:{}};
var authed=function(){return SS.get('tsk-admin')==='1'};
function openBo(){$('#bo').hidden=false;document.body.style.overflow='hidden';drawBo()}
function closeBo(){$('#bo').hidden=true;document.body.style.overflow='';if(/admin/.test(location.hash))history.replaceState(null,'',location.pathname);initShop()}
function drawBo(){
  var el=$('#bo');
  if(!authed()){el.hidden=true;document.body.style.overflow='';openLogin('in');return}
  takeQueue();var nrv=toReview().length;
  var tabs=[['home',T('Workspace','งานหลังบ้าน')],['review',T('Check before sale','ตรวจก่อนขาย')+(nrv?' <b class="bo-n">'+nrv+'</b>':'')],['reports','🤖 '+T('AI reports','รายงาน AI')],['orders',T('Orders','คำสั่งซื้อ')],['products',T('Products','สินค้า')],['shop',T('Shop settings','ตั้งค่าร้าน')]].concat(isOwner()?[['team',T('Team','ทีมงาน')]]:[]);
  el.innerHTML='<div class="bo-top"><b>Tiny Steps Kids · '+T('Back office','หลังบ้าน')+'</b><span class="sp"></span><button id="boview">👀 '+T('View as customer','ดูหน้าเว็บแบบลูกค้า')+'</button><button id="boout">'+T('Sign out','ออกจากระบบ')+'</button></div>'+
    '<div class="bo-tabs" role="tablist">'+tabs.map(function(t){return '<button role="tab" data-bt="'+t[0]+'" aria-selected="'+(bo.tab===t[0])+'">'+t[1]+'</button>'}).join('')+'</div><div class="bo-body" id="bobody"></div>';
  if(bo.tab==='team'&&!isOwner())bo.tab='home';({home:drawHome,review:drawReview,reports:drawReports,orders:drawOrders,products:drawProducts,shop:drawShopCfg,team:drawTeam})[bo.tab]();
}
function tile(icon,en,th_,den,dth,href,attr){return '<a class="bo-tile" '+(href?'href="'+href+'"':'')+(attr||'')+'><i>'+icon+'</i><b>'+T(en,th_)+'</b><small>'+T(den,dth)+'</small></a>'}
function drawHome(){
  var ps=all(),todo=ps.filter(function(p){return !sorted(p)}).length,noprice=ps.filter(function(p){return !p.price&&saleOf(p)!=='free'}).length;
  $('#bobody').innerHTML='<div class="bo-ai"><h3 class="bo-h" style="margin-top:0">🤖 '+T('AI helper','ผู้ช่วย AI ของแอดมิน')+'</h3>'+
    '<p class="bo-ai-s">'+T('Type what you need. Find picks products from the shop; Make opens the Worksheet studio with the AI designer filled in. Nothing is sold or sent until you approve.','พิมพ์สิ่งที่ต้องการ เช่น "5 ขวบ นั่งไม่ติด ชอบไดโนเสาร์" กด หา เพื่อให้ AI เลือกสินค้าในร้าน หรือกด ผลิต เพื่อให้ AI ออกแบบ Worksheet ในโรงผลิต ทุกอย่างรอคุณอนุมัติก่อน')+'</p>'+
    '<form id="boai" class="bo-ai-f"><input id="boaiq" maxlength="300" autocomplete="off" placeholder="'+L('e.g. 5 years old, can\'t sit still, loves dinosaurs','เช่น 5 ขวบ นั่งไม่ติด ชอบไดโนเสาร์')+'" aria-label="'+L('What do you need','ต้องการอะไร')+'">'+
    '<button type="submit" data-ai="find">🔎 '+T('Find products','หาสินค้า')+'</button><button type="submit" data-ai="make" class="pri">🏭 '+T('Make a Worksheet','ผลิต Worksheet')+'</button></form>'+
    '<p class="bo-ai-s">'+T('Parent requests for custom Worksheets wait in the studio queue too.','คำขอ Worksheet จากผู้ปกครองรออยู่ในคิวของโรงผลิตด้วย')+' <a href="'+APP+'#adm=create">'+T('Open queue','เปิดคิวคำขอ')+'</a></p></div>'+
    '<h3 class="bo-h">'+T('Worksheets & games','Worksheet และเกม')+'</h3><div class="bo-tiles">'+
    tile('✨','Create worksheets','สร้าง Worksheet','Make sets by hand or with AI, preview and print.','สร้างชุด Worksheet เองหรือให้ AI ช่วย ดูตัวอย่างและพิมพ์',APP+'#adm=create')+
    tile('📚','Game & picture library','คลังเกมและรูปภาพ','Edit games, AI pictures and toy coverage.','แก้เกม รูป AI และดูว่าของเล่นครอบคลุมทักษะไหน',APP+'#adm=library')+
    tile('🎨','AI cartoon pictures','AI สร้างรูปการ์ตูน','Ask for e.g. 10 animals, approve them, then use them as a picture pack in Worksheets.','สั่งเช่น สัตว์ 10 ชนิด ตรวจแล้วกดอนุมัติ แล้วใช้เป็นชุดรูปใน Worksheet',APP+'#adm=library&ai=pics')+
    tile('📝','AI parent report','AI เขียนรายงานผู้ปกครอง','Paste a result code; AI drafts Worksheets (one game each) and a report you edit before sending.','วางรหัสผลของเด็ก AI ร่าง Worksheet (1 เกมต่อชุด) และรายงานให้แก้ก่อนส่ง',APP+'#adm=create')+
    tile('🧪','Coding & Thinking Lab','Coding & Thinking Lab','Check the lab activities.','ดูกิจกรรมใน Lab',APP+'#adm=lab')+
    tile('⚙️','Worksheet settings','ตั้งค่า Worksheet','Set prices, logo, Google Sheet link and AI keys.','ตั้งราคาชุด โลโก้ ลิงก์ Google Sheet และคีย์ AI',APP+'#adm=settings')+
    '</div><h3 class="bo-h">'+T('Customers & shop','ลูกค้าและร้านค้า')+'</h3><div class="bo-tiles">'+
    tile('✅','Check before sale ('+toReview().length+')','ตรวจก่อนขาย ('+toReview().length+')','New Worksheets and toys wait here with sample pictures until Admin (teacher) approves.','Worksheet และของเล่นใหม่รออยู่ที่นี่พร้อมรูปตัวอย่าง จนกว่า Admin (ครู) จะอนุมัติให้ขึ้นร้าน','',' data-bt="review" role="button"')+
    tile('🤖','AI reports','รายงาน AI','Tiny Smart talked with a parent: pick the toys and send them.','Tiny Smart คุยกับผู้ปกครองแล้ว เลือกของเล่นให้ แล้วส่งกลับเข้าแชท','',' data-bt="reports" role="button"')+
    tile('📦','Orders','คำสั่งซื้อ','Check transfers, prepare and ship.','ตรวจการโอน เตรียมของ และส่งของ','',' data-bt="orders" role="button"')+
    tile('🛍️','Products ('+ps.length+')','สินค้า ('+ps.length+')',todo+' not sorted yet, '+noprice+' without price.','ยังไม่ได้จัดหมวด '+todo+' ชิ้น ยังไม่มีราคา '+noprice+' ชิ้น','',' data-bt="products" role="button"')+
    tile('👨‍👩‍👧','Members','สมาชิก','See parents, children and their sets.','ดูรายชื่อผู้ปกครอง ลูก และชุดที่ซื้อ',APP+'#adm=members')+
    tile('📋','Development check','แบบประเมินพัฒนาการ','Open the free assessment.','เปิดแบบประเมินฟรี',TEST,' target="_blank" rel="noopener"')+
    tile('💖','INNR16','INNR16','Open the personality test.','เปิดแบบทดสอบบุคลิกภาพ',INNR,' target="_blank" rel="noopener"')+
    '</div>';
}
var boaiBtn='find';
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#boai button');if(b)boaiBtn=b.getAttribute('data-ai')});
document.addEventListener('submit',function(e){if(!e.target||e.target.id!=='boai')return;e.preventDefault();var q=($('#boaiq').value||'').trim();
  if(boaiBtn==='make'){location.href=APP+'#adm=create&ai='+encodeURIComponent(q);return}
  if(window.TSK_AI&&TSK_AI.ask)TSK_AI.ask(q||L('Help me find products','ช่วยหาสินค้าให้หน่อย'));else alert(L('The AI chat is still loading, try again in a moment.','แชท AI กำลังโหลด ลองอีกครั้งค่ะ'))});
/* AI reports: Tiny Smart asks the parent, the admin picks (Sheet tab ai_reports, actions reports / setreport) */
function prodBy(sku){return all().filter(function(p){return p.sku===sku})[0]}
function loadReports(){bo.rmsg=L('Loading…','กำลังโหลด…');drawReports();
  post({action:'reports',adminKey:akey(),all:bo.rall}).then(function(j){if(!j.ok){bo.rmsg=j.error==='admin'?L('Admin key is wrong.','รหัส ADMIN_KEY ไม่ถูกต้อง'):String(j.error);bo.reps=null;if(j.error==='admin')SS.del('tsk-adminkey')}
      else{bo.reps=j.rows;bo.rpush=!!j.push;bo.rmsg='';j.rows.forEach(function(r){if(!bo.rsel[r.id]){var ai=String(r.ai_picks||'').split(',').filter(Boolean);bo.rsel[r.id]={picks:ai,msg:''}}})}drawReports()})
   .catch(function(err){bo.rmsg=String(err.message)==='noapi'?L('Add the Google Sheet link in Shop settings first.','ใส่ลิงก์ Google Sheet ในแท็บตั้งค่าร้านก่อน'):L('Could not reach the Google Sheet. Did you paste tiny-smart-bot.gs and deploy a new version?','ต่อ Google Sheet ไม่ได้ วาง tiny-smart-bot.gs และกด Deploy เวอร์ชันใหม่แล้วหรือยัง');bo.reps=bo.reps||[];drawReports()})}
function repMsg(r){var sel=bo.rsel[r.id],ps=sel.picks.map(prodBy).filter(Boolean);
  return L('Hello, Kru Lukpad here. I have read your child\'s result and picked these for them:','สวัสดีค่ะ ครูลูกปัทอ่านผลของน้องแล้ว เลือกของเล่นที่เหมาะกับน้องไว้ให้ค่ะ')+'\n'+
    ps.map(function(p){return '• '+pname(p)+(p.price?' ('+baht(p.price)+')':'')}).join('\n')+'\n'+L('Tap a card below to see it or order. Ask me anything here.','กดการ์ดด้านล่างเพื่อดูหรือสั่งซื้อได้เลยค่ะ มีคำถามพิมพ์ถามครูในแชทนี้ได้เลยนะคะ')}
function drawReports(){
  var b=$('#bobody');if(!b||bo.tab!=='reports')return;
  if(!api()||!akey()){b.innerHTML='<div class="bo-note">'+T('When Tiny Smart has finished asking a parent (web chat, LINE or Messenger), it writes a report to your Google Sheet (tab ai_reports). You pick the products here and send them to the parent. Enter the admin key from Script Properties.','เมื่อ Tiny Smart คุยกับผู้ปกครองจบ (แชทเว็บ LINE หรือ Messenger) จะส่งรายงานเข้า Google Sheet (แท็บ ai_reports) แอดมินเลือกของเล่นที่นี่ แล้วส่งให้ผู้ปกครอง ใส่รหัส ADMIN_KEY จาก Script Properties เพื่อเปิดดู')+'</div>'+
    (bo.rmsg?'<p class="bo-err">'+esc(bo.rmsg)+'</p>':'')+(api()?'':'<p class="bo-err">'+T('No Google Sheet link yet: add it in Shop settings.','ยังไม่มีลิงก์ Google Sheet ใส่ได้ในแท็บตั้งค่าร้าน')+'</p>')+
    '<div class="bo-bar"><input id="boakey" type="password" placeholder="ADMIN_KEY" style="min-width:240px"><button class="bo-btn pri" id="borkeygo">'+T('Open reports','เปิดดูรายงาน')+'</button></div>';return}
  if(bo.reps===null&&!bo.rmsg){loadReports();return}
  var rs=bo.reps||[],CH={web:'🌐 Web',line:'💚 LINE',fb:'💙 Messenger'};
  b.innerHTML='<div class="bo-bar"><button class="chip" data-rall="0" aria-pressed="'+(!bo.rall)+'">'+T('To pick','รอเลือกของ')+'</button><button class="chip" data-rall="1" aria-pressed="'+bo.rall+'">'+T('All','ทั้งหมด')+'</button>'+
    '<span style="flex:1"></span><button class="bo-btn" id="borreload">↻ '+T('Refresh','โหลดใหม่')+'</button></div>'+(bo.rmsg?'<p class="bo-note">'+esc(bo.rmsg)+'</p>':'')+
    (bo.reps&&!rs.length?'<p class="pempty">'+T('No reports waiting. 🎉','ยังไม่มีรายงานรอเลือกของ 🎉')+'</p>':'')+
    rs.map(function(r){var sel=bo.rsel[r.id]||(bo.rsel[r.id]={picks:[],msg:''}),id=esc(r.id),ai=String(r.ai_picks||'').split(',');
      var opts=(r.short||[]).map(function(x){return x.sku}),extra=sel.picks.filter(function(s){return opts.indexOf(s)<0});
      var row=function(sku,tag){var p=prodBy(sku)||{sku:sku,name:sku},on=sel.picks.indexOf(sku)>=0;
        return '<label class="bo-rp"><input type="checkbox" data-rpick="'+esc(sku)+'" data-id="'+id+'"'+(on?' checked':'')+'>'+(p.img?'<img src="'+esc(p.img)+'" alt="">':'<i>🎁</i>')+'<span><b>'+esc(pname(p))+'</b><small>'+esc(sku)+(p.price?' · '+baht(p.price):' · '+T('no price','ยังไม่มีราคา'))+(tag?' · '+tag:'')+'</small></span></label>'};
      var q=(sel.q||'').toLowerCase(),hits=q?all().filter(function(p){return live(p)&&(p.sku+' '+p.name+' '+(p.name_th||'')).toLowerCase().indexOf(q)>=0&&sel.picks.indexOf(p.sku)<0}).slice(0,8):[];
      var st={new:['#fff4d6','#8a5a00',T('To pick','รอเลือกของ')],sent:['#e6f7f4','#0f766e',T('Sent','ส่งแล้ว')],done:['#e6f7f4','#0f766e',T('Done','เสร็จ')],closed:['#eef1f4','#4b5b66',T('Closed','ปิดเรื่อง')]}[r.status]||['#eef1f4','#4b5b66',r.status];
      return '<div class="bo-ord bo-rep"><div class="bo-ordh"><b>'+id+'</b><small>'+(CH[r.ch]||esc(r.ch))+' · '+(r.at?new Date(r.at).toLocaleString(th()?'th-TH':'en-GB'):'')+'</small><span class="stt" style="background:'+st[0]+';color:'+st[1]+'">'+st[2]+'</span></div>'+
        '<pre class="bo-rsum">'+esc(r.summary)+'</pre>'+
        ((r.asks||[]).length?'<details><summary>💬 '+T('What the parent said','ผู้ปกครองพิมพ์ว่า')+'</summary><ul>'+r.asks.map(function(a){return '<li>'+esc(a)+'</li>'}).join('')+'</ul></details>':'')+
        '<h4 class="bo-h">'+T('Pick products (AI ticked its 3)','เลือกสินค้า (AI ติ๊กไว้ให้ 3 ชิ้น แก้ได้)')+'</h4><div class="bo-rps">'+
          opts.map(function(s){return row(s,ai.indexOf(s)>=0?'🤖 AI':'')}).join('')+extra.map(function(s){return row(s,'✋ '+T('added','เพิ่มเอง'))}).join('')+'</div>'+
        '<div class="bo-bar"><input data-rq="'+id+'" value="'+esc(sel.q||'')+'" placeholder="'+L('Add another product: type SKU or name','เพิ่มสินค้าอื่น: พิมพ์ SKU หรือชื่อ')+'" style="flex:1;min-width:200px"></div>'+
        (hits.length?'<div class="bo-rps">'+hits.map(function(p){return '<button class="bo-btn" data-radd="'+esc(p.sku)+'" data-id="'+id+'">+ '+esc(pname(p))+' <small>'+esc(p.sku)+'</small></button>'}).join('')+'</div>':'')+
        '<h4 class="bo-h">'+T('Message to the parent','ข้อความถึงผู้ปกครอง')+'</h4><textarea data-rmsg="'+id+'" rows="5" style="width:100%;border:2px solid #e8f4fd;border-radius:12px;padding:10px;font:inherit">'+esc(sel.edited?sel.msg:repMsg(r))+'</textarea>'+
        (r.draft?'<details><summary>🤖 '+T('AI draft','ข้อความที่ AI ร่างไว้')+'</summary><p class="bo-help" style="white-space:pre-wrap">'+esc(r.draft)+'</p><button class="bo-btn" data-ruse="'+id+'">'+T('Use this text','ใช้ข้อความนี้')+'</button></details>':'')+
        '<div class="bo-bar" style="margin:10px 0 0">'+
          (r.canPush&&bo.rpush?'<button class="bo-btn pri" data-rsend="'+id+'">📨 '+T('Send into the parent\'s ','ส่งเข้าแชท ')+(r.ch==='fb'?'Messenger':'LINE')+'</button>':
            '<button class="bo-btn pri" data-rcopy="'+id+'">📋 '+T('Copy message, mark sent','คัดลอกข้อความ แล้วทำเครื่องหมายว่าส่งแล้ว')+'</button>')+
          '<button class="bo-btn" data-rclose="'+id+'">'+T('Close','ปิดเรื่อง')+'</button>'+
          (r.canPush?'':'<small class="bo-help">'+(r.ch==='web'?T('This parent has not opened LINE / Messenger yet: copy the message and reply in your inbox when they write.','ผู้ปกครองคนนี้ยังไม่ได้กดเข้า LINE / Messenger คัดลอกข้อความไว้ตอบในกล่องข้อความเมื่อเขาทักมา'):T('Set WORKER_URL in Script Properties to send directly.','ใส่ WORKER_URL ใน Script Properties เพื่อส่งเข้าแชทได้ตรง'))+'</small>')+
        '</div></div>'}).join('');
}
function repSet(id,status,push){var sel=bo.rsel[id]||{picks:[]},ta=document.querySelector('[data-rmsg="'+id+'"]'),msg=ta?ta.value.trim():'';
  return post({action:'setreport',adminKey:akey(),id:id,status:status,picks:sel.picks,message:msg,push:push,by:SS.get('tsk-staff')||'admin'})}
function repText(id){var sel=bo.rsel[id]||{picks:[]},ta=document.querySelector('[data-rmsg="'+id+'"]');
  return (ta?ta.value.trim():'')+'\n\n'+sel.picks.map(function(s){var p=prodBy(s);return (p?pname(p):s)+': '+location.href.split('#')[0]+'#p='+encodeURIComponent(s)}).join('\n')}
document.addEventListener('change',function(e){var c=e.target.closest&&e.target.closest('[data-rpick]');if(!c)return;var sel=bo.rsel[c.dataset.id],s=c.dataset.rpick;
  sel.picks=sel.picks.filter(function(x){return x!==s});if(c.checked){if(sel.picks.length>=6){c.checked=false;toast(L('Up to 6 products','เลือกได้สูงสุด 6 ชิ้น'));return}sel.picks.push(s)}
  drawReports()});
document.addEventListener('input',function(e){var q=e.target.closest&&e.target.closest('[data-rq]');if(q){bo.rsel[q.dataset.rq].q=q.value;var pos=q.selectionStart;drawReports();var n=document.querySelector('[data-rq="'+q.dataset.rq+'"]');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(x){}}return}
  var m=e.target.closest&&e.target.closest('[data-rmsg]');if(m){bo.rsel[m.dataset.rmsg].msg=m.value;bo.rsel[m.dataset.rmsg].edited=true}});
document.addEventListener('click',function(e){if(!e.target.closest)return;var t;
  if(e.target.id==='borkeygo'){var v=$('#boakey').value.trim();if(v){SS.set('tsk-adminkey',v);bo.reps=null;bo.rmsg='';loadReports()}return}
  if(e.target.id==='borreload'){loadReports();return}
  if(t=e.target.closest('[data-rall]')){bo.rall=t.dataset.rall==='1';loadReports();return}
  if(t=e.target.closest('[data-radd]')){var sel=bo.rsel[t.dataset.id];if(sel.picks.length>=6){toast(L('Up to 6 products','เลือกได้สูงสุด 6 ชิ้น'));return}sel.picks.push(t.dataset.radd);sel.q='';drawReports();return}
  if(t=e.target.closest('[data-ruse]')){var r=(bo.reps||[]).filter(function(x){return x.id===t.dataset.ruse})[0];if(r){bo.rsel[r.id].msg=r.draft;bo.rsel[r.id].edited=true;drawReports()}return}
  if(t=e.target.closest('[data-rsend]')){var id=t.dataset.rsend;if(!(bo.rsel[id]||{}).picks.length){toast(L('Tick at least one product','เลือกสินค้าอย่างน้อย 1 ชิ้น'));return}t.disabled=true;
    repSet(id,'sent',true).then(function(j){if(!j.ok){toast(String(j.error));t.disabled=false;return}
      if(j.pushed)toast(L('Sent into the parent\'s chat','ส่งเข้าแชทผู้ปกครองแล้ว'));else{copyTxt(repText(id));toast(L('Could not send directly ('+j.pushErr+'). Message copied: paste it in your inbox.','ส่งตรงไม่ได้ ('+j.pushErr+') คัดลอกข้อความให้แล้ว วางตอบในกล่องข้อความได้เลย'))}loadReports()})
     .catch(function(){t.disabled=false;toast(L('Could not reach the Sheet','ต่อชีตไม่ได้'))});return}
  if(t=e.target.closest('[data-rcopy]')){var id2=t.dataset.rcopy;copyTxt(repText(id2));repSet(id2,'sent',false).then(function(j){toast(j.ok?L('Copied and marked sent','คัดลอกแล้ว และทำเครื่องหมายว่าส่งแล้ว'):String(j.error));loadReports()});return}
  if(t=e.target.closest('[data-rclose]')){repSet(t.dataset.rclose,'closed',false).then(function(){loadReports()});return}
});
function copyTxt(t){try{navigator.clipboard.writeText(t)}catch(e){}}
/* orders */
function akey(){return SS.get('tsk-adminkey')||''}
function loadOrders(){bo.omsg=L('Loading…','กำลังโหลด…');drawOrders();
  post({action:'orders',adminKey:akey()}).then(function(j){if(!j.ok){bo.omsg=j.error==='admin'?L('Admin key is wrong.','รหัส ADMIN_KEY ไม่ถูกต้อง'):String(j.error);bo.orders=null;if(j.error==='admin')SS.del('tsk-adminkey')}else{bo.orders=j.orders;bo.files=j.files||{};bo.omsg=''}drawOrders()})
   .catch(function(err){bo.omsg=String(err.message)==='noapi'?L('Add the Google Sheet link in Shop settings first.','ใส่ลิงก์ Google Sheet ในแท็บตั้งค่าร้านก่อน'):L('Could not reach the Google Sheet. Did you paste the new Apps Script and deploy a new version?','ต่อ Google Sheet ไม่ได้ วางโค้ด Apps Script ฉบับใหม่และกด Deploy เวอร์ชันใหม่แล้วหรือยัง');bo.orders=bo.orders||[];drawOrders()})}
function drawOrders(){
  var b=$('#bobody');if(!b||bo.tab!=='orders')return;
  if(!api()||!akey()){b.innerHTML='<div class="bo-note">'+T('Orders are kept in your Google Sheet (tab shop_orders). Enter the admin key from Script Properties to see them.','คำสั่งซื้อเก็บใน Google Sheet (แท็บ shop_orders) ใส่รหัส ADMIN_KEY จาก Script Properties เพื่อเปิดดู')+'</div>'+
    (bo.omsg?'<p class="bo-err">'+esc(bo.omsg)+'</p>':'')+
    (api()?'':'<p class="bo-err">'+T('No Google Sheet link yet: add it in Shop settings.','ยังไม่มีลิงก์ Google Sheet ใส่ได้ในแท็บตั้งค่าร้าน')+'</p>')+
    '<div class="bo-bar"><input id="boakey" type="password" placeholder="ADMIN_KEY" style="min-width:240px"><button class="bo-btn pri" id="boakeygo">'+T('Open orders','เปิดดูคำสั่งซื้อ')+'</button></div>';return}
  var os=bo.orders||[],cnt={};os.forEach(function(o){cnt[o.status]=(cnt[o.status]||0)+1});
  var tabs=[['new',T('Check transfer','รอตรวจโอน')],['paid',T('To ship','เตรียมจัดส่ง')],['shipped',T('Shipped / done','ส่งแล้ว / เสร็จ')],['all',T('All','ทั้งหมด')]];
  var list=os.filter(function(o){return bo.ost==='all'||o.status===bo.ost||(bo.ost==='shipped'&&o.status==='done')});
  b.innerHTML='<div class="bo-bar">'+tabs.map(function(t){var n=t[0]==='all'?os.length:t[0]==='shipped'?(cnt.shipped||0)+(cnt.done||0):cnt[t[0]]||0;return '<button class="chip" data-ost="'+t[0]+'" aria-pressed="'+(bo.ost===t[0])+'">'+t[1]+' ('+n+')</button>'}).join('')+
    '<span style="flex:1"></span><button class="bo-btn" id="boreload">↻ '+T('Refresh','โหลดใหม่')+'</button></div>'+(bo.omsg?'<p class="bo-note">'+esc(bo.omsg)+'</p>':'')+
    (bo.orders&&!list.length?'<p class="pempty">'+T('No orders here.','ไม่มีคำสั่งซื้อในหมวดนี้')+'</p>':'')+
    list.map(function(o){var items=[];try{items=JSON.parse(o.items||'[]')}catch(e){}var ship=items.some(function(i){return i.sale==='ship'}),s=STATUS[o.status]||STATUS.new,id=esc(o.order_id);
     return '<div class="bo-ord"><div class="bo-ordh"><b>'+id+'</b><small>'+(o.date?new Date(o.date).toLocaleString(th()?'th-TH':'en-GB'):'')+'</small><span class="stt" style="background:'+s[2]+';color:'+s[3]+'">'+T(s[0],s[1])+'</span></div>'+
      '<div class="bo-ordg"><div><b>'+esc(o.name)+'</b><br>'+esc(String(o.phone).replace(/^'/,''))+(o.contact?'<br>'+esc(o.contact):'')+(o.address?'<div class="bo-addr">'+esc(o.address)+'</div>':'')+(o.note?'<div><small>📝 '+esc(o.note)+'</small></div>':'')+'</div>'+
      '<div>'+items.map(function(i){return '<div>'+esc(i.sku)+' · '+esc(i.name)+' <b class="oq">× '+i.qty+'</b> <small>'+(i.sale==='online'?'🔓':'📦')+'</small>'+(i.sale==='online'&&!bo.files[i.sku]?' <small class="bo-err">'+T('no file link','ยังไม่มีลิงก์ไฟล์')+'</small>':'')+'</div>'}).join('')+'<div><b>'+baht(o.total)+'</b></div>'+(o.slip?'<a href="'+esc(o.slip)+'" target="_blank" rel="noopener">🧾 '+T('See slip','ดูสลิป')+'</a>':'<small>'+T('No slip attached','ไม่ได้แนบสลิป')+'</small>')+'</div></div>'+
      '<div class="bo-bar" style="margin:10px 0 0">'+
       (o.status==='new'?'<button class="bo-btn pri" data-oset="paid" data-id="'+id+'">✓ '+T('Payment received','ได้รับเงินแล้ว')+'</button><button class="bo-btn" data-oset="cancel" data-id="'+id+'">'+T('Cancel','ยกเลิก')+'</button>':'')+
       (o.status==='paid'&&ship?'<input placeholder="'+L('Tracking no.','เลขพัสดุ')+'" id="trk-'+id+'" value="'+esc(o.tracking||'')+'"><button class="bo-btn pri" data-oset="shipped" data-id="'+id+'">🚚 '+T('Mark shipped','ส่งแล้ว')+'</button><button class="bo-btn" data-label="'+id+'">🖨 '+T('Print label','พิมพ์ใบปะหน้า')+'</button>':'')+
       (o.status==='paid'&&!ship?'<button class="bo-btn pri" data-oset="done" data-id="'+id+'">'+T('Done','เสร็จแล้ว')+'</button>':'')+
       (o.tracking&&o.status!=='paid'?'<small>'+T('Tracking','เลขพัสดุ')+': '+esc(o.tracking)+'</small>':'')+
      '</div></div>'}).join('');
  if(!bo.orders&&!bo.omsg)loadOrders();
}
function printLabel(id){var o=(bo.orders||[]).filter(function(x){return x.order_id===id})[0];if(!o)return;var w=window.open('','_blank');if(!w)return;
  w.document.write('<!doctype html><meta charset="utf-8"><title>'+esc(id)+'</title><body style="font:16px sans-serif;padding:24px"><div style="border:2px dashed #999;padding:18px;max-width:420px"><small>'+L('To','ผู้รับ')+'</small><h2 style="margin:4px 0">'+esc(o.name)+'</h2><div>'+esc(String(o.phone).replace(/^'/,''))+'</div><p style="white-space:pre-wrap">'+esc(o.address)+'</p><small>'+esc(id)+'</small><hr><small>'+L('From','ผู้ส่ง')+': Tiny Steps Kids by Kru Lukpad</small></div><script>print()<\/script>');w.document.close()}
/* products */
function skBtns(p){return '<span class="sk">'+SK.map(function(s){return '<button type="button" data-sk="'+s+'" data-sku="'+esc(p.sku)+'" aria-pressed="'+((p.skills||[]).indexOf(s)>=0)+'" title="'+SKN[s][1]+'">'+s+'</button>'}).join('')+'<button type="button" data-sk="allround" data-sku="'+esc(p.sku)+'" aria-pressed="'+((p.tags||[]).indexOf('allround')>=0)+'">All</button></span>'}
function drawProducts(){
  var ps=all(),todo=ps.filter(function(p){return !sorted(p)}).length,changed=Object.keys(edits.over).length+(edits.added||[]).length;
  var q=bo.q.toLowerCase();
  var f=ps.filter(function(p){return (bo.type==='all'||p.type===bo.type)&&(!bo.todo||!sorted(p))&&(!q||(p.name+' '+(p.name_th||'')+' '+p.sku).toLowerCase().indexOf(q)>=0)});
  $('#bobody').innerHTML=
   '<div class="bo-stat"><span>'+T(ps.length+' products','สินค้า '+ps.length+' ชิ้น')+'</span><span class="warn">'+T(todo+' not sorted','ยังไม่จัดหมวด '+todo)+'</span>'+(changed?'<span class="warn">'+T(changed+' edits not published','แก้แล้วยังไม่ขึ้นเว็บ '+changed+' ชิ้น')+'</span>':'')+'</div>'+
   '<div class="bo-note">'+T('Edits save on this device right away. To show them to every customer, press "Publish file" and send the file to Claude (or upload it to the website repo). Links for online items go to the Google Sheet only, never to the public page.','แก้แล้วบันทึกในเครื่องนี้ทันที ถ้าจะให้ลูกค้าทุกคนเห็น กด "ส่งขึ้นเว็บ" แล้วส่งไฟล์ให้ Claude หรืออัปโหลดขึ้น GitHub ส่วนลิงก์ไฟล์ของ Worksheet ออนไลน์จะเก็บใน Google Sheet เท่านั้น ลูกค้าจะเห็นหลังโอนแล้ว')+'</div>'+
   '<div class="bo-bar"><input id="boq" placeholder="'+L('Search name or SKU','ค้นหาชื่อหรือรหัส')+'" value="'+esc(bo.q)+'"><select id="botype"><option value="all">'+L('All types','ทุกประเภท')+'</option>'+Object.keys(TYPES).map(function(k){return '<option value="'+k+'"'+(bo.type===k?' selected':'')+'>'+L(TYPES[k][0],TYPES[k][1])+'</option>'}).join('')+'</select>'+
   '<label style="font-weight:800;font-size:13px"><input type="checkbox" id="botodo"'+(bo.todo?' checked':'')+'> '+T('Not sorted only','เฉพาะที่ยังไม่จัดหมวด')+'</label><span style="flex:1"></span>'+
   '<button class="bo-btn" id="boadd">+ '+T('Add product','เพิ่มสินค้า')+'</button><label class="bo-btn">'+T('Import CSV','นำเข้า CSV')+'<input type="file" id="bocsv" accept=".csv,text/csv" hidden></label><button class="bo-btn pri" id="boexp">⬆ '+T('Publish file','ส่งขึ้นเว็บ')+'</button></div>'+
   '<p style="font-size:12.5px;color:#666;font-weight:700;margin:0 0 8px">'+SK.map(function(k){return '<b>'+k+'</b> '+L(SKN[k][0],SKN[k][1])}).join(' · ')+' · <b>All</b> All-around</p>'+
   '<table class="bo-tbl"><thead><tr><th>SKU</th><th>'+T('Name','ชื่อสินค้า')+'</th><th>'+T('Thai name','ชื่อไทย')+'</th><th>'+T('Photo & details','รูป + รายละเอียด')+'</th><th>'+T('Sold as','ขายแบบ')+'</th><th>'+T('Price ฿','ราคา ฿')+'</th><th>'+T('Age (yrs)','อายุ (ปี)')+'</th><th>'+T('Skills (category)','ด้านพัฒนาการ (หมวด)')+'</th><th>'+T('Show','แสดง')+'</th></tr></thead><tbody>'+
   f.map(function(p){var s=esc(p.sku),sale=saleOf(p);return '<tr class="'+(p.hide||p.review?'hid':'')+'"><td class="sku">'+(TYPES[p.type]||TYPES.worksheet)[2]+' '+s+rvBadge(p)+'</td>'+
     '<td class="w"><input type="text" data-f="name" data-sku="'+s+'" value="'+esc(p.name)+'"></td>'+
     '<td class="w"><input type="text" data-f="name_th" data-sku="'+s+'" value="'+esc(p.name_th||'')+'" placeholder="—"></td>'+
     '<td class="w pdcell"><div class="pdrow"><label class="pdimg" title="'+L('Upload photo','อัปโหลดรูป')+'">'+(p.img?'<img src="'+esc(p.img)+'" alt="">':'<span>📷<br>'+T('Add photo','ใส่รูป')+'</span>')+'<input type="file" accept="image/*" data-img="'+s+'" hidden></label>'+(p.img?'<button type="button" class="pdrm" data-imgrm="'+s+'" aria-label="remove photo">✕</button>':'')+'<textarea data-f="desc" data-sku="'+s+'" rows="3" placeholder="'+L('Details customers see: what is inside, how to use, size…','รายละเอียดที่ลูกค้าเห็น เช่น ในชุดมีอะไร วิธีใช้ ขนาด…')+'">'+esc(p.desc||'')+'</textarea></div></td>'+
     '<td class="w"><select data-f="sale" data-sku="'+s+'">'+Object.keys(SALE).map(function(k){return '<option value="'+k+'"'+(sale===k?' selected':'')+'>'+L(SALE[k][0],SALE[k][1])+'</option>'}).join('')+'</select>'+
       (sale==='online'?'<input type="text" data-file="'+s+'" placeholder="'+L('PDF link (kept in Sheet)','ลิงก์ไฟล์ PDF (เก็บในชีต)')+'" value="'+esc(bo.files[p.sku]||'')+'">':sale==='free'?'<input type="text" data-f="file" data-sku="'+s+'" placeholder="'+L('Free file link (public)','ลิงก์ไฟล์ฟรี (ทุกคนเห็น)')+'" value="'+esc(p.file||'')+'">':'')+'</td>'+
     '<td><input class="num" type="number" min="0" data-f="price" data-sku="'+s+'" value="'+esc(p.price||'')+'"'+(sale==='free'?' disabled':'')+'></td>'+
     '<td style="white-space:nowrap"><input class="num" style="width:46px" type="number" min="0" max="18" data-f="age_min" data-sku="'+s+'" value="'+esc(p.age_min==null?'':p.age_min)+'">–<input class="num" style="width:46px" type="number" min="0" max="18" data-f="age_max" data-sku="'+s+'" value="'+esc(p.age_max==null?'':p.age_max)+'"></td>'+
     '<td class="w">'+skBtns(p)+'</td><td><input type="checkbox" data-f="show" data-sku="'+s+'"'+(p.hide?'':' checked')+(p.review?' disabled title="'+L('Waiting for the teacher check','รอครูตรวจก่อน')+'"':'')+'></td></tr>'}).join('')+
   '</tbody></table>'+(changed?'<p style="margin-top:14px"><button class="bo-btn" data-reset="1">'+T('Undo all edits on this device','ล้างการแก้ไขทั้งหมดในเครื่องนี้')+'</button></p>':'');
}
/* ---------- check before sale: Admin (teacher) looks at the sample pictures and approves ---------- */
var RVS={wait:['Waiting for teacher','รอครูตรวจ','#fff7ed','#c2410c'],fix:['Sent back to fix','ส่งกลับไปแก้','#fef2f2','#b91c1c'],pend:['New sample pictures','รูปตัวอย่างใหม่','#eff6ff','#1d4ed8']};
function rvState(p){return p.review==='fix'?'fix':p.review?'wait':(p.pend&&p.pend.samples)?'pend':''}
function rvBadge(p){var k=rvState(p);if(!k||k==='pend')return '';var r=RVS[k];return ' <span class="rvb" style="background:'+r[2]+';color:'+r[3]+'">'+T(r[0],r[1])+'</span>'}
var CHECKS=[['Fits the age and development goal','เหมาะกับวัยและตรงด้านพัฒนาการ'],['Puzzles and answers are correct','โจทย์และเฉลยถูกต้อง'],['Words and spelling are right','คำและภาษาถูกต้อง ไม่มีคำผิด'],['Pictures are clear and print well','รูปชัด พิมพ์ออกมาสวย'],['Safe for children (no small parts for under 3)','ปลอดภัยสำหรับเด็ก (ไม่มีชิ้นเล็กสำหรับเด็กต่ำกว่า 3 ขวบ)']];
function drawReview(){
  var list=toReview(),own=isOwner(),when=function(i){return i&&i.at?new Date(i.at).toLocaleDateString(th()?'th-TH':'en-GB',{day:'numeric',month:'short',year:'numeric'}):''};
  $('#bobody').innerHTML='<div class="bo-note">'+T('New Worksheets and toys are not in the shop yet. Each one needs sample pictures, then Admin (teacher) ticks every check and approves. Make sample pictures in the Worksheet studio (button "Send sample pictures for checking") or upload photos here.','Worksheet และของเล่นใหม่ยังไม่ขึ้นร้าน ต้องมีรูปตัวอย่างก่อน แล้ว Admin (ครู) ติ๊กเช็กครบทุกข้อและกดอนุมัติ รูปตัวอย่างได้จากโรงผลิต Worksheet (ปุ่ม "ส่งรูปตัวอย่างให้ครูตรวจ") หรืออัปโหลดรูปที่นี่')+
   ' <a href="'+APP+'#adm=create">'+T('Open Worksheet studio','เปิดโรงผลิต Worksheet')+'</a></div>'+
   (list.length?list.map(function(p){var s=esc(p.sku),k=rvState(p),r=RVS[k],pend=k==='pend',smp=pend?p.pend.samples:(p.samples||[]),info=pend?p.pend:p.rinfo,pics=smp.length+(p.img&&!pend?1:0),t=TYPES[p.type]||TYPES.worksheet;
     var need=[];if(!pics)need.push(T('sample pictures','รูปตัวอย่าง'));if(!p.price&&saleOf(p)!=='free')need.push(T('price','ราคา'));if(p.age_min==null||p.age_min==='')need.push(T('age','ช่วงอายุ'));if(!(p.skills||[]).length&&!(p.tags||[]).length)need.push(T('skills','ด้านพัฒนาการ'));if(!p.desc&&!pend)need.push(T('details','รายละเอียด'));
     return '<div class="rv" data-rv="'+s+'"><div class="rv-h"><span class="rvb" style="background:'+r[2]+';color:'+r[3]+'">'+T(r[0],r[1])+'</span><b>'+t[2]+' '+esc(pname(p))+'</b><small>'+s+(info&&info.by?' · '+T('by ','โดย ')+esc(info.by):'')+(info&&info.at?' · '+when(info):'')+(info&&info.set?' · '+T('set ','ชุด ')+esc(info.set):'')+'</small></div>'+
      (p.review==='fix'&&p.rnote?'<p class="rv-note">↩ '+T('Teacher note: ','ครูฝากแก้: ')+esc(p.rnote)+'</p>':'')+
      (pend?'<p class="bo-help">'+T('This item is already on sale. The new pictures replace the old samples after approval.','สินค้านี้ขายอยู่แล้ว รูปชุดใหม่จะแทนรูปตัวอย่างเดิมหลังอนุมัติ')+'</p>':'')+
      (smp.length?sampleStrip(smp,'',pend?'':p.sku):'<p class="rv-empty">📷 '+T('No sample pictures yet','ยังไม่มีรูปตัวอย่าง')+'</p>')+
      (pend?'':'<label class="bo-btn">📷 '+T('Add sample pictures','เพิ่มรูปตัวอย่าง')+'<input type="file" accept="image/*" multiple data-smp="'+s+'" hidden></label> ')+
      (pend?'':'<button class="bo-btn" data-goedit="'+s+'">✏️ '+T('Edit details','แก้รายละเอียด')+'</button>')+
      (k==='fix'?' <button class="bo-btn" data-rvagain="'+s+'">📨 '+T('Fixed, check again','แก้แล้ว ส่งตรวจอีกครั้ง')+'</button>':'')+
      '<div class="rv-info">'+(p.price?baht(p.price):'')+(p.age_min!=null&&p.age_min!==''?' · '+p.age_min+(p.age_max?'–'+p.age_max:'+')+' '+T('yrs','ปี'):'')+((p.skills||[]).length?' · '+p.skills.join(' '):'')+(need.length?' <span class="warn">'+T('Missing: ','ยังขาด: ')+need.join(', ')+'</span>':'')+'</div>'+
      '<div class="rv-c">'+CHECKS.filter(function(c,i){return i<4||p.type!=='worksheet'}).map(function(c,i){return '<label><input type="checkbox" data-rvc="'+s+'"'+(own?'':' disabled')+'> '+T(c[0],c[1])+'</label>'}).join('')+'</div>'+
      '<textarea class="rv-t" id="rvn-'+s+'" rows="2" placeholder="'+L('Note for the team (what to fix)','บันทึกถึงทีม (ต้องแก้อะไร)')+'"'+(own?'':' disabled')+'>'+esc(p.rnote||'')+'</textarea>'+
      (own?'<div class="rv-a"><button class="bo-btn pri" data-rvok="'+s+'" disabled>✓ '+T(pend?'Approve new pictures':'Approve, put in the shop',pend?'อนุมัติรูปใหม่':'อนุมัติ ขึ้นร้านค้า')+'</button><button class="bo-btn" data-rvfix="'+s+'">↩ '+T(pend?'Keep old pictures':'Send back to fix',pend?'ไม่ใช้รูปใหม่':'ส่งกลับไปแก้')+'</button></div>'+(pics?'':'<small class="bo-help">'+T('Add at least one sample picture before approving.','ต้องมีรูปตัวอย่างอย่างน้อย 1 รูปจึงอนุมัติได้')+'</small>')
        :'<p class="bo-help">🔒 '+T('Only Admin (teacher) can approve. Sign in as Admin to check.','เฉพาะ Admin (ครู) เท่านั้นที่อนุมัติได้ เข้าสู่ระบบด้วย Admin เพื่อตรวจ')+'</p>')+'</div>'}).join('')
   :'<p class="pempty">🎉 '+T('Nothing waiting. New items appear here before they go on sale.','ไม่มีงานรอตรวจ สินค้าใหม่จะมารอที่นี่ก่อนขึ้นร้าน')+'</p>');
}
function rvReady(sku){var box=document.querySelector('[data-rv="'+CSS.escape(sku)+'"]');if(!box)return;var b=box.querySelector('[data-rvok]'),p=bySku(sku);if(!b||!p)return;
  var all_=[].every.call(box.querySelectorAll('[data-rvc]'),function(c){return c.checked}),pics=rvState(p)==='pend'?p.pend.samples.length:(p.samples||[]).length+(p.img?1:0);b.disabled=!(all_&&pics)}
document.addEventListener('change',function(e){var x=e.target;if(!x.closest||!x.closest('#bo'))return;
  if(x.dataset.rvc!==undefined){rvReady(x.dataset.rvc);return}
  if(x.dataset.smp&&x.files&&x.files.length){var sku=x.dataset.smp,fs=[].slice.call(x.files,0,6),out=[],n=0;
    fs.forEach(function(f,i){shrinkImg(f,640,function(u){if(u)out[i]=u;if(++n===fs.length){var p=bySku(sku),l=(p.samples||[]).concat(out.filter(Boolean)).slice(0,6);setField(sku,'samples',l);drawReview();toast(L('Sample pictures added','ใส่รูปตัวอย่างแล้ว'))}})})}});
document.addEventListener('click',function(e){var t=e.target;if(!t.closest||!t.closest('#bo'))return;
  var rm=t.closest('[data-smprm]');if(rm){var p=bySku(rm.dataset.smprm),l=(p.samples||[]).slice();l.splice(+rm.dataset.i,1);setField(p.sku,'samples',l);drawReview();return}
  var ge=t.closest('[data-goedit]');if(ge){bo.tab='products';bo.q=ge.dataset.goedit;bo.type='all';bo.todo=false;drawBo();return}
  var ag=t.closest('[data-rvagain]');if(ag){setField(ag.dataset.rvagain,'review','wait');drawBo();toast(L('Sent to the teacher again','ส่งให้ครูตรวจอีกครั้งแล้ว'));return}
  var ok=t.closest('[data-rvok]');if(ok&&isOwner()){var sku=ok.dataset.rvok,p=bySku(sku),note=($('#rvn-'+CSS.escape(sku))||{}).value||'',stamp={by:'Admin',at:new Date().toISOString()};
    if(p.pend&&p.pend.samples&&!p.review){setField(sku,'samples',p.pend.samples);setField(sku,'pend',null)}
    else{setField(sku,'review',null);setField(sku,'hide',false);setField(sku,'rinfo',null)}
    setField(sku,'rnote',null);setField(sku,'ok',Object.assign(stamp,note.trim()?{note:note.trim().slice(0,300)}:{}));drawBo();toast(L('Approved. Press "Publish file" in Products so customers see it.','อนุมัติแล้ว กด "ส่งขึ้นเว็บ" ในแท็บสินค้า ลูกค้าจึงจะเห็น'));return}
  var fx=t.closest('[data-rvfix]');if(fx&&isOwner()){var sku2=fx.dataset.rvfix,p2=bySku(sku2),n2=(($('#rvn-'+CSS.escape(sku2))||{}).value||'').trim();
    if(p2.pend&&!p2.review){setField(sku2,'pend',null);drawBo();toast(L('Kept the old pictures','ใช้รูปตัวอย่างเดิมต่อ'));return}
    if(!n2){toast(L('Write what to fix first','เขียนบันทึกว่าต้องแก้อะไรก่อน'));var ta=$('#rvn-'+CSS.escape(sku2));if(ta)ta.focus();return}
    setField(sku2,'review','fix');setField(sku2,'rnote',n2.slice(0,300));drawBo();toast(L('Sent back with your note','ส่งกลับพร้อมบันทึกแล้ว'));return}
});
function drawShopCfg(){
  $('#bobody').innerHTML=
   '<h3 class="bo-h">'+T('Google Sheet link (orders)','ลิงก์ Google Sheet (รับคำสั่งซื้อ)')+'</h3>'+
   '<div class="bo-bar"><input id="boapi" style="flex:1;min-width:240px" placeholder="https://script.google.com/macros/s/…/exec" value="'+esc(SHOP.api||api())+'"></div>'+
   '<p class="bo-help">'+T('Same web app link as the worksheet app. Paste the latest Apps Script from the worksheet app settings and deploy a new version, so the Sheet can take orders.','ใช้ลิงก์เดียวกับแอป Worksheet ให้คัดลอกโค้ด Apps Script ฉบับล่าสุดจากหน้าตั้งค่าแอป Worksheet ไปวางแทนของเดิมแล้วกด Deploy เวอร์ชันใหม่ ชีตจึงจะรับคำสั่งซื้อได้')+' <a href="'+APP+'#adm=settings">'+T('Open worksheet settings','เปิดตั้งค่าแอป Worksheet')+'</a></p>'+
   '<h3 class="bo-h">'+T('AI chat link (Tiny Smart)','ลิงก์ AI แชท (Tiny Smart)')+'</h3>'+
   '<div class="bo-bar"><input id="boaiurl" style="flex:1;min-width:240px" placeholder="https://script.google.com/macros/s/…/exec" value="'+esc(SHOP.ai||'')+'"></div>'+
   '<p class="bo-help">'+T('Web app link of the Apps Script that has the AI key (llm-gateway). Leave empty to use the orders link above.','ลิงก์ web app ของ Apps Script ที่ใส่คีย์ AI ไว้ (llm-gateway) ถ้าว่างจะใช้ลิงก์ชีตด้านบนแทน')+'</p>'+
   '<h3 class="bo-h">'+T('Which AI answers in Tiny Smart','เลือก AI ที่ตอบใน Tiny Smart')+'</h3>'+
   '<div class="bo-bar"><select id="boprov" style="min-width:170px">'+AIPROV.map(function(a){return '<option value="'+a[0]+'"'+((SHOP.aiProv||'')===a[0]?' selected':'')+'>'+esc(L(a[1],a[2]))+'</option>'}).join('')+'</select>'+
   '<input id="bomodel" list="bomodels" style="flex:1;min-width:180px" placeholder="'+L('Model name (empty = the one set in Apps Script)','ชื่อรุ่น (ว่าง = ใช้รุ่นที่ตั้งใน Apps Script)')+'" value="'+esc(SHOP.aiModel||'')+'"><datalist id="bomodels"></datalist>'+
   '<button class="bo-btn" id="boaitest" type="button">'+T('Test','ทดสอบ')+'</button></div>'+
   '<div id="boaires" class="bo-help"></div>'+
   '<p class="bo-help">'+T('Only AIs whose key is in the Apps Script Script Properties can answer (GEMINI_KEY, ANTHROPIC_KEY, OPENAI_KEY, XAI_KEY). If the chosen one is busy, the script tries the others that have a key. Press Test, then Save.','ใช้ได้เฉพาะเจ้าที่ใส่คีย์ไว้ใน Script Properties ของ Apps Script (GEMINI_KEY, ANTHROPIC_KEY, OPENAI_KEY, XAI_KEY) ถ้าเจ้าที่เลือกคนใช้เยอะ สคริปต์จะลองเจ้าอื่นที่มีคีย์ให้ กดทดสอบก่อน แล้วกดบันทึก')+'</p>'+
   '<h3 class="bo-h">'+T('Payment details shown at checkout','ข้อมูลการชำระเงินที่ลูกค้าเห็นตอนสั่งซื้อ')+'</h3>'+
   '<textarea id="bopay" rows="3" style="width:100%;border:2px solid #e8f4fd;border-radius:12px;padding:10px;font:700 14px var(--f)" placeholder="'+L('e.g. bank, account name, account number or PromptPay','เช่น ธนาคาร ชื่อบัญชี เลขบัญชี หรือพร้อมเพย์')+'">'+esc(SHOP.pay)+'</textarea>'+
   '<h3 class="bo-h">'+T('Chat link','ลิงก์แชท')+'</h3>'+
   '<div class="bo-bar"><input id="boorder" style="flex:1;min-width:240px" value="'+esc(SHOP.order)+'"></div>'+
   '<p class="bo-help">'+T('Messenger (m.me/...) or LINE (line.me/R/ti/p/@...). Used for free items and when the Sheet is not set up.','Messenger (m.me/...) หรือ LINE (line.me/R/ti/p/@...) ใช้กับของฟรี และตอนที่ยังไม่ได้ต่อชีต')+'</p>'+
   '<h3 class="bo-h">'+T('LINE Official Account ID (for Tiny Smart)','LINE OA ID (ให้ Tiny Smart รับต่อใน LINE)')+'</h3>'+
   '<div class="bo-bar"><input id="boline" style="flex:1;min-width:200px" placeholder="@123abcde" value="'+esc(SHOP.line||'')+'"></div>'+
   '<p class="bo-help">'+T('Starts with @. Find it in LINE Official Account Manager, under the account name. Result pages then send the parent straight into your LINE chat with the result code.','ขึ้นต้นด้วย @ ดูได้ใน LINE Official Account Manager ใต้ชื่อบัญชี ใส่แล้วปุ่ม LINE ใต้ผลประเมินจะพาผู้ปกครองเข้าแชท LINE พร้อมรหัสผลทันที')+'</p>'+
   '<button class="bo-btn pri" id="bosavecfg">'+T('Save','บันทึก')+'</button> <small class="bo-help">'+T('Saved settings also go into the published products file.','ค่าที่บันทึกจะติดไปกับไฟล์ที่ส่งขึ้นเว็บด้วย')+'</small>';
}
function csvRows(text){var rows=[],row=[],cell='',q=false;for(var i=0;i<text.length;i++){var c=text[i];if(q){if(c==='"'&&text[i+1]==='"'){cell+='"';i++}else if(c==='"')q=false;else cell+=c}else if(c==='"')q=true;else if(c===','){row.push(cell);cell=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell=''}else cell+=c}if(cell||row.length){row.push(cell);rows.push(row)}return rows.filter(function(r){return r.some(function(x){return x.trim()})})}
function importCsv(text){
  var r=csvRows(text);if(r.length<2)return 0;var h=r[0].map(function(x){return x.trim().toLowerCase()}),ix=function(n){return h.indexOf(n)};
  var known={};all().forEach(function(p){known[p.sku]=1});var n=0;
  r.slice(1).forEach(function(c){var g=function(n){var i=ix(n);return i>=0?(c[i]||'').trim():''};var sku=g('sku');if(!sku)return;
    if(!known[sku]){edits.added.push({sku:sku,name:g('name_en')||g('name')||sku,type:g('type')||'worksheet',review:'wait',rinfo:{by:SS.get('tsk-staff')||'Admin',at:new Date().toISOString(),set:'CSV'}});known[sku]=1}
    var o={};if(g('name_th'))o.name_th=g('name_th');if(g('price_thb')||g('price'))o.price=+(g('price_thb')||g('price'));
    if(g('age_min_months'))o.age_min=Math.round(+g('age_min_months')/12);if(g('age_max_months'))o.age_max=Math.round(+g('age_max_months')/12);
    if(g('age_min'))o.age_min=+g('age_min');if(g('age_max'))o.age_max=+g('age_max');
    if(SALE[g('sale')])o.sale=g('sale');
    var sk=g('category_skill')||g('skills');if(sk)o.skills=sk.split(/[|\s,;]+/).map(function(s){return s.toUpperCase()}).filter(function(s){return SK.indexOf(s)>=0});
    if(/true|1|yes/i.test(g('all_around')))o.tags=['allround'];if(g('image_url'))o.img=g('image_url');
    edits.over[sku]=Object.assign(edits.over[sku]||{},o);n++});
  saveEdits();return n}
function exportFile(){
  var keep=['sku','name','type','name_th','desc','sale','price','age_min','age_max','skills','tags','img','samples','file','hide','review','rinfo','rnote','pend','ok'];
  var lines=all().map(function(p){var o={};keep.forEach(function(k){var v=p[k];if(v===''||v==null||(Array.isArray(v)&&!v.length)||v===false)return;if(k==='sale'&&v==='ship')return;if(k==='file'&&saleOf(p)!=='free')return;o[k]=v});return '  '+JSON.stringify(o)});
  var cfg={order:SHOP.order};if(SHOP.api)cfg.api=SHOP.api;if(SHOP.pay)cfg.pay=SHOP.pay;if(SHOP.line)cfg.line=SHOP.line;if(SHOP.ai)cfg.ai=SHOP.ai;if(SHOP.aiProv)cfg.aiProv=SHOP.aiProv;if(SHOP.aiModel)cfg.aiModel=SHOP.aiModel;if(staffList().length)cfg.staff=staffList();
  var txt='/* Tiny Steps Kids product catalog. Published from the back office '+new Date().toISOString().slice(0,10)+'. */\nwindow.TSK_SHOP='+JSON.stringify(cfg)+';\nwindow.TSK_PRODUCTS=[\n'+lines.join(',\n')+'\n];\n';
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/javascript'}));a.download='products.js';document.body.appendChild(a);a.click();a.remove();
  toast(L('products.js downloaded. Send it to Claude to publish.','ดาวน์โหลด products.js แล้ว ส่งไฟล์นี้ให้ Claude เพื่อขึ้นเว็บได้เลย'))}

document.addEventListener('submit',function(e){if(e.target.id!=='bologin')return;e.preventDefault();
  var u=$('#bou').value.trim().toLowerCase(),p=$('#bop').value.trim();
  if(u==='admin'&&hash('admin:'+p)===ADMIN_H){SS.set('tsk-admin','1');drawBo()}else{$('#boerr').textContent=L('Wrong username or password','ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');$('#bop').select()}});
document.addEventListener('click',function(e){
  if(!e.target.closest('#bo')){var a=e.target.closest('a[href="#admin"]');if(a){e.preventDefault();openBo()}return}
  var t=e.target.closest('[data-bt]');if(t){e.preventDefault();bo.tab=t.dataset.bt;drawBo();return}
  var ir=e.target.closest('[data-imgrm]');if(ir){setField(ir.dataset.imgrm,'img','');drawProducts();return}
  if(e.target.id==='boclose0'){e.preventDefault();closeBo();return}
  if(e.target.id==='boview'){closeBo();var s=$('#shop');if(s)s.scrollIntoView();return}
  if(e.target.id==='boout'){SS.del('tsk-admin');SS.del('tsk-staff');keepSet('a',false);keepSet('s',false);SS.del('tsk-adminkey');closeBo();drawUserBtn();return}
  var os=e.target.closest('[data-ost]');if(os){bo.ost=os.dataset.ost;drawOrders();return}
  if(e.target.id==='boakeygo'){var v=$('#boakey').value.trim();if(v){SS.set('tsk-adminkey',v);bo.orders=null;bo.omsg='';loadOrders()}return}
  if(e.target.id==='boreload'){loadOrders();return}
  var lb=e.target.closest('[data-label]');if(lb){printLabel(lb.dataset.label);return}
  var st_=e.target.closest('[data-oset]');if(st_){var id=st_.dataset.id,body={action:'setorder',adminKey:akey(),id:id,status:st_.dataset.oset},tk=document.getElementById('trk-'+id);if(tk)body.tracking=tk.value.trim();
    st_.disabled=true;post(body).then(function(j){if(!j.ok){toast(String(j.error));st_.disabled=false;return}(bo.orders||[]).forEach(function(o){if(o.order_id===id){o.status=body.status;if(body.tracking!=null)o.tracking=body.tracking}});drawOrders()}).catch(function(){toast(L('Could not save','บันทึกไม่ได้'));st_.disabled=false});return}
  var k=e.target.closest('[data-sk]');if(k){var p=bySku(k.dataset.sku);
    if(k.dataset.sk==='allround'){var tg=(p.tags||[]).slice(),i=tg.indexOf('allround');i>=0?tg.splice(i,1):tg.push('allround');setField(p.sku,'tags',tg)}
    else{var sk=(p.skills||[]).slice(),j=sk.indexOf(k.dataset.sk);j>=0?sk.splice(j,1):sk.push(k.dataset.sk);sk.sort(function(a,b){return SK.indexOf(a)-SK.indexOf(b)});setField(p.sku,'skills',sk)}
    k.setAttribute('aria-pressed',k.getAttribute('aria-pressed')!=='true');return}
  if(e.target.id==='boexp'){exportFile();return}
  if(e.target.id==='boadd'){var sku=prompt(L('New SKU','รหัสสินค้า (SKU) ใหม่'));if(!sku)return;sku=sku.trim();if(bySku(sku)){toast(L('SKU already exists','มีรหัสนี้แล้ว'));return}
    edits.added.push({sku:sku,name:sku,type:bo.type==='all'?'worksheet':bo.type,review:'wait',rinfo:{by:SS.get('tsk-staff')||'Admin',at:new Date().toISOString()}});saveEdits();bo.q=sku;drawProducts();toast(L('Added. Fill in the details and sample pictures, then the teacher checks it in Check before sale.','เพิ่มแล้ว กรอกรายละเอียดและใส่รูปตัวอย่าง แล้วให้ครูตรวจในแท็บ ตรวจก่อนขาย'));return}
  if(e.target.closest('[data-reset]')){if(confirm(L('Undo every product edit on this device?','ล้างการแก้ไขสินค้าทั้งหมดในเครื่องนี้?'))){edits={over:{},added:[]};saveEdits();drawProducts()}return}
  if(e.target.id==='bosavecfg'){SHOP.order=$('#boorder').value.trim()||SHOP.order;SHOP.api=$('#boapi').value.trim();SHOP.pay=$('#bopay').value.trim();var ai=$('#boaiurl').value.trim();SHOP.ai=/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(ai)?ai:'';SHOP.aiProv=aiPick().p;SHOP.aiModel=aiPick().m;var ln=$('#boline').value.trim();if(ln&&ln[0]!=='@')ln='@'+ln;SHOP.line=/^@[\w.\-]{2,40}$/.test(ln)?ln:'';window.TSK_SHOP=Object.assign(window.TSK_SHOP||{},{line:SHOP.line,ai:SHOP.ai,aiProv:SHOP.aiProv,aiModel:SHOP.aiModel});store(CFGKEY,{order:SHOP.order,api:SHOP.api,pay:SHOP.pay,line:SHOP.line,ai:SHOP.ai,aiProv:SHOP.aiProv,aiModel:SHOP.aiModel,staff:staffList()});toast(L('Saved','บันทึกแล้ว'))}
});
document.addEventListener('change',function(e){var x=e.target;if(!x.closest||!x.closest('#bo'))return;
  if(x.dataset&&x.dataset.file!==undefined){var sku=x.dataset.file,url=x.value.trim();if(!akey()){toast(L('Open the Orders tab with the admin key first.','เปิดแท็บคำสั่งซื้อด้วย ADMIN_KEY ก่อน'));return}
    post({action:'setfile',adminKey:akey(),sku:sku,url:url}).then(function(j){if(j.ok){bo.files[sku]=url;toast(L('Link saved in the Sheet','บันทึกลิงก์ในชีตแล้ว'))}else toast(String(j.error))}).catch(function(){toast(L('Could not save','บันทึกไม่ได้'))});return}
  if(x.dataset&&x.dataset.f){var v=x.value.trim();
    if(x.dataset.f==='show'){setField(x.dataset.sku,'hide',!x.checked);x.closest('tr').classList.toggle('hid',!x.checked)}
    else if(/price|age_/.test(x.dataset.f))setField(x.dataset.sku,x.dataset.f,v===''?null:+v);
    else{setField(x.dataset.sku,x.dataset.f,v);if(x.dataset.f==='sale')drawProducts()}return}
  if(x.dataset&&x.dataset.img&&x.files&&x.files[0]){var ks=x.dataset.img;shrinkImg(x.files[0],480,function(u){if(!u){toast(L('Could not read this photo','อ่านรูปนี้ไม่ได้'));return}setField(ks,'img',u);drawProducts();toast(L('Photo added','ใส่รูปแล้ว'))});return}
  if(x.id==='botype'){bo.type=x.value;drawProducts()}
  if(x.id==='botodo'){bo.todo=x.checked;drawProducts()}
  if(x.id==='bocsv'&&x.files[0]){var r=new FileReader();r.onload=function(){var n=importCsv(String(r.result));toast(L('Imported ','นำเข้าแล้ว ')+n);drawProducts()};r.readAsText(x.files[0])}
});
document.addEventListener('input',function(e){if(e.target.id==='boq'){bo.q=e.target.value;var pos=e.target.selectionStart;drawProducts();var q=$('#boq');q.focus();q.setSelectionRange(pos,pos)}});
document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;if($('#umenu'))$('#umenu').remove();if($('#pd')&&!$('#pd').hidden)closePd();else if(!$('#lg').hidden)closeLogin();else if(!$('#co').hidden)closeCo();else if(!$('#bo').hidden&&!authed())closeBo()});


/* ---------- product photo + detail popup ---------- */
function shrinkImg(file,max,cb){var r=new FileReader();r.onerror=function(){cb(null)};r.onload=function(){var im=new Image();im.onerror=function(){cb(null)};im.onload=function(){
  var k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
  var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
  var u=c.toDataURL('image/webp',.8);if(u.indexOf('data:image/webp')!==0)u=c.toDataURL('image/jpeg',.82);cb(u)};im.src=r.result};r.readAsDataURL(file)}
function openPd(sku){var p=all().filter(function(q){return q.sku===sku})[0];if(!p||(!live(p)&&!authed()))return;var t=TYPES[p.type]||TYPES.worksheet,sale=saleOf(p);
  var age=(p.age_min!=null&&p.age_min!=='')?(p.age_min+(p.age_max?'–'+p.age_max:'+')+' '+T('yrs','ปี')):'';
  var L0=skLevels(p);if(!age&&L0&&L0.est)age=T('about ','ประมาณ ')+L0.a+'–'+L0.b+' '+T('yrs','ปี');
  var el=$('#pd');if(!el){el=document.createElement('div');el.id='pd';el.className='pd-wrap';document.body.appendChild(el)}
  var tags=(p.skills||[]).map(function(s){return '<span>'+T(SKN[s][0],SKN[s][1])+'</span>'}).join('')+((p.tags||[]).indexOf('allround')>=0?'<span>All-around</span>':'');
  el.innerHTML='<div class="pd-card" role="dialog" aria-modal="true"><button class="pd-x" data-pdx="1" aria-label="close">✕</button>'+
   '<div class="pd-img" style="background:'+t[3]+'">'+(pimg(p)?'<img src="'+esc(pimg(p))+'" alt="">':'<span>'+t[2]+'</span>')+'</div>'+
   '<div class="pd-b"><small>'+T(t[0],t[1])+' · '+esc(p.sku)+(age?' · '+age:'')+'</small><h3>'+esc(pname(p))+'</h3><div class="psale s-'+sale+'">'+T(SALE[sale][0],SALE[sale][1])+'</div>'+
   (tags?'<div class="ptags">'+tags+'</div>':'')+sampleStrip(p.samples,T('Sample pages inside','ตัวอย่างข้างใน'))+skBars(p)+(p.desc?'<p class="pd-d">'+esc(p.desc).replace(/\n/g,'<br>')+'</p>':'<p class="pd-d muted">'+T('More details coming soon. Ask us in chat anytime.','รายละเอียดเพิ่มเติมเร็วๆ นี้ สอบถามทางแชทได้เลย')+'</p>')+
   '<div class="pfoot">'+(sale==='free'?'<span class="pp">'+T('Free','ฟรี')+'</span>':p.price?'<span class="pp">'+baht(p.price)+'</span>':'<span class="pp ask">'+T('Ask for price','สอบถามราคา')+'</span>')+
   buyCtl(p)+'</div>'+(inCart(p.sku)?'<button class="pd-go" data-pdcart="1">🛒 '+T('Go to cart','ไปที่ตะกร้า')+'</button>':'')+'</div></div>';
  el.hidden=false;document.body.style.overflow='hidden'}
/* sample pictures: a row of thumbnails, tap one to see it big */
function sampleStrip(list,label,rm){if(!Array.isArray(list)||!list.length)return '';
  return '<div class="smp">'+(label?'<b>'+label+'</b>':'')+'<div class="smp-r">'+list.map(function(u,i){return '<span class="smp-i"><img src="'+esc(u)+'" alt="" data-zoom="'+esc(u)+'" loading="lazy">'+(rm?'<button type="button" data-smprm="'+esc(rm)+'" data-i="'+i+'" aria-label="remove">✕</button>':'')+'</span>'}).join('')+'</div></div>'}
function zoom(u){var z=document.createElement('div');z.className='zoom';z.innerHTML='<img src="'+esc(u)+'" alt=""><button type="button" aria-label="close">✕</button>';z.addEventListener('click',function(){z.remove()});document.body.appendChild(z)}
document.addEventListener('click',function(e){var z=e.target.closest&&e.target.closest('[data-zoom]');if(z){e.preventDefault();e.stopPropagation();zoom(z.dataset.zoom)}},true);
function closePd(){var el=$('#pd');if(el){el.hidden=true;document.body.style.overflow=$('#co').hidden?'':'hidden'}}
document.addEventListener('click',function(e){var t=e.target;
  if(t.closest('#pd')){if(t.closest('[data-pdx]')||t.id==='pd')setTimeout(closePd,0);return}
  var c=t.closest('[data-pd]');if(c&&!t.closest('button,.pqty')){e.preventDefault();openPd(c.dataset.pd)}});
document.addEventListener('keydown',function(e){if(e.key!=='Enter'&&e.key!==' ')return;var c=e.target.closest&&e.target.closest('.co-n[data-pd]');if(c){e.preventDefault();openPd(c.dataset.pd)}});

/* ---------- staff accounts (owner adds/removes; published in products.js as name + salt + PBKDF2 hash, never the password) ---------- */
function staffList(){return Array.isArray(SHOP.staff)?SHOP.staff:[]}
function isOwner(){return authed()&&!SS.get('tsk-staff')}
function b64(buf){return btoa(String.fromCharCode.apply(null,new Uint8Array(buf)))}
function staffHash(name,pw,salt){var enc=new TextEncoder();
  return crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']).then(function(k){
    return crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt+':'+name.toLowerCase()),iterations:150000},k,256)}).then(b64)}
function saveStaff(list){SHOP.staff=list;var c=load(CFGKEY,{});c.staff=list;store(CFGKEY,c)}
function drawTeam(){
  if(!isOwner()){$('#bobody').innerHTML='<p class="bo-help">'+T('Only the owner account (Admin) can manage the team.','เฉพาะบัญชีเจ้าของร้าน (Admin) ที่จัดการทีมงานได้')+'</p>';return}
  var l=staffList();
  $('#bobody').innerHTML='<h3 class="bo-h">'+T('Team (admins)','ทีมงาน (แอดมิน)')+'</h3>'+
   '<p class="bo-help">'+T('Each person signs in with their own name and password on the main site. Prints are logged with their name. Only you (Admin) can add or remove people. After a change, press "Publish file" in Products so every device gets the new list.','แต่ละคนเข้าสู่ระบบด้วยชื่อและรหัสผ่านของตัวเองที่เว็บหลัก บันทึกการพิมพ์จะขึ้นชื่อคนที่พิมพ์ มีแค่ Nat (Admin) ที่เพิ่มหรือลบคนได้ แก้แล้วกด "ส่งขึ้นเว็บ" ในแท็บสินค้า ทุกเครื่องจึงจะเห็นรายชื่อใหม่')+'</p>'+
   (l.length?'<div class="tm-list">'+l.map(function(s,i){return '<div class="tm-row"><b>👤 '+esc(s.n)+'</b><small>'+T('added','เพิ่มเมื่อ')+' '+esc((s.at||'').slice(0,10))+'</small><button class="bo-btn" data-tmdel="'+i+'">'+T('Remove','ลบ')+'</button></div>'}).join('')+'</div>':'<p class="bo-help">'+T('No team members yet.','ยังไม่มีทีมงาน')+'</p>')+
   '<h3 class="bo-h">'+T('Add a person','เพิ่มคน')+'</h3><div class="bo-bar"><input id="tmn" placeholder="'+L('Name for sign-in, e.g. Mint','ชื่อที่ใช้เข้าสู่ระบบ เช่น มิ้นท์')+'" maxlength="24" autocomplete="off"><input id="tmp" type="password" placeholder="'+L('Password (8+ characters)','รหัสผ่าน (อย่างน้อย 8 ตัว)')+'" autocomplete="new-password"><button class="bo-btn pri" id="tmadd">+ '+T('Add','เพิ่ม')+'</button></div><p class="bo-help" id="tmmsg"></p>'+
   '<p class="bo-help">'+T('Send each person their password yourself (chat or in person). It is not stored anywhere readable.','ส่งรหัสผ่านให้แต่ละคนเอง (ทางแชทหรือบอกตรงๆ) ระบบไม่เก็บรหัสผ่านแบบอ่านได้')+'</p>'}
document.addEventListener('click',function(e){var t=e.target;if(!t.closest||!t.closest('#bo'))return;
  var d=t.closest('[data-tmdel]');if(d&&isOwner()){var l=staffList().slice(),s=l[+d.dataset.tmdel];if(s&&confirm(L('Remove '+s.n+'?','ลบ '+s.n+' ออกจากทีมงาน?'))){l.splice(+d.dataset.tmdel,1);saveStaff(l);drawTeam();toast(L('Removed. Publish the file to apply everywhere.','ลบแล้ว กดส่งขึ้นเว็บเพื่อให้มีผลทุกเครื่อง'))}return}
  if(t.closest('#tmadd')&&isOwner()){var n=$('#tmn').value.trim(),p=$('#tmp').value,m=$('#tmmsg');
    if(!n||/[@\s]/.test(n)||n.toLowerCase()==='admin'){m.textContent=L('Use a short name without spaces or @ (not Admin).','ใช้ชื่อสั้นๆ ไม่มีเว้นวรรคหรือ @ และห้ามใช้ Admin');return}
    if(p.length<8){m.textContent=L('Password needs at least 8 characters.','รหัสผ่านต้องมีอย่างน้อย 8 ตัว');return}
    if(staffList().some(function(s){return s.n.toLowerCase()===n.toLowerCase()})){m.textContent=L('That name is already on the team.','มีชื่อนี้ในทีมแล้ว');return}
    var salt=b64(crypto.getRandomValues(new Uint8Array(12)));
    staffHash(n,p,salt).then(function(h){saveStaff(staffList().concat([{n:n,s:salt,h:h,at:new Date().toISOString()}]));drawTeam();toast(L('Added. Publish the file to apply everywhere.','เพิ่มแล้ว กดส่งขึ้นเว็บเพื่อให้มีผลทุกเครื่อง'))});return}
});
function staffLogin(name,pw){var s=staffList().filter(function(x){return x.n.toLowerCase()===name.toLowerCase()})[0];if(!s)return Promise.resolve(null);
  return staffHash(s.n,pw,s.s).then(function(h){return h===s.h?s.n:null})}

/* ---------- one login for the whole site (members + staff) ----------
 * Same account store as the worksheet app (localStorage 'wsgen3-adm': acct {email,pwh,code,at}, uin),
 * same password hash, same admin check. Signing in here also signs you in to the worksheet app. */
var lg={mode:'in',back:''};
var pwHash=function(em,pw){return hash('tsk:'+em+':'+pw).toString(36)+hash(pw+':'+em+':tsk').toString(36)};
function appState(){return load('wsgen3-adm',{})}
function openLogin(mode,back){lg.mode=mode||'in';lg.back=back||'';var el=$('#lg');el.hidden=false;document.body.style.overflow='hidden';drawLogin()}
function closeLogin(){$('#lg').hidden=true;document.body.style.overflow='';if(/login|signup/.test(location.hash))history.replaceState(null,'',location.pathname)}
function drawLogin(){var up=lg.mode==='up';
  $('#lg').innerHTML='<form class="lg-card" id="lgf" autocomplete="on"><button type="button" class="lg-x" id="lgx" aria-label="close">✕</button>'+
   (function(){var i=$('.nav-logo img');return i?'<img src="'+i.getAttribute('src')+'" alt="" class="lg-logo">':''})()+'<h2>'+(up?T('Create a free account','สมัครสมาชิกฟรี'):T('Welcome back','เข้าสู่ระบบ'))+'</h2>'+
   '<div class="lg-seg"><button type="button" data-lgm="in" aria-pressed="'+!up+'">'+T('Sign in','เข้าสู่ระบบ')+'</button><button type="button" data-lgm="up" aria-pressed="'+up+'">'+T('Sign up','สมัครสมาชิก')+'</button></div>'+
   '<label>'+(up?T('Email','อีเมล'):T('Email (team: your name)','อีเมล (ทีมงานใส่ชื่อตัวเอง)'))+'<input id="lgu" '+(up?'type="email"':'type="text"')+' autocomplete="username" required></label>'+
   '<label>'+T('Password','รหัสผ่าน')+'<input id="lgp" type="password" autocomplete="'+(up?'new-password':'current-password')+'" required>'+(up?'<small>'+T('At least 8 characters','อย่างน้อย 8 ตัวอักษร')+'</small>':'')+'</label>'+
   '<label class="lg-keep"><input type="checkbox" id="lgkeep" checked> '+T('Remember me on this device','จำการเข้าสู่ระบบไว้ในเครื่องนี้')+'</label>'+'<p class="lg-err" id="lgerr" role="alert"></p><button class="lg-go" type="submit">'+(up?T('Create account','สมัครสมาชิก'):T('Sign in','เข้าสู่ระบบ'))+'</button>'+
   '<p class="lg-note">'+T('One account for the shop, free tests and worksheets.','บัญชีเดียวใช้ได้ทั้งร้านค้า แบบทดสอบ และ Worksheet')+'</p></form>';
  setTimeout(function(){var u=$('#lgu');if(u)u.focus()},30)}
function afterLogin(isAdmin){var kp=$('#lgkeep');keepSet(isAdmin?'a':'u',!!(kp&&kp.checked));if(isAdmin)keepSet('s',kp&&kp.checked&&SS.get('tsk-staff')?SS.get('tsk-staff'):false);closeLogin();drawUserBtn();
  if(lg.back==='app'){location.href=APP+(isAdmin?'#adm=create':'');return}
  if(lg.back==='cart'){openCo('cart');return}
  if(isAdmin)openBo();else toast(L('Signed in','เข้าสู่ระบบแล้ว'))}
function doLogin(){var u=$('#lgu').value.trim(),p=$('#lgp').value.trim(),err=function(t){$('#lgerr').textContent=t};
  if(lg.mode==='in'&&u.toLowerCase()==='admin'){if(hash('admin:'+p)===ADMIN_H){SS.set('tsk-admin','1');SS.del('tsk-staff');afterLogin(true)}else{err(L('Wrong username or password','ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง'));$('#lgp').select()}return}
  if(lg.mode==='in'&&u.indexOf('@')<0&&staffList().length){staffLogin(u,p).then(function(n){if(n){SS.set('tsk-admin','1');SS.set('tsk-staff',n);afterLogin(true)}else{err(L('Wrong name or password','ชื่อหรือรหัสผ่านไม่ถูกต้อง'));$('#lgp').select()}});return}
  var em=u.toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){err(L('Please check the email','อีเมลไม่ถูกต้อง'));return}
  var a=appState();
  if(lg.mode==='up'){if(p.length<8){err(L('Password needs at least 8 characters','รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร'));return}
    if(a.acct&&a.acct.email===em){err(L('This email already has an account. Sign in instead.','อีเมลนี้สมัครแล้ว กดเข้าสู่ระบบแทน'));return}
    a.acct={email:em,pwh:pwHash(em,p),code:'TSK-'+String(hash(em)%1000000).padStart(6,'0'),at:new Date().toISOString()};a.uin=true;a.owned=[];a.psets=[];a.pcount=0;a.child=null;a.check=null;a.innr=null}
  else{if(!a.acct||a.acct.email!==em||a.acct.pwh!==pwHash(em,p)){err(L('Wrong email or password','อีเมลหรือรหัสผ่านไม่ถูกต้อง'));return}a.uin=true}
  store('wsgen3-adm',a);SS.set('tsk-user','1');afterLogin(false)}
function drawUserBtn(){var b=$('#navuser');if(!b)return;var m=member(),ad=authed();
  b.innerHTML=ad?'🛠 '+(SS.get('tsk-staff')?esc(SS.get('tsk-staff')):T('Back office','หลังบ้าน')):m?'👤 '+esc(m.code):T('Sign in','เข้าสู่ระบบ');b.classList.toggle('in',!!(m||ad))}
function userMenu(){var m=member(),ad=authed(),el=$('#umenu');if(el){el.remove();return}
  el=document.createElement('div');el.id='umenu';el.className='umenu';
  el.innerHTML=(m?'<b>'+esc(m.email)+'</b><small>'+T('Member code','รหัสสมาชิก')+' '+esc(m.code)+'</small>':'')+
   (ad?'<button data-um="bo">🛠 '+T('Back office','หลังบ้าน')+'</button>':'')+
   (m?'<button data-um="orders">📦 '+T('My orders','คำสั่งซื้อของฉัน')+'</button><a href="'+APP+'">🧩 '+T('My child & worksheets','ลูกของฉัน และ Worksheet')+'</a>':'')+
   '<button data-um="out">🚪 '+T('Sign out','ออกจากระบบ')+'</button>';
  document.body.appendChild(el)}
document.addEventListener('submit',function(e){if(e.target.id!=='lgf')return;e.preventDefault();doLogin()});
document.addEventListener('click',function(e){
  var t=e.target;
  if(t.closest('#navuser')){e.preventDefault();if(member()||authed())userMenu();else openLogin('in');return}
  if(t.closest('[data-login]')){e.preventDefault();if((member()||authed())&&t.closest('[data-login]').dataset.back==='app'){location.href=APP;return}openLogin(t.closest('[data-login]').dataset.login||'in',t.closest('[data-login]').dataset.back||'');return}
  var um=t.closest('[data-um]');if(um){var k=um.dataset.um;$('#umenu').remove();
    if(k==='bo')openBo();else if(k==='orders')openCo('mine');
    else{var a=appState();a.uin=false;store('wsgen3-adm',a);keepSet('u',false);keepSet('a',false);SS.del('tsk-user');SS.del('tsk-admin');SS.del('tsk-staff');keepSet('s',false);SS.del('tsk-adminkey');drawUserBtn();toast(L('Signed out','ออกจากระบบแล้ว'))}return}
  if($('#umenu')&&!t.closest('#umenu'))$('#umenu').remove();
  if(t.id==='lgx'||t.id==='lg'){closeLogin();return}
  var sm=t.closest('[data-lgm]');if(sm){lg.mode=sm.dataset.lgm;drawLogin();return}
});

/* ---------- start ---------- */
var lang=load('tsk-lang',null);if(lang&&lang!=='en'&&_set)_set(lang);
initShop();drawUserBtn();
function route(){var h=location.hash;if(/(^|#)(login|signup)\b/.test(h))openLogin(/signup/.test(h)?'up':'in',(h.match(/back=(\w+)/)||[])[1]||'');if(/(^|#)admin\b/.test(h)){var at=h.match(/admin=(\w+)/);if(at)bo.tab=at[1];openBo()}if(/(^|#)(cart|myorders)\b/.test(location.hash))openCo(/myorders/.test(location.hash)?'mine':'cart');var pm=h.match(/(?:^|#)p=([^&#]+)/);if(pm){var ps=decodeURIComponent(pm[1]);var sh=document.getElementById('shop');if(sh)sh.scrollIntoView();setTimeout(function(){openPd(ps)},50)}}
window.addEventListener('hashchange',route);route();
/* cart changed in another tab (e.g. recs.js on the test or INNR16 result page) */
window.addEventListener('storage',function(e){if(e.key===CART){cart=load(CART,[]);drawCartBtn()}});
})();
