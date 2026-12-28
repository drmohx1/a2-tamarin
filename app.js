/* ===== مذكرة تمارين A2 — تطبيق تفاعلي ===== */
const STORE = 'a1wb.v2';
const app = document.getElementById('app');
const pbar = document.getElementById('pbarFill');
const topTitle = document.getElementById('topTitle');

let UNITS = [];
let STATE = { ex: {}, last: null };
let FLAT = {}; // id -> exercise object

/* ---------- storage ---------- */
function loadState(){
  try{
    const raw = localStorage.getItem(STORE);
    if(raw) STATE = Object.assign(STATE, JSON.parse(raw));
  }catch(e){}
  if(!STATE.ex) STATE.ex = {};
}
function saveState(){
  try{ localStorage.setItem(STORE, JSON.stringify(STATE)); }catch(e){}
}
function setEx(id, st, v){
  STATE.ex[id] = {st:st, v:(v===undefined?null:v), t:Date.now()};
  saveState(); updateProgress();
}

/* ---------- helpers ---------- */
function el(tag, cls, txt){
  const n = document.createElement(tag);
  if(cls) n.className = cls;
  if(txt !== undefined && txt !== null) n.textContent = txt;
  return n;
}
function norm(s){
  return (s||'').toString().toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g,'')      // حركات وتطويل
    .replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
    .replace(/[’'`´]/g,"'")
    .replace(/[.,!?؟،;:"“”«»()\-–—]/g,' ')
    .replace(/\s+/g,' ').trim();
}
function normDe(s){ return norm(s).replace(/ß/g,'ss'); }
function eq(a,b){ return normDe(a) === normDe(b); }
function anyEq(v, list){ return (list||[]).some(x => eq(v,x)); }
function shuffleSeeded(arr, seed){
  const a = arr.slice();
  let s = 0; for(const ch of String(seed)) s = (s*31 + ch.charCodeAt(0)) % 100000;
  const rnd = () => { s = (s*9301 + 49297) % 233280; return s/233280; };
  for(let i=a.length-1;i>0;i--){ const j = Math.floor(rnd()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
  return a;
}


/* ---------- text with automatic direction ---------- */
function autoBlock(txt, cls){
  const d = el('div', cls||'q-auto');
  d.setAttribute('dir','auto');
  d.textContent = txt;
  return d;
}
function hasArabic(s){ return /[\u0600-\u06FF]/.test(String(s)); }
function hasLatin(s){ return /[A-Za-z\u00C0-\u024F]/.test(String(s)); }

/* ---------- progress ---------- */
function unitStats(u){
  const extra = (u.listening && u.listening.questions) ? u.listening.questions.length : 0;
  const total = u.exercises.length + extra;
  let done = 0;
  u.exercises.forEach(e => { const s = STATE.ex[e.id]; if(s && (s.st==='ok'||s.st==='rev')) done++; });
  for(let i=0;i<extra;i++){ const s = STATE.ex['H'+u.unit+'.'+(i+1)]; if(s && (s.st==='ok'||s.st==='rev')) done++; }
  return {total, done, pct: total? Math.round(done/total*100):0};
}
function overallPct(){
  let t=0,d=0;
  UNITS.forEach(u=>{ const s=unitStats(u); t+=s.total; d+=s.done; });
  return t? Math.round(d/t*100):0;
}
function updateProgress(){ pbar.style.width = overallPct()+'%'; }

/* ---------- router ---------- */
function route(){
  const h = location.hash.replace('#','');
  const m = location.pathname.match(/^\/u(\d+)\/?$/);
  if(h === 'solutions') renderSolutions();
  else if(h === 'print') renderPrint();
  else if(m) renderUnit(parseInt(m[1],10));
  else if(/^u\d+$/.test(h)) go('/u' + h.slice(1));
  else renderHome();
  window.scrollTo(0,0);
}
function go(path){
  try{ history.pushState(null,'',path); }catch(e){ location.hash = (path.indexOf('#')>0? path.slice(path.indexOf('#')+1) : ''); }
  route();
}
document.addEventListener('click', function(e){
  const a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
  if(!a) return;
  const href = a.getAttribute('href') || '';
  if(/^#u\d+$/.test(href)){ e.preventDefault(); go('/u' + href.slice(2)); return; }
  if(location.pathname !== '/'){ e.preventDefault(); go('/' + href); }
});
window.addEventListener('hashchange', route);
window.addEventListener('popstate', route);
document.getElementById('homeBtn').onclick = ()=>{ go('/'); };
document.getElementById('solBtn').onclick = ()=>{ if(location.pathname !== '/'){ go('/#solutions'); } else { location.hash='solutions'; } };

/* ---------- home ---------- */
function renderHome(){
  topTitle.textContent = 'تمارين دقائق ألمانية مع ضياء';
  app.innerHTML = '';
  const cover = el('section','cover');
  const flag = el('div','flag');
  flag.innerHTML = '<i></i><i></i><i></i>';
  cover.appendChild(flag);
  cover.appendChild(el('div','sub','دقائق ألمانية مع ضياء'));
  cover.appendChild(el('h1',null,'مذكرة تمارين شاملة'));
  cover.appendChild(el('div','lvl','A2'));
  cover.appendChild(el('p',null,'شرح مبسّط بالعربية، أمثلة ألمانية، وتمارين متنوعة مع تصحيح فوري وحلول موضّحة.'));
  const cta = el('div','cta');
  const b1 = el('a','btn primary', STATE.last? 'أكمل من حيث توقفت' : 'ابدأ من الوحدة الأولى');
  b1.href = '#' + (STATE.last || 'u1');
  const b2 = el('a','btn ghost','كل الحلول'); b2.href = '#solutions';
  const b3 = el('a','btn ghost','طباعة / PDF'); b3.href = '#print';
  cta.appendChild(b1); cta.appendChild(b2); cta.appendChild(b3);
  cover.appendChild(cta);
  app.appendChild(cover);

  app.appendChild(el('h2','sec','الوحدات'));
  app.appendChild(el('div','sec-de','18 Einheiten · A2'));
  const list = el('div','units');
  UNITS.forEach(u=>{
    const s = unitStats(u);
    const a = el('a','ucard'); a.href = '#u'+u.unit;
    const num = el('div','num', String(u.unit));
    const t = el('div','t');
    t.appendChild(el('b',null,u.title_ar));
    t.appendChild(el('span',null,u.title_de||''));
    const ring = el('div','ring'); ring.style.setProperty('--p', s.pct);
    const i = el('i',null, s.pct+'%'); ring.appendChild(i);
    a.appendChild(num); a.appendChild(t); a.appendChild(ring);
    list.appendChild(a);
  });
  app.appendChild(list);

  const fn = el('div','footer-note');
  fn.textContent = 'التمارين مبنية على مذكرة الأستاذ ضياء عبد الله «دقائق ألمانية مع ضياء — A2».';
  app.appendChild(fn);
}

/* ---------- unit ---------- */
function renderUnit(n){
  const u = UNITS.find(x=>x.unit===n);
  if(!u){ history.replaceState(null,'','/'); renderHome(); return; }
  STATE.last = 'u'+n; saveState();
  topTitle.textContent = 'الوحدة '+n+' — '+u.title_ar;
  app.innerHTML = '';

  const head = el('section','unit-head');
  head.appendChild(el('span','n','الوحدة '+n));
  head.appendChild(el('h2',null,u.title_ar));
  if(u.title_de) head.appendChild(el('div','de',u.title_de));
  app.appendChild(head);

  if(u.intro_ar){
    const intro = el('div','intro');
    String(u.intro_ar).split(/\n{2,}/).forEach(p=> intro.appendChild(el('p',null,p)));
    app.appendChild(intro);
  }

  (u.blocks||[]).forEach(b=> app.appendChild(renderBlock(b)));

  if(u.listening) app.appendChild(renderListening(u));

  app.appendChild(el('h2','sec','التمارين'));
  app.appendChild(el('div','sec-de','Übungen'));
  u.exercises.forEach(ex=> app.appendChild(renderExercise(ex, u)));

  const nav = el('div','cta');
  if(n>1){ const p=el('a','btn ghost','الوحدة السابقة'); p.href='#u'+(n-1); nav.appendChild(p); }
  if(n<UNITS.length){ const nx=el('a','btn primary','الوحدة التالية'); nx.href='#u'+(n+1); nav.appendChild(nx); }
  app.appendChild(nav);
  const back = el('a','backlink','← رجوع إلى قائمة الوحدات'); back.href='#';
  app.appendChild(back);
  updateProgress();
}

function renderBlock(b){
  if(b.type==='table'){
    const w = el('div','tbl-wrap');
    const t = el('table','tbl');
    if(b.caption_ar){ const c = el('caption',null,b.caption_ar); t.appendChild(c); }
    if(b.head && b.head.length){
      const tr = el('tr');
      b.head.forEach(h=> tr.appendChild(el('th',null,h)));
      const th = el('thead'); th.appendChild(tr); t.appendChild(th);
    }
    const tb = el('tbody');
    (b.rows||[]).forEach(r=>{
      const tr = el('tr');
      r.forEach((cell,idx)=>{
        const td = el('td', null, cell);
        if(/^[\x00-\x7F\u00C0-\u024F\s]*$/.test(String(cell)) && String(cell).trim() && !/[\u0600-\u06FF]/.test(String(cell)) && idx < (b.head?b.head.length:r.length)-1) td.className='de-cell';
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    t.appendChild(tb); w.appendChild(t); return w;
  }
  if(b.type==='examples'){
    const d = el('div','examples');
    if(b.caption_ar) d.appendChild(el('div','cap',b.caption_ar));
    const ul = el('ul');
    (b.items||[]).forEach(it=>{
      const li = el('li');
      li.appendChild(el('span','de',it.de||''));
      if(it.ar) li.appendChild(el('span','ar',it.ar));
      ul.appendChild(li);
    });
    d.appendChild(ul); return d;
  }
  if(b.type==='note'){
    const d = el('div','note');
    d.appendChild(el('b',null,'ملاحظة: '));
    d.appendChild(document.createTextNode(b.text_ar||''));
    return d;
  }
  return el('div');
}


/* ---------- listening ---------- */
function renderListening(u){
  const L = u.listening;
  const wrap = el('section','listen');
  const h = el('h2','sec','اختبار السماع');
  wrap.appendChild(h);
  wrap.appendChild(el('div','sec-de','Hörverstehen'));
  if(L.title){
    const t = el('div','listen-title'); t.setAttribute('dir','auto'); t.textContent = L.title;
    wrap.appendChild(t);
  }
  const player = el('div','player');
  const audio = document.createElement('audio');
  audio.controls = true;
  audio.preload = 'metadata';
  audio.src = '/' + (L.audio || (u.site + '-' + String(u.unit).padStart(2,'0') + '.mp3')).replace(/^\//,'');
  player.appendChild(audio);
  wrap.appendChild(player);
  const hint = el('div','listen-hint','يمكنك الاستماع أكثر من مرة. اضغط تشغيل ثم أجب عن الأسئلة.');
  wrap.appendChild(hint);

  (L.questions||[]).forEach((q,i)=>{
    const id = 'H'+u.unit+'.'+(i+1);
    const box = el('div','ex listen-q');
    box.id = 'ex-'+id;
    const st = STATE.ex[id];
    if(st && st.st==='ok') box.classList.add('solved');
    if(st && st.st==='rev') box.classList.add('revealed');
    const top = el('div','ex-top');
    top.appendChild(el('span','ex-id', 'ص'+(i+1)));
    top.appendChild(el('span','ex-type','سماع'));
    box.appendChild(top);
    const qd = el('div','q-auto'); qd.setAttribute('dir','auto'); qd.textContent = q.q;
    box.appendChild(qd);
    const fb = el('div','fb');
    const choices = el('div','choices');
    let sel = -1;
    if(st && typeof st.v==='number') sel = st.v;
    const btns = (q.options||[]).map((o,j)=>{
      const b = el('div','choice');
      b.appendChild(el('span','mk'));
      const sp = el('span',null,o); sp.setAttribute('dir','auto');
      b.appendChild(sp);
      b.onclick = ()=>{ sel=j; btns.forEach((x,k)=>x.classList.toggle('sel',k===j)); };
      if(j===sel) b.classList.add('sel');
      choices.appendChild(b); return b;
    });
    box.appendChild(choices);
    const actions = el('div','actions');
    const cbtn = el('button','abtn','تحقق');
    cbtn.onclick = ()=>{
      if(sel<0){ showBad(fb,'اختر إجابة أولاً.'); return; }
      const ok = sel === q.answer;
      btns.forEach((b,j)=>{ b.classList.remove('right','wrong'); if(j===q.answer) b.classList.add('right'); else if(j===sel) b.classList.add('wrong'); });
      if(ok){ showGood(fb,''); setEx(id,'ok',sel); box.classList.add('solved'); box.classList.remove('revealed'); }
      else { showBad(fb,'الإجابة الصحيحة معلّمة بالأخضر. أعد الاستماع وحاول مرة أخرى.'); setEx(id,'no',sel); }
    };
    const sbtn = el('button','abtn alt','شوف الحل');
    sbtn.onclick = ()=>{
      btns.forEach((b,j)=>{ b.classList.remove('wrong'); if(j===q.answer) b.classList.add('right'); });
      showSol(fb, q.options[q.answer], '');
      setEx(id,'rev',q.answer); box.classList.add('revealed'); box.classList.remove('solved');
    };
    actions.appendChild(cbtn); actions.appendChild(sbtn);
    box.appendChild(actions);
    box.appendChild(fb);
    if(st && st.st==='rev'){ btns.forEach((b,j)=>{ if(j===q.answer) b.classList.add('right'); }); showSol(fb, q.options[q.answer], ''); }
    wrap.appendChild(box);
  });
  return wrap;
}

/* ---------- exercises ---------- */
const TYPE_LABEL = {fill:'فراغات',choice:'اختيار',match:'توصيل',order:'ترتيب',write:'إجابة قصيرة',reading:'قراءة',writing:'تعبير'};

function renderExercise(ex, u){
  const box = el('div','ex');
  box.id = 'ex-'+ex.id;
  const st = STATE.ex[ex.id];
  if(st && st.st==='ok') box.classList.add('solved');
  if(st && st.st==='rev') box.classList.add('revealed');

  const top = el('div','ex-top');
  top.appendChild(el('span','ex-id',ex.id));
  top.appendChild(el('span','ex-type',TYPE_LABEL[ex.type]||'تمرين'));
  box.appendChild(top);

  if(ex.prompt_ar && ex.type!=='reading'){
    const q = el('div','ex-q'); q.textContent = ex.prompt_ar; box.appendChild(q);
  }

  const fb = el('div','fb');
  const api = {box, fb, ex};

  if(ex.type==='fill') buildFill(box, ex, fb, u);
  else if(ex.type==='choice') buildChoice(box, ex, fb, u);
  else if(ex.type==='match') buildMatch(box, ex, fb, u);
  else if(ex.type==='order') buildOrder(box, ex, fb, u);
  else if(ex.type==='write') buildWrite(box, ex, fb, u);
  else if(ex.type==='reading') buildReading(box, ex, fb, u);
  else if(ex.type==='writing') buildWriting(box, ex, fb, u);

  box.appendChild(fb);
  return box;
}

function actionRow(box, onCheck, onSolve, checkLabel){
  const a = el('div','actions');
  const c = el('button','abtn', checkLabel||'تحقق');
  c.onclick = ()=> onCheck(c);
  const s = el('button','abtn alt','شوف الحل');
  s.onclick = ()=> onSolve();
  a.appendChild(c); a.appendChild(s);
  box.appendChild(a);
  return {check:c, solve:s};
}

function showGood(fb, msg){
  fb.className='fb show good'; fb.innerHTML='';
  fb.appendChild(el('span','lbl','صح ✓ '));
  fb.appendChild(document.createTextNode(msg||''));
}
function showBad(fb, msg){
  fb.className='fb show bad'; fb.innerHTML='';
  fb.appendChild(el('span','lbl','خطأ ✗ '));
  fb.appendChild(document.createTextNode(msg||'حاول مرة أخرى.'));
}
function showSol(fb, ans, sol){
  fb.className='fb show sol'; fb.innerHTML='';
  fb.appendChild(el('span','lbl','الحل: '));
  const sp = el('span','ans', ans);
  fb.appendChild(sp);
  if(sol){ fb.appendChild(el('span',null,' — ')); fb.appendChild(el('span',null,sol)); }
}

/* fill */
function splitInstruction(q){
  const s = String(q||'');
  const m = s.match(/[A-Za-z_0-9\u00C0-\u024F]/);
  if(!m || m.index === 0) return {inst:'', sent:s};
  const cut = m.index;
  return {inst: s.slice(0,cut).trim(), sent: s.slice(cut)};
}
function buildFill(box, ex, fb, u){
  const sp = splitInstruction(ex.q);
  if(sp.inst){
    const id = el('div','q-inst'); id.setAttribute('dir','auto'); id.textContent = sp.inst;
    box.appendChild(id);
  }
  const parts = sp.sent.split(/_{2,}/);
  const nBlanks = parts.length - 1;
  const inputs = [];
  const wrap = el('div','blank-line');
  wrap.setAttribute('dir','ltr');
  parts.forEach((p,i)=>{
    if(p) wrap.appendChild(el('span','de',p));
    if(i < nBlanks){
      const inp = el('input'); inp.type='text'; inp.autocomplete='off'; inp.spellcheck=false;
      inp.setAttribute('aria-label','فراغ '+(i+1));
      inp.style.width = Math.max(80, Math.min(200, 12*(String((ex.answers||[])[i]||'').length)+40))+'px';
      inp.onkeydown = e=>{ if(e.key==='Enter'){ check(); } };
      inputs.push(inp); wrap.appendChild(inp);
    }
  });
  box.appendChild(wrap);
  const prev = STATE.ex[ex.id];
  if(prev && prev.v && Array.isArray(prev.v)) prev.v.forEach((v,i)=>{ if(inputs[i]) inputs[i].value = v; });

  const A = ex.answers||[];
  const single = nBlanks === 1;
  const accFor = (i)=> single ? (A.every(a=>!Array.isArray(a)) ? A : (A[0]||[])) : (Array.isArray(A[i]) ? A[i] : [A[i]]);
  function check(){
    const vals = inputs.map(i=>i.value);
    const ok = vals.every((v,i)=> anyEq(v, accFor(i))) && vals.every(v=>v.trim()!=='');
    inputs.forEach((inp,i)=>{
      const good = anyEq(vals[i], accFor(i)) && vals[i].trim()!=='';
      inp.classList.toggle('ok', good);
      inp.classList.toggle('bad', !good);
    });
    if(ok){ showGood(fb, ex.sol_ar||''); setEx(ex.id,'ok',vals); box.classList.add('solved'); box.classList.remove('revealed'); }
    else { showBad(fb, 'راجع الفراغات الملوّنة بالأحمر.'); setEx(ex.id,'no',vals); }
  }
  const r = actionRow(box, check, ()=>{
    inputs.forEach((inp,i)=>{ inp.value = (ex.answers||[])[i]||''; inp.classList.remove('bad'); inp.classList.add('ok'); });
    showSol(fb, (ex.answers||[]).join(' / '), ex.sol_ar||'');
    setEx(ex.id,'rev',inputs.map(i=>i.value)); box.classList.add('revealed'); box.classList.remove('solved');
  });
  if(prev && prev.st==='rev'){ showSol(fb,(ex.answers||[]).join(' / '),ex.sol_ar||''); }
}

/* choice */
function buildChoice(box, ex, fb, u){
  if(ex.q){
    const qd = el('div','q-auto'); qd.setAttribute('dir','auto');
    qd.textContent = ex.q; box.appendChild(qd);
  }
  const wrap = el('div','choices');
  const opts = ex.options||[];
  let sel = -1;
  const prev = STATE.ex[ex.id];
  if(prev && typeof prev.v==='number') sel = prev.v;
  const btns = opts.map((o,i)=>{
    const b = el('div','choice');
    b.appendChild(el('span','mk'));
    b.appendChild(el('span',null,o));
    b.onclick = ()=>{
      sel = i;
      btns.forEach((x,j)=> x.classList.toggle('sel', j===i));
    };
    if(i===sel) b.classList.add('sel');
    wrap.appendChild(b); return b;
  });
  box.appendChild(wrap);

  function check(){
    if(sel<0){ showBad(fb,'اختر إجابة أولاً.'); return; }
    const ok = sel === ex.answer;
    btns.forEach((b,i)=>{
      b.classList.remove('right','wrong');
      if(i===ex.answer) b.classList.add('right');
      else if(i===sel) b.classList.add('wrong');
    });
    if(ok){ showGood(fb, ex.sol_ar||''); setEx(ex.id,'ok',sel); box.classList.add('solved'); box.classList.remove('revealed'); }
    else { showBad(fb,'الإجابة الصحيحة معلّمة بالأخضر.'); setEx(ex.id,'no',sel); }
  }
  const r = actionRow(box, check, ()=>{
    btns.forEach((b,i)=>{ b.classList.remove('wrong'); if(i===ex.answer) b.classList.add('right'); });
    showSol(fb, opts[ex.answer], ex.sol_ar||'');
    setEx(ex.id,'rev',ex.answer); box.classList.add('revealed'); box.classList.remove('solved');
  });
  if(prev && prev.st==='rev'){ showSol(fb, opts[ex.answer], ex.sol_ar||''); btns.forEach((b,i)=>{ if(i===ex.answer) b.classList.add('right'); }); }
}

/* match */
function buildMatch(box, ex, fb, u){
  const pairs = ex.pairs||[];
  const lefts = pairs.map((p,i)=>({i, t:p[0]}));
  const rights = shuffleSeeded(pairs.map((p,i)=>({i, t:p[1]})), ex.id);
  const grid = el('div','match');
  const colL = el('div','col'), colR = el('div','col');
  let pick = null; const map = {}; // leftIdx -> rightIdx

  const lEls = {}, rEls = {};
  lefts.forEach((o)=>{
    const d = el('div','mitem l', o.t);
    d.dataset.i = o.i;
    d.onclick = ()=>{ pick = o.i; Object.values(lEls).forEach(x=>x.classList.remove('pick')); d.classList.add('pick'); };
    lEls[o.i]=d; colL.appendChild(d);
  });
  rights.forEach((o)=>{
    const d = el('div','mitem', o.t);
    d.dataset.i = o.i;
    d.onclick = ()=>{
      if(pick===null) return;
      map[pick] = o.i;
      Object.keys(map).forEach(k=>{
        const l = lEls[k], r = rEls[map[k]];
        const taken = Object.values(map).filter(x=>x===map[k]).length;
      });
      render();
    };
    rEls[o.i]=d; colR.appendChild(d);
  });
  grid.appendChild(colL); grid.appendChild(colR); box.appendChild(grid);

  function render(){
    Object.values(lEls).forEach(x=>{ x.classList.remove('done'); x.querySelector('.tag')&&x.querySelector('.tag').remove(); });
    Object.values(rEls).forEach(x=>{ x.classList.remove('done'); x.querySelector('.tag')&&x.querySelector('.tag').remove(); });
    const usedR = {};
    Object.keys(map).forEach(k=>{
      const ri = map[k];
      if(usedR[ri]) return;
      usedR[ri]=true;
      const tag = el('span','tag','↔');
      lEls[k].appendChild(tag); lEls[k].classList.add('done');
      const tag2 = el('span','tag','↔');
      rEls[ri].appendChild(tag2); rEls[ri].classList.add('done');
    });
  }
  function check(){
    const keys = Object.keys(map);
    if(keys.length < pairs.length){ showBad(fb,'وصّل كل العناصر أولاً.'); return; }
    const ok = keys.every(k => Number(map[k]) === Number(k));
    if(ok){ showGood(fb, ex.sol_ar||''); setEx(ex.id,'ok',map); box.classList.add('solved'); box.classList.remove('revealed'); }
    else { showBad(fb,'بعض الوصلات غير صحيحة. اضغط عنصراً في اليمين من جديد لتغيير وصلته.'); setEx(ex.id,'no',map); }
  }
  const r = actionRow(box, check, ()=>{
    Object.keys(map).forEach(k=>delete map[k]);
    pairs.forEach((p,i)=> map[i]=i);
    render();
    const txt = pairs.map(p=>p[0]+' = '+p[1]).join(' · ');
    showSol(fb, txt, ex.sol_ar||'');
    setEx(ex.id,'rev',map); box.classList.add('revealed'); box.classList.remove('solved');
  });
}

/* order */
function buildOrder(box, ex, fb, u){
  const words = ex.words||[];
  const bank = el('div','order-bank');
  const out = el('div','order-out');
  let chosen = [];
  const chips = [];
  const order = shuffleSeeded(words.map((w,i)=>({w,i})), ex.id+'x');
  order.forEach(o=>{
    const c = el('div','chip', o.w);
    c.onclick = ()=>{ chosen.push(o); draw(); };
    c.dataset.i = o.i;
    chips.push(c); bank.appendChild(c);
  });
  box.appendChild(bank); box.appendChild(out);

  function draw(){
    out.innerHTML='';
    chips.forEach(c=>{ c.classList.remove('used'); });
    chosen.forEach((o,idx)=>{
      const c = el('div','chip', o.w);
      c.onclick = ()=>{ chosen.splice(idx,1); draw(); };
      out.appendChild(c);
      const src = chips.find(x=>x.dataset.i===String(o.i));
      if(src) src.classList.add('used');
    });
    if(!chosen.length) out.appendChild(el('span',null,' '));
  }
  draw();

  function check(){
    const s = chosen.map(o=>o.w).join(' ');
    if(!chosen.length){ showBad(fb,'رتّب الكلمات أولاً.'); return; }
    if(eq(s, ex.answer)){ showGood(fb, ex.sol_ar||''); setEx(ex.id,'ok',s); box.classList.add('solved'); box.classList.remove('revealed'); }
    else { showBad(fb,'الترتيب غير صحيح. اضغط كلمة في المربع لإرجاعها.'); setEx(ex.id,'no',s); }
  }
  const r = actionRow(box, check, ()=>{
    const words2 = String(ex.answer||'').split(/\s+/);
    chosen = words2.map(w=>{
      const idx = words.findIndex(x=>eq(x,w));
      return {w:w, i: idx>=0?idx:-1};
    });
    out.innerHTML='';
    chips.forEach(c=>c.classList.add('used'));
    chosen.forEach(w=> out.appendChild(el('div','chip', w.w)));
    showSol(fb, ex.answer, ex.sol_ar||'');
    setEx(ex.id,'rev',ex.answer); box.classList.add('revealed'); box.classList.remove('solved');
  });
}

/* write */
function buildWrite(box, ex, fb, u){
  const ta = el('textarea');
  ta.setAttribute('aria-label','إجابتك');
  ta.placeholder = 'اكتب إجابتك بالألمانية…';
  const prev = STATE.ex[ex.id];
  if(prev && typeof prev.v==='string') ta.value = prev.v;
  box.appendChild(ta);

  function check(){
    const v = ta.value.trim();
    if(!v){ showBad(fb,'اكتب إجابة أولاً.'); return; }
    const accepted = [ex.answer].concat(ex.accept||[]);
    if(anyEq(v, accepted)){ showGood(fb, ex.sol_ar||''); setEx(ex.id,'ok',v); box.classList.add('solved'); box.classList.remove('revealed'); }
    else {
      showBad(fb,'ليست مطابقة للنموذج. قارن إجابتك بالحل أدناه.');
      const d = el('div');
      d.appendChild(el('span','lbl','الإجابة النموذجية: '));
      d.appendChild(el('span','ans', ex.answer||''));
      fb.appendChild(d);
      setEx(ex.id,'no',v);
    }
  }
  const r = actionRow(box, check, ()=>{
    ta.value = ex.answer||'';
    showSol(fb, ex.answer, ex.sol_ar||'');
    setEx(ex.id,'rev',ta.value); box.classList.add('revealed'); box.classList.remove('solved');
  });
}

/* reading */
function buildReading(box, ex, fb, u){
  if(ex.text_de){
    const t = el('div','reading-text');
    String(ex.text_de).split(/\n+/).forEach((p,i)=>{ if(i) t.appendChild(el('br')); t.appendChild(document.createTextNode(p)); });
    box.appendChild(t);
  }
  const qs = ex.questions||[];
  const rows = qs.map((q,i)=>{
    const d = el('div','rq');
    const qq = el('div','qq');
    qq.appendChild(document.createTextNode((i+1)+'. '));
    qq.appendChild(document.createTextNode(q.q_ar||''));
    d.appendChild(qq);
    const inp = el('input'); inp.type='text'; inp.autocomplete='off';
    inp.style.width='100%';
    d.appendChild(inp);
    box.appendChild(d);
    return {q, inp, d};
  });

  function check(){
    let ok = 0;
    rows.forEach(r=>{
      const good = anyEq(r.inp.value, [r.q.answer]);
      r.inp.classList.toggle('ok', good && r.inp.value.trim()!=='');
      r.inp.classList.toggle('bad', !(good && r.inp.value.trim()!==''));
      if(good && r.inp.value.trim()!=='') ok++;
    });
    if(ok===rows.length){ showGood(fb, ex.sol_ar||''); setEx(ex.id,'ok',rows.map(r=>r.inp.value)); box.classList.add('solved'); box.classList.remove('revealed'); }
    else { showBad(fb, 'صحيح '+ok+' من '+rows.length+'. راجع الأسئلة الملوّنة.'); setEx(ex.id,'no',rows.map(r=>r.inp.value)); }
  }
  const r = actionRow(box, check, ()=>{
    rows.forEach(r2=>{ r2.inp.value = r2.q.answer||''; r2.inp.classList.remove('bad'); r2.inp.classList.add('ok'); });
    const txt = rows.map((r2,i)=> (i+1)+') '+r2.q.answer).join('  ·  ');
    showSol(fb, txt, ex.sol_ar||'');
    setEx(ex.id,'rev',rows.map(r2=>r2.inp.value)); box.classList.add('revealed'); box.classList.remove('solved');
  });
}

/* writing */
function buildWriting(box, ex, fb, u){
  const ta = el('textarea');
  ta.style.minHeight='110px';
  ta.placeholder = 'اكتب نصاً قصيراً بالألمانية…';
  const prev = STATE.ex[ex.id];
  if(prev && typeof prev.v==='string') ta.value = prev.v;
  box.appendChild(ta);

  function check(){
    const v = ta.value.trim();
    const words = v? v.split(/\s+/).length : 0;
    if(words < 8){ showBad(fb,'اكتب على الأقل ثماني كلمات. عدد كلماتك الآن: '+words+'.'); return; }
    showGood(fb,'أحسنت. قارن نصّك بالنموذج في «شوف الحل».');
    setEx(ex.id,'ok',v); box.classList.add('solved'); box.classList.remove('revealed');
  }
  const r = actionRow(box, check, ()=>{
    showSol(fb, ex.sample||'', ex.sol_ar||'');
    setEx(ex.id,'rev',ta.value); box.classList.add('revealed'); box.classList.remove('solved');
  });
}

/* ---------- solutions ---------- */
function answerText(ex){
  switch(ex.type){
    case 'fill': return (ex.answers||[]).join(' / ');
    case 'choice': return (ex.options||[])[ex.answer] || '';
    case 'match': return (ex.pairs||[]).map(p=>p[0]+' = '+p[1]).join(' · ');
    case 'order': return ex.answer||'';
    case 'write': return ex.answer||'';
    case 'reading': return (ex.questions||[]).map((q,i)=>(i+1)+') '+q.answer).join('  ·  ');
    case 'writing': return ex.sample||'';
    default: return '';
  }
}
function renderSolutions(){
  topTitle.textContent = 'الحلول';
  app.innerHTML='';
  const h = el('section','unit-head');
  h.appendChild(el('span','n','قسم الحلول'));
  h.appendChild(el('h2',null,'الحلول الكاملة'));
  h.appendChild(el('div','de','Lösungen'));
  app.appendChild(h);
  const intro = el('div','intro');
  intro.appendChild(el('p',null,'كل إجابة هنا مقابلة لرقم التمرين في وحدته. الشرح القصير موجود أيضاً تحت كل تمرين في زر «شوف الحل».'));
  app.appendChild(intro);

  UNITS.forEach(u=>{
    const sec = el('div','sol-unit');
    sec.appendChild(el('h3',null,'الوحدة '+u.unit+' — '+u.title_ar));
    u.exercises.forEach(ex=>{
      const it = el('div','sol-item');
      it.appendChild(el('span','sid',ex.id));
      const body = el('span');
      body.appendChild(el('span','sa',answerText(ex)));
      if(ex.sol_ar){ body.appendChild(el('span','sn',' — '+ex.sol_ar)); }
      it.appendChild(body);
      sec.appendChild(it);
    });
    if(u.listening && u.listening.questions){
      u.listening.questions.forEach((q,i)=>{
        const it = el('div','sol-item');
        it.appendChild(el('span','sid','ص'+(i+1)));
        const body = el('span');
        body.appendChild(el('span','sa', q.options[q.answer]));
        it.appendChild(body);
        sec.appendChild(it);
      });
    }
    app.appendChild(sec);
  });
  const back = el('a','backlink','← رجوع إلى قائمة الوحدات'); back.href='#';
  app.appendChild(back);
}

/* ---------- print ---------- */
function renderPrint(){
  app.innerHTML='';
  UNITS.forEach(u=>{
    const sec = el('section');
    sec.appendChild(el('h2','sec',u.title_ar));
    if(u.title_de) sec.appendChild(el('div','sec-de',u.title_de));
    if(u.intro_ar){ const i=el('div','intro'); String(u.intro_ar).split(/\n{2,}/).forEach(p=>i.appendChild(el('p',null,p))); sec.appendChild(i); }
    (u.blocks||[]).forEach(b=> sec.appendChild(renderBlock(b)));
    u.exercises.forEach(ex=>{
      const box = el('div','ex');
      const top = el('div','ex-top');
      top.appendChild(el('span','ex-id',ex.id));
      box.appendChild(top);
      if(ex.prompt_ar) box.appendChild(el('div','ex-q',ex.prompt_ar));
      if(ex.type==='fill') box.appendChild(el('div','q-de', String(ex.q||'').replace(/_{2,}/g,'________')));
      if(ex.type==='choice') box.appendChild(el('div','q-de', (ex.options||[]).map((o,i)=>'('+(i+1)+') '+o).join('   ')));
      if(ex.type==='order') box.appendChild(el('div','q-de', (ex.words||[]).join(' / ')));
      if(ex.type==='reading' && ex.text_de) box.appendChild(el('div','reading-text',ex.text_de));
      if(ex.type==='reading') (ex.questions||[]).forEach((q,i)=> box.appendChild(el('div','rq',(i+1)+'. '+q.q_ar)));
      if(ex.type==='write'||ex.type==='writing') box.appendChild(el('div','q-de','____________________________________________'));
      sec.appendChild(box);
    });
    app.appendChild(sec);
  });
  app.appendChild(el('h2','sec','الحلول'));
  UNITS.forEach(u=>{
    const s = el('div','sol-unit');
    s.appendChild(el('h3',null,'الوحدة '+u.unit+' — '+u.title_ar));
    u.exercises.forEach(ex=>{
      const it = el('div','sol-item');
      it.appendChild(el('span','sid',ex.id));
      it.appendChild(el('span','sa',answerText(ex)));
      s.appendChild(it);
    });
    app.appendChild(s);
  });
  setTimeout(()=>window.print(), 300);
}

/* ---------- boot ---------- */
async function boot(){
  loadState();
  try{
    const res = await fetch('/units.json', {cache:'no-cache'});
    UNITS = await res.json();
  }catch(e){
    app.innerHTML = '<div class="intro"><p>تعذّر تحميل بيانات التمارين.</p></div>';
    return;
  }
  UNITS.forEach(u=> u.exercises.forEach(e=> FLAT[e.id]=e));
  updateProgress();
  route();
}
boot();
