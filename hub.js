/* Tiny Steps Kids hub: shop (customers) + back office (#admin).
 * Data: window.TSK_PRODUCTS from products.js. Admin edits are kept on the admin's device
 * (localStorage 'tsk-products-v1') until published as a new products.js. */
(function(){
'use strict';
var APP='https://natchanontitle-cloud.github.io/Tinystep-toy/';
var TEST='https://natchanontitle-cloud.github.io/Tinysteptest/';
var INNR='https://natchanontitle-cloud.github.io/MBTI-TT/';
var ADMIN_H=1064678636; /* same admin login as the worksheet app */
var KEY='tsk-products-v1', CFGKEY='tsk-shop-v1';
var SHOP=Object.assign({order:'https://m.me/tinystepkidsbykrulukpad'},window.TSK_SHOP||{});
var SK=['FM','EF','LG','LN','CR','SE'];
var SKN={FM:['Fine motor','กล้ามเนื้อมือ'],EF:['Focus & planning','สมาธิและการวางแผน'],LG:['Logic & math','ตรรกะและคณิต'],LN:['Language','ภาษา'],CR:['Creativity','ความคิดสร้างสรรค์'],SE:['Social & emotional','อารมณ์และสังคม']};
var TYPES={book:['Books','หนังสือ','📘','#eaf4ff'],boardgame:['Board games','บอร์ดเกม','🎲','#fff4e6'],ziplock:['Play kits','ชุดเกมเล่นมือ','🧩','#eafbf3'],worksheet:['Worksheets','ใบงาน','✏️','#f5f0ff']};
var $=function(s,r){return (r||document).querySelector(s)};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var T=function(en,th){return '<span data-lang="en">'+en+'</span><span data-lang="th">'+th+'</span>'};
var th=function(){return document.body.classList.contains('th')};
var hash=function(s){var h=2166136261;for(var i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
var load=function(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
var store=function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
var SS={get:function(k){try{return sessionStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{sessionStorage.setItem(k,v)}catch(e){}},del:function(k){try{sessionStorage.removeItem(k)}catch(e){}}};

/* ---------- data ---------- */
var edits=load(KEY,{over:{},added:[]});
Object.assign(SHOP,load(CFGKEY,{}));
function all(){
  var base=(window.TSK_PRODUCTS||[]).concat(edits.added||[]);
  return base.map(function(p){return Object.assign({},p,edits.over[p.sku]||{})});
}
function saveEdits(){store(KEY,edits)}
function setField(sku,k,v){(edits.over[sku]=edits.over[sku]||{})[k]=v;saveEdits()}
function sorted(p){return (p.skills||[]).length||(p.tags||[]).length}

/* ---------- shop ---------- */
var st={type:'all',skill:'',age:'',q:'',n:24};
function pname(p){return th()&&p.name_th?p.name_th:p.name}
function card(p){
  var t=TYPES[p.type]||TYPES.worksheet;
  var age=(p.age_min!=null&&p.age_min!=='')?(p.age_min+(p.age_max?'–'+p.age_max:'+')+' '+T('yrs','ปี')):'';
  var tags=(p.skills||[]).map(function(s){return '<span>'+T(SKN[s][0],SKN[s][1])+'</span>'}).join('')+((p.tags||[]).indexOf('allround')>=0?'<span>All-around</span>':'');
  return '<article class="pc"><div class="pimg" style="background:'+t[3]+'">'+(p.img?'<img src="'+esc(p.img)+'" alt="" loading="lazy">':t[2])+'<em>'+T(t[0],t[1])+'</em></div>'+
   '<div class="pb"><div class="pn">'+esc(pname(p))+'<small>'+esc(p.sku)+(age?' · '+age:'')+'</small></div>'+(tags?'<div class="ptags">'+tags+'</div>':'')+
   '<div class="pfoot">'+(p.price?'<span class="pp">฿'+Number(p.price).toLocaleString()+'</span>':'<span class="pp ask">'+T('Ask for price','สอบถามราคา')+'</span>')+
   '<button class="pbuy" data-buy="'+esc(p.sku)+'">'+T('Order','สั่งซื้อ')+'</button></div></div></article>';
}
function drawShop(){
  var g=$('#pgrid');if(!g)return;
  var list=all().filter(function(p){return !p.hide});
  var hasSkill=list.some(function(p){return (p.skills||[]).length});
  var hasAge=list.some(function(p){return p.age_min!=null&&p.age_min!==''});
  $('#pskill').hidden=!hasSkill;$('#page').hidden=!hasAge;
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
  var counts={};all().forEach(function(p){if(!p.hide)counts[p.type]=(counts[p.type]||0)+1});
  bar.innerHTML='<button class="chip" data-t="all">'+T('All','ทั้งหมด')+'</button>'+Object.keys(TYPES).filter(function(k){return counts[k]}).map(function(k){return '<button class="chip" data-t="'+k+'">'+TYPES[k][2]+' '+T(TYPES[k][0],TYPES[k][1])+' ('+counts[k]+')</button>'}).join('');
  $('#pskill').innerHTML='<option value="">'+(th()?'ทุกด้านพัฒนาการ':'All skills')+'</option>'+SK.map(function(s){return '<option value="'+s+'">'+(th()?SKN[s][1]:SKN[s][0])+'</option>'}).join('');
  $('#page').innerHTML='<option value="">'+(th()?'ทุกช่วงอายุ':'Any age')+'</option>'+[1,2,3,4,5,6,7,8,9,10,12,15].map(function(a){return '<option value="'+a+'">'+(th()?'อายุ '+a+' ปี':'Age '+a)+'</option>'}).join('');
  $('#pskill').value=st.skill;$('#page').value=st.age;
  drawShop();
}
function toast(m){var t=document.createElement('div');t.className='toast';t.textContent=m;document.body.appendChild(t);setTimeout(function(){t.remove()},3200)}
document.addEventListener('click',function(e){
  var c=e.target.closest('#ptype .chip');if(c){st.type=c.dataset.t;st.n=24;drawShop();return}
  var b=e.target.closest('[data-buy]');if(b){
    var p=all().filter(function(x){return x.sku===b.dataset.buy})[0];if(!p)return;
    var msg=(th()?'สนใจสั่งซื้อ: ':'I would like to order: ')+p.name+(p.name_th?' ('+p.name_th+')':'')+' ['+p.sku+']'+(p.price?' ฿'+p.price:'');
    try{navigator.clipboard.writeText(msg)}catch(err){}
    toast(th()?'คัดลอกชื่อสินค้าแล้ว วางในแชทได้เลยค่ะ':'Product name copied. Paste it in the chat.');
    window.open(SHOP.order,'_blank','noopener');return}
  if(e.target.id==='pmore'){st.n+=24;drawShop()}
});
document.addEventListener('input',function(e){if(e.target.id==='pq'){st.q=e.target.value;st.n=24;drawShop()}});
document.addEventListener('change',function(e){if(e.target.id==='pskill'){st.skill=e.target.value;drawShop()}if(e.target.id==='page'){st.age=e.target.value;drawShop()}});

/* language: keep the visitor's choice */
var _set=window.setLang;
window.setLang=function(l){if(_set)_set(l);store('tsk-lang',l);initShop();if(!$('#bo').hidden)drawBo()};

/* ---------- back office ---------- */
var bo={tab:'home',q:'',type:'all',todo:false};
var authed=function(){return SS.get('tsk-admin')==='1'};
function openBo(){$('#bo').hidden=false;document.body.style.overflow='hidden';drawBo()}
function closeBo(){$('#bo').hidden=true;document.body.style.overflow='';if(/admin/.test(location.hash))history.replaceState(null,'',location.pathname);initShop()}
function drawBo(){
  var el=$('#bo');
  if(!authed()){
    el.innerHTML='<form class="bo-login" id="bologin"><h2>'+T('Staff sign-in','เข้าสู่ระบบทีมงาน')+'</h2><input id="bou" placeholder="Username" autocomplete="username" value="Admin"><input id="bop" type="password" placeholder="'+(th()?'รหัสผ่าน':'Password')+'" autocomplete="current-password"><div class="bo-err" id="boerr"></div><button>'+T('Sign in','เข้าสู่ระบบ')+'</button><a href="#" id="boclose0" style="text-align:center;color:#888;font-weight:700;font-size:13px">'+T('Back to the website','กลับหน้าเว็บ')+'</a></form>';
    setTimeout(function(){var p=$('#bop');if(p)p.focus()},30);return}
  var tabs=[['home',T('Workspace','งานหลังบ้าน')],['products',T('Products','สินค้า')],['shop',T('Shop settings','ตั้งค่าร้าน')]];
  el.innerHTML='<div class="bo-top"><b>Tiny Steps Kids · '+T('Back office','หลังบ้าน')+'</b><span class="sp"></span><button id="boview">👀 '+T('View as customer','ดูหน้าเว็บแบบลูกค้า')+'</button><button id="boout">'+T('Sign out','ออกจากระบบ')+'</button></div>'+
    '<div class="bo-tabs" role="tablist">'+tabs.map(function(t){return '<button role="tab" data-bt="'+t[0]+'" aria-selected="'+(bo.tab===t[0])+'">'+t[1]+'</button>'}).join('')+'</div><div class="bo-body" id="bobody"></div>';
  ({home:drawHome,products:drawProducts,shop:drawShopCfg})[bo.tab]();
}
function tile(icon,en,th_,den,dth,href,attr){return '<a class="bo-tile" '+(href?'href="'+href+'"':'')+(attr||'')+'><i>'+icon+'</i><b>'+T(en,th_)+'</b><small>'+T(den,dth)+'</small></a>'}
function drawHome(){
  var ps=all(),todo=ps.filter(function(p){return !sorted(p)}).length,noprice=ps.filter(function(p){return !p.price}).length;
  $('#bobody').innerHTML='<h3 class="bo-h">'+T('Worksheets & games','ใบงานและเกม')+'</h3><div class="bo-tiles">'+
    tile('✨','Create worksheets','สร้างใบงาน','Make sets by hand or with AI, preview and print.','สร้างชุดใบงานเองหรือให้ AI ช่วย ดูตัวอย่างและพิมพ์',APP+'#adm=create')+
    tile('📚','Game & picture library','คลังเกมและรูปภาพ','Edit games, AI pictures and toy coverage.','แก้เกม รูป AI และดูว่าของเล่นครอบคลุมทักษะไหน',APP+'#adm=library')+
    tile('🧪','Coding & Thinking Lab','Coding & Thinking Lab','Check the lab activities.','ดูกิจกรรมใน Lab',APP+'#adm=lab')+
    tile('⚙️','Worksheet settings','ตั้งค่าใบงาน','Set prices, logo, Google Sheet link and AI keys.','ตั้งราคาชุด โลโก้ ลิงก์ Google Sheet และคีย์ AI',APP+'#adm=settings')+
    '</div><h3 class="bo-h">'+T('Customers & shop','ลูกค้าและร้านค้า')+'</h3><div class="bo-tiles">'+
    tile('🛍️','Products ('+ps.length+')','สินค้า ('+ps.length+')',todo+' not sorted yet, '+noprice+' without price.','ยังไม่ได้จัดหมวด '+todo+' ชิ้น ยังไม่มีราคา '+noprice+' ชิ้น','',' data-bt="products" role="button"')+
    tile('👨‍👩‍👧','Members','สมาชิก','See parents, children and their sets.','ดูรายชื่อผู้ปกครอง ลูก และชุดที่ซื้อ',APP+'#adm=members')+
    tile('📋','Development check','แบบประเมินพัฒนาการ','Open the free assessment.','เปิดแบบประเมินฟรี',TEST,' target="_blank" rel="noopener"')+
    tile('💖','INNR16','INNR16','Open the personality test.','เปิดแบบทดสอบบุคลิกภาพ',INNR,' target="_blank" rel="noopener"')+
    '</div>';
}
function skBtns(p){return '<span class="sk">'+SK.map(function(s){return '<button type="button" data-sk="'+s+'" data-sku="'+esc(p.sku)+'" aria-pressed="'+((p.skills||[]).indexOf(s)>=0)+'" title="'+SKN[s][1]+'">'+s+'</button>'}).join('')+'<button type="button" data-sk="allround" data-sku="'+esc(p.sku)+'" aria-pressed="'+((p.tags||[]).indexOf('allround')>=0)+'">All</button></span>'}
function drawProducts(){
  var ps=all(),todo=ps.filter(function(p){return !sorted(p)}).length,changed=Object.keys(edits.over).length+(edits.added||[]).length;
  var q=bo.q.toLowerCase();
  var f=ps.filter(function(p){return (bo.type==='all'||p.type===bo.type)&&(!bo.todo||!sorted(p))&&(!q||(p.name+' '+(p.name_th||'')+' '+p.sku).toLowerCase().indexOf(q)>=0)});
  $('#bobody').innerHTML=
   '<div class="bo-stat"><span>'+T(ps.length+' products','สินค้า '+ps.length+' ชิ้น')+'</span><span class="warn">'+T(todo+' not sorted','ยังไม่จัดหมวด '+todo)+'</span>'+(changed?'<span class="warn">'+T(changed+' edits not published','แก้แล้วยังไม่ขึ้นเว็บ '+changed+' ชิ้น')+'</span>':'')+'</div>'+
   '<div class="bo-note">'+T('Edits save on this device right away and show here. To show them to every customer, press "Publish file" and send the file to Claude (or upload it to the website repo).','แก้แล้วบันทึกในเครื่องนี้ทันที และเห็นผลในเครื่องนี้เลย ถ้าจะให้ลูกค้าทุกคนเห็น กด "ส่งขึ้นเว็บ" แล้วส่งไฟล์ที่ได้ให้ Claude หรืออัปโหลดขึ้น GitHub')+'</div>'+
   '<div class="bo-bar"><input id="boq" placeholder="'+(th()?'ค้นหาชื่อหรือรหัส':'Search name or SKU')+'" value="'+esc(bo.q)+'"><select id="botype"><option value="all">'+(th()?'ทุกประเภท':'All types')+'</option>'+Object.keys(TYPES).map(function(k){return '<option value="'+k+'"'+(bo.type===k?' selected':'')+'>'+(th()?TYPES[k][1]:TYPES[k][0])+'</option>'}).join('')+'</select>'+
   '<label style="font-weight:800;font-size:13px"><input type="checkbox" id="botodo"'+(bo.todo?' checked':'')+'> '+T('Not sorted only','เฉพาะที่ยังไม่จัดหมวด')+'</label><span style="flex:1"></span>'+
   '<button class="bo-btn" id="boadd">+ '+T('Add product','เพิ่มสินค้า')+'</button><label class="bo-btn">'+T('Import CSV','นำเข้า CSV')+'<input type="file" id="bocsv" accept=".csv,text/csv" hidden></label><button class="bo-btn pri" id="boexp">⬆ '+T('Publish file','ส่งขึ้นเว็บ')+'</button></div>'+
   '<p style="font-size:12.5px;color:#666;font-weight:700;margin:0 0 8px">'+SK.map(function(k){return '<b>'+k+'</b> '+(th()?SKN[k][1]:SKN[k][0])}).join(' · ')+' · <b>All</b> All-around</p>'+'<table class="bo-tbl"><thead><tr><th>SKU</th><th>'+T('Name','ชื่อสินค้า')+'</th><th>'+T('Thai name','ชื่อไทย')+'</th><th>'+T('Price ฿','ราคา ฿')+'</th><th>'+T('Age (yrs)','อายุ (ปี)')+'</th><th>'+T('Skills (category)','ด้านพัฒนาการ (หมวด)')+'</th><th>'+T('Show','แสดง')+'</th></tr></thead><tbody>'+
   f.map(function(p){var s=esc(p.sku);return '<tr class="'+(p.hide?'hid':'')+'"><td class="sku">'+(TYPES[p.type]||TYPES.worksheet)[2]+' '+s+'</td>'+
     '<td class="w"><input type="text" data-f="name" data-sku="'+s+'" value="'+esc(p.name)+'"></td>'+
     '<td class="w"><input type="text" data-f="name_th" data-sku="'+s+'" value="'+esc(p.name_th||'')+'" placeholder="—"></td>'+
     '<td><input class="num" type="number" min="0" data-f="price" data-sku="'+s+'" value="'+esc(p.price||'')+'"></td>'+
     '<td style="white-space:nowrap"><input class="num" style="width:46px" type="number" min="0" max="18" data-f="age_min" data-sku="'+s+'" value="'+esc(p.age_min==null?'':p.age_min)+'">–<input class="num" style="width:46px" type="number" min="0" max="18" data-f="age_max" data-sku="'+s+'" value="'+esc(p.age_max==null?'':p.age_max)+'"></td>'+
     '<td class="w">'+skBtns(p)+'</td><td><input type="checkbox" data-f="show" data-sku="'+s+'"'+(p.hide?'':' checked')+'></td></tr>'}).join('')+
   '</tbody></table>'+(changed?'<p style="margin-top:14px"><button class="bo-btn" boreset>'+T('Undo all edits on this device','ล้างการแก้ไขทั้งหมดในเครื่องนี้')+'</button></p>':'');
}
function drawShopCfg(){
  $('#bobody').innerHTML='<h3 class="bo-h">'+T('Where the Order button goes','ปุ่ม "สั่งซื้อ" พาลูกค้าไปที่ไหน')+'</h3>'+
   '<div class="bo-bar"><input id="boorder" style="flex:1;min-width:240px" value="'+esc(SHOP.order)+'"><button class="bo-btn pri" id="bosaveorder">'+T('Save','บันทึก')+'</button></div>'+
   '<p style="color:#888;font-weight:700;font-size:13px">'+T('Use a Messenger link (m.me/...) or a LINE link (line.me/R/ti/p/@...). It goes into the published file too.','ใส่ลิงก์ Messenger (m.me/...) หรือ LINE (line.me/R/ti/p/@...) ค่านี้จะติดไปกับไฟล์ที่ส่งขึ้นเว็บด้วย')+'</p>';
}
function csvRows(text){var rows=[],row=[],cell='',q=false;for(var i=0;i<text.length;i++){var c=text[i];if(q){if(c==='"'&&text[i+1]==='"'){cell+='"';i++}else if(c==='"')q=false;else cell+=c}else if(c==='"')q=true;else if(c===','){row.push(cell);cell=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell=''}else cell+=c}if(cell||row.length){row.push(cell);rows.push(row)}return rows.filter(function(r){return r.some(function(x){return x.trim()})})}
function importCsv(text){
  var r=csvRows(text);if(r.length<2)return 0;var h=r[0].map(function(x){return x.trim().toLowerCase()}),ix=function(n){return h.indexOf(n)};
  var known={};all().forEach(function(p){known[p.sku]=1});var n=0;
  r.slice(1).forEach(function(c){var g=function(n){var i=ix(n);return i>=0?(c[i]||'').trim():''};var sku=g('sku');if(!sku)return;
    if(!known[sku]){edits.added.push({sku:sku,name:g('name_en')||g('name')||sku,type:g('type')||'worksheet'});known[sku]=1}
    var o={};if(g('name_th'))o.name_th=g('name_th');if(g('price_thb')||g('price'))o.price=+(g('price_thb')||g('price'));
    if(g('age_min_months'))o.age_min=Math.round(+g('age_min_months')/12);if(g('age_max_months'))o.age_max=Math.round(+g('age_max_months')/12);
    if(g('age_min'))o.age_min=+g('age_min');if(g('age_max'))o.age_max=+g('age_max');
    var sk=g('category_skill')||g('skills');if(sk)o.skills=sk.split(/[|\s,;]+/).map(function(s){return s.toUpperCase()}).filter(function(s){return SK.indexOf(s)>=0});
    if(/true|1|yes/i.test(g('all_around')))o.tags=['allround'];if(g('image_url'))o.img=g('image_url');
    edits.over[sku]=Object.assign(edits.over[sku]||{},o);n++});
  saveEdits();return n}
function exportFile(){
  var keep=['sku','name','type','name_th','price','age_min','age_max','skills','tags','img','hide'];
  var lines=all().map(function(p){var o={};keep.forEach(function(k){var v=p[k];if(v===''||v==null||(Array.isArray(v)&&!v.length)||v===false)return;o[k]=v});return '  '+JSON.stringify(o)});
  var txt='/* Tiny Steps Kids product catalog. Published from the back office '+new Date().toISOString().slice(0,10)+'. */\nwindow.TSK_SHOP='+JSON.stringify({order:SHOP.order})+';\nwindow.TSK_PRODUCTS=[\n'+lines.join(',\n')+'\n];\n';
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/javascript'}));a.download='products.js';document.body.appendChild(a);a.click();a.remove();
  toast(th()?'ดาวน์โหลด products.js แล้ว ส่งไฟล์นี้ให้ Claude เพื่อขึ้นเว็บได้เลย':'products.js downloaded. Send it to Claude to publish.')}

document.addEventListener('submit',function(e){if(e.target.id!=='bologin')return;e.preventDefault();
  var u=$('#bou').value.trim().toLowerCase(),p=$('#bop').value.trim();
  if(u==='admin'&&hash('admin:'+p)===ADMIN_H){SS.set('tsk-admin','1');drawBo()}else{$('#boerr').textContent=th()?'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง':'Wrong username or password';$('#bop').select()}});
document.addEventListener('click',function(e){
  if(!e.target.closest('#bo')){var a=e.target.closest('a[href="#admin"]');if(a){e.preventDefault();openBo()}return}
  var t=e.target.closest('[data-bt]');if(t){e.preventDefault();bo.tab=t.dataset.bt;drawBo();return}
  if(e.target.id==='boclose0'){e.preventDefault();closeBo();return}
  if(e.target.id==='boview'){closeBo();var s=$('#shop');if(s)s.scrollIntoView();return}
  if(e.target.id==='boout'){SS.del('tsk-admin');closeBo();return}
  var k=e.target.closest('[data-sk]');if(k){var p=all().filter(function(x){return x.sku===k.dataset.sku})[0];
    if(k.dataset.sk==='allround'){var tg=(p.tags||[]).slice(),i=tg.indexOf('allround');i>=0?tg.splice(i,1):tg.push('allround');setField(p.sku,'tags',tg)}
    else{var sk=(p.skills||[]).slice(),j=sk.indexOf(k.dataset.sk);j>=0?sk.splice(j,1):sk.push(k.dataset.sk);sk.sort(function(a,b){return SK.indexOf(a)-SK.indexOf(b)});setField(p.sku,'skills',sk)}
    k.setAttribute('aria-pressed',k.getAttribute('aria-pressed')!=='true');return}
  if(e.target.id==='boexp'){exportFile();return}
  if(e.target.id==='boadd'){var sku=prompt(th()?'รหัสสินค้า (SKU) ใหม่':'New SKU');if(!sku)return;sku=sku.trim();if(all().some(function(p){return p.sku===sku})){toast(th()?'มีรหัสนี้แล้ว':'SKU already exists');return}
    edits.added.push({sku:sku,name:sku,type:bo.type==='all'?'worksheet':bo.type});saveEdits();bo.q=sku;drawProducts();return}
  if(e.target.hasAttribute&&e.target.hasAttribute('boreset')){if(confirm(th()?'ล้างการแก้ไขสินค้าทั้งหมดในเครื่องนี้?':'Undo every product edit on this device?')){edits={over:{},added:[]};saveEdits();drawProducts()}return}
  if(e.target.id==='bosaveorder'){SHOP.order=$('#boorder').value.trim()||SHOP.order;store(CFGKEY,{order:SHOP.order});toast(th()?'บันทึกแล้ว':'Saved')}
});
document.addEventListener('change',function(e){var x=e.target;if(!x.closest||!x.closest('#bo'))return;
  if(x.dataset&&x.dataset.f){var v=x.value.trim();
    if(x.dataset.f==='show')setField(x.dataset.sku,'hide',!x.checked),x.closest('tr').classList.toggle('hid',!x.checked);
    else if(/price|age_/.test(x.dataset.f))setField(x.dataset.sku,x.dataset.f,v===''?null:+v);
    else setField(x.dataset.sku,x.dataset.f,v);return}
  if(x.id==='botype'){bo.type=x.value;drawProducts()}
  if(x.id==='botodo'){bo.todo=x.checked;drawProducts()}
  if(x.id==='bocsv'&&x.files[0]){var r=new FileReader();r.onload=function(){var n=importCsv(String(r.result));toast((th()?'นำเข้าแล้ว ':'Imported ')+n);drawProducts()};r.readAsText(x.files[0])}
});
document.addEventListener('input',function(e){if(e.target.id==='boq'){bo.q=e.target.value;var pos=e.target.selectionStart;drawProducts();var q=$('#boq');q.focus();q.setSelectionRange(pos,pos)}});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!$('#bo').hidden&&!authed())closeBo()});

/* ---------- start ---------- */
var lang=load('tsk-lang',null);if(lang&&lang!=='en'&&_set)_set(lang);
initShop();
function route(){if(/(^|#)admin\b/.test(location.hash))openBo()}
window.addEventListener('hashchange',route);route();
})();
