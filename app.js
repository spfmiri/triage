/* TRIAGE PWA — SPF Miri, CPF Sarawak */
{
const CFG=window.TRIAGE_CONFIG||{};
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=d=>d?d.toLocaleDateString('en-GB'):'—';
const D=s=>s?fmt(new Date(s+'T00:00:00')):'';
const iso=d=>d?d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'):'';
const toDate=v=>{if(v instanceof Date)return v;const m=String(v||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m)return new Date(+m[3],m[2]-1,+m[1]);const m2=String(v||'').match(/^(\d{4})-(\d{2})-(\d{2})/);if(m2)return new Date(+m2[1],m2[2]-1,+m2[3]);const d=new Date(v);return isNaN(d)?null:d};
const setSt=t=>{$('#st').textContent=t};

/* ---------- IndexedDB kecil ---------- */
const idb=(()=>{let p;const db=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('triage',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('queue',{keyPath:'id'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
 const tx=async(s,m,f)=>{const d=await db();return new Promise((res,rej)=>{const t=d.transaction(s,m);const o=f(t.objectStore(s));t.oncomplete=()=>res(o&&o.result);t.onerror=()=>rej(t.error)})};
 return{get:k=>tx('kv','readonly',s=>s.get(k)),set:(k,v)=>tx('kv','readwrite',s=>s.put(v,k)),qAll:()=>tx('queue','readonly',s=>s.getAll()),qPut:v=>tx('queue','readwrite',s=>s.put(v)),qDel:id=>tx('queue','readwrite',s=>s.delete(id))}})();

const IC={camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
package:'<path d="M3 7.5l9-4.5 9 4.5v9l-9 4.5-9-4.5z"/><path d="M3 7.5l9 4.5 9-4.5M12 12v9"/>',
box:'<path d="M3 7.5l9-4.5 9 4.5v9l-9 4.5-9-4.5z"/><path d="M3 7.5l9 4.5 9-4.5M12 12v9M7.5 5.2l9 4.6"/>',
mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
plane:'<path d="M21 15.5v-1.6l-8-5V4a1.5 1.5 0 00-3 0v4.9l-8 5v1.6l8-2.4V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-4.9z"/>',
cargo:'<rect x="3" y="7" width="18" height="11" rx="1"/><path d="M7.5 7v11M12 7v11M16.5 7v11M2 21h20"/>',
scan:'<path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M4 12h16"/>',
db:'<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
refresh:'<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
check:'<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6.5"/>',
stop:'<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M9 9l6 6M15 9l-6 6"/>',
help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 115 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01"/>',
send:'<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
alert:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
flask:'<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 001.3 2h12.4a1.5 1.5 0 001.3-2L14 9V3M7 15h10"/>',
doc:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 16H4a1 1 0 01-1-1V4a1 1 0 011-1h11a1 1 0 011 1v1"/>',
chev:'<path d="M6 9l6 6 6-6"/>',
pill:'<path d="M10.6 3.6a5 5 0 017.1 7.1l-7.1 7.1a5 5 0 01-7.1-7.1z"/><path d="M7 7l7 7"/>',
leaf:'<path d="M5 20c0-9 6-15 15-15 0 9-6 15-15 15z"/><path d="M5 20l9-9"/>',
sparkle:'<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M19 3v3M17.5 4.5h3"/>'};
const ic=(n,c)=>'<svg class="ic'+(c?' '+c:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+(IC[n]||IC.package)+'</svg>';
document.querySelectorAll('[data-ic]').forEach(e=>e.insertAdjacentHTML('afterbegin',ic(e.dataset.ic)));

/* ---------- Log masuk ---------- */
let TOKEN=null,TOKEN_EXP=0,USER=null,SESS=null,SESS_EXP=0;
const parseJwt=t=>{try{return JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))}catch{return{}}};
const parseSess=s=>{try{return JSON.parse(atob(s.split('.')[0].replace(/-/g,'+').replace(/_/g,'/')))}catch{return{}}};
const tokenOk=()=>(SESS&&Date.now()<SESS_EXP-60000)||(TOKEN&&Date.now()<TOKEN_EXP-60000);
const setSess=s=>{SESS=s;SESS_EXP=(parseSess(s).x)||0;try{localStorage.setItem('sess',s)}catch{}};
const clearSess=()=>{SESS=null;SESS_EXP=0;try{localStorage.removeItem('sess')}catch{}};
const api=async(action,body={})=>{if(!tokenOk())throw new Error('Sesi tamat. Sila log masuk semula.');
 const auth=SESS&&Date.now()<SESS_EXP-60000?{session:SESS}:{idToken:TOKEN};
 const r=await fetch(CFG.API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,...auth,...body})});
 const j=await r.json();if(!j.ok){if(/Sesi (tidak sah|tamat)|tidak lagi dibenarkan/.test(j.error||'')){clearSess();showLogin()}throw new Error(j.error||'Ralat pelayan')}return j};
const onCredential=async resp=>{TOKEN=resp.credential;const p=parseJwt(TOKEN);TOKEN_EXP=(p.exp||0)*1000;clearSess();
 try{USER=await api('whoami');if(USER.session)setSess(USER.session);await idb.set('user',{email:USER.email,admin:USER.admin});startApp(true)}
 catch(e){TOKEN=null;$('#login-msg').textContent=e.message;showLogin()}};
const showLogin=()=>{$('#login').classList.remove('hide');$('#app').classList.add('hide')};
const initGsi=()=>{if(!window.google||!google.accounts){setTimeout(initGsi,300);return}
 google.accounts.id.initialize({client_id:CFG.GOOGLE_CLIENT_ID,callback:onCredential,auto_select:true,cancel_on_tap_outside:false});
 google.accounts.id.renderButton($('#gsi2'),{theme:'filled_black',size:'large',text:'signin_with',shape:'pill'});
 if(!tokenOk()&&!$('#login').classList.contains('hide'))google.accounts.id.prompt()};
$('#signout').addEventListener('click',async()=>{TOKEN=null;clearSess();try{await idb.set('user',null)}catch{};if(window.google)google.accounts.id.disableAutoSelect();location.reload()});

/* ---------- Data ---------- */
let PR=[],SP=[],REF=null,DATAV='';
const UNITS='(KOTAK|BOTOL|BEKAS|PEKET|PAKET|TIUB|STRIP|KEPING|UNIT|BUAH|PCS|PIECES?|SACHETS?|PAPAN|BLISTER|VIAL|BOX|BOXES|BOTTLES?|TUBES?|PACKS?|PAKS?|BIJI|TIN|JAR|BALANG|KAPSUL|TABLET|SET)';
const unesc=s=>{const t=document.createElement('textarea');t.innerHTML=String(s);t.innerHTML=t.value;return t.value};
const pkey=s=>String(s).toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim();
const splitProd=txt=>{const out=[];for(let line of unesc(txt).split(/\n|;/)){let s=line.replace(/\t/g,' ').replace(/\s+/g,' ').replace(/^[\s,\-]+|[\s,\-]+$/g,'');if(s.length<3)continue;let q='';const m=s.match(new RegExp('(?:\\s[-x]\\s*|\\s)(\\d+)\\s*'+UNITS+'\\.?$','i'));if(m){q=m[1]+' '+m[2][0].toUpperCase()+m[2].slice(1).toLowerCase();s=s.slice(0,m.index).replace(/[\s,\-]+$/,'')}if(s.length>=3)out.push([s,q])}return out};
const STOP=new Set('THE AND FOR WITH CAPSULES CAPSULE CAPS TABLETS TABLET TABS SOFTGELS SOFTGEL CREAM SERUM GEL OIL POWDER DROPS LIQUID SPRAY MASK TONER LOTION KOTAK BOTOL BEKAS PEKET TIUB STRIP PLUS ADVANCED ADVANCE FORMULA NATURAL ORIGINAL NEW VITAMIN VITAMINS COLLAGEN COMPLEX EXTRACT PREMIUM MOISTURE BEAUTY HEALTH CARE WHITENING ESSENCE AQUA SKIN FACE EYE HAIR BODY CLEANSING FOAM SUPPLEMENT DIETARY TEA DRINK MULTI'.split(' '));
const toks=s=>pkey(s).split(' ').filter(w=>w.length>=3&&!/^\d+(MG|ML|G|S|MCG|IU)?$/.test(w)&&!STOP.has(w));
let PRI=[];const indexPR=()=>{PRI=PR.map(r=>({r,k:pkey(r[1]),t:new Set(toks(r[1]))}))};
const matchIn=(IDX,name)=>{const k=pkey(name),t=toks(name);if(!k)return[];const res=[];
 for(const x of IDX){let sc=0;if(x.k===k)sc=1;else if(t.length&&x.t.size){let n=0;for(const w of t)if(x.t.has(w))n++;const m=Math.min(t.length,x.t.size);if(n>=2||(n===1&&t.length===1&&x.t.size===1))sc=n/m*(n>=2?1:.8)}
  if(sc>=.6)res.push([sc,x.r])}
 return res.sort((a,b)=>b[0]-a[0]||(b[1][0]>a[1][0]?1:-1)).slice(0,5)};
const matchProd=n=>matchIn(PRI,n);
let SPI=[];const indexSP=()=>{SPI=SP.map(r=>({r,k:pkey(r[2]),t:new Set(toks(r[2]))}))};
const matchSamp=n=>matchIn(SPI,n);
const KT={};
const stats=()=>{const last=PR.reduce((m,r)=>r[0]>m?r[0]:m,'');$('#p-stat').textContent=PR.length.toLocaleString()+' produk · hingga '+(last?D(last):'—');$('#pill-p').classList.toggle('warn',!PR.length);
 $('#s-stat').textContent=SP.length.toLocaleString()+' sampel · '+SP.filter(r=>r[9]==='POSITIF').length+' positif';$('#pill-s').classList.toggle('warn',!SP.length)};
const applyData=d=>{PR=d.produk||[];SP=d.sampel||[];REF=d.ref||null;DATAV=d.version||'';indexPR();indexSP();
 if(REF){for(const k of REF.K)KT[k[0]]=k[2]+' → '+k[3]+' ('+k[4]+')';for(const p of REF.P)KT[p[0]]=p[1];for(const f of REF.FDI)KT[f[0]]=f[1]+' (Appendix 1 para '+f[2]+')';drawRef()}
 stats();ready()};
const loadData=async online=>{const c=await idb.get('data');if(c)applyData(c);
 if(online&&navigator.onLine){try{const j=await api('data',{version:c&&c.version});if(!j.unchanged){await idb.set('data',j);applyData(j)}}catch(e){setSt('Data tidak dapat dikemas kini: '+e.message)}}};

/* ---------- Mula ---------- */
const startApp=async online=>{$('#login').classList.add('hide');$('#app').classList.remove('hide');
 if(online&&tokenOk()&&!USER){try{USER=await api('whoami');await idb.set('user',{email:USER.email,admin:USER.admin})}catch(e){setSt(e.message)}}
 const u=USER||await idb.get('user');if(u){$('#who').textContent=u.email;$('#tab-admin').classList.toggle('hide',!u.admin)}
 $('#signout').classList.toggle('hide',!tokenOk());await loadData(online);runQueue()};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

/* ---------- Tab ---------- */
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(x=>{x.setAttribute('aria-selected',x===t);$('#'+x.dataset.v).classList.toggle('hide',x!==t)})}));
document.querySelectorAll('.seg button').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.seg button').forEach(x=>x.setAttribute('aria-checked',x===b));CH=b.dataset.ch}));
let CH='Pos / kurier';

/* ---------- Rujukan ---------- */
const tbl=(el,head,rows)=>{el.innerHTML='<thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody>'};
const drawRef=()=>{tbl($('#tb-k'),['Kod','Saluran','Situasi','Keputusan','Asas'],REF.K);tbl($('#tb-f'),['Kod','Kriteria','Para'],REF.FDI);tbl($('#tb-p'),['Kod','Prinsip','Kes'],REF.P);
 $('#nl').textContent=REF.NL.map((n,i)=>(i+1)+'. '+n).join(' · ');drawN()};
const drawN=()=>{if(!REF)return;const q=$('#q').value.toLowerCase();tbl($('#tb-n'),['ID','Tarikh','Produk','Keputusan','Ramuan / bentuk / dakwaan','Respon NPRA'],REF.N.filter(r=>!q||r.join(' ').toLowerCase().includes(q)))};
$('#q').addEventListener('input',drawN);

/* ---------- Semak produk (offline) ---------- */
$('#q1').addEventListener('input',()=>{const q=$('#q1').value.trim();const el=$('#semak-out');if(q.length<2){el.innerHTML='';return}
 const k=pkey(q);let pm=matchProd(q).map(x=>x[1]);for(const r of PR)if(pm.length<20&&pkey(r[1]).includes(k)&&!pm.includes(r))pm.push(r);
 let sm=matchSamp(q).map(x=>x[1]);for(const r of SP)if(sm.length<15&&(pkey(r[2]).includes(k)||pkey(r[8]).includes(k))&&!sm.includes(r))sm.push(r);
 el.innerHTML=(sm.length?'<h3 style="margin-top:14px">'+ic('flask')+' Disampel ('+sm.length+')</h3>'+sm.map(r=>'<div class="res" style="border-color:'+(r[9]==='POSITIF'?'var(--red)':'var(--line)')+'"><b>'+esc(r[2])+'</b><small>'+esc(r[0]+' · '+D(r[1])+' · '+r[4])+'</small><div>'+esc(r[12])+'</div></div>').join(''):'')+
  '<h3 style="margin-top:14px">'+ic('box')+' Pernah ditahan di Sarawak ('+pm.length+')</h3>'+(pm.length?pm.map(r=>'<div class="res"><b>'+esc(r[1])+'</b><small>'+esc([D(r[0]),r[2],r[6],(r[3]||'').replace('Pusat Mel/Pos Laju/Kurier ','Pos '),r[7]].filter(Boolean).join(' · '))+'</small>'+(r[8]?'<div class="hint">'+esc(r[8])+'</div>':'')+'</div>').join(''):'<p class="hint">Tiada padanan.</p>')});

/* ---------- Gambar ---------- */
const imgs={prod:[],parc:[]};
const shrink=f=>new Promise(res=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{const m=1600,s=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.85).split(',')[1])};im.onerror=()=>{URL.revokeObjectURL(u);res(null)};im.src=u});
const drawThumbs=k=>{const el=$('#th-'+k);el.innerHTML='';imgs[k].forEach((b,i)=>{const d=document.createElement('div'),im=document.createElement('img'),x=document.createElement('button');im.src='data:image/jpeg;base64,'+b;im.alt='Gambar '+(i+1);x.textContent='×';x.setAttribute('aria-label','Buang gambar '+(i+1));x.onclick=()=>{imgs[k].splice(i,1);drawThumbs(k);ready()};d.append(im,x);el.append(d)});$('#c-'+k).textContent=imgs[k].length||''};
const addFiles=async(k,files)=>{for(const f of files){if(!f.type.startsWith('image/'))continue;if(imgs.prod.length+imgs.parc.length>=10){setSt('Had 10 gambar setiap parcel.');break}const b=await shrink(f);if(b)imgs[k].push(b)}drawThumbs(k);ready()};
for(const k of['prod','parc']){const inp=$('#f-'+k),d=$('#d-'+k);inp.addEventListener('change',()=>{addFiles(k,inp.files);inp.value=''});
 d.addEventListener('dragover',e=>{e.preventDefault();d.classList.add('over')});d.addEventListener('dragleave',()=>d.classList.remove('over'));d.addEventListener('drop',e=>{e.preventDefault();d.classList.remove('over');addFiles(k,e.dataTransfer.files)})}
const ready=()=>{$('#go').disabled=!(imgs.prod.length||imgs.parc.length)};
const step=n=>{for(let i=1;i<=3;i++){$('#s'+i).className=i<n?'done':i===n?'on':''}};

/* ---------- Analisis ---------- */
const analyze=async job=>{const j=await api('analyze',{saluran:job.saluran,catatan:job.catatan,images:{prod:job.prod,parc:job.parc}});return j.result};
$('#go').addEventListener('click',async()=>{const job={id:Date.now(),created:Date.now(),saluran:CH,catatan:$('#nt').value.trim(),prod:[...imgs.prod],parc:[...imgs.parc]};
 if(!navigator.onLine||!tokenOk()){await idb.qPut(job);imgs.prod=[];imgs.parc=[];drawThumbs('prod');drawThumbs('parc');ready();setSt(navigator.onLine?'Disimpan dalam baris gilir. Log masuk untuk analisis.':'Luar talian: disimpan dalam baris gilir dan akan dianalisis bila kembali dalam talian.');drawQueue();if(navigator.onLine)showLogin();return}
 $('#go').disabled=true;$('#out').innerHTML='';setSt('');$('#load-img').src='data:image/jpeg;base64,'+(job.prod[0]||job.parc[0]);$('#load').classList.remove('hide');step(1);
 const t2=setTimeout(()=>step(2),1500);
 try{const R=await analyze(job);clearTimeout(t2);step(3);await new Promise(r=>setTimeout(r,300));$('#load').classList.add('hide');render(R,job);$('#out').scrollIntoView({behavior:'smooth',block:'start'})}
 catch(e){clearTimeout(t2);setSt('Ralat: '+e.message)}finally{$('#load').classList.add('hide');ready()}});

/* ---------- Baris gilir offline ---------- */
const drawQueue=async()=>{const q=await idb.qAll();$('#queue').innerHTML=q.map(j=>'<div class="qitem">'+ic(j.result?'check':'clock')+'<span>'+esc(new Date(j.created).toLocaleString('en-GB')+' · '+j.saluran+' · '+(j.prod.length+j.parc.length)+' gambar'+(j.result?' · siap':j.error?' · '+j.error:' · menunggu'))+'</span>'+(j.result?'<button class="btn sm" data-open="'+j.id+'">Lihat</button>':'')+'<button class="btn sm" data-del="'+j.id+'">Buang</button></div>').join('');
 document.querySelectorAll('[data-open]').forEach(b=>b.onclick=async()=>{const j=(await idb.qAll()).find(x=>x.id==b.dataset.open);if(j){render(j.result,j);await idb.qDel(j.id);drawQueue();$('#out').scrollIntoView({behavior:'smooth'})}});
 document.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{await idb.qDel(+b.dataset.del);drawQueue()})};
let qRunning=false;
const runQueue=async()=>{if(qRunning||!navigator.onLine||!tokenOk())return drawQueue();qRunning=true;
 try{for(const j of await idb.qAll()){if(j.result)continue;try{j.result=await analyze(j);j.prod=[];j.parc=[];j.error=''}catch(e){j.error=e.message}await idb.qPut(j)}}
 finally{qRunning=false;drawQueue()}};

/* ---------- Paparan hasil ---------- */
const rank={TAHAN:3,KUIRI:2,'RUJUK NPRA':2,LEPAS:0};
const cls=c=>'c-'+(c==='RUJUK NPRA'?'RUJUK':(c||'KUIRI'));
let decision='';
const render=(R,job)=>{R.produk=Array.isArray(R.produk)?R.produk:[];R.parcel=R.parcel||{};decision='';
 const pr=R.produk,pc=R.parcel;
 let v=pr.reduce((m,p)=>rank[p.cadangan]>rank[m]?p.cadangan:m,'LEPAS');if(!pr.length)v='KUIRI';
 const why=[],sig=[];pr.forEach(p=>{if(p.cadangan!=='LEPAS')why.push((p.nama||'Produk')+': '+(p.cadangan||'')+' — '+(p.alasan||''))});
 const poison=pr.some(p=>/Racun berjadual|psikotropik/i.test(p.kategori||''));
 const PM=pr.map(p=>matchProd(p.nama||''));let held=0;
 pr.forEach((p,i)=>{const m=PM[i];if(m.length&&m[0][0]>=.6){held++;why.push((p.nama||'Produk')+': pernah ditahan di Sarawak '+m.length+' kali (terkini '+D(m[0][1][0])+').');sig.push(['box','Pernah ditahan ×'+m.length,'r','p'+i]);
  if(p.cadangan==='LEPAS'&&m[0][0]>=.75){p.cadangan='KUIRI';p.alasan=(p.alasan||'')+' Ditukar kepada KUIRI: produk sama pernah ditahan di Sarawak; sahkan status.';if(rank.KUIRI>rank[v])v='KUIRI'}}});
 const SM=pr.map(p=>matchSamp(p.nama||''));
 pr.forEach((p,i)=>{const m=SM[i].filter(x=>x[0]>=.6);if(!m.length)return;const pos=m.find(x=>x[1][9]==='POSITIF');const best=m[0];
  if(pos){sig.push(['flask','Sampel positif: '+(pos[1][8]||'racun dikesan').split(/\n|,/)[0].slice(0,40),'r','p'+i]);why.push((p.nama||'Produk')+': sampel '+pos[1][0]+' ('+pos[1][2]+') POSITIF '+(pos[1][8]||'')+'.');
   if(pos[0]>=.75&&p.cadangan!=='TAHAN'){p.cadangan='TAHAN';p.alasan=(p.alasan||'')+' Ditukar kepada TAHAN: sampel produk sama ('+pos[1][0]+') positif '+(pos[1][8]||'racun')+'.';v='TAHAN'}}
  else{sig.push(['doc','Pernah disampel: '+best[1][12].slice(0,40),'n','p'+i]);
   if(best[0]>=.75&&p.cadangan==='LEPAS'&&/Tidak Berdaftar|Tidak Bernotifikasi/.test(best[1][12])){p.cadangan='KUIRI';p.alasan=(p.alasan||'')+' Ditukar kepada KUIRI: sampel '+best[1][0]+' — '+best[1][12]+'.';if(rank.KUIRI>rank[v])v='KUIRI'}}});
 if(poison&&/Pos/.test(job.saluran)){why.push('K2: racun melalui pos dibenarkan untuk kegunaan sendiri tidak lebih kerap sekali sebulan — semak sejarah penerima dalam eDPF secara manual.');sig.push(['clock','Semak eDPF: import racun ≤1 bulan','a','parc'])}
 const low=pr.some(p=>p.keyakinan==='rendah');if(low)why.push('Keyakinan rendah bagi sekurang-kurangnya satu produk: semak label secara manual.');
 const posAny=SM.some(m=>m.some(x=>x[0]>=.6&&x[1][9]==='POSITIF'));
 const sc=Math.min(100,({TAHAN:60,KUIRI:40,'RUJUK NPRA':35,LEPAS:5}[v]??40)+(low?10:0)+(held?15:0)+(posAny?15:0));
 if(!why.length)why.push('Tiada percanggahan dikesan dengan kriteria GP atau respon NPRA.');
 if(poison)sig.push(['flask','Racun berjadual','r','p'+pr.findIndex(p=>/Racun berjadual|psikotropik/i.test(p.kategori||''))]);
 pr.forEach((p,i)=>{if((p.ramuan_disyaki||[]).filter(Boolean).length)sig.push(['alert','Ramuan disyaki','a','p'+i])});
 pr.forEach((p,i)=>{if((p.padanan_npra||[]).length)sig.push(['doc','Respon NPRA serupa','n','p'+i])});
 if(low)sig.push(['eye','Keyakinan rendah','a','p'+pr.findIndex(p=>p.keyakinan==='rendah')]);
 const seenS=new Set(),S=sig.filter(s=>{if(seenS.has(s[1]))return false;seenS.add(s[1]);return true});
 const VI={TAHAN:'stop',KUIRI:'help','RUJUK NPRA':'send',LEPAS:'check'};
 const catIc=k=>/racun|ubat|dadah|prekursor|peranti|psikotropik/i.test(k||'')?'pill':/makanan|suplemen|tradisional/i.test(k||'')?'leaf':/kosmetik/i.test(k||'')?'sparkle':'package';
 const codes=a=>(a||[]).map(c=>'<span class="code" title="'+esc(KT[c]||'')+'">'+esc(c)+'</span>').join('');
 const list=a=>(a||[]).filter(Boolean).map(esc).join(', ');
 const F=(l,val,cl)=>val?'<div class="f'+(cl?' '+cl:'')+'"><small>'+l+'</small>'+val+'</div>':'';
 const NN=(REF&&REF.N)||[];
 let o='<div class="hero '+cls(v)+'"><div class="gauge"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="50"/><circle class="fg" id="g-fg" cx="60" cy="60" r="50"/></svg><span><b>'+sc+'</b><small>skor risiko</small></span></div>'+
  '<div class="vd"><small>Cadangan TRIAGE</small><div class="stamp">'+ic(VI[v]||'help')+esc(v)+'</div><p>'+esc(R.ringkasan||'')+'</p></div></div>'+
  '<div class="sig">'+S.map((s,i)=>'<button type="button" class="sg '+s[2]+'" data-t="'+s[3]+'" style="--i:'+i+'">'+ic(s[0])+esc(s[1])+'</button>').join('')+'</div>'+
  '<details class="why"><summary>Kenapa? ('+why.length+' sebab)</summary><ul class="why">'+why.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></details>';
 const openFirst=pr.findIndex(p=>p.cadangan!=='LEPAS');
 o+='<h2>Produk · '+pr.length+'</h2>'+pr.map((p,i)=>{const m=(p.padanan_npra||[]).map(id=>NN.find(n=>n[0]===id)).filter(Boolean),pm=PM[i],sm=SM[i].filter(x=>x[0]>=.6),sus=list(p.ramuan_disyaki);
  return '<details class="pc '+cls(p.cadangan)+'" id="p'+i+'" style="--i:'+i+'"'+(i===openFirst?' open':'')+'><summary><span class="pi">'+ic(catIc(p.kategori))+'</span><span class="pt"><b>'+esc(p.nama||'Produk')+'</b><small>'+esc([p.kategori,p.bentuk_dos].filter(Boolean).join(' · '))+'</small></span>'+
  (pm.length?'<span title="Pernah ditahan di Sarawak" style="color:var(--red)">'+ic('box')+'</span>':'')+'<span class="chip">'+esc(p.cadangan||'?')+'</span>'+ic('chev','chev')+'</summary><div class="pb">'+
  '<p class="al">'+esc(p.alasan||'')+'</p><div>'+codes(p.kod)+'</div><div class="facts">'+
  F('Ramuan',list(p.ramuan),'w')+(sus?F('Ramuan disyaki',sus,'w bad'):'')+F('Dakwaan',esc(p.dakwaan||''),'w')+
  F('MAL / notifikasi',p.no_mal_notifikasi?esc(p.no_mal_notifikasi)+' <small style="display:inline">(sahkan QUEST3+)</small>':'Tiada')+F('Pengeluar',esc(p.pengeluar_negara||''))+F('Bahasa label',esc(p.bahasa_label||''))+F('Keyakinan',esc(p.keyakinan||''))+
  ((p.maklumat_tiada||[]).filter(Boolean).length?F('Maklumat tiada',list(p.maklumat_tiada),'w'):'')+'</div>'+
  (sm.length?'<div class="mini"><h4 style="color:'+(sm.some(x=>x[1][9]==='POSITIF')?'var(--red)':'inherit')+'">'+ic('flask')+'Pernah disampel</h4><ul>'+sm.map(x=>'<li>'+esc(x[1][0]+' · '+D(x[1][1])+' · '+x[1][2]+' → '+x[1][12])+'</li>').join('')+'</ul></div>':'')+
  (pm.length?'<div class="mini"><h4 style="color:var(--red)">'+ic('box')+'Pernah ditahan di Sarawak</h4><ul>'+pm.map(x=>'<li>'+esc(D(x[1][0])+' · '+x[1][1]+(x[1][2]?' ('+x[1][2]+')':'')+(x[1][6]?' · '+x[1][6]:'')+(x[1][3]?' · '+x[1][3].replace('Pusat Mel/Pos Laju/Kurier ','Pos '):''))+(x[0]<1?' <small class="hint" style="display:inline">~'+Math.round(x[0]*100)+'%</small>':'')+'</li>').join('')+'</ul></div>':'')+
  (m.length?'<div class="mini"><h4>'+ic('doc')+'Respon NPRA serupa</h4><ul>'+m.map(n=>'<li>'+esc(n[0]+' · '+n[2]+' → '+n[3])+'</li>').join('')+'</ul></div>':'')+'</div></details>'}).join('');
 o+='<h2>Parcel</h2><details class="pc" id="parc"><summary><span class="pi">'+ic('package')+'</span><span class="pt"><b>'+esc(pc.penerima||'Penerima tidak dibaca')+'</b><small>'+esc([pc.negara_asal,pc.kurier,pc.no_tracking].filter(Boolean).join(' · '))+'</small></span>'+ic('chev','chev')+'</summary><div class="pb"><div class="facts">'+
  F('Alamat',esc(pc.alamat||''),'w')+F('Pengirim',esc(pc.pengirim||''))+F('Deklarasi',esc(pc.deklarasi||''))+F('Kuantiti',esc(pc.kuantiti||''))+'</div><p class="hint" style="margin-top:10px">Maklumat parcel dipaparkan sahaja dan tidak disimpan. Semakan pengimport berulang: gunakan eDPF atau TRIAGE versi claude.ai.</p></div></details>';
 o+='<h2>Keputusan pegawai</h2><div class="decide">'+[['TAHAN','stop'],['KUIRI','help'],['LEPAS','check']].map(([d,i])=>'<button data-d="'+d+'" aria-pressed="false">'+ic(i)+d+'</button>').join('')+'</div>'+
  '<textarea id="dn" placeholder="Alasan / catatan" style="margin-top:8px"></textarea><div class="acts"><button id="save">'+ic('check')+'Simpan keputusan</button><button id="cp1">'+ic('copy')+'Salin ringkasan</button>'+(pr.some(p=>p.cadangan==='RUJUK NPRA')?'<button id="cp2">'+ic('send')+'Draf pertanyaan NPRA</button>':'')+'<span id="cpst" class="hint"></span></div>'+
  '<details class="more"><summary>Lihat teks</summary><pre id="sum"></pre></details>';
 $('#out').innerHTML=o;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{const g=$('#g-fg');if(g)g.style.strokeDashoffset=314.2*(1-sc/100)}));
 document.querySelectorAll('.sg').forEach(b=>b.addEventListener('click',()=>{const t=document.getElementById(b.dataset.t);if(t){t.open=true;t.scrollIntoView({behavior:'smooth',block:'center'})}}));
 const summary=()=>{const L=['TRIAGE · Saringan '+new Date().toLocaleString('en-GB'),'Saluran: '+job.saluran,'Cadangan TRIAGE: '+v+' (skor '+sc+'/100)','Keputusan pegawai: '+(decision||'belum dibuat')+($('#dn').value?' — '+$('#dn').value:''),'',
  'Pengirim: '+(pc.pengirim||'-')+' | Asal: '+(pc.negara_asal||'-')+' | Tracking: '+(pc.no_tracking||'-'),''];
  pr.forEach((p,i)=>L.push((i+1)+'. '+(p.nama||'-')+' | '+(p.kategori||'-')+' | '+(p.bentuk_dos||'-')+' | '+(p.cadangan||'-')+' ['+(p.kod||[]).join(', ')+']'+(PM[i].length?' | pernah ditahan di Sarawak ×'+PM[i].length:'')+(SM[i].filter(x=>x[0]>=.6).length?' | sampel '+SM[i].filter(x=>x[0]>=.6).map(x=>x[1][0]+': '+x[1][12]).join('; '):'')+' — '+(p.alasan||'')));return L.join('\n')};
 const upd=()=>{$('#sum').textContent=summary()};upd();$('#dn').addEventListener('input',upd);
 document.querySelectorAll('.decide button').forEach(b=>b.addEventListener('click',()=>{decision=b.dataset.d;document.querySelectorAll('.decide button').forEach(x=>x.setAttribute('aria-pressed',x===b));upd()}));
 const copy=async t=>{try{await navigator.clipboard.writeText(t);$('#cpst').textContent='✓ Disalin'}catch{$('#cpst').textContent='Salin gagal: buka "Lihat teks".'}};
 $('#cp1').addEventListener('click',()=>copy(summary()));
 $('#save').addEventListener('click',async()=>{if(!decision){$('#cpst').textContent='Pilih keputusan dahulu.';return}try{await api('log',{entry:{saluran:job.saluran,cadangan:v,skor:sc,keputusan:decision,alasan:$('#dn').value,produk:pr.map(p=>[p.nama,p.kategori,p.cadangan].join(' | '))}});$('#cpst').textContent='✓ Keputusan disimpan'}catch(e){$('#cpst').textContent='Tidak disimpan: '+e.message}});
 const c2=$('#cp2');if(c2)c2.addEventListener('click',()=>{const q=pr.filter(p=>p.cadangan==='RUJUK NPRA').map(p=>'- '+(p.nama||'')+' ('+(p.bentuk_dos||'dosage form unclear')+'). Ingredients: '+(p.ramuan||[]).join(', ')+'. Claim: '+(p.dakwaan||'-')).join('\n');
  const t='Hi. I\'m from CPF Sarawak. Need your help to do a quick classification for the following product(s) found at '+job.saluran+':\n'+q+'\nPhotos attached. Ubat or food? Thank you.';$('#sum').textContent=t;copy(t)});
};

/* ---------- Admin: kemas kini data ---------- */
const loadXLSX=()=>window.XLSX?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=res;s.onerror=rej;document.head.append(s)});
const parsePersampelan=wb=>{const out=[],find=p=>wb.SheetNames.find(n=>n.startsWith(p));const d=v=>{const x=toDate(v);return x?iso(x):''};
 const s0=wb.Sheets[wb.SheetNames[0]],e=XLSX.utils.sheet_to_json(s0,{defval:''});
 if(e.length&&('Nama Produk' in e[0])&&('Tarikh Saringan' in e[0])){const src=('Pembungkusan' in e[0])?'eDPF Pos/Kurier':'eDPF';for(const r of e){const nm=String(r['Nama Produk']).replace(/\s+/g,' ').trim();if(nm.length<2)continue;out.push([d(r['Tarikh Saringan']),nm,(String(r['Kuantiti']||'')+' '+String(r['Pembungkusan']||'')).trim(),r['Nama Pintu Masuk']||'',src,'',String(r['Keputusan']||'').split(' - ')[0],r['Kategori Produk']||'',String(r['Alasan Ditahan']||'').trim(),r['Negara Asal']||''])}return out}
 const add=(t,txt,pm,src,samp)=>{if(!txt)return;for(const [s,q] of splitProd(txt))out.push([d(t),s,q,pm||'',src,samp||''])};
 let n=find('Unit Pintu Masuk');if(n)for(const r of XLSX.utils.sheet_to_json(wb.Sheets[n],{range:1,defval:''}))add(r['Tarikh (dd/mm/YYYY)'],r['Perkara'],r['Pintu Masuk'],'Unit Pintu Masuk');
 n=find('To copy & paste');if(n)for(const r of XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,range:2,defval:''}))if(r[0] instanceof Date)add(r[0],r[5],'','Daftar Pelupusan');
 for(const p of['Daftar Persampelan Pintu Masuk','Daftar Persampelan (TAHANAN']){n=find(p);if(n)for(const r of XLSX.utils.sheet_to_json(wb.Sheets[n],{range:1,defval:''}))add(r['TARIKH TAHANAN(DD-MM-YYYY)'],r['NAMA PRODUK'],r['SUMBER'],'Daftar Persampelan',r['No Sampel'])}
 const seen=new Set();return out.filter(r=>{const k=r[0]+'|'+pkey(r[1]);if(seen.has(k))return false;seen.add(k);return true}).sort((a,b)=>a[0]<b[0]?1:-1)};
const parseSampel=wb=>{const out=[];const c=s=>String(s??'').replace(/\s+/g,' ').trim().replace(/^-$/,'');
 for(const n of wb.SheetNames){const A=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:''});const hr=A.findIndex((r,i)=>i<10&&r.some(v=>String(v).includes('NAMA SAMPEL')));if(hr<0)continue;
  const ff=r=>{let p='';return r.map(v=>p=String(v)||p)};const top=ff(A[Math.max(hr-1,0)]||[]),mid=ff(A[hr]),sub=(A[hr+1]||[]).map(String);const W=Math.max(top.length,mid.length,sub.length);const H=[...Array(W)].map((_,i)=>((top[i]||'')+'|'+(mid[i]||'')+'|'+(sub[i]||'')).toUpperCase());
  const col=(p,ex)=>H.findIndex(h=>p.every(x=>h.includes(x))&&!(ex&&h.includes(ex)));
  const m={no:col(['NO DAFTAR']),t:col(['TARIKH DAFTAR'])>=0?col(['TARIKH DAFTAR']):col(['TARIKH'],'HANTAR'),nama:col(['NAMA SAMPEL']),jenis:col(['JENIS SAMPEL']),kat:col(['KATEGORI SAMPEL']),klas:col(['KLASIFIKASI']),an:col(['JENIS ANALISA']),peng:col(['PENGILANG']),rac:col(['KIMIA','RACUN DIKESAN']),kst:col(['KIMIA','STATUS']),pbkd:col(['PBKD','KEPUTUSAN']),kos:col(['KOSMETIK','KEPUTUSAN'])};
  for(const r of A.slice(hr+1)){const g=k=>m[k]>=0?r[m[k]]:'';const no=c(g('no')).replace(/\s/g,'').toUpperCase();if(!/^SQ\d/.test(no)||!c(g('nama')))continue;
   const kst=c(g('kst')).toUpperCase().replace('STATUS',''),rac=c(g('rac')),pb=c(g('pbkd')),ko=c(g('kos'));const parts=[];if(kst)parts.push('Kimia: '+kst+(kst==='POSITIF'&&rac?' ('+rac+')':''));if(pb)parts.push('PBKD: '+pb);if(ko)parts.push('Kosmetik: '+ko);
   const t=toDate(g('t'));out.push([no,t?iso(t):'',c(g('nama')),c(g('jenis')),c(g('kat')),c(g('klas')),c(g('an')),c(g('peng')),kst==='POSITIF'?rac:'',kst,pb,ko,parts.join(' · ')||'Keputusan belum direkod'])}}
 return out};
const fromMaster=(wb,kind)=>{const e=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''});if(!e.length||!('Jenis rekod' in e[0]))return null;
 if(kind==='produk')return e.filter(r=>/Tahanan/.test(r['Jenis rekod'])).map(r=>[r['Tarikh'],r['Nama produk'],r['Kuantiti'],r['Pintu masuk / jenis sampel'],r['Sumber'],r['No rujukan'],r['Keputusan'],r['Kategori'],r['Alasan / butiran keputusan'],r['Negara asal']]);
 return e.filter(r=>/Sampel/.test(r['Jenis rekod'])).map(r=>[r['No rujukan'],r['Tarikh'],r['Nama produk'],r['Pintu masuk / jenis sampel'],r['Kategori'],'','',r['Pengilang / pengedar'],r['Racun dikesan'],/POSITIF|NEGATIF/.test(r['Keputusan'])?r['Keputusan']:'',/Berdaftar|Bukan Ubat|Maklumat/.test(r['Keputusan'])&&!/Bernotifikasi/.test(r['Keputusan'])?r['Keputusan']:'',/Bernotifikasi/.test(r['Keputusan'])?r['Keputusan']:'',r['Alasan / butiran keputusan']])};
const adminUpload=async(kind,files,replace)=>{const st=$('#adm-st');st.textContent='Membaca fail…';
 try{await loadXLSX();let rows=[];for(const f of files){const wb=XLSX.read(await f.arrayBuffer(),/\.csv$/i.test(f.name)?{type:'array',raw:true}:{type:'array',cellDates:true});rows=rows.concat(fromMaster(wb,kind)||(kind==='produk'?parsePersampelan(wb):parseSampel(wb)))}
  if(!rows.length)throw new Error('Tiada rekod dijumpai dalam fail.');
  st.textContent='Menghantar '+rows.length.toLocaleString()+' rekod…';let added=0,updated=0,total=0;
  for(let i=0;i<rows.length;i+=2000){const j=await api('addRows',{kind,rows:rows.slice(i,i+2000),replace:replace&&i===0});added+=j.added;updated+=j.updated||0;total=j.total;st.textContent='Menghantar… '+Math.min(i+2000,rows.length)+'/'+rows.length}
  st.textContent='✓ '+added.toLocaleString()+' baharu'+(updated?', '+updated+' dikemas kini':'')+'. Jumlah '+total.toLocaleString()+'.';await loadData(true)}
 catch(e){st.textContent='Ralat: '+e.message}};
$('#f-adm-prod').addEventListener('change',e=>{const f=[...e.target.files];e.target.value='';if(f.length)adminUpload('produk',f,$('#rep-prod').checked)});
$('#f-adm-samp').addEventListener('change',e=>{const f=[...e.target.files];e.target.value='';if(f.length)adminUpload('sampel',f,false)});

/* ---------- Boot ---------- */
(async()=>{try{const s=localStorage.getItem('sess');if(s&&(parseSess(s).x||0)>Date.now()+60000){SESS=s;SESS_EXP=parseSess(s).x}}catch{}
 const u=await idb.get('user');const c=await idb.get('data');
 if(tokenOk()){USER=u;startApp(true)}else if(!navigator.onLine&&u&&c){USER=u;startApp(false)}else showLogin();
 initGsi()})();
const net=()=>{$('#net').classList.toggle('hide',navigator.onLine);if(navigator.onLine)runQueue()};
addEventListener('online',net);addEventListener('offline',net);net();
}
