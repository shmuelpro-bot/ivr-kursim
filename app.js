{
const SB_URL='https://rbpxwimmlazfwipodnfp.supabase.co';
const SB_KEY='sb_publishable_i_qzEyF9QDWAmHXoJm0ewQ_Pz0TXjMY';
const PAY={promo:'https://app.upay.co.il/API6/s.php?m=eEI3RncvNk5DdmJQRG1BV2hyWXBzdz09',rent:'https://app.upay.co.il/API6/s.php?m=OVVHODBJamFheUJWOThzWXEzZ1d4QT09',sale:'https://app.upay.co.il/API6/s.php?m=bm5pTXFaMUtEdmhLM2pkRW9zL0VGQT09'};
const PROMO_PRICE=30;
const sb=supabase.createClient(SB_URL,SB_KEY);

const CITIES=['ירושלים','בני ברק','בית שמש','מודיעין עילית','ביתר עילית','אלעד','אשדוד','חריש','צפת','טבריה','קרית גת','רכסים'];
const FEAT={sukkah:['מרפסת סוכה','i-sukkah'],shabbat:['מעלית שבת','i-shabbat'],elev:['מעלית','i-elev'],park:['חניה','i-park'],store:['מחסן','i-store'],priv:['כניסה פרטית','i-door']};
const FEE={rent:500,sale:1000};
let L=[],user=null,profile=null,orders=new Set();
const st={deal:'all',kind:'all',city:'all',rooms:0,max:0,feat:[],sort:'new'};
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=n=>Number(n).toLocaleString('he-IL');
const priceTxt=a=>'₪ '+nf(a.price)+(a.deal==='rent'?' לחודש':'');
const ic=(id,c='')=>`<svg class="ic ${c}"><use href="#${id}"/></svg>`;
const promoted=a=>a.promoted_until&&new Date(a.promoted_until)>new Date();
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),3200)};
const heb=e=>{const m=(e&&e.message)||'';if(/already registered/i.test(m))return 'המייל הזה כבר רשום. נסו להתחבר.';if(/Invalid login/i.test(m))return 'מייל או סיסמה שגויים.';if(/not confirmed/i.test(m))return 'צריך לאשר את המייל קודם. בדקו את תיבת הדואר.';if(/Password/i.test(m))return 'הסיסמה צריכה להכיל לפחות 6 תווים.';return m||'אירעה שגיאה, נסו שוב.'};
const cityOpts='<option value="all">כל הערים</option>'+CITIES.map(c=>`<option>${c}</option>`).join('');
$('#fCity').innerHTML=cityOpts;
$('#fFeat').innerHTML=Object.entries(FEAT).map(([k,[n,i]])=>`<label class="chk"><input type="checkbox" value="${k}">${ic(i)}${n}</label>`).join('');

async function loadListings(){
 $('#grid').innerHTML='<div class="empty">טוען מודעות…</div>';
 const {data,error}=await sb.from('listings').select('*').eq('status','active').order('bumped_at',{ascending:false}).limit(1000);
 if(error){$('#grid').innerHTML='<div class="empty">לא הצלחנו לטעון את המודעות. נסו לרענן את הדף.</div>';return}
 L=data;render()}
async function loadUser(){
 const {data:{session}}=await sb.auth.getSession(),u=session?.user||null;let pr=null,or=new Set();
 if(u){const [p,o]=await Promise.all([sb.from('profiles').select('*').eq('id',u.id).maybeSingle(),sb.from('broker_orders').select('listing_id')]);pr=p.data;(o.data||[]).forEach(r=>or.add(r.listing_id))}
 user=u;profile=pr;orders=or;
 $('#loginLink').textContent=user?'האזור שלי':'כניסה / הרשמה'}

function photo(a){if(a.photos&&a.photos.length)return `<img class="ph" src="${esc(a.photos[0])}" alt="" loading="lazy" style="object-fit:cover;background:var(--stone)">`;return draw(a)}
function gallery(a){if(!a.photos||!a.photos.length)return draw(a);return `<div class="gal">${a.photos.map((u,i)=>`<img src="${esc(u)}" alt="תמונה ${i+1} של הנכס" loading="${i?'lazy':'eager'}">`).join('')}</div>${a.photos.length>1?`<div class="demo" style="text-align:center">${a.photos.length} תמונות · החליקו לצפייה</div>`:''}`}
function draw(a){const h=[205,25,215,35,195,45][a.id%6];const s=a.kind==='com';
return `<svg class="ph" viewBox="0 0 320 200" aria-hidden="true"><defs><linearGradient id="g${a.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h} 45% 70%)"/><stop offset="1" stop-color="hsl(${h} 40% 88%)"/></linearGradient></defs><rect width="320" height="200" fill="url(#g${a.id})"/><rect x="${s?40:70}" y="${s?80:50}" width="${s?240:180}" height="${s?120:150}" fill="#ecdcb8"/><rect x="${s?40:70}" y="${s?80:50}" width="${s?240:180}" height="8" fill="#c7aa70"/>${s?'<path d="M50 120h220v60H50Z" fill="#2a3560"/><path d="M40 88h240l-10 20H50Z" fill="#b8892f"/>':[0,1,2].map(r=>[0,1,2].map(c=>`<path d="M${92+c*50} ${105+r*42}v-14a9 9 0 0 1 18 0v14Z" fill="${(r+c+a.id)%3?'#2a3560':'#ffd27a'}"/>`).join('')).join('')}<rect y="196" width="320" height="4" fill="#3b3326"/></svg>`}

function render(){
 let r=L.filter(a=>(st.deal==='all'||a.deal===st.deal)&&(st.kind==='all'||a.kind===st.kind)&&(st.city==='all'||a.city===st.city)&&a.rooms>=st.rooms&&(!st.max||a.price<=st.max)&&st.feat.every(f=>a.features.includes(f)));
 const by=st.sort==='up'?(a,b)=>a.price-b.price:st.sort==='down'?(a,b)=>b.price-a.price:(a,b)=>new Date(b.bumped_at)-new Date(a.bumped_at);
 r.sort((a,b)=>(promoted(b)-promoted(a))||by(a,b));
 $('#count').textContent=r.length===1?'מודעה אחת':r.length+' מודעות';$('#fGo span').textContent=r.length===1?'הצגת מודעה אחת':r.length?'הצגת '+r.length+' מודעות':'אין מודעות מתאימות';
 $('#grid').innerHTML=r.length?r.map(a=>`<button class="card ${promoted(a)?'promo':''}" data-id="${a.id}">${promoted(a)?`<span class="pbadge">${ic('i-star')}מקודם</span>`:''}${photo(a)}<div class="cb"><div><span class="tag ${a.deal==='sale'?'s':''}">${a.deal==='rent'?'השכרה':'מכירה'}</span> ${a.kind==='com'?'<span class="tag">מסחרי</span>':''} ${a.is_demo?'<span class="tag">לדוגמה</span>':''}</div><div class="price">${priceTxt(a)}</div><b>${esc(a.title)}</b><div class="meta"><span>${esc(a.city)}, ${esc(a.hood)}</span></div><div class="meta">${a.kind==='apt'?`<span>${ic('i-rooms')}${+a.rooms} חד׳</span>`:''}<span>${ic('i-size')}${a.size} מ״ר</span><span>${ic('i-floor')}קומה ${a.floor||'קרקע'}</span></div></div></button>`).join(''):'<div class="empty">לא נמצאו מודעות שמתאימות לחיפוש. נסו להסיר כמה מסננים.</div>'}
function setSeg(el,v){el.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v||b.dataset.deal===v))}
function syncFilters(){setSeg($('#fDeal'),st.deal);$('#fKind').value=st.kind;$('#fCity').value=st.city;$('#fRooms').value=st.rooms;$('#fMax').value=st.max||'';document.querySelectorAll('#fFeat input').forEach(i=>i.checked=st.feat.includes(i.value));$('#sort').value=st.sort;render()}
$('#fDeal').onclick=e=>{const b=e.target.closest('button');if(b){st.deal=b.dataset.v;syncFilters()}};
$('#fKind').onchange=e=>{st.kind=e.target.value;render()};$('#fCity').onchange=e=>{st.city=e.target.value;render()};
$('#fRooms').onchange=e=>{st.rooms=+e.target.value;render()};$('#fMax').oninput=e=>{st.max=+e.target.value||0;render()};
$('#fFeat').onchange=()=>{st.feat=[...document.querySelectorAll('#fFeat input:checked')].map(i=>i.value);render()};
$('#sort').onchange=e=>{st.sort=e.target.value;render()};
$('#fReset').onclick=()=>{Object.assign(st,{deal:'all',kind:'all',city:'all',rooms:0,max:0,feat:[]});syncFilters()};
$('#heroSearch').onsubmit=e=>{e.preventDefault();$('#board').scrollIntoView({behavior:'smooth'})};
{const n=$('#nav'),m=$('#menuBtn'),set=o=>{n.classList.toggle('open',o);m.setAttribute('aria-expanded',o)};m.onclick=()=>set(!n.classList.contains('open'));n.addEventListener('click',e=>{if(e.target.closest('a'))set(false)})}
document.querySelectorAll('.cat[data-cat]').forEach(c=>c.onclick=()=>{const v=c.dataset.cat;Object.assign(st,v==='com'?{deal:'all',kind:'com'}:{deal:v,kind:'apt'});syncFilters();$('#board').scrollIntoView({behavior:'smooth'})});

const dlg=$('#dlg');
function open(title,html){$('#dlgT').textContent=title;$('#dlgB').innerHTML=html;if(!dlg.open)dlg.showModal();$('#dlgB').scrollTop=0}
dlg.addEventListener('click',e=>{if(e.target.closest('[data-close]')||e.target===dlg)dlg.close()});

function showAd(id){const a=L.find(x=>x.id===id);if(!a)return;
 open(a.title,`${gallery(a)}<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><div class="price" style="font-size:28px">${priceTxt(a)}</div><span class="tag ${a.deal==='sale'?'s':''}">${a.deal==='rent'?'השכרה':'מכירה'}${a.kind==='com'?' · מסחרי':''}</span></div>
 <div class="meta" style="font-size:16px">${esc(a.city)}, שכונת ${esc(a.hood)}. הכתובת המדויקת נמסרת עם פרטי הקשר.</div>
 <div class="feat">${a.kind==='apt'?`<div>${ic('i-rooms')}${+a.rooms} חדרים</div>`:''}<div>${ic('i-size')}${a.size} מ״ר</div><div>${ic('i-floor')}קומה ${a.floor||'קרקע'}</div>${a.features.filter(k=>FEAT[k]).map(k=>`<div>${ic(FEAT[k][1])}${FEAT[k][0]}</div>`).join('')}</div>
 <p style="margin:0;white-space:pre-line">${esc(a.description)}</p>
 ${a.owner&&user&&a.owner===user.id?'<div class="notice">זו המודעה שלך. אפשר לנהל אותה באזור האישי.</div>':`<div class="cta"><button class="btn" data-c="phone" data-id="${a.id}">${ic('i-phone')}הצג מספר</button><button class="btn gold" data-c="wa" data-id="${a.id}">${ic('i-wa')}וואטסאפ</button><button class="btn line" data-c="mail" data-id="${a.id}">${ic('i-mail')}שלח מייל</button></div>`}
 <div id="contactArea"></div>`)}

function regFields(){return `<div class="two"><label class="f">שם מלא<input id="rName" autocomplete="name"></label><label class="f">טלפון<input id="rPhone" type="tel" inputmode="tel" autocomplete="tel"></label></div><div class="two"><label class="f">מייל<input id="rMail" type="email" autocomplete="email"></label><label class="f">סיסמה<input id="rPass" type="password" autocomplete="new-password" minlength="6"></label></div><label class="chk"><input type="checkbox" id="rCons">אני מסכים/ה לקבל מבית נאמן עדכונים, מודעות חדשות ודיוור שיווקי במייל. אפשר להסיר את עצמך מהרשימה בכל עת.</label>`}
async function register(errSel){const n=$('#rName').value.trim(),p=$('#rPhone').value.trim(),m=$('#rMail').value.trim(),pw=$('#rPass').value,c=$('#rCons').checked,er=$(errSel);
 if(!n||!/^0\d{1,2}-?\d{7}$/.test(p.replace(/\s/g,''))||!/^\S+@\S+\.\S+$/.test(m)){er.textContent='נא למלא שם, טלפון ומייל תקינים.';return false}
 if(pw.length<6){er.textContent='הסיסמה צריכה להכיל לפחות 6 תווים.';return false}
 if(!c){er.textContent='כדי להירשם צריך לאשר קבלת עדכונים במייל. כך נשלח לך מודעות חדשות שמתאימות לך.';return false}
 er.textContent='נרשם…';
 const {error}=await sb.functions.invoke('signup',{body:{email:m,password:pw,full_name:n,phone:p,marketing_consent:true}});
 if(error){let msg='אירעה שגיאה בהרשמה, נסו שוב.';try{msg=(await error.context.json()).error||msg}catch(e){}er.textContent=msg;return false}
 const s=await sb.auth.signInWithPassword({email:m,password:pw});
 if(s.error){er.textContent=heb(s.error);return false}
 await loadUser();return true}
function loginFields(){return `<div class="two"><label class="f">מייל<input id="lMail" type="email" autocomplete="email"></label><label class="f">סיסמה<input id="lPass" type="password" autocomplete="current-password"></label></div>`}
async function login(errSel){const er=$(errSel);er.textContent='מתחבר…';const {error}=await sb.auth.signInWithPassword({email:$('#lMail').value.trim(),password:$('#lPass').value});if(error){er.textContent=heb(error);return false}await loadUser();return true}
const gBtn=()=>`<button type="button" class="btn line gbtn" data-google style="justify-content:center;width:100%"><svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.8 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.5 5.8c4.4-4 6.8-10 6.8-17.3z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6.1C1 16.5 0 20.1 0 24s1 7.5 2.7 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z"/></svg>המשך עם Google</button>`;
let pending=null; // לאן לחזור אחרי הכניסה עם גוגל
async function googleLogin(){try{sessionStorage.setItem('bn_after',JSON.stringify({...pending,at:Date.now()}))}catch(e){}const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/'}});if(error)toast(heb(error))}
function takePending(){let v=null;try{v=JSON.parse(sessionStorage.getItem('bn_after')||'null');sessionStorage.removeItem('bn_after')}catch(e){}return v&&Date.now()-v.at<36e5?v:null}
document.addEventListener('click',e=>{if(e.target.closest('[data-google]')){e.preventDefault();googleLogin()}});
function authBlock(note,extra){return gBtn()+`<div class="demo" style="text-align:center">${note}</div><details class="mailreg"><summary>הרשמה או כניסה עם מייל</summary><div class="mailbody"><div class="seg" id="authTabs"><button type="button" data-v="reg" aria-pressed="true">הרשמה</button><button type="button" data-v="log" aria-pressed="false">יש לי חשבון</button></div><div id="authBody">${regFields()}</div>${extra}</div></details>`}
function bindAuth(){const t=$('#authTabs');if(!t)return;t.onclick=e=>{const b=e.target.closest('button');if(!b)return;setSeg(t,b.dataset.v);$('#authBody').innerHTML=b.dataset.v==='reg'?regFields():loginFields();$('#authBody').dataset.mode=b.dataset.v;t.dispatchEvent(new Event('change',{bubbles:true}))}}
const authMode=()=>($('#authBody')&&$('#authBody').dataset.mode)||'reg';
const doAuth=sel=>authMode()==='log'?login(sel):register(sel);
function profileDlg(after){const m=user.user_metadata||{};
 open('השלמת פרטים',`<p style="margin:0">עוד רגע מסיימים. כדי לקבל פרטי קשר ולפרסם מודעות צריך להשלים טלפון.</p><label class="f">שם מלא<input id="qName" value="${esc(m.full_name||m.name||'')}"></label><label class="f">טלפון<input id="qPhone" type="tel" inputmode="tel" autocomplete="tel"></label><label class="chk"><input type="checkbox" id="qCons">אני מסכים/ה לקבל מבית נאמן עדכונים, מודעות חדשות ודיוור שיווקי במייל. אפשר להסיר את עצמך מהרשימה בכל עת.</label><div class="err" id="qErr"></div><button class="btn" id="qGo" style="justify-content:center">שמירה והמשך</button>`);
 $('#qGo').onclick=async()=>{const n=$('#qName').value.trim(),p=$('#qPhone').value.replace(/\s/g,''),er=$('#qErr');
  if(n.length<2||!/^0\d{1,2}-?\d{7}$/.test(p)){er.textContent='נא למלא שם וטלפון תקינים.';return}
  if(!$('#qCons').checked){er.textContent='כדי להמשיך צריך לאשר קבלת עדכונים במייל.';return}
  $('#qGo').disabled=true;const {error}=await sb.from('profiles').insert({id:user.id,full_name:n,phone:p,email:user.email,marketing_consent:true});
  if(error&&!/duplicate/i.test(error.message)){er.textContent=heb(error);$('#qGo').disabled=false;return}
  await loadUser();toast('הפרטים נשמרו');after?after():dlg.close()}}
const needProfile=after=>{if(user&&!profile){profileDlg(after);return true}return false};

function contact(id,kind){const a=L.find(x=>x.id===id);if(!a)return;pending={id,kind};
 if(needProfile(()=>{showAd(id);contact(id,kind)}))return;
 if(orders.has(id)){reveal(a,kind);return}
 const fee=FEE[a.deal];
 const confirm=`<label class="chk"><input type="checkbox" id="okFee">אני מתחייב/ת לשלם את דמי התיווך באם סגרתי עסקה</label>
  <div class="err" id="cErr"></div>
  <div class="row"><button class="btn" id="okBtn" disabled>אישור והצגת פרטים</button><button class="btn line" id="noBtn">ביטול</button></div>`;
 $('#contactArea').innerHTML=`<div class="notice" role="region" aria-label="הודעת תיווך">
  <div style="display:flex;gap:10px;align-items:center">${ic('i-fee')}<b style="font-size:19px">דמי תיווך: ${nf(fee)} ₪</b></div>
  <div>רק אם נסגרה עסקה. השכרה – 500 ₪, מכירה – 1,000 ₪.</div>
  ${user?confirm:authBlock('נבקש רק טלפון, ותחזרו ישר לדירה הזו.',confirm)}</div>`;
 bindAuth();
 const okB=$('#okBtn'),upd=()=>{const c=$('#rCons');okB.disabled=!$('#okFee').checked||(!user&&authMode()==='reg'&&c&&!c.checked)};
 $('#contactArea').onchange=upd;
 $('#noBtn').onclick=()=>$('#contactArea').innerHTML='';
 okB.onclick=async()=>{okB.disabled=true;if(!user&&!(await doAuth('#cErr'))){upd();return}
  if(needProfile(()=>{showAd(id);contact(id,kind)}))return;
  if(!orders.has(id)){const {error}=await sb.from('broker_orders').insert({listing_id:id,order_text:'אני מתחייב/ת לשלם את דמי התיווך ('+FEE[a.deal]+' ₪) באם סגרתי עסקה. נכס: '+a.title+', '+a.city});if(error&&!/duplicate/i.test(error.message)){$('#cErr').textContent=heb(error);upd();return}orders.add(id)}
  reveal(a,kind);toast('הזמנת התיווך נשמרה באזור האישי שלך.')};
 $('#contactArea').scrollIntoView({behavior:'smooth',block:'nearest'})}

async function reveal(a,kind){const area=$('#contactArea');area.innerHTML='<div class="reveal">טוען פרטים…</div>';
 const {data,error}=await sb.from('listing_contacts').select('phone,email').eq('listing_id',a.id).maybeSingle();
 if(error||!data){area.innerHTML='<div class="err">לא הצלחנו לטעון את פרטי הקשר. נסו שוב.</div>';return}
 const ph=data.phone,wa='972'+ph.replace(/\D/g,'').replace(/^0/,''),txt=encodeURIComponent('שלום, ראיתי את המודעה שלך בבית נאמן: '+a.title);
 if(kind==='mail'){area.innerHTML=`<div class="reveal"><b>פנייה לבעל הנכס</b><label class="f">ההודעה שלך<textarea id="mMsg">שלום, אני מעוניין/ת בנכס "${esc(a.title)}". אשמח לפרטים נוספים.</textarea></label><button class="btn" id="mSend">${ic('i-mail')}שליחת הפנייה</button><div id="mOk"></div></div>`;
  $('#mSend').onclick=async()=>{$('#mSend').disabled=true;const {error}=await sb.from('inquiries').insert({listing_id:a.id,message:$('#mMsg').value.trim()});$('#mOk').textContent=error?heb(error):'הפנייה נשלחה לבעל הנכס, יחד עם פרטי הקשר שלך.';if(error)$('#mSend').disabled=false}}
 else area.innerHTML=`<div class="reveal"><b>פרטי בעל הנכס</b><div class="big">${esc(ph)}</div><div class="row" style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn" href="tel:${esc(ph)}">${ic('i-phone')}חיוג</a><a class="btn gold" href="https://wa.me/${wa}?text=${txt}" target="_blank" rel="noopener">${ic('i-wa')}פתיחת וואטסאפ</a></div>${data.email?`<div>מייל: ${esc(data.email)}</div>`:''}</div>`;
  area.scrollIntoView({behavior:'smooth',block:'nearest'})}

$('#grid').onclick=e=>{const c=e.target.closest('.card');if(c)showAd(+c.dataset.id)};
$('#dlgB').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b)contact(+b.dataset.id,b.dataset.c)});

function authDlg(after){pending=after===postDlg?{post:1}:null;open('כניסה והרשמה',`<p style="margin:0">ההרשמה חינם, ונדרשת לפרסום מודעה ולקבלת פרטי קשר.</p>${authBlock('נבקש רק טלפון, בלי סיסמה.','<div class="err" id="lErr"></div><button class="btn" id="lGo" style="justify-content:center">המשך</button>')}`);bindAuth();
 $('#lGo').onclick=async()=>{if(await doAuth('#lErr')){toast('התחברת בהצלחה');after?after():myArea()}}}

async function myArea(){if(!user){authDlg();return}
 open('האזור שלי','<div class="demo">טוען…</div>');
 const [mine,ord,pro]=await Promise.all([sb.from('listings').select('*').eq('owner',user.id).order('created_at',{ascending:false}),sb.from('broker_orders').select('*,listings(title,city)').order('accepted_at',{ascending:false}),sb.from('promotions').select('*').eq('status','pending')]);
 const pend=new Set((pro.data||[]).map(p=>p.listing_id));
 const ST={active:'פעילה',rented:'הושכרה',sold:'נמכרה',removed:'הוסרה'};
 $('#dlgB').innerHTML=`<div class="feat" style="grid-template-columns:1fr"><div>${ic('i-user')}${esc(profile?.full_name||user.email)} · ${esc(user.email)}</div></div>
 <b>המודעות שלי</b>${(mine.data||[]).map(a=>`<div class="mine ${promoted(a)?'promo':''}"><div><b>${esc(a.title)}</b><div class="demo">${esc(a.city)} · ${ST[a.status]} ${promoted(a)?'· מקודמת עד '+new Date(a.promoted_until).toLocaleDateString('he-IL'):''}</div></div>
  ${a.status==='active'?`<div class="row" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn line" data-photos="${a.id}">${ic('i-size')}תמונות (${(a.photos||[]).length})</button><button class="btn line" data-bump="${a.id}">הקפצה חינם</button>${pend.has(a.id)?'<span class="tag">קידום ממתין לתשלום</span>':`<button class="btn gold" data-promo="${a.id}">${ic('i-star')}קידום – ${PROMO_PRICE} ₪ לחודש</button>`}<button class="btn line" data-done="${a.id}" data-deal="${a.deal}">${a.deal==='rent'?'הושכרה':'נמכרה'}</button></div>`:''}</div>`).join('')||'<div class="demo">עדיין לא פרסמת מודעות.</div>'}
 <b>הזמנות תיווך שאישרתי</b>${(ord.data||[]).map(o=>`<div class="mine"><div>${ic('i-fee')} <b>${esc(o.listings?.title||'')}</b><div class="demo">${nf(o.fee)} ₪ רק אם נסגרה עסקה · ${({open:'פתוחה',closed_deal:'נסגרה עסקה',no_deal:'לא נסגרה עסקה',paid:'שולם, תודה!'})[o.status]}</div></div>${o.status==='open'?`<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn gold" data-closed="${o.id}" data-deal="${o.deal}">נסגרה עסקה – לתשלום ${nf(o.fee)} ₪</button><button class="btn line" data-nodeal="${o.id}">לא נסגרה עסקה</button></div>`:o.status==='closed_deal'?`<a class="btn gold" href="${PAY[o.deal]}" target="_blank" rel="noopener">לתשלום ${nf(o.fee)} ₪</a>`:''}</div>`).join('')||'<div class="demo">עדיין לא אישרת הזמנות.</div>'}
 <button class="btn line" id="logout">יציאה</button>`;
 $('#logout').onclick=async()=>{await sb.auth.signOut();await loadUser();dlg.close();toast('יצאת מהחשבון')}}
$('#dlgB').addEventListener('click',async e=>{
 const ph=e.target.closest('[data-photos]');if(ph){photosDlg(+ph.dataset.photos);return}
 const b=e.target.closest('[data-bump]'),p=e.target.closest('[data-promo]'),d=e.target.closest('[data-done]'),cl=e.target.closest('[data-closed]'),nd=e.target.closest('[data-nodeal]');
 if(cl){const w=window.open(PAY[cl.dataset.deal],'_blank');const {error}=await sb.from('broker_orders').update({status:'closed_deal'}).eq('id',+cl.dataset.closed);if(error)toast(heb(error));else{if(!w)location.href=PAY[cl.dataset.deal];myArea()}}
 if(nd){await sb.from('broker_orders').update({status:'no_deal'}).eq('id',+nd.dataset.nodeal);toast('עודכן. לא תחויב/י.');myArea()}
 if(b){const {error}=await sb.rpc('bump_listing',{p_id:+b.dataset.bump});toast(error?(error.message.includes('24')?'אפשר להקפיץ פעם ב-24 שעות':heb(error)):'המודעה הוקפצה לראש הרשימה');if(!error)loadListings()}
 if(p)promoDlg(+p.dataset.promo);
 if(d){await sb.from('listings').update({status:d.dataset.deal==='rent'?'rented':'sold'}).eq('id',+d.dataset.done);toast('עודכן. בהצלחה!');loadListings();myArea()}});

function promoDlg(id,fresh){const a=L.find(x=>x.id===id)||{title:''};
 open('קידום מודעה לראש התוצאות',`${fresh?'<div class="reveal"><b>המודעה פורסמה בהצלחה!</b></div>':''}<div class="notice"><div style="display:flex;gap:10px;align-items:center">${ic('i-star')}<b style="font-size:19px">${esc(a.title)}</b></div>
 <div>מודעה מקודמת מופיעה בראש תוצאות החיפוש, עם מסגרת זהב ותג "מקודם".</div>
 <div class="row" style="display:flex"><span class="amt on">חודש קידום – 30 ₪</span></div>
 <div class="demo">הקידום מתחיל מיד אחרי שהתשלום מאושר. הפרסום עצמו נשאר חינם.</div></div>
 <div class="err" id="prErr"></div><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn gold" id="prGo">${ic('i-star')}לתשלום</button><button class="btn line" data-close>לא עכשיו</button></div>`);
 $('#prGo').onclick=async()=>{const months=1;$('#prGo').disabled=true;
  const {data,error}=await sb.from('promotions').insert({listing_id:id,months}).select().single();
  if(error){$('#prErr').textContent=heb(error);$('#prGo').disabled=false;return}
  const amount=PROMO_PRICE*months;
  $('#dlgB').innerHTML=`<div class="reveal"><b>בקשת הקידום נשמרה (מס׳ ${data.id})</b><div>סכום לתשלום: ${amount} ₪</div><a class="btn gold" href="${PAY.promo}" target="_blank" rel="noopener">${ic('i-star')}מעבר לתשלום מאובטח ב-Upay</a><div class="demo">אחרי שהתשלום יאושר, המודעה תעלה לראש התוצאות.</div></div>`}}

const MAXP=10;
async function shrink(f){if(!/^image\//.test(f.type))throw new Error('type');
 const bmp=await createImageBitmap(f).catch(()=>null);if(!bmp)return f;
 const m=1600,k=Math.min(1,m/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);
 c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(b=>r(b||f),'image/jpeg',.82))}
async function uploadPhotos(files,onp){const out=[];let i=0;
 for(const f of files){i++;onp&&onp(i,files.length);const b=await shrink(f);const path=`${user.id}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}.jpg`;
  const {error}=await sb.storage.from('listing-photos').upload(path,b,{contentType:'image/jpeg',cacheControl:'31536000'});if(error)throw error;
  out.push(sb.storage.from('listing-photos').getPublicUrl(path).data.publicUrl)}return out}
function photoPicker(id,cur){return `<div class="f">תמונות (עד ${MAXP})<div class="thumbs" id="${id}T">${cur.map((u,i)=>`<span class="th"><img src="${esc(u)}" alt=""><button type="button" data-rmold="${i}" aria-label="הסרת תמונה">×</button></span>`).join('')}</div><label class="btn line" style="justify-content:center;width:100%">${ic('i-size')}הוספת תמונות<input type="file" id="${id}" accept="image/*" multiple hidden></label><div class="demo">אפשר לבחור כמה תמונות יחד. התמונות מוקטנות אוטומטית.</div></div>`}
function bindPicker(id,state){const inp=$('#'+id),T=$('#'+id+'T');
 const draw=()=>{T.innerHTML=state.old.map((u,i)=>`<span class="th"><img src="${esc(u)}" alt=""><button type="button" data-rmold="${i}" aria-label="הסרת תמונה">×</button></span>`).join('')+state.add.map((f,i)=>`<span class="th"><img src="${URL.createObjectURL(f)}" alt=""><button type="button" data-rmnew="${i}" aria-label="הסרת תמונה">×</button></span>`).join('')};
 inp.onchange=()=>{const room=MAXP-state.old.length-state.add.length;const fs=[...inp.files].filter(f=>/^image\//.test(f.type));if(fs.length>room)toast('אפשר עד '+MAXP+' תמונות');state.add.push(...fs.slice(0,Math.max(0,room)));inp.value='';draw()};
 T.onclick=e=>{const o=e.target.closest('[data-rmold]'),n=e.target.closest('[data-rmnew]');if(o)state.old.splice(+o.dataset.rmold,1);if(n)state.add.splice(+n.dataset.rmnew,1);if(o||n)draw()};draw()}
async function photosDlg(id){const {data:a}=await sb.from('listings').select('id,title,photos').eq('id',id).single();if(!a)return;
 const state={old:[...(a.photos||[])],add:[]};
 open('תמונות המודעה',`<b>${esc(a.title)}</b>${photoPicker('mpF',[])}<div class="err" id="mpErr"></div><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn gold" id="mpGo">שמירה</button><button class="btn line" id="mpBack">חזרה</button></div>`);
 bindPicker('mpF',state);$('#mpBack').onclick=()=>myArea();
 $('#mpGo').onclick=async()=>{const er=$('#mpErr');$('#mpGo').disabled=true;
  try{const up=await uploadPhotos(state.add,(i,n)=>er.textContent=`מעלה תמונה ${i} מתוך ${n}…`);
   const {error}=await sb.from('listings').update({photos:[...state.old,...up]}).eq('id',id);if(error)throw error;
   toast('התמונות נשמרו');await loadListings();myArea()}catch(e){er.textContent='העלאת התמונות נכשלה. נסו שוב.';$('#mpGo').disabled=false}}}
const P={};let step=0;
const STEPS=['סוג הנכס','מיקום','פרטים','תיאור ויצירת קשר','אישור'];
function postDlg(){if(!user){authDlg(postDlg);return}if(needProfile(postDlg))return;step=0;Object.assign(P,{files:[],deal:'rent',kind:'apt',city:CITIES[0],hood:'',rooms:3,size:'',floor:'',price:'',f:[],title:'',desc:'',phone:profile?.phone||'',email:user.email});postStep()}
function postStep(){const s=step;let h=`<div class="prog">${STEPS.map((_,i)=>`<i class="${i<=s?'on':''}"></i>`).join('')}</div><b>שלב ${s+1} מתוך 5: ${STEPS[s]}</b>`;
 if(s===0)h+=`<div class="seg" id="pDeal"><button type="button" data-v="rent" aria-pressed="${P.deal==='rent'}">${ic('i-rent')}השכרה</button><button type="button" data-v="sale" aria-pressed="${P.deal==='sale'}">${ic('i-sale')}מכירה</button></div><div class="seg" id="pKind"><button type="button" data-v="apt" aria-pressed="${P.kind==='apt'}">${ic('i-rooms')}דירה</button><button type="button" data-v="com" aria-pressed="${P.kind==='com'}">${ic('i-com')}מסחרי</button></div>`;
 if(s===1)h+=`<label class="f">עיר<select id="pCity">${CITIES.map(c=>`<option ${c===P.city?'selected':''}>${c}</option>`).join('')}</select></label><label class="f">שכונה<input id="pHood" value="${esc(P.hood)}"></label>`;
 if(s===2)h+=`<div class="two"><label class="f">חדרים<input id="pRooms" type="number" step="0.5" inputmode="decimal" value="${esc(P.rooms)}"></label><label class="f">מ״ר<input id="pSize" type="number" inputmode="numeric" value="${esc(P.size)}"></label><label class="f">קומה<input id="pFloor" type="number" inputmode="numeric" value="${esc(P.floor)}"></label><label class="f">מחיר (₪)${P.deal==='rent'?' לחודש':''}<input id="pPrice" type="number" inputmode="numeric" value="${esc(P.price)}"></label></div><div class="two">${Object.entries(FEAT).map(([k,[n,i]])=>`<label class="chk"><input type="checkbox" class="pF" value="${k}" ${P.f.includes(k)?'checked':''}>${ic(i)}${n}</label>`).join('')}</div>`;
 if(s===3)h+=`<label class="f">כותרת<input id="pTitle" maxlength="80" value="${esc(P.title)}" placeholder="למשל: 4 חדרים עם מרפסת סוכה"></label><label class="f">תיאור<textarea id="pDesc">${esc(P.desc)}</textarea></label>${photoPicker('pPh',[])}<div class="two"><label class="f">טלפון לפניות<input id="pPhone" type="tel" value="${esc(P.phone)}"></label><label class="f">מייל לפניות<input id="pMail" type="email" value="${esc(P.email)}"></label></div>`;
 if(s===4)h+=`<div class="notice"><b>${esc(P.title)}</b><div>${P.deal==='rent'?'השכרה':'מכירה'} · ${esc(P.city)}, ${esc(P.hood)} · ₪ ${nf(P.price)}</div>${P.files.length?`<div>${P.files.length} תמונות יועלו עם המודעה</div>`:'<div>בלי תמונות – אפשר להוסיף אחר כך באזור האישי</div>'}<div>${ic('i-lock')} הפרסום חינם, ולא תשלם שום עמלה. דמי התיווך חלים רק על המחפש.</div></div>`;
 h+=`<div class="err" id="pErr"></div><div style="display:flex;gap:10px;justify-content:space-between">${s?'<button class="btn line" id="pBack">הקודם</button>':'<span></span>'}<button class="btn ${s===4?'gold':''}" id="pNext">${s===4?'פרסום המודעה':'המשך'}</button></div>`;
 open('פרסום מודעה בחינם',h);
 if(s===3)bindPicker('pPh',P.pst||(P.pst={old:[],add:P.files}));
 document.querySelectorAll('#pDeal,#pKind').forEach(g=>g.onclick=e=>{const b=e.target.closest('button');if(!b)return;P[g.id==='pDeal'?'deal':'kind']=b.dataset.v;setSeg(g,b.dataset.v)});
 if($('#pBack'))$('#pBack').onclick=()=>{step--;postStep()};
 $('#pNext').onclick=async()=>{const er=$('#pErr');
  if(s===1){P.city=$('#pCity').value;P.hood=$('#pHood').value.trim();if(!P.hood){er.textContent='נא למלא שכונה.';return}}
  if(s===2){P.rooms=+$('#pRooms').value||1;P.size=+$('#pSize').value;P.floor=+$('#pFloor').value||0;P.price=+$('#pPrice').value;P.f=[...document.querySelectorAll('.pF:checked')].map(i=>i.value);if(!P.size||!P.price){er.textContent='נא למלא שטח ומחיר.';return}}
  if(s===3){P.title=$('#pTitle').value.trim();P.desc=$('#pDesc').value.trim();P.phone=$('#pPhone').value.trim();P.email=$('#pMail').value.trim();if(P.title.length<3||!P.phone){er.textContent='נא למלא כותרת וטלפון.';return}}
  if(s===4){$('#pNext').disabled=true;er.textContent='מפרסם…';
   let photos=[];if(P.files.length){try{photos=await uploadPhotos(P.files,(i,n)=>er.textContent=`מעלה תמונה ${i} מתוך ${n}…`)}catch(e){er.textContent='העלאת התמונות נכשלה. נסו שוב, או חזרו שלב אחד אחורה והסירו את התמונות.';$('#pNext').disabled=false;return}er.textContent='מפרסם…'}
   const {data,error}=await sb.from('listings').insert({photos,deal:P.deal,kind:P.kind,city:P.city,hood:P.hood,rooms:P.rooms,size:P.size,floor:P.floor,price:P.price,features:P.f,title:P.title,description:P.desc}).select().single();
   if(error){er.textContent=heb(error);$('#pNext').disabled=false;return}
   const c=await sb.from('listing_contacts').insert({listing_id:data.id,phone:P.phone,email:P.email||null});
   if(c.error){er.textContent=heb(c.error);return}
   await loadListings();promoDlg(data.id,true);return}
  step++;postStep()}}

const INFO={terms:['תקנון','הפרסום באתר חינם לבעלי נכסים. קידום מודעה לראש התוצאות הוא שירות אופציונלי בתשלום של 30 ₪ לחודש. דמי תיווך של 500 ₪ (השכרה) או 1,000 ₪ (מכירה), כולל מע״מ, חלים על המחפש בלבד, ורק אם נחתמה עסקה בנכס שפרטיו נמסרו לו דרך האתר.'],privacy:['מדיניות פרטיות','אנחנו שומרים את פרטי ההרשמה, את מועד ההסכמה לדיוור ואת הזמנות התיווך. אפשר להסיר את עצמך מרשימת הדיוור בכל עת דרך הקישור שבכל מייל.'],access:['הצהרת נגישות','האתר נבנה עם ניגודיות גבוהה, ניווט מלא במקלדת, טקסט גדול ותמיכה בקוראי מסך.'],contact:['צור קשר','לשאלות ולבירורים אפשר לפנות אלינו.']};
document.addEventListener('click',e=>{const a=e.target.closest('[data-act]');if(!a)return;e.preventDefault();const v=a.dataset.act;if(v==='post')postDlg();if(v==='login')myArea();if(v==='info'){const[t,b]=INFO[a.dataset.k];open(t,`<p style="margin:0">${b}</p>`)}});
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_IN'||ev==='SIGNED_OUT')setTimeout(loadUser,0)});
(async()=>{const back=takePending(),failed=/[?&#]error=/.test(location.search+location.hash);
 await loadUser();await loadListings();
 if(/[?&]paid=1/.test(location.search))toast('תודה! התשלום התקבל ויאושר בהקדם.');
 if(failed)toast('הכניסה עם Google לא הושלמה. אפשר לנסות שוב.');
 if(failed||/[?&]paid=1/.test(location.search))history.replaceState(null,'',location.pathname);
 if(back&&back.id&&L.some(a=>a.id===back.id)){showAd(back.id);contact(back.id,back.kind)}
 else if(back&&back.post&&user)postDlg();
 else if(user&&!profile)profileDlg()})();
}
