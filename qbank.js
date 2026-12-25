/* =====================================================================
   DATA — normalized from the nine PharmDigit apps
   Schema per question:
   i id · c chapter · l level 1-3 · t s(single)|m(multi)|n(numeric)
   s stem · o options · a answer (index list | {v,tol,rel}) · u unit
   x context lines · f per-option feedback · e explanation · st steps · h hint
   ===================================================================== */
// Bank details come from /banks/meta.js; each bank page also loads its own questions (/banks/<id>.js).
const PAGE = window.QB_PAGE || '';   // '' = home page, otherwise the id of the bank this page is for
const BANKS = window.QB_META.map(b => Object.assign({}, b, { q: PAGE===b.id && window.QB_Q ? window.QB_Q : [] }));

const ICONS = {
  dosage:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 20.5 3.5 13.5a4.95 4.95 0 0 1 7-7l7 7a4.95 4.95 0 0 1-7 7Z"/><path d="m8.5 8.5 7 7"/></svg>',
  therapy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.2 12h6.3l.5-1 2 4.5 2-7 1.5 3.5h5.3"/></svg>',
  action:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',
  pk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M6 17c1-6 2.5-11 4-11s3 7 11 9"/></svg>',
  calc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8"/><path d="M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15v3M8 18.5h4"/></svg>',
  rx:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 11h6M9 15h4"/></svg>',
  biochem:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3c0 6 10 6 10 12v6"/><path d="M17 3c0 6-10 6-10 12v6"/><path d="M8 5h8M8 19h8M10 12h4"/></svg>',
  actionadv:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v7"/><path d="M12 10 8.5 12"/><path d="m12 10 3.5 2"/><path d="M9 6.5C6 6 3.5 11 3.5 16c0 3 1.2 4.5 3 4.5 2 0 3-1.5 3-4V8"/><path d="M15 6.5c3-.5 5.5 4.5 5.5 9.5 0 3-1.2 4.5-3 4.5-2 0-3-1.5-3-4V8"/></svg>',
  law:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M8 21h8M5 6h14"/><path d="M5 6 2 14h6z"/><path d="m19 6-3 8h6z"/><path d="M2 14a3 3 0 0 0 6 0M16 14a3 3 0 0 0 6 0"/></svg>'
};

/* ---------------- helpers ---------------- */
const $ = id => document.getElementById(id);
const on = id => $(id) || document.createElement('div');           // parts that this page doesn't have
const hid = id => { const e=$(id); return !e || e.classList.contains('hidden'); };
const fmt = n => n.toLocaleString('en-US');
const pct = (a,b) => b ? Math.round(100*a/b) : 0;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
// escape, then allow a small set of formatting tags + **bold**
function rich(s){
  let h = esc(s);
  h = h.replace(/&lt;(\/?)(b|i|em|strong|sub|sup|u)&gt;/gi,'<$1$2>').replace(/&lt;br\s*\/?&gt;/gi,'<br>');
  h = h.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
  return h;
}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function softColor(c){return `rgba(${[1,3,5].map(i=>parseInt(c.substr(i,2),16)).join(',')},.13)`;}
function setAccent(el,b){el.style.setProperty('--c',b.color);el.style.setProperty('--c-soft',softColor(b.color));}
function toast(msg){const t=document.createElement('div');t.className='toast';t.textContent=msg;document.body.appendChild(t);setTimeout(()=>t.remove(),2600);}
function show(id){['vHome','vMod','vQuiz','vRes'].forEach(v=>{ if($(v)) $(v).classList.toggle('hidden',v!==id); });window.scrollTo(0,0);}
function mmss(s){s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0');}

/* ---------------- storage (per bank, in this browser) ----------------
   In production: signed-in users sync to Firestore users/{uid}/qbank/{bank}
   ------------------------------------------------------------------- */
const MEM = {};
function load(bid){
  if(MEM[bid]) return MEM[bid];
  let d=null;
  try{ d = JSON.parse(localStorage.getItem('pqb1:'+bid)); }catch(e){}
  MEM[bid] = d && d.q ? d : {q:{}, tests:[]};
  return MEM[bid];
}
function save(bid){ try{ localStorage.setItem('pqb1:'+bid, JSON.stringify(MEM[bid])); }catch(e){} }


/* =====================================================================
   PAYMENT & ACCOUNT CONFIG
   Checkout uses the shared PharmDigit server (same one as your apps): the page sends
   { priceId } with the user's Firebase ID token; the server creates the Stripe Checkout
   Session; after payment the Stripe webhook writes the pass to Firestore
   pharmqbank_entitlements/{uid}  →  { <bank>: { planType, expiresAt, updatedAt }, all: {...} }
   Full-app passes and beta access (your nine app collections) also unlock that bank here.
   Add ?test=1 to the address to try the flow with simulated sign-in and payments.
   ===================================================================== */
const CONFIG = {
  FIREBASE: {
    apiKey: "AIzaSyDbqnz-OwFXyXcJpifxLY6P8suqNh89H88",
    authDomain: "pharmdosage.firebaseapp.com",
    projectId: "pharmdosage",
    storageBucket: "pharmdosage.firebasestorage.app",
    messagingSenderId: "757895102147",
    appId: "1:757895102147:web:08c069c742ce412440ec76",
    measurementId: "G-5EFGB0WP4S"
  },
  SDK_VERSION: '10.12.2',
  CHECKOUT_ENDPOINT: 'https://createcheckoutsession-py7rz4z5bq-uc.a.run.app',
  BETA_ENDPOINT: 'https://us-central1-pharmdosage.cloudfunctions.net/redeemBetaCode',
  GOOGLE_SIGN_IN: true,
  QBANK_COLLECTION: 'pharmqbank_entitlements',
  // Full-app pass collections (read-only here): an active app pass or beta access unlocks that bank's Q-Bank.
  APP_COLLECTIONS: { dosage:'entitlements', therapy:'pharmtherapy_entitlements', action:'pharmaction_entitlements', pk:'pharmpk_entitlements', calc:'pharmcalc_entitlements', rx:'pharmrx_entitlements', biochem:'pharmbiochem_entitlements', actionadv:'pharmactionadv_entitlements', law:'pharmlaw_entitlements' },
  FREE_PER_BANK: 25,
  SUPPORT: 'support@pharmdigit.com',
  PLANS: { semester:{ label:'Semester pass', months:6 }, annual:{ label:'Annual pass', months:12 } },
  AMOUNT: { single:{ semester:19.99, annual:29.99 }, all:{ semester:79.99, annual:129.99 } },
  // A bank with empty price IDs is sold only through the all-access pass. Paste its two Stripe price IDs here
  // (and add them to PRICES on the server) to switch on its own Semester and Annual passes.
  PRICE_IDS: {
    dosage:  { semester:'price_1UqcBZRpvhB9DoxSIypNVNHW', annual:'price_1UqcB8RpvhB9DoxS9Pl2MZmL' },
    therapy: { semester:'price_1Uqc9URpvhB9DoxSGhdOXS31', annual:'price_1Uqc8qRpvhB9DoxSs9UQ2wZV' },
    action:  { semester:'price_1Uqc8NRpvhB9DoxS7qFlT5qT', annual:'price_1Uqc7qRpvhB9DoxSvF3ZFVJH' },
    pk:      { semester:'price_1Uqc7GRpvhB9DoxSTykyx286', annual:'price_1Uqc6bRpvhB9DoxStWXDoDfc' },
    calc:    { semester:'price_1UqcAVRpvhB9DoxS0l896IH5', annual:'price_1UqcA0RpvhB9DoxS5qDKDlyZ' },
    rx:      { semester:'price_1Uqc61RpvhB9DoxSPWb0MyMp', annual:'price_1Uqc5SRpvhB9DoxSNihYr7Im' },
    biochem:   { semester:'price_1Uqc4hRpvhB9DoxS6EySbHOi', annual:'price_1Uqc4ERpvhB9DoxSYIEspLEm' },
    actionadv: { semester:'price_1UqcDDRpvhB9DoxSw7b0yazd', annual:'price_1UqcE0RpvhB9DoxS8osZ3As9' },
    law:       { semester:'price_1Uqc3nRpvhB9DoxSwESoBq0w', annual:'price_1Uqc3LRpvhB9DoxSd1zr9e7o' },
    all:     { semester:'price_1Uqc21RpvhB9DoxSl2NHMjn0', annual:'price_1Uqc1ZRpvhB9DoxSlmEO5mvx' }
  }
};
const TEST = /[?&]test=1\b/.test(location.search);
const soldAlone = bid => !!(CONFIG.PRICE_IDS[bid] && CONFIG.PRICE_IDS[bid].semester && CONFIG.PRICE_IDS[bid].annual);
const fromPrice = bid => soldAlone(bid) ? CONFIG.AMOUNT.single.semester : CONFIG.AMOUNT.all.semester;
const money = n => '$'+n.toFixed(2);
const dstr = t => new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
const DAY = 864e5;
const daysLeft = t => Math.max(0, Math.ceil((t - Date.now())/DAY));
const plural = (n,w) => n+' '+w+(n===1?'':'s');

/* ---------------- account state ---------------- */
const ST = { ready:false, user:null, qb:{}, app:{}, offline:false };
const toMs = t => t && t.toMillis ? t.toMillis() : (typeof t==='number' ? t : (t && t.seconds ? t.seconds*1000 : null));
function parseQB(x){ const o={}; [...BANKS.map(b=>b.id),'all'].forEach(k=>{ const v=x&&x[k]; if(v && toMs(v.expiresAt)) o[k]={ plan:v.planType||'semester', exp:toMs(v.expiresAt) }; }); return o; }
function parseApp(x){ if(!x) return null; const p=x.planType; if(p==='lifetime') return {plan:'lifetime',exp:null}; if((p==='semester'||p==='beta') && toMs(x.expiresAt)) return {plan:p,exp:toMs(x.expiresAt)}; return null; }
// Best active access for a bank: own Q-Bank pass, all-access pass, or the full app's pass / beta access.
function accessInfo(bid){
  if(!ST.user) return null;
  const now=Date.now(), c=[];
  const q=ST.qb[bid]; if(q && q.exp>now) c.push({src:'qbank', plan:q.plan, exp:q.exp});
  const a=ST.qb.all;  if(a && a.exp>now) c.push({src:'all', plan:a.plan, exp:a.exp});
  const f=ST.app[bid]; if(f && (f.exp===null || f.exp>now)) c.push({src:f.plan==='beta'?'beta':'app', plan:f.plan, exp:f.exp});
  if(!c.length) return null;
  c.sort((x,y)=>(y.exp===null?Infinity:y.exp)-(x.exp===null?Infinity:x.exp));
  return c[0];
}
function hasAccess(bid){ return !!accessInfo(bid); }
function endedPass(bid){ const q=ST.qb[bid]||ST.qb.all; return ST.user && q && q.exp<=Date.now() ? q.exp : null; }
function usable(b){ return hasAccess(b.id) ? b.q : b.q.filter(q=>q.fr); }
function passLabel(a, b){
  if(a.src==='all') return 'All-access pass';
  if(a.src==='qbank') return (b?b.name+' ':'')+'pass';
  if(a.src==='beta') return 'Beta access';
  return (b?b.name:'App')+' app pass';
}
// "Remaining time" bar shown after purchase
function passBarHtml(b){
  const a=accessInfo(b.id);
  if(a.exp===null) return `<span>✓ <b>Lifetime access</b> to all ${fmt(b.total)} ${esc(b.name)} questions, from your ${esc(b.name)} app pass.</span>`;
  const d=daysLeft(a.exp), months=a.plan==='annual'?12:a.plan==='semester'?6:a.plan==='beta'?2:6;
  const pctLeft=Math.max(2,Math.min(100, 100*d/Math.max(d,months*30.44))), low=d<=14;
  return `<div class="pbar"><div class="pt">✓ <b>${esc(passLabel(a,b))}</b> · <b class="dl ${low?'low':''}">${plural(d,'day')} left</b> <span class="muted">· full access until ${dstr(a.exp)}</span></div>
    <div class="meter" title="${plural(d,'day')} left"><i class="${low?'lo':'hi'}" style="width:${pctLeft}%"></i></div></div>
    <span class="sp"></span><button class="btn sm ${low?'primary':''}" data-extend="${b.id}">${low?'Renew':'Extend'}</button>`;
}

// Which PharmD year each bank is mainly for (shown on the home cards)
const YEARS = {
  dosage:  'For P1–P2 · Pharmaceutics courses',
  calc:    'For P1–P3 · Pharmacy calculations',
  action:  'For P1–P2 · Medicinal chemistry & pharmacology',
  pk:      'For P2–P3 · Pharmacokinetics courses',
  therapy: 'For P2–P3 · Pharmacotherapy courses',
  rx:      'For P4 & graduates · NAPLEX prep',
  biochem:   'For P1 · Biochemistry courses',
  actionadv: 'For P2–P3 · Organ-system pharmacology',
  law:       'For P4 & graduates · MPJE / Uniform MPJE'
};
const SUBS = {
  dosage:'Dosage forms & drug delivery practice', calc:'Pharmaceutical calculations practice', action:'Principles of drug action',
  pk:'Pharmacokinetics & drug dosing', therapy:'Pharmacotherapy & disease-state management', rx:'Virtual pharmacy & NAPLEX review',
  biochem:'Biochemistry behind drug action', actionadv:'Pharmacology system by system', law:'Pharmacy law & MPJE practice'
};
// Same order as pharmdigit.com (by year)
const ORDER=['dosage','calc','biochem','action','actionadv','pk','therapy','law','rx']; BANKS.sort((x,y)=>ORDER.indexOf(x.id)-ORDER.indexOf(y.id));
const BY = {}; BANKS.forEach(b=>{ BY[b.id]=b; b.chMap={}; b.chapters.forEach(c=>b.chMap[c.id]=c); });

/* ---------------- HOME ---------------- */
function renderHome(){
  const allA = ST.user && ST.qb.all && ST.qb.all.exp>Date.now() ? ST.qb.all : null;
  $('homePass').innerHTML = allA ? `<div class="accbar ok"><div class="pbar"><div class="pt">✓ <b>All-access pass</b> · <b>${plural(daysLeft(allA.exp),'day')} left</b> <span class="muted">· all ${BANKS.length} banks until ${dstr(allA.exp)}</span></div><div class="meter"><i class="hi" style="width:${Math.max(2,Math.min(100,100*daysLeft(allA.exp)/Math.max(daysLeft(allA.exp),(allA.plan==='annual'?12:6)*30.44)))}%"></i></div></div><span class="sp"></span><button class="btn sm" onclick="openAllAccess()">Extend</button></div>` : '';
  $('mods').innerHTML = BANKS.map(b=>{
    const st = load(b.id), ids = Object.keys(st.q).filter(i=>st.q[i].n);
    const ans = ids.length, cor = ids.filter(i=>st.q[i].ok).length;
    const right = `<span><b>${fmt(b.total)}</b> questions · ${b.chapters.length} chapters</span>`;
    return `<a class="mod" href="${bankUrl(b.id)}" style="--c:${b.color};--c-soft:${softColor(b.color)}">
      <div class="ic">${ICONS[b.id]}</div>
      <div><h2>${b.name}</h2><div class="sub">${SUBS[b.id]||b.sub}</div><div class="aud">${esc(YEARS[b.id])}</div><div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">${(()=>{const a=accessInfo(b.id);return a?`<span class="chip">✓ ${a.exp===null?'Lifetime access':plural(daysLeft(a.exp),'day')+' left'}</span>`:'';})()||`<span class="chip">${CONFIG.FREE_PER_BANK} free questions</span>`}</div></div>
      <div class="meta">${right}<span class="go">Open →</span></div>
    </a>`;
  }).join('');
}

/* ---------------- MODULE: builder ---------------- */
const CFG = {}; // builder settings per bank (kept for the visit)
let B = null;   // current bank
function cfg(){ if(!CFG[B.id]) CFG[B.id]={ch:new Set(), lv:0, pool:'all', n:20, custom:'', mode:'tutor'}; return CFG[B.id]; }

function openModule(bid, tab){
  B = BY[bid];
  setAccent(document.documentElement,B);
  show('vMod'); setTab(tab||'practice');
}
function setTab(t){
  $('tabPractice').setAttribute('aria-selected', t==='practice'); $('tabPerf').setAttribute('aria-selected', t==='perf');
  $('pPractice').classList.toggle('hidden', t!=='practice'); $('pPerf').classList.toggle('hidden', t!=='perf');
  if(t==='practice') renderBuilder(); else renderPerf();
}
on('tabPractice').onclick=()=>go(B.id);
on('tabPerf').onclick=()=>go(B.id,'perf');

function poolOf(q, st){
  const r = st.q[q.i];
  return { all:true, unused:!r||!r.n, wrong: !!(r && r.n && !r.ok), flag: !!(r && r.flag) };
}
function matching(){
  const c=cfg(), st=load(B.id);
  return usable(B).filter(q => c.ch.has(q.c) && lvOk(q,c) && poolOf(q,st)[c.pool]);
}
// level 1-3 = bank levels · 4 = "What went wrong?" (error-identification) questions
function lvOk(q,c){ return !c.lv || (c.lv===4 ? !!q.w : q.l===c.lv); }
function lvName(v){ return v===4 ? 'What went wrong?' : B.levels[v-1]; }
function renderBuilder(){
  const c=cfg(), st=load(B.id);
  const open=hasAccess(B.id), frc={}; if(!open) B.q.forEach(q=>{ if(q.fr) frc[q.c]=(frc[q.c]||0)+1; });
  const ab=$('accBar');
  if(open){ const a=accessInfo(B.id); ab.className='accbar ok'+(a.exp!==null&&daysLeft(a.exp)<=14?' warn':''); ab.innerHTML=passBarHtml(B); }
  else { const used=B.q.filter(q=>q.fr && st.q[q.i] && st.q[q.i].n).length;
    ab.className='accbar'; ab.innerHTML=`<span><b>Free trial:</b> ${CONFIG.FREE_PER_BANK} questions from <b>${B.freeCh.map(id=>esc(B.chMap[id].name)).join('</b> and <b>')}</b>, no sign-up needed (${used} answered). Unlock all ${fmt(B.total)} questions from ${money(fromPrice(B.id))}${soldAlone(B.id)?'':' with the all-access pass'}.</span><span class="sp"></span><button class="btn primary sm" id="unlockBtn">Unlock ${esc(B.name)}</button>`;
    $('unlockBtn').onclick=()=>openUnlock(B.id); }
  // chapters
  $('chList').innerHTML = '<div class="chcols"><span>Chapter</span><span class="cq">Number of questions</span></div>' + B.groups.map((g,gi)=>{
    const gch = g.ch.filter(id=>open||frc[id]);
    const all = gch.length && gch.every(id=>c.ch.has(id)), some = gch.some(id=>c.ch.has(id));
    const head = g.name ? !gch.length ? `<div class="chgroup-h"><span>${esc(g.name)}</span></div>` : `<label class="chgroup-h"><input type="checkbox" data-g="${gi}" ${all?'checked':''} ${!all&&some?'data-ind="1"':''}><span>${esc(g.name)}</span></label>` : '';
    return `<div class="chgroup">${head}${g.ch.map(id=>{const ch=B.chMap[id];
      if(!open && !frc[id]) return `<button type="button" class="ch locked" data-lock="1" title="Unlock ${esc(B.name)} to practice this chapter"><span class="lk">🔒</span><span class="nm">${esc(ch.name)}</span><span class="ct">${fmt(ch.n)}</span></button>`;
      return `<label class="ch"><input type="checkbox" data-c="${id}" ${c.ch.has(id)?'checked':''}><span class="nm">${esc(ch.name)}${!open?' <span class="freetag">Free</span>':''}</span><span class="ct">${open?fmt(ch.n):`<span class="fr">${frc[id]} free</span> of ${fmt(ch.n)}`}</span></label>`;}).join('')}</div>`;
  }).join('');
  $('chList').querySelectorAll('[data-ind]').forEach(x=>x.indeterminate=true);
  $('chList').querySelectorAll('input[data-c]').forEach(x=>x.onchange=()=>{ x.checked?c.ch.add(x.dataset.c):c.ch.delete(x.dataset.c); renderBuilder(); });
  $('chList').querySelectorAll('input[data-g]').forEach(x=>x.onchange=()=>{ B.groups[+x.dataset.g].ch.filter(id=>hasAccess(B.id)||B.q.some(q=>q.fr&&q.c===id)).forEach(id=>x.checked?c.ch.add(id):c.ch.delete(id)); renderBuilder(); });
  $('chList').querySelectorAll('[data-lock]').forEach(x=>x.onclick=()=>openUnlock(B.id));

  // level
  const lvOpts=[[0,'All levels']].concat(B.levels.map((n,i)=>[i+1,n])).concat(B.wTotal?[[4,'What went wrong?']]:[]);
  $('lvSeg').innerHTML = lvOpts.map(([v,n])=>`<button aria-pressed="${c.lv===v}" data-v="${v}">${n}</button>`).join('');
  $('lvSeg').querySelectorAll('button').forEach(x=>x.onclick=()=>{c.lv=+x.dataset.v;renderBuilder();});

  // pool with counts (within selected chapters + level)
  const base = usable(B).filter(q=>c.ch.has(q.c) && lvOk(q,c));
  const cnt = k => base.filter(q=>poolOf(q,st)[k]).length;
  const pools=[['all','All'],['unused','Unused'],['wrong','Incorrect'],['flag','Flagged']];
  const none = !c.ch.size;
  $('poolSeg').innerHTML = pools.map(([k,n])=>`<button aria-pressed="${c.pool===k}" data-k="${k}">${n}${none?'':`<small>${fmt(cnt(k))}</small>`}</button>`).join('');
  $('poolSeg').querySelectorAll('button').forEach(x=>x.onclick=()=>{c.pool=x.dataset.k;renderBuilder();});

  // count
  const avail = matching().length;
  const counts=[10,20,40,75];
  $('cntSeg').innerHTML = counts.map(n=>`<button aria-pressed="${!c.custom && c.n===n}" data-n="${n}">${n}</button>`).join('') + `<button aria-pressed="${!c.custom && c.n===0}" data-n="0">All${none?'':` <small>${fmt(avail)}</small>`}</button>`;
  $('cntSeg').querySelectorAll('button').forEach(x=>x.onclick=()=>{c.n=+x.dataset.n;c.custom='';$('cntCustom').value='';renderBuilder();});
  $('cntCustom').value = c.custom;

  // mode
  const modes=[['tutor','Tutor'],['timed','Timed exam']];
  $('modeSeg').innerHTML = modes.map(([k,n])=>`<button aria-pressed="${c.mode===k}" data-k="${k}">${n}</button>`).join('');
  $('modeSeg').querySelectorAll('button').forEach(x=>x.onclick=()=>{c.mode=x.dataset.k;renderBuilder();});
  $('modeHint').textContent = c.mode==='tutor' ? 'See the answer and explanation after each question. No time limit.' : 'NAPLEX-style: 1.5 minutes per question, answers revealed at the end.';

  // summary
  const want = c.custom ? +c.custom : (c.n||avail);
  const n = Math.min(want, avail);
  $('sumTxt').innerHTML = avail
    ? `<b>${n} question${n===1?'':'s'}</b> · ${c.ch.size} of ${B.chapters.length} chapters · ${c.lv?lvName(c.lv):'all levels'} · ${c.mode==='tutor'?'Tutor':'Timed '+mmss(n*90)}${want>avail?` <span class="muted">(only ${avail} match)</span>`:''}`
    : none ? `<span class="muted">Select one or more chapters to start.</span>`
    : `<span class="muted">No questions match. Pick more chapters or change “Questions from”.</span>`;
  $('startBtn').disabled = !n;
}
on('chAll').onclick=()=>{cfg().ch=new Set(B.chapters.map(c=>c.id).filter(id=>hasAccess(B.id)||B.q.some(q=>q.fr&&q.c===id)));renderBuilder();};
on('chNone').onclick=()=>{cfg().ch=new Set();renderBuilder();};
on('cntCustom').oninput=e=>{const v=e.target.value.replace(/\D/g,'');cfg().custom=v&&+v>0?String(Math.min(+v,200)):'';const pos=e.target.selectionStart;renderBuilder();$('cntCustom').focus();try{$('cntCustom').setSelectionRange(pos,pos);}catch(_){}};
on('startBtn').onclick=()=>{
  const c=cfg(), pool=matching(); const want=c.custom?+c.custom:(c.n||pool.length);
  startQuiz(shuffle(pool).slice(0,Math.min(want,pool.length)), c.mode);
};

/* ---------------- MODULE: performance ---------------- */
function band(p){return p<60?'lo':p<75?'mid':'hi';}
function renderPerf(){
  const st=load(B.id), ids=Object.keys(st.q).filter(i=>st.q[i].n);
  const ans=ids.length, cor=ids.filter(i=>st.q[i].ok).length;
  if(!st.tests.length){
    $('perfBody').innerHTML=`<div class="panel empty"><b>No results yet</b>Take your first ${esc(B.name)} test and your performance will show up here.<div class="actions" style="justify-content:center"><button class="btn primary" onclick="go('${B.id}')">Build a test</button></div></div>`;
    return;
  }
  const qmeta={}; B.q.forEach(q=>qmeta[q.i]=q);
  // per chapter & level from last attempt of each question
  const chS={}, lvS=[{a:0,c:0},{a:0,c:0},{a:0,c:0},{a:0,c:0}];
  ids.forEach(i=>{const r=st.q[i]; const ch=r.c, lv=r.l; if(!chS[ch])chS[ch]={a:0,c:0}; chS[ch].a++; if(r.ok)chS[ch].c++; if(lv){lvS[lv-1].a++; if(r.ok)lvS[lv-1].c++;} if(r.w){lvS[3].a++; if(r.ok)lvS[3].c++;}});
  const tests=st.tests.slice().reverse();
  const totalTime=st.tests.reduce((s,t)=>s+(t.secs||0),0), totalQ=st.tests.reduce((s,t)=>s+t.n,0);
  const sortWeak = $('perfBody').dataset.sort==='weak';
  let rows = B.chapters.map(ch=>({ch, s:chS[ch.id]}));
  if(sortWeak) rows.sort((x,y)=>(x.s?pct(x.s.c,x.s.a):101)-(y.s?pct(y.s.c,y.s.a):101));
  $('perfBody').innerHTML = `
    <div class="kpis">
      <div class="kpi"><div class="v">${pct(cor,ans)}%</div><div class="l">Accuracy (latest attempt per question)</div></div>
      <div class="kpi"><div class="v">${fmt(ans)}</div><div class="l">Questions answered of ${fmt(B.total)}</div></div>
      <div class="kpi"><div class="v">${st.tests.length}</div><div class="l">Tests taken</div></div>
      <div class="kpi"><div class="v">${totalQ?mmss(totalTime/totalQ):'–'}</div><div class="l">Average time per question</div></div>
    </div>
    <div class="perfgrid">
      <div class="panel">
        <h3>By chapter<span class="sp"></span><button class="linkbtn" id="sortBtn">${sortWeak?'Book order':'Weakest first'}</button></h3>
        <div class="legend" style="margin:-4px 0 8px"><span style="--k:var(--bad)">Below 60%</span><span style="--k:var(--flag)">60–74%</span><span style="--k:var(--ok)">75%+</span></div>
        ${rows.map(({ch,s})=> s
          ? `<div class="brow click" data-ch="${ch.id}" title="Practice this chapter"><div class="nm">${esc(ch.name)}<small>${s.c} of ${s.a} correct · tap to practice</small></div><div class="meter"><i class="${band(pct(s.c,s.a))}" style="width:${pct(s.c,s.a)}%"></i></div><div class="pct">${pct(s.c,s.a)}%</div></div>`
          : `<div class="brow none click" data-ch="${ch.id}"><div class="nm">${esc(ch.name)}<small>Not started</small></div><div class="meter"></div><div class="pct">–</div></div>`).join('')}
      </div>
      <div class="stack">
        <div class="panel">
          <h3>By level</h3>
          ${B.levels.concat(B.wTotal?['What went wrong?']:[]).map((n,i)=>{const s=lvS[i];return s.a?`<div class="brow"><div class="nm">${n}<small>${s.c} of ${s.a} correct</small></div><div class="meter"><i class="${band(pct(s.c,s.a))}" style="width:${pct(s.c,s.a)}%"></i></div><div class="pct">${pct(s.c,s.a)}%</div></div>`:`<div class="brow none"><div class="nm">${n}<small>Not started</small></div><div class="meter"></div><div class="pct">–</div></div>`;}).join('')}
        </div>
        <div class="panel">
          <h3>Recent tests</h3>
          <div class="tests">${tests.slice(0,8).map(t=>`<div class="trow"><div>${new Date(t.at).toLocaleDateString(undefined,{month:'short',day:'numeric'})} · ${t.n} Q · ${t.mode==='tutor'?'Tutor':'Timed'}<br><small class="muted">${t.chN} chapter${t.chN===1?'':'s'}</small></div><span class="sc">${pct(t.c,t.n)}%</span><button class="btn sm" data-t="${t.id}">Review</button></div>`).join('')}</div>
        </div>
        <div class="muted" style="font-size:13px">Progress is kept on this device. <button class="linkbtn" id="resetBtn">Reset ${esc(B.name)} progress</button></div>
      </div>
    </div>`;
  $('sortBtn').onclick=()=>{$('perfBody').dataset.sort=sortWeak?'':'weak';renderPerf();};
  $('perfBody').querySelectorAll('[data-ch]').forEach(el=>el.onclick=()=>{const c=cfg();c.ch=new Set([el.dataset.ch]);c.pool='all';go(B.id);window.scrollTo(0,0);});
  $('perfBody').querySelectorAll('[data-t]').forEach(el=>el.onclick=()=>{const t=st.tests.find(x=>x.id===el.dataset.t);if(t)reviewTest(t,false);});
  const rb=$('resetBtn'); rb.onclick=()=>{ if(rb.dataset.armed){ MEM[B.id]={q:{},tests:[]}; save(B.id); renderPerf(); toast('Progress reset'); } else { rb.dataset.armed='1'; rb.textContent='Click again to confirm reset'; } };
}

/* ---------------- QUIZ ENGINE ---------------- */
let QZ=null, tick=null;
/* Shuffle answer options for display (several source banks store the correct answer first).
   "All/None of the above" stays last; questions whose options cite other options by letter are not shuffled.
   p = display order (indexes into the original options), saved with each test so reviews match. */
const PIN = /\b(all|none|both) of the (above|following)\b/i, LETTERREF = /\b[A-F]\s*(,|and|&|or)\s*[A-F]\b/;
function makePerm(q){
  const n=q.o.length, idx=[...Array(n).keys()];
  if(q.o.some(o=>LETTERREF.test(o))) return idx;
  const pinned=idx.filter(i=>PIN.test(q.o[i])), free=shuffle(idx.filter(i=>!PIN.test(q.o[i])));
  return free.concat(pinned);
}
function viewQ(q, p){
  if(q.t==='n' || !q.o) return q;
  p = p || makePerm(q);
  return Object.assign({}, q, { p, o:p.map(i=>q.o[i]), f:q.f?p.map(i=>q.f[i]):q.f, a:q.a.map(i=>p.indexOf(i)) });
}
function startQuiz(qs, mode){
  qs = qs.map(q=>viewQ(q));
  QZ = { bank:B, qs, mode, i:0, ans:qs.map(()=>null), done:qs.map(()=>false), flag:qs.map(q=>!!(load(B.id).q[q.i]||{}).flag), t0:Date.now(), limit: mode==='timed'? qs.length*90 : 0, review:false };
  setAccent(document.documentElement,B);
  show('vQuiz'); renderQ();
  clearInterval(tick);
  $('qTimer').textContent = mode==='timed' ? mmss(QZ.limit) : '0:00'; $('qTimer').classList.remove('warn');
  tick=setInterval(()=>{ if(!QZ||QZ.review) return; const el=(Date.now()-QZ.t0)/1000;
    if(QZ.mode==='timed'){ const left=QZ.limit-el; $('qTimer').textContent=mmss(left); $('qTimer').classList.toggle('warn',left<120); if(left<=0) finishQuiz(); }
    else $('qTimer').textContent=mmss(el);
  },1000);
}
function isRight(q,a){
  if(a==null) return false;
  if(q.t==='n'){ const v=parseFloat(String(a).replace(/,/g,'')); if(isNaN(v))return false; const A=q.a.v; return q.a.rel ? Math.abs(v-A)<=Math.max(Math.abs(A)*q.a.tol,1e-9) : Math.abs(v-A)<=q.a.tol+1e-9; }
  const s=[...a].sort((x,y)=>x-y), k=q.a.slice().sort((x,y)=>x-y);
  return s.length===k.length && s.every((v,i)=>v===k[i]);
}
function answered(a){ return a!=null && (Array.isArray(a)? a.length>0 : String(a).trim()!==''); }

function renderQ(){
  const z=QZ, q=z.qs[z.i], b=z.bank, ch=b.chMap[q.c];
  const reveal = z.review || (z.mode==='tutor' && z.done[z.i]);
  const a = z.ans[z.i];
  $('qTtl').innerHTML = `${esc(b.name)}${z.review?' · Review':''}<small>Question ${z.i+1} of ${z.qs.length}</small>`;
  $('qProg').style.width = ((z.i+1)/z.qs.length*100)+'%';
  $('qTimer').classList.toggle('hidden', z.review);
  $('qFlag').setAttribute('aria-pressed', z.flag[z.i]);
  $('qFlag').classList.toggle('hidden', z.review);
  $('qEnd').textContent = z.review ? 'Close review' : 'End test';

  let h = `<div class="qmeta"><span class="tag">${esc(ch?ch.name:'')}</span><span class="tag">${esc(b.levels[q.l-1]||'')}</span>${q.w?'<span class="tag">What went wrong?</span>':''}${z.review&&z.src?`<span class="tag">${z.src}</span>`:''}</div>`;
  if(q.x) h += `<div class="ctx">${q.x.map(l=>`<div>${rich(l)}</div>`).join('')}</div>`;
  h += `<div class="stem">${rich(q.s)}</div>`;
  if(q.t==='m') h += `<div class="selnote">Select all that apply</div>`;

  if(q.t==='n'){
    const cls = reveal ? (isRight(q,a)?'right':'wrong') : '';
    h += `<div class="num"><input id="numIn" type="text" inputmode="decimal" autocomplete="off" placeholder="Your answer" value="${esc(a||'')}" class="${cls}" ${reveal?'disabled':''}>${q.u?`<span class="unit">${esc(q.u)}</span>`:''}</div>`;
  } else {
    h += `<div class="opts">${q.o.map((o,oi)=>{
      const sel = Array.isArray(a) && a.includes(oi);
      let cls = q.t==='m'?'multi':''; let fb='';
      if(reveal){ cls+=' locked'; if(q.a.includes(oi)) cls+=' right'; else if(sel) cls+=' wrong';
        if(q.f && q.f[oi] && (sel || q.a.includes(oi))) fb=`<span class="fb">${rich(q.f[oi])}</span>`; }
      return `<button class="opt ${cls}" data-o="${oi}" aria-pressed="${sel}"><span class="k">${String.fromCharCode(65+oi)}</span><span class="tx">${rich(o)}${fb}</span></button>`;
    }).join('')}</div>`;
  }

  if(reveal){
    const ok=isRight(q,a);
    const key = q.t==='n' ? `Correct answer: <b>${fmt(q.a.v)}${q.u?' '+esc(q.u):''}</b>` : (ok?'':`Correct answer: <b>${q.a.map(x=>String.fromCharCode(65+x)).join(', ')}</b>`);
    h += `<div class="verdict ${ok?'':'no'}"><b class="v">${answered(a)?(ok?'Correct':'Incorrect'):'Not answered'}</b>${key?key+'<br>':''}`;
    if(q.e) h += `<div style="margin-top:6px">${rich(q.e)}</div>`;
    if(q.st&&q.st.length) h += `<span class="lbl">Steps</span><ol>${q.st.map(s=>`<li>${rich(s)}</li>`).join('')}</ol>`;
    h += `<div style="margin-top:10px;font-size:13px"><a href="mailto:support@pharmdigit.com?subject=${encodeURIComponent('Question report: '+b.name+' '+q.i)}" style="color:var(--muted)">Report a problem with this question</a></div></div>`;
  }

  if(z.mode==='timed' || z.review){
    h += `<div class="navgrid">${z.qs.map((qq,qi)=>{
      let c=''; if(z.review){ c = isRight(qq,z.ans[qi])?'r':'w'; } else { if(answered(z.ans[qi]))c='ans'; if(z.flag[qi])c+=' flg'; }
      if(qi===z.i)c+=' cur'; return `<button class="${c}" data-j="${qi}" aria-label="Question ${qi+1}">${qi+1}</button>`;}).join('')}</div>`;
  }
  $('qBody').innerHTML = h;

  // wire
  $('qBody').querySelectorAll('.opt').forEach(el=>el.onclick=()=>{ if(reveal) return; pick(+el.dataset.o); });
  const ni=$('numIn'); if(ni){ ni.oninput=()=>{ z.ans[z.i]=ni.value; updateMain(); }; ni.onkeydown=e=>{ if(e.key==='Enter'){ e.preventDefault(); $('qMain').click(); } }; if(!reveal) setTimeout(()=>ni.focus(),0); }
  $('qBody').querySelectorAll('[data-j]').forEach(el=>el.onclick=()=>{ z.i=+el.dataset.j; renderQ(); });
  $('qPrev').disabled = z.i===0;
  $('qPrev').classList.toggle('hidden', z.mode==='tutor' && !z.review);
  updateMain();
}
function pick(oi){
  const z=QZ, q=z.qs[z.i];
  if(q.t==='m'){ const s=new Set(z.ans[z.i]||[]); s.has(oi)?s.delete(oi):s.add(oi); z.ans[z.i]=[...s]; }
  else z.ans[z.i]=[oi];
  renderQ();
}
function updateMain(){
  const z=QZ, last=z.i===z.qs.length-1, m=$('qMain');
  if(z.review){ m.textContent = last?'Back to results':'Next →'; m.disabled=false; return; }
  if(z.mode==='tutor'){
    if(!z.done[z.i]){ m.textContent='Submit'; m.disabled=!answered(z.ans[z.i]); }
    else { m.textContent = last?'See results':'Next question →'; m.disabled=false; }
  } else { m.textContent = last?'Finish test':'Next →'; m.disabled=false; }
}
on('qMain').onclick=()=>{
  const z=QZ, last=z.i===z.qs.length-1;
  if(z.review){ if(last) showResults(z.result); else { z.i++; renderQ(); } return; }
  if(z.mode==='tutor' && !z.done[z.i]){ z.done[z.i]=true; renderQ(); return; }
  if(last) finishQuiz(); else { z.i++; renderQ(); }
};
on('qPrev').onclick=()=>{ if(QZ.i>0){ QZ.i--; renderQ(); } };
on('qFlag').onclick=()=>{ QZ.flag[QZ.i]=!QZ.flag[QZ.i]; renderQ(); };
on('qEnd').onclick=()=>{
  if(QZ.review){ showResults(QZ.result); return; }
  const btn=$('qEnd');
  if(btn.dataset.armed){ delete btn.dataset.armed; finishQuiz(); }
  else { btn.dataset.armed='1'; btn.textContent='Click again to end'; setTimeout(()=>{ if(btn.dataset.armed){ delete btn.dataset.armed; btn.textContent='End test'; } },3000); }
};
document.addEventListener('keydown',e=>{
  if(hid('vQuiz') || !QZ) return;
  if(e.target.tagName==='INPUT') return;
  const q=QZ.qs[QZ.i];
  const k=e.key.toUpperCase();
  if(q.o && /^[A-H1-8]$/.test(k)){ const oi=/\d/.test(k)? +k-1 : k.charCodeAt(0)-65; if(oi<q.o.length && !(QZ.review||(QZ.mode==='tutor'&&QZ.done[QZ.i]))) pick(oi); }
  if(e.key==='Enter' && !$('qMain').disabled){ e.preventDefault(); $('qMain').click(); }
});

function finishQuiz(){
  clearInterval(tick);
  const z=QZ, b=z.bank, st=load(b.id);
  const secs=Math.round((Date.now()-z.t0)/1000);
  // tutor: only submitted questions count; timed: every question counts (blank = incorrect)
  const take = z.qs.map((q,i)=>i).filter(i=> z.mode==='timed' || z.done[i]);
  z.qs.forEach((q,i)=>{ if(z.flag[i] || st.q[q.i]){ const r=st.q[q.i]||{}; r.flag=z.flag[i]; r.c=q.c; r.l=q.l; st.q[q.i]=r; } });
  if(!take.length){ save(b.id); toast('Test ended — no answers submitted.'); go(b.id); return; }
  const items=take.map(i=>({i:z.qs[i].i, a:z.ans[i], ok:isRight(z.qs[i],z.ans[i]), p:z.qs[i].p}));
  take.forEach((i,k)=>{ const q=z.qs[i]; const r=st.q[q.i]||{}; r.n=(r.n||0)+1; r.ok=items[k].ok; r.c=q.c; r.l=q.l; r.w=q.w||0; r.at=Date.now(); st.q[q.i]=r; });
  const c=items.filter(x=>x.ok).length;
  const t={id:'t'+Date.now(), at:Date.now(), mode:z.mode, n:items.length, c, secs, chN:new Set(take.map(i=>z.qs[i].c)).size, items};
  st.tests.push(t); if(st.tests.length>40) st.tests=st.tests.slice(-40);
  save(b.id);
  showResults(t);
}
function showResults(t){
  clearInterval(tick);
  const b=B, p=pct(t.c,t.n), circ=2*Math.PI*52;
  const qmeta={}; b.q.forEach(q=>qmeta[q.i]=q);
  const byCh={}; t.items.forEach(it=>{const q=qmeta[it.i]; if(!q)return; (byCh[q.c]=byCh[q.c]||{a:0,c:0}).a++; if(it.ok)byCh[q.c].c++;});
  const col = p<60?'var(--bad)':p<75?'var(--flag)':'var(--ok)';
  $('resBody').innerHTML = `
    <div class="crumb"><button class="linkbtn" onclick="go('${b.id}')">← ${esc(b.name)}</button></div>
    <div class="score" style="margin-top:14px">
      <div class="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--sunk)" stroke-width="12"/><circle cx="60" cy="60" r="52" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${circ*p/100} ${circ}"/></svg><div class="t">${p}%</div></div>
      <div><h1>${t.c} of ${t.n} correct</h1><div class="muted">${t.mode==='tutor'?'Tutor':'Timed exam'} · ${mmss(t.secs)} total · ${t.n?mmss(t.secs/t.n):'0:00'} per question</div>
      <div class="actions">
        <button class="btn primary" id="rvAll">Review all</button>
        <button class="btn" id="rvWrong" ${t.c===t.n?'disabled':''}>Review incorrect (${t.n-t.c})</button>
        <button class="btn" onclick="go('${b.id}')">New test</button>
        <button class="btn ghost" onclick="go('${b.id}','perf')">My performance</button>
      </div></div>
    </div>
    ${hasAccess(b.id)?'':`<div class="accbar upsell"><span>${B.q.filter(q=>q.fr&&!(load(b.id).q[q.i]||{}).n).length? 'Enjoying the free questions?' : `You've used all ${CONFIG.FREE_PER_BANK} free ${esc(b.name)} questions.`} Unlock all ${fmt(b.total)} from ${money(fromPrice(b.id))}${soldAlone(b.id)?'':' with the all-access pass'}.</span><span class="sp"></span><button class="btn primary sm" onclick="openUnlock('${b.id}')">Unlock ${esc(b.name)}</button></div>`}
    <div class="panel" style="margin-top:18px"><h3>This test by chapter</h3>
      ${Object.keys(byCh).map(id=>{const s=byCh[id];return `<div class="brow"><div class="nm">${esc(b.chMap[id].name)}<small>${s.c} of ${s.a} correct</small></div><div class="meter"><i class="${band(pct(s.c,s.a))}" style="width:${pct(s.c,s.a)}%"></i></div><div class="pct">${pct(s.c,s.a)}%</div></div>`;}).join('')}
    </div>`;
  $('rvAll').onclick=()=>reviewTest(t,false);
  $('rvWrong').onclick=()=>reviewTest(t,true);
  show('vRes');
}
function reviewTest(t, wrongOnly){
  const qmeta={}; B.q.forEach(q=>qmeta[q.i]=q);
  let items=t.items.filter(it=>qmeta[it.i] && (!wrongOnly || !it.ok));
  if(!items.length) return;
  QZ={ bank:B, qs:items.map(it=>viewQ(qmeta[it.i], it.p || (qmeta[it.i].o?[...qmeta[it.i].o.keys()]:null))), ans:items.map(it=>it.a), done:items.map(()=>true), flag:items.map(()=>false), mode:t.mode, i:0, review:true, result:t, src:wrongOnly?'Incorrect only':'' };
  show('vQuiz'); renderQ();
}

/* ---------------- addresses ----------------
   Home is /, each bank has its own page (/<slug>/), and "My performance" is /<slug>/?view=performance. */
function bankUrl(bid, tab){ const q=[tab==='perf'?'view=performance':'', TEST?'test=1':''].filter(Boolean).join('&'); return '/'+BY[bid].slug+'/'+(q?'?'+q:''); }
function route(){
  clearInterval(tick);
  if(!PAGE){ show('vHome'); renderHome(); return; }
  openModule(PAGE, /[?&]view=performance\b/.test(location.search) ? 'perf' : 'practice');
}
function go(bid, tab){
  const u=bankUrl(bid,tab);
  if(bid!==PAGE){ location.href=u; return; }
  if(location.pathname+location.search!==u) history.pushState(null,'',u);
  route();
}
window.addEventListener('popstate',route);
document.addEventListener('click',e=>{ if(e.target.closest('[data-top]')) window.scrollTo({top:0,behavior:'smooth'}); });
/* ---------------- modal ---------------- */
let mdReturn=null;
function modal(html, accent){ mdReturn=document.activeElement; const m=$('modal'); m.querySelector('.box').classList.remove('wide'); if(accent) setAccent(m,accent); else { m.style.removeProperty('--c'); m.style.removeProperty('--c-soft'); }
  $('mdBody').innerHTML=html; m.classList.remove('hidden'); const f=m.querySelector('input,button.plan,.box button:not(.x)'); if(f) setTimeout(()=>f.focus(),0); }
function closeModal(){ $('modal').classList.add('hidden'); if(mdReturn&&mdReturn.focus) mdReturn.focus(); }
$('mdX').onclick=closeModal;
$('modal').addEventListener('click',e=>{ if(e.target.id==='modal') closeModal(); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape' && !$('modal').classList.contains('hidden')) closeModal(); });

/* =====================================================================
   BACKENDS — Firebase (live) and a simulated one for ?test=1
   ===================================================================== */
function loadScript(src){ return new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=()=>rej(new Error('load '+src)); setTimeout(()=>rej(new Error('timeout '+src)),12000); document.head.appendChild(s); }); }
const AUTH_MSG = {
  'auth/invalid-credential':'Email or password is incorrect.', 'auth/wrong-password':'Email or password is incorrect.', 'auth/user-not-found':'Email or password is incorrect.',
  'auth/invalid-email':'Enter a valid email address.', 'auth/email-already-in-use':'An account with this email already exists. Sign in instead.',
  'auth/weak-password':'Password must be at least 6 characters.', 'auth/too-many-requests':'Too many attempts. Please wait a few minutes and try again.',
  'auth/network-request-failed':'No connection. Check your internet and try again.', 'auth/popup-closed-by-user':'Google sign-in was closed before finishing.'
};
const errText = e => (e && e.code && AUTH_MSG[e.code]) || String((e && e.message) || 'Something went wrong. Please try again.').replace(/^Firebase:\s*/,'');

const LIVE = {
  unsubs:[],
  async init(){
    const v=CONFIG.SDK_VERSION;
    for(const f of ['app','auth','firestore']){
      try{ await loadScript(`https://www.gstatic.com/firebasejs/${v}/firebase-${f}-compat.js`); }
      catch(e){ await loadScript(`https://cdn.jsdelivr.net/npm/firebase@${v}/firebase-${f}-compat.js`); }
    }
    // Named app = PharmacyQBank keeps its own sign-in session (same user list as your other apps).
    const app = firebase.apps.find(a=>a.name==='pharmqbank') || firebase.initializeApp(CONFIG.FIREBASE,'pharmqbank');
    this.auth=app.auth(); this.db=app.firestore();
    this.auth.onAuthStateChanged(u=>{
      this.unsubs.forEach(f=>{try{f();}catch(e){}}); this.unsubs=[]; ST.qb={}; ST.app={};
      ST.user = u ? { uid:u.uid, email:u.email||'', verified:!!u.emailVerified } : null;
      if(u) this.watch(u.uid);
      ST.ready=true; refreshUI();
    });
  },
  watch(uid){
    this.unsubs.push(this.db.doc(`${CONFIG.QBANK_COLLECTION}/${uid}`).onSnapshot(d=>{ ST.qb=parseQB(d.exists?d.data():null); refreshUI(); }, e=>console.warn('Q-Bank pass read failed',e)));
    Object.entries(CONFIG.APP_COLLECTIONS).forEach(([bid,col])=>{
      this.unsubs.push(this.db.doc(`${col}/${uid}`).onSnapshot(d=>{ ST.app[bid]=parseApp(d.exists?d.data():null); refreshUI(); }, e=>console.warn(col+' read failed',e)));
    });
  },
  signIn(e,p){ return this.auth.signInWithEmailAndPassword(e,p); },
  async signUp(e,p){ const c=await this.auth.createUserWithEmailAndPassword(e,p); this.sendVerify().catch(()=>{}); return c; },
  google(){ return this.auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()); },
  reset(e){ return this.auth.sendPasswordResetEmail(e); },
  signOut(){ return this.auth.signOut(); },
  sendVerify(){ const u=this.auth.currentUser; return u ? u.sendEmailVerification({url:location.origin+location.pathname}).catch(e=>{ if(e&&e.code==='auth/too-many-requests') throw e; return u.sendEmailVerification(); }) : Promise.reject(new Error('Please sign in first.')); },
  async checkVerified(){ const u=this.auth.currentUser; if(!u) return false; await u.reload(); const c=this.auth.currentUser; if(c && c.emailVerified){ await c.getIdToken(true); ST.user.verified=true; return true; } return false; },
  async checkout(bid,plan){
    const priceId=CONFIG.PRICE_IDS[bid][plan], token=await this.auth.currentUser.getIdToken();
    let r, body={};
    try{ r=await fetch(CONFIG.CHECKOUT_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
      body:JSON.stringify({ priceId, promoCode: (window.PDPROMO && PDPROMO.code) || undefined, app:'pharmqbank', bank:bid, returnUrl: location.origin+location.pathname })}); }
    catch(e){ throw new Error('Could not reach the checkout service. Check your connection and try again. You were not charged.'); }
    try{ body=await r.json(); }catch(e){}
    if(!r.ok || !body.url) throw new Error(body.error || 'Checkout could not start. You were not charged. Please try again.');
    try{ sessionStorage.setItem('qb_pending', JSON.stringify({bid,plan,at:Date.now()})); }catch(e){}
    location.assign(body.url);
  },
  async redeemBeta(code){
    const token=await this.auth.currentUser.getIdToken(); let r,j={};
    try{ r=await fetch(CONFIG.BETA_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({code})}); }
    catch(e){ throw new Error('Could not reach PharmDigit. Check your connection and try again.'); }
    try{ j=await r.json(); }catch(e){}
    if(!r.ok || !j.ok) throw new Error(j.error || 'The code could not be redeemed.');
    return j;
  }
};

// Simulated backend (?test=1): accounts and passes kept in this browser only.
const SIM = {
  db(){ try{ return JSON.parse(localStorage.getItem('pqb_test_db'))||{users:{},qb:{},session:null}; }catch(e){ return {users:{},qb:{},session:null}; } },
  save(d){ try{ localStorage.setItem('pqb_test_db',JSON.stringify(d)); }catch(e){} },
  async init(){ const d=this.db(); this.set(d.session); },
  set(email){ const d=this.db(); d.session=email; this.save(d);
    ST.user = email ? { uid:'test:'+email, email, verified:true } : null; ST.qb = email ? (d.qb[email]||{}) : {}; ST.app={}; ST.ready=true; refreshUI(); },
  async signIn(e,p){ const d=this.db(); if(!d.users[e] || d.users[e]!==p) throw {code:'auth/invalid-credential'}; this.set(e); },
  async signUp(e,p){ const d=this.db(); if(d.users[e]) throw {code:'auth/email-already-in-use'}; if(p.length<6) throw {code:'auth/weak-password'}; d.users[e]=p; this.save(d); this.set(e); },
  async google(){ throw new Error('Google sign-in is not available in test mode.'); },
  async reset(){ },
  async signOut(){ this.set(null); },
  async sendVerify(){}, async checkVerified(){ return true; },
  async checkout(bid,plan){
    modal(`<h2 id="mdTitle">Test checkout</h2><p>Test mode: on the live site this opens Stripe Checkout for <code>${esc(CONFIG.PRICE_IDS[bid][plan])}</code>.</p>
      <div class="actions"><button class="btn primary" id="simPay">Simulate successful payment</button><button class="btn" id="simCancel">Simulate cancel</button></div>`);
    $('simPay').onclick=()=>{ const d=this.db(), e=ST.user.email, q=d.qb[e]=d.qb[e]||{}, cur=q[bid]&&q[bid].exp>Date.now()?q[bid].exp:Date.now(), x=new Date(cur); x.setMonth(x.getMonth()+CONFIG.PLANS[plan].months);
      q[bid]={plan, exp:x.getTime()}; this.save(d); ST.qb=q; closeModal(); paymentDone(bid); };
    $('simCancel').onclick=()=>{ closeModal(); toast('Checkout cancelled. No payment was taken.'); };
  },
  async redeemBeta(){ throw new Error('Beta codes are not available in test mode.'); }
};
const API = TEST ? SIM : LIVE;

/* ---------------- UI refresh when sign-in or passes change ---------------- */
function refreshUI(){
  refreshAuth();
  if(!hid('vHome')) renderHome();
  if(!hid('vMod') && B){ if(!hid('pPractice')) renderBuilder(); }
  if(PENDING && PENDING.bid && (PENDING.bid==='all' ? BANKS.every(b=>hasAccess(b.id)) : hasAccess(PENDING.bid))) paymentDone(PENDING.bid);
}
function refreshAuth(){
  document.querySelectorAll('[data-signin]').forEach(b=>{ b.textContent = ST.user ? 'Account' : 'Sign in'; b.disabled = !ST.ready && !ST.offline; });
}

/* ---------------- unlock → sign in → verify email → agree → checkout ---------------- */
function openUnlock(bid){
  const b=BY[bid], A=CONFIG.AMOUNT, a=accessInfo(bid);
  modal(`<h2 id="mdTitle">${a?'Extend':'Unlock'} ${esc(b.name)}</h2>
    <p class="muted">${a&&a.exp?`You have ${plural(daysLeft(a.exp),'day')} left. A new pass adds its time to the end of your current one.`:`All ${fmt(b.total)} questions, every chapter and level, timed exams and full performance tracking.`} One-time payment, no auto-renewal.</p>
    ${soldAlone(bid)?`<div class="plans">
      <button class="plan" data-p="semester"><span class="pn">Semester</span><span class="pr">${money(A.single.semester)}</span><span class="pd">6 months of access</span></button>
      <button class="plan" data-p="annual"><span class="best">Best value</span><span class="pn">Annual</span><span class="pr">${money(A.single.annual)}</span><span class="pd">12 months · 25% less per month</span></button>
    </div>
    <div class="bundle"><b>Studying more than one subject?</b> Get all ${BANKS.length} question banks.
      <div class="row"><button class="btn sm" data-all="semester">All ${BANKS.length} · Semester ${money(A.all.semester)}</button><button class="btn sm" data-all="annual">All ${BANKS.length} · Annual ${money(A.all.annual)}</button></div></div>`:`<p><b>${esc(b.name)}</b> is included in the all-access pass, which opens all ${BANKS.length} question banks (${fmt(BANKS.reduce((s,x)=>s+x.total,0))} questions).</p>
    <div class="plans">
      <button class="plan" data-all="semester"><span class="pn">All ${BANKS.length} · Semester</span><span class="pr">${money(A.all.semester)}</span><span class="pd">6 months of access</span></button>
      <button class="plan" data-all="annual"><span class="best">Best value</span><span class="pn">All ${BANKS.length} · Annual</span><span class="pr">${money(A.all.annual)}</span><span class="pd">12 months of access</span></button>
    </div>`}
    <p class="small" style="margin-top:14px">${ST.user?`Signed in as ${esc(ST.user.email)}.`:'You’ll sign in or create a free account before paying, so your pass works on any device.'}</p>`, b);
  $('mdBody').querySelectorAll('[data-p]').forEach(x=>x.onclick=()=>buy(bid,x.dataset.p));
  $('mdBody').querySelectorAll('[data-all]').forEach(x=>x.onclick=()=>buy('all',x.dataset.all));
}
function openAllAccess(){
  const A=CONFIG.AMOUNT, a=ST.user && ST.qb.all && ST.qb.all.exp>Date.now() ? ST.qb.all : null;
  modal(`<h2 id="mdTitle">All-access pass</h2>
    <p class="muted">All ${BANKS.length} question banks: ${BANKS.slice(0,-1).map(b=>b.name).join(', ')} and ${BANKS[BANKS.length-1].name} (${fmt(BANKS.reduce((s,b)=>s+b.total,0))} questions).${a?` You have ${plural(daysLeft(a.exp),'day')} left; a new pass adds to it.`:''}</p>
    <div class="plans">
      <button class="plan" data-all="semester"><span class="pn">Semester</span><span class="pr">${money(A.all.semester)}</span><span class="pd">6 months · all ${BANKS.length} banks</span></button>
      <button class="plan" data-all="annual"><span class="best">Best value</span><span class="pn">Annual</span><span class="pr">${money(A.all.annual)}</span><span class="pd">12 months · all ${BANKS.length} banks</span></button>
    </div>
    <p class="small">One pass for every subject. One-time payment, no auto-renewal.</p>`);
  $('mdBody').querySelectorAll('[data-all]').forEach(x=>x.onclick=()=>buy('all',x.dataset.all));
}
function productName(bid){ return bid==='all' ? 'All '+BANKS.length+' question banks' : BY[bid].name+' Q-Bank'; }
function buy(bid, plan){
  if(!ST.ready){ toast(ST.offline?'Can’t reach PharmDigit right now. Please try again later.':'Connecting… please try again in a moment.'); return; }
  if(!ST.user){ openSignIn(`Sign in or create a free account to buy the ${productName(bid)} pass. Free questions never need an account.`, ()=>buy(bid,plan)); return; }
  if(!ST.user.verified){ openVerify(()=>buy(bid,plan)); return; }
  const amt=CONFIG.AMOUNT[bid==='all'?'all':'single'][plan], P=CONFIG.PLANS[plan];
  const cur = bid==='all' ? (ST.qb.all&&ST.qb.all.exp>Date.now()?ST.qb.all.exp:null) : (ST.qb[bid]&&ST.qb[bid].exp>Date.now()?ST.qb[bid].exp:null);
  modal(`<h2 id="mdTitle">Confirm your purchase</h2>
    <ul class="passes"><li><span>${esc(productName(bid))} · ${P.label}</span><b>${money(amt)}</b></li>
      <li><span>Access</span><span>${P.months} months${cur?' added after '+dstr(cur):' from today'}</span></li>
      <li><span>Account</span><span>${esc(ST.user.email)}</span></li></ul>
    ${window.PDPROMO ? PDPROMO.html() : ''}
    <label class="agree"><input type="checkbox" id="agreeChk"><span>I have read and agree to the <a href="#" data-guide-disc>User guide &amp; disclaimer</a>. PharmacyQBank is an educational study tool and is not a substitute for professional judgment or official exam materials.</span></label>
    <div class="err" id="payErr" role="alert"></div>
    <button class="btn primary" id="payBtn" disabled style="width:100%;justify-content:center;padding:12px">Agree &amp; continue to secure checkout</button>
    <p class="small" style="text-align:center">Payments are processed by Stripe. PharmDigit never sees your card number.</p>`, bid==='all'?null:BY[bid]);
  $('agreeChk').onchange=e=>{ $('payBtn').disabled=!e.target.checked; };
  $('payBtn').onclick=async()=>{
    const btn=$('payBtn'); btn.disabled=true; btn.textContent='Opening secure checkout…'; $('payErr').textContent='';
    try{ await API.checkout(bid,plan); }
    catch(e){ btn.disabled=false; btn.innerHTML='Agree &amp; continue to secure checkout'; $('payErr').textContent=errText(e); }
  };
}
function openVerify(then){
  API.sendVerify().catch(()=>{});
  modal(`<h2 id="mdTitle">Verify your email</h2>
    <p class="small">To buy a pass, please confirm your email address. We sent a link to <b>${esc(ST.user.email)}</b>.</p>
    <ol class="small" style="padding-left:20px;margin:6px 0"><li>Open the email from PharmDigit and click the link.</li><li>Come back here and tap <b>I’ve verified</b>.</li></ol>
    <p class="small">Don’t see it? Check Junk or Spam, or resend it.</p>
    <div class="err" id="vMsg" role="status"></div>
    <div class="actions"><button class="btn primary" id="vOk">I’ve verified · continue</button><button class="btn" id="vSend">Resend email</button></div>`);
  $('vOk').onclick=async()=>{ const b=$('vOk'); b.disabled=true; b.textContent='Checking…';
    try{ if(await API.checkVerified()){ closeModal(); then&&then(); } else { $('vMsg').textContent='Not verified yet. Click the link in the email first.'; } }
    catch(e){ $('vMsg').textContent=errText(e); }
    b.disabled=false; b.textContent='I’ve verified · continue'; };
  $('vSend').onclick=async()=>{ try{ await API.sendVerify(); $('vMsg').style.color='var(--ok)'; $('vMsg').textContent='Sent. Check your inbox.'; }catch(e){ $('vMsg').style.color=''; $('vMsg').textContent=errText(e); } };
}

/* ---------------- returning from Stripe ---------------- */
let PENDING=null, pendTimer=null;
function paymentDone(bid){
  clearTimeout(pendTimer); PENDING=null; try{ sessionStorage.removeItem('qb_pending'); }catch(e){}
  const ids = bid==='all' ? BANKS.map(b=>b.id) : [bid];
  const a = accessInfo(ids[0]);
  modal(`<h2 id="mdTitle">You’re all set</h2>
    <div class="accbar ok" style="margin-top:12px"><span>✓ <b>${esc(productName(bid))}</b> unlocked${a&&a.exp?` · <b>${plural(daysLeft(a.exp),'day')} left</b> (until ${dstr(a.exp)})`:''}.</span></div>
    <p class="small">A receipt was emailed to you by Stripe. Your remaining time is always shown at the top of each bank and in Account.</p>
    <div class="actions"><button class="btn primary" id="pdGo">Start studying</button></div>`, bid==='all'?null:BY[bid]);
  $('pdGo').onclick=()=>{ closeModal(); if(bid!=='all') go(bid); };
  refreshAuth(); if(!hid('vHome')) renderHome(); if(!hid('vMod')) renderBuilder();
}
function handleReturn(){
  const q=new URLSearchParams(location.search), st=q.get('qb_checkout')||q.get('checkout');
  if(!st) return;
  let pend=null; try{ pend=JSON.parse(sessionStorage.getItem('qb_pending')); }catch(e){}
  try{ history.replaceState(null,'',location.pathname); }catch(e){}
  if(st==='cancel' || st==='cancelled'){ toast('Checkout cancelled. No payment was taken.'); try{ sessionStorage.removeItem('qb_pending'); }catch(e){} return; }
  const bid = (pend && pend.bid) || PAGE || 'all';
  PENDING={bid};
  modal(`<h2 id="mdTitle">Payment received</h2><p>Unlocking your pass… this usually takes a few seconds.</p><div class="err" id="pendMsg" role="status"></div>`);
  pendTimer=setTimeout(()=>{ const m=$('pendMsg'); if(m && PENDING) m.innerHTML=`Your payment went through, but your pass hasn’t appeared yet. Refresh the page in a minute, or email <a href="mailto:${CONFIG.SUPPORT}">${CONFIG.SUPPORT}</a> with your Stripe receipt if it doesn’t unlock.`; },45000);
  refreshUI();
}

/* ---------------- sign in / create account ---------------- */
function openSignIn(note, then){
  let mode='in';
  const draw=()=>{
    modal(`<h2 id="mdTitle">${mode==='in'?'Sign in':mode==='up'?'Create your account':'Reset your password'}</h2>
      <p class="muted">${esc(mode==='reset'?'We’ll email you a link to set a new password.':(note||'Use the same email and password as your other PharmDigit apps.'))}</p>
      ${CONFIG.GOOGLE_SIGN_IN && mode!=='reset' && !TEST ? `<button class="btn" id="siG" style="width:100%;justify-content:center;margin-top:10px">Continue with Google</button><p class="small" style="text-align:center;margin:10px 0 0">or use email</p>`:''}
      <label class="field">Email<input id="siEmail" type="email" autocomplete="email"></label>
      ${mode!=='reset'?`<label class="field">Password<input id="siPass" type="password" autocomplete="${mode==='in'?'current-password':'new-password'}"></label>`:''}
      <div class="err" id="siErr" role="alert"></div>
      <button class="btn primary" id="siGo" style="width:100%;justify-content:center;padding:11px">${mode==='in'?'Sign in':mode==='up'?'Create account':'Send reset link'}</button>
      <p class="small" style="text-align:center;margin-top:12px">
        ${mode==='in'?'New here? <button class="linkbtn" data-m="up">Create an account</button> · <button class="linkbtn" data-m="reset">Forgot password?</button>':'<button class="linkbtn" data-m="in">Back to sign in</button>'}</p>
      ${mode==='up'?'<p class="small">We’ll send a verification email. Your email must be verified before you can buy a pass.</p>':''}`);
    $('mdBody').querySelectorAll('[data-m]').forEach(x=>x.onclick=()=>{ mode=x.dataset.m; draw(); });
    const done=()=>{ closeModal(); toast('Signed in as '+(ST.user?ST.user.email:'')); if(then) setTimeout(then,50); };
    if($('siG')) $('siG').onclick=async()=>{ try{ await API.google(); done(); }catch(e){ $('siErr').textContent=errText(e); } };
    const go=async()=>{
      const em=$('siEmail').value.trim(), pw=$('siPass')?$('siPass').value:'', er=$('siErr'), btn=$('siGo');
      if(!/^\S+@\S+\.\S+$/.test(em)){ er.textContent='Enter a valid email address.'; return; }
      if(mode!=='reset' && pw.length<6){ er.textContent='Password must be at least 6 characters.'; return; }
      btn.disabled=true; er.textContent='';
      try{
        if(mode==='reset'){ await API.reset(em); er.style.color='var(--ok)'; er.textContent='If that email has an account, a reset link is on its way.'; btn.disabled=false; return; }
        if(mode==='in') await API.signIn(em,pw); else await API.signUp(em,pw);
        done();
      }catch(e){ er.style.color=''; er.textContent=errText(e); btn.disabled=false; }
    };
    $('siGo').onclick=go;
    $('mdBody').querySelectorAll('input').forEach(i=>i.onkeydown=e=>{ if(e.key==='Enter') go(); });
  };
  draw();
}

/* ---------------- account ---------------- */
function openAccount(){
  const rows = BANKS.map(b=>{ const a=accessInfo(b.id);
    return `<li><span>${esc(b.name)}</span><span>${a ? (a.exp===null?'Lifetime (app pass)':`<b>${plural(daysLeft(a.exp),'day')} left</b> · ${dstr(a.exp)}`) : '<span class="muted">Free questions</span>'}</span></li>`; }).join('');
  modal(`<h2 id="mdTitle">Your account</h2><p class="muted">${esc(ST.user.email)}${ST.user.verified?'':' · <b>email not verified</b>'}</p>
    <h3 style="font-size:16px;margin-top:16px;font-family:var(--f-body)">Your access</h3>
    <ul class="passes">${rows}</ul>
    <div class="actions"><button class="btn" id="acAll">All-access pass</button><button class="btn" id="acBeta">Redeem a beta code</button><button class="btn" id="acOut">Sign out</button></div>
    <p class="small" style="margin-top:14px">Passes are saved to your account and work on any device. A PharmDigit app pass or beta access also unlocks that bank here.</p>`);
  $('acOut').onclick=async()=>{ await API.signOut(); closeModal(); toast('Signed out. Free questions are still available.'); };
  $('acAll').onclick=openAllAccess;
  $('acBeta').onclick=openBeta;
}
function openBeta(){
  modal(`<h2 id="mdTitle">Redeem a beta code</h2><p class="small">A beta code is a special code from PharmDigit that gives you free access for a limited time. Your code decides which apps and question banks are included.</p>
    <p class="small" style="border-left:3px solid #d97706;padding:2px 0 2px 12px;margin:10px 0 14px"><b>This is not a coupon or discount code.</b> To use a coupon code, choose a plan first. You can enter the code in the <b>Discount code</b> box before you enter your payment information.</p>
    <label class="field">Beta code<input id="bCode" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40"></label>
    <div class="err" id="bErr" role="alert"></div>
    <div class="actions"><button class="btn primary" id="bGo">Redeem code</button></div>`);
  $('bGo').onclick=async()=>{ const code=$('bCode').value.trim().toUpperCase(), er=$('bErr'), b=$('bGo');
    if(!/^[A-Z0-9_-]{3,40}$/.test(code)){ er.textContent='Enter the beta code exactly as you received it.'; return; }
    b.disabled=true; b.textContent='Checking…';
    try{ const r=await API.redeemBeta(code); closeModal(); toast('Beta access is on'+(r&&r.expiresAt?' until '+dstr(toMs(r.expiresAt)):'')+'.'); }
    catch(e){ er.textContent=errText(e); b.disabled=false; b.textContent='Redeem code'; } };
}

/* ---------------- User guide & disclaimer ---------------- */
function openGuide(section){
  const A=CONFIG.AMOUNT;
  modal(`<h2 id="mdTitle">User guide</h2>
  <p class="muted">How to use PharmacyQBank, plus the disclaimer. <button class="linkbtn" id="gJump">Jump to disclaimer ↓</button></p>
  <div class="guide">
    <h3>1 · Choose a question bank</h3>
    <p>The home page has nine banks: PharmDosage, PharmCalculation, PharmBiochem, PharmAction, PharmAction Advanced, PharmPK, PharmTherapy, PharmLaw and PharmRx. Each card shows which PharmD year and courses it fits. Click a card to open that bank.</p>

    <h3>2 · Build a test</h3>
    <ol>
      <li><b>Chapters</b>: tick one or more chapters, or use <b>Select all</b>. Nothing is selected at the start.</li>
      <li><b>Level / question type</b>: all levels, a single level, or <b>What went wrong?</b> (error-spotting questions, in the banks that have them). In PharmLaw, choose the exam style instead: MPJE® (4 choices) or Uniform MPJE® (3 choices).</li>
      <li><b>Questions from</b>: All, <b>Unused</b> (not yet answered), <b>Incorrect</b> (answered wrong last time) or <b>Flagged</b>.</li>
      <li><b>Number of questions</b>: 10, 20, 40, 75, All, or type your own number.</li>
      <li><b>Mode</b>: <b>Tutor</b> shows the answer and explanation after each question, with no time limit. <b>Timed exam</b> gives 1.5 minutes per question and shows answers at the end, like the NAPLEX®.</li>
    </ol>
    <p>The bar at the bottom summarizes your choices. Click <b>Start test</b>.</p>

    <h3>3 · Answer questions</h3>
    <ul>
      <li>Click an answer, or press <b>A–H</b> or <b>1–8</b> on the keyboard. <b>Enter</b> submits or goes to the next question.</li>
      <li>“Select all that apply” questions accept more than one answer. Calculation questions take a number; the unit is shown next to the box.</li>
      <li><b>⚑ Flag</b> marks a question to review later. In timed mode, the numbered grid lets you jump between questions.</li>
      <li><b>End test</b> (click twice) finishes early. In tutor mode only the questions you submitted are scored; in timed mode unanswered questions count as incorrect.</li>
      <li>Answer choices are shuffled each time, so remember the answer, not its letter.</li>
    </ul>

    <h3>4 · Results and review</h3>
    <p>After a test you see your score, time per question and a breakdown by chapter. <b>Review all</b> or <b>Review incorrect</b> shows each question with your answer, the correct answer and the explanation. Use <b>Report a problem with this question</b> if you think something is wrong.</p>

    <h3>5 · My performance</h3>
    <p>Each bank has a <b>My performance</b> tab: overall accuracy, questions answered, tests taken, average time, accuracy by chapter (click a chapter to practice it) and by level, and your recent tests with a Review button. Progress is saved in this browser on this device. Clearing your browser data, or switching browsers or devices, starts your progress fresh.</p>

    <h3>6 · Free questions and passes</h3>
    <ul>
      <li>Every bank has <b>${CONFIG.FREE_PER_BANK} free questions</b> from two chapters marked <b>Free</b>. No account is needed.</li>
      <li>A pass unlocks every question in a bank: <b>Semester ${money(A.single.semester)}</b> (6 months) or <b>Annual ${money(A.single.annual)}</b> (12 months).${BANKS.every(b=>soldAlone(b.id))?'':` ${BANKS.filter(b=>!soldAlone(b.id)).map(b=>b.name).join(', ')} ${BANKS.filter(b=>!soldAlone(b.id)).length>1?'are':'is'} currently available with the all-banks pass.`} The <b>All ${BANKS.length} banks</b> pass is ${money(A.all.semester)} per semester or ${money(A.all.annual)} per year.</li>
      <li>Passes are one-time payments with no auto-renewal. Buying again adds the new time to the end of your current pass.</li>
      <li>After you buy, a green bar in each bank shows how many days you have left. It turns amber in the last 14 days.</li>
      <li>An active pass for a full PharmDigit app (or beta access) also unlocks that bank here.</li>
    </ul>

    <h3>7 · Account, sign-in and beta codes</h3>
    <ul>
      <li>You only need to sign in to buy a pass. Use the same email and password as your other PharmDigit apps, or create a free account.</li>
      <li>Your email must be verified before you can buy. Check your inbox (and Junk or Spam) for the verification link.</li>
      <li>Payments are processed securely by Stripe. PharmDigit never sees your card number.</li>
      <li><b>Account</b> shows the time left on each bank, lets you redeem a beta code, and signs you out.</li>
    </ul>

    <h3>Privacy</h3>
    <p>PharmacyQBank uses Google Analytics to count visits and see which pages are used, so we can improve the site. It does not collect your answers or your name. Sign-in and payments are handled by Firebase and Stripe. Your test progress is saved in this browser.</p>

    <h3>8 · Help</h3>
    <p>Questions, problems or a pass that did not unlock? Email <a href="mailto:${CONFIG.SUPPORT}">${CONFIG.SUPPORT}</a> and include the email you used to sign in (and your Stripe receipt for payment issues). Full learning modules, study guides and flashcards are on <a href="https://www.pharmdigit.com" target="_blank" rel="noopener">pharmdigit.com</a>.</p>

    <h3 id="gDisc">Disclaimer</h3>
    <div class="disc">
      <p><b>For education only.</b> PharmacyQBank is a study tool for pharmacy students and graduates. It is not medical advice and must not be used to make decisions about the care of any patient. Always rely on current official product labeling, clinical guidelines, institutional policies and the professional judgment of a licensed pharmacist or prescriber.</p>
      <p><b>Accuracy.</b> Questions and explanations are written and reviewed carefully, but drug information and guidelines change and errors can occur. Content is provided “as is,” without warranty of any kind. Please report suspected errors to ${CONFIG.SUPPORT}.</p>
      <p><b>Pharmacy law.</b> PharmLaw questions are for exam study and are not legal advice. Federal and state laws and rules change often. Each question shows its source and review date; confirm the current rule with the CFR/USC, your state board of pharmacy and NABP before relying on it.</p>
      <p><b>No exam guarantee.</b> Using PharmacyQBank does not guarantee any grade, course result or licensing-exam outcome. Questions are written to be NAPLEX®- and MPJE®-style and are not actual exam questions.</p>
      <p><b>Not affiliated.</b> PharmacyQBank and PharmDigit are independent and are not affiliated with, sponsored by or endorsed by the National Association of Boards of Pharmacy (NABP) or any school or college of pharmacy. NAPLEX® and MPJE® are registered trademarks of NABP.</p>
      <p><b>Personal use.</b> Passes are for one person. Copying, sharing or redistributing questions is not permitted.</p>
      <p><b>Limitation of liability.</b> To the extent permitted by law, PharmDigit is not liable for any loss or harm arising from the use of, or reliance on, this content.</p>
    </div>
  </div>
  <div class="actions"><button class="btn primary" id="gOk">Got it</button></div>`);
  $('modal').querySelector('.box').classList.add('wide');
  $('gOk').onclick=closeModal;
  const jump=()=>{ const d=$('gDisc'); if(d) d.scrollIntoView({block:'start'}); };
  $('gJump').onclick=jump;
  if(section==='disclaimer') setTimeout(jump,30);
}
document.querySelectorAll('[data-guide]').forEach(b=>b.onclick=()=>openGuide());
document.addEventListener('click',e=>{ const x=e.target.closest('[data-guide-disc]'); if(x){ e.preventDefault(); openGuide('disclaimer'); } });

document.querySelectorAll('[data-signin]').forEach(b=>b.onclick=()=> ST.user ? openAccount() : openSignIn());
document.querySelectorAll('[data-allpass]').forEach(b=>b.onclick=openAllAccess);
document.addEventListener('click',e=>{ const x=e.target.closest('[data-extend]'); if(x) openUnlock(x.dataset.extend); });
if(TEST){ $('banner').textContent='TEST MODE · sign-in and payments are simulated in this browser'; $('banner').classList.remove('hidden'); } else $('banner').classList.add('hidden');
refreshAuth();
API.init().then(handleReturn).catch(e=>{
  console.warn('Firebase failed to load',e); ST.offline=true; refreshAuth();
  const bn=$('banner'); bn.classList.remove('hidden'); bn.textContent='Can’t connect to PharmDigit right now. Free questions still work; sign-in and purchases will be back shortly.';
});
route();
