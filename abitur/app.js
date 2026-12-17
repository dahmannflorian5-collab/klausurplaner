(()=>{
'use strict';
const SB_URL='https://waxijjoxvsswxjwykrpx.supabase.co';
const SB_KEY='sb_publishable_gOVyxC517sZPaXL3kU5UoQ_l1kJ3akY';
const sb=supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
const $=s=>document.querySelector(s);
const app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MIN_PRO_BE=3;
const AMP=['neu','rot','gelb','gruen'];
const AMPT={neu:'noch nicht bewertet',rot:'muss ich lernen',gelb:'unsicher',gruen:'sitzt'};
let user=null,FACH=[],D={},S=null;           // D[fach]=Daten, S=Zustand des aktuellen Fachs
let F={teil:'all',jahr:'all',block:null,status:'all',lb:0,q:''};

function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2600)}
const dur=be=>{const m=be*MIN_PRO_BE;return m>=120?`${Math.floor(m/60)} h ${m%60?(m%60)+' min':''}`.trim():m+' min'};

/* ---------- Daten ---------- */
async function getJSON(u){const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw new Error(u+' '+r.status);return r.json()}
async function loadFach(id){
  if(D[id])return D[id];
  const d=await getJSON('data/'+id+'.json');
  d.T=d.tasks.filter(t=>t.part!=='M');
  d.byId=Object.fromEntries(d.tasks.map(t=>[t.id,t]));
  d.lbOf=t=>[...new Set((t.blocks||[]).map(b=>b[0]))];
  d.lbT={};d.blkN={};
  d.T.forEach(t=>{d.lbOf(t).forEach(n=>(d.lbT[n]=d.lbT[n]||[]).push(t));(t.blocks||[]).forEach(([l,b])=>{const k=l+'.'+b;d.blkN[k]=(d.blkN[k]||0)+1})});
  d.lb=n=>d.lbs.find(l=>l.n===n);
  return D[id]=d;
}
async function loadState(fach){
  if(S&&S.fach===fach)return S;
  const q=t=>sb.from(t).select('*').eq('fach',fach);
  const [p,e,n,a,f]=await Promise.all([q('abi_fortschritt'),q('abi_eigene').order('created_at'),q('abi_lb_notizen'),q('abi_ampel'),q('abi_dateien').order('created_at')]);
  for(const r of [p,e,n,a,f])if(r.error)throw r.error;
  S={fach,prog:{},eigene:e.data,lbn:{},ampel:{},files:f.data};
  p.data.forEach(r=>S.prog[r.aufgabe]=r);
  n.data.forEach(r=>S.lbn[r.lb]=r);
  a.data.forEach(r=>S.ampel[r.thema]=r.status);
  return S;
}
const pr=id=>S.prog[id]||{done:false,note:''};
async function setProg(id,patch){
  const cur={...pr(id),...patch};S.prog[id]=cur;
  const {error}=await sb.from('abi_fortschritt').upsert({user_id:user.id,fach:S.fach,aufgabe:id,done:!!cur.done,note:cur.note||'',updated_at:new Date().toISOString()},{onConflict:'user_id,fach,aufgabe'});
  if(error)toast('Speichern fehlgeschlagen: '+error.message);
}
const timers={};
function debounce(key,fn,ms=700){clearTimeout(timers[key]);timers[key]=setTimeout(fn,ms)}

/* ---------- Hilfen ---------- */
const taskLabel=t=>t.part==='A'?(t.label||'Teil A'):'Aufgabe '+t.label;
const taskTitle=(d,t)=>{
  if(t.part==='A')return t.title||t.text.split('\n')[0].slice(0,90);
  const m=d.byId[t.main];const first=t.text.split('\n').find(x=>x.trim()&&!/^Aufgabe\s+[\d.]+/.test(x.trim()))||t.text;
  return (m&&m.title?m.title+': ':'')+first.trim().slice(0,110);
};
const enc=encodeURIComponent;
const href=(...p)=>'#/'+p.join('/');
const stats=(d,lbN)=>{const L=lbN?d.lbT[lbN]||[]:d.T;const done=L.filter(t=>pr(t.id).done).length;return {n:L.length,done,pct:L.length?Math.round(done/L.length*100):0}};

function filesFor(typ,ref){return S.files.filter(f=>f.typ===typ&&f.ref===ref)}
function filesHTML(typ,ref){
  const fl=filesFor(typ,ref);
  return `<div class="files" data-typ="${esc(typ)}" data-ref="${esc(ref)}">${fl.map(f=>`<div class="file"><span title="${esc(f.name)}">${esc(f.name)}</span><button class="btn" data-act="openfile" data-id="${esc(f.id)}" type="button">Öffnen</button><button class="btn danger" data-act="delfile" data-id="${esc(f.id)}" type="button">Löschen</button></div>`).join('')}</div>
  <div class="row" style="margin-top:10px"><label class="btn"><input type="file" multiple accept="application/pdf,image/*,.txt,.md" data-act="upload" data-typ="${esc(typ)}" data-ref="${esc(ref)}" hidden>Lösung hochladen</label></div>`;
}
async function uploadFiles(inp){
  const typ=inp.dataset.typ,ref=inp.dataset.ref;let ok=0;
  for(const f of inp.files){
    const safe=f.name.replace(/[^\w.\-]+/g,'_').slice(-80);
    const path=`${user.id}/${S.fach}/${typ}/${crypto.randomUUID()}-${safe}`;
    const up=await sb.storage.from('abi').upload(path,f,{contentType:f.type||'application/octet-stream'});
    if(up.error){toast('Upload fehlgeschlagen: '+up.error.message);continue}
    const ins=await sb.from('abi_dateien').insert({fach:S.fach,typ,ref,pfad:path,name:f.name,groesse:f.size}).select().single();
    if(ins.error){toast('Eintrag fehlgeschlagen: '+ins.error.message);await sb.storage.from('abi').remove([path]);continue}
    S.files.push(ins.data);ok++;
  }
  inp.value='';
  if(ok){toast(ok+(ok>1?' Dateien':' Datei')+' gespeichert');render()}
}
async function openFile(id){
  const f=S.files.find(x=>x.id===id);if(!f)return;
  const {data,error}=await sb.storage.from('abi').createSignedUrl(f.pfad,3600);
  if(error)return toast('Öffnen fehlgeschlagen');
  window.open(data.signedUrl,'_blank','noopener');
}
async function delFile(id){
  const f=S.files.find(x=>x.id===id);if(!f||!confirm('„'+f.name+'“ löschen?'))return;
  await sb.storage.from('abi').remove([f.pfad]);
  const {error}=await sb.from('abi_dateien').delete().eq('id',id);
  if(error)return toast('Löschen fehlgeschlagen');
  S.files=S.files.filter(x=>x.id!==id);render();
}

/* ---------- Ansichten ---------- */
function login(msg){
  $('#logout').hidden=true;$('#who').textContent='';
  app.innerHTML=`<div class="login"><div class="panel"><h1 style="font-size:26px">Road to Abitur</h1><p class="lead" style="margin-bottom:14px">Bitte anmelden. Es ist dasselbe Konto wie beim Klausurplaner.</p>
  <form id="lf" method="post" onsubmit="return false"><label class="f" for="em">E-Mail</label><input id="em" type="email" autocomplete="username" required>
  <label class="f" for="pw">Passwort</label><input id="pw" type="password" autocomplete="current-password" required>
  <p class="err" id="er">${esc(msg||'')}</p><button class="btn pri" type="submit">Anmelden</button></form></div></div>`;
  $('#lf').onsubmit=async e=>{e.preventDefault();$('#er').textContent='';
    const {error}=await sb.auth.signInWithPassword({email:$('#em').value.trim(),password:$('#pw').value});
    if(error){$('#er').textContent='Anmeldung fehlgeschlagen: '+error.message;return}
    await boot();};
}
async function viewHome(){
  FACH=FACH.length?FACH:await getJSON('data/faecher.json');
  app.innerHTML=`<section class="hero"><h1>Road to Abitur</h1><p class="lead">Wähle ein Prüfungsfach. Wirtschaft ist fertig aufgebaut, die anderen Fächer folgen, sobald die Prüfungsaufgaben da sind.</p></section>
  <div class="grid fgrid">${FACH.map(f=>`<${f.aktiv?'a':'div'} class="card ${f.aktiv?'':'off'}" style="--c:${f.farbe}" ${f.aktiv?`href="${href('f',f.id)}"`:''}>
    ${f.aktiv?'':'<span class="pill soon">in Vorbereitung</span>'}
    <div class="ic">${esc(f.name.slice(0,2))}</div><h3>${esc(f.name)}</h3><p>${esc(f.sub)}</p>
    <div class="foot"><span>${esc(f.art)}</span></div></${f.aktiv?'a':'div'}>`).join('')}</div>`;
}
async function viewFach(id){
  const d=await loadFach(id);await loadState(id);
  const f=FACH.find(x=>x.id===id);const all=stats(d);const eig=S.eigene.length;
  const amp={neu:0,rot:0,gelb:0,gruen:0};
  d.lbs.forEach(l=>l.blocks.forEach((b,bi)=>b.items.forEach((it,ii)=>amp[S.ampel[`${l.n}.${bi}.${ii}`]||'neu']++)));
  app.innerHTML=`<div class="crumbs"><a href="#/">Fächer</a> › ${esc(f.name)}</div>
  <h1>${esc(f.name)}</h1><p class="lead">${esc(f.sub)}. Sechs Lernbereiche, ${d.T.length} Aufgaben aus den Abiturprüfungen ${Object.keys(d.pdfs)[0]} bis 2024-25.</p>
  <h2>Lernbereiche</h2>
  <div class="grid">${d.lbs.map(l=>{const s=stats(d,l.n);return `<a class="card" style="--c:${l.col}" href="${href('f',id,'lb',l.n)}"><div class="ic">LB ${l.n}</div><h3>${esc(l.title)}</h3><p>${l.blocks.length} Themenblöcke, kam in ${l.b} von 30 langen Aufgaben vor</p><div class="bar"><b style="width:${s.pct}%"></b></div><div class="foot"><span>${s.n} Aufgaben</span><span>${s.done} gelöst</span></div></a>`}).join('')}</div>
  <h2>Extras</h2>
  <div class="extras"><button type="button" data-act="random">Zufallsaufgabe<small>zieht eine offene Aufgabe</small></button>
  <a href="${href('f',id,'alle')}">Alle Aufgaben<small>${d.T.length} Stück, mit Filter und Suche</small></a>
  <a href="${href('f',id,'rahmen')}">Prüfungsrahmen 2027<small>Aufbau, Hilfsmittel, Zeit</small></a></div>
  <h2>Dein Stand</h2>
  <div class="stand"><div class="ring" style="--p:${all.pct}"><span>${all.pct} %</span></div><div>
  <p style="margin:0 0 10px">${all.done} von ${all.n} Aufgaben gelöst${eig?`, ${eig} eigene Aufgaben`:''}. Lernampel: ${amp.gruen} sitzt, ${amp.gelb} unsicher, ${amp.rot} muss ich lernen, ${amp.neu} noch offen.</p>
  <div class="lbbars">${d.lbs.map(l=>{const s=stats(d,l.n);return `<div><span>LB ${l.n}</span><i><b style="width:${s.pct}%;background:${l.col}"></b></i><span>${s.done}/${s.n}</span></div>`}).join('')}</div></div></div>`;
}
function viewRahmen(id){
  const d=D[id];
  app.innerHTML=`<div class="crumbs"><a href="#/">Fächer</a> › <a href="${href('f',id)}">${esc(d.name)}</a> › Prüfungsrahmen</div><h1>Prüfungsrahmen 2027</h1>
  <p class="lead">Stand deiner Angaben. Ob die Formelsammlung 2027 beiliegt, ist noch offen.</p>
  ${d.rahmen.map(([k,v])=>`<div class="panel"><b>${esc(k)}</b><br><span style="color:var(--mut)">${esc(v)}</span></div>`).join('')}`;
}
function taskRow(d,t){
  const l=d.lb(d.lbOf(t)[0]);const done=pr(t.id).done;
  return `<a class="task ${done?'done':''}" style="--c:${l?l.col:'#6a8dff'}" href="${href('f',S.fach,'a',enc(t.id))}"><span class="ck"></span><div><div class="tt">${esc(taskTitle(d,t))}</div><div class="tm"><span class="pill">${esc(t.y)}</span><span class="pill">${t.part==='A'?'Teil A':'Teil B'}</span><span class="pill">${esc(taskLabel(t))}</span>${d.lbOf(t).map(n=>`<span class="pill c" style="--c:${d.lb(n).col}">LB ${n}</span>`).join('')}</div></div><div class="tz">${t.be} BE<br>${dur(t.be)}</div></a>`;
}
function filterTasks(d,L){
  const q=F.q.trim().toLowerCase();
  return L.filter(t=>(F.teil==='all'||t.part===F.teil)&&(F.jahr==='all'||t.y===F.jahr)&&(F.status==='all'||(F.status==='done')===!!pr(t.id).done)
    &&(F.block==null||(t.blocks||[]).some(b=>b[0]+'.'+b[1]===F.block))&&(!F.lb||d.lbOf(t).includes(F.lb))&&(!q||(taskTitle(d,t)+' '+t.text).toLowerCase().includes(q)));
}
function filterBar(d,withLb){
  const years=[...new Set(d.T.map(t=>t.y))].sort();
  const ch=(k,v,t)=>`<button class="chip ${F[k]===v?'on':''}" data-act="flt" data-k="${k}" data-v="${esc(v)}" type="button">${esc(t)}</button>`;
  return `<div class="chips">${ch('teil','all','Alle')}${ch('teil','A','Teil A')}${ch('teil','B','Teil B')}<span style="width:10px"></span>${ch('status','all','Alle Stände')}${ch('status','open','Offen')}${ch('status','done','Gelöst')}</div>
  <div class="chips">${ch('jahr','all','Alle Jahre')}${years.map(y=>ch('jahr',y,y)).join('')}</div>
  ${withLb?`<div class="chips">${ch('lb',0,'Alle LB')}${d.lbs.map(l=>ch('lb',l.n,'LB '+l.n)).join('')}</div>`:''}`;
}
function listHTML(d,L,eigene){
  const f=filterTasks(d,L);
  const eg=(eigene||[]).filter(e=>F.teil==='all'&&F.jahr==='all'&&(F.status==='all'||(F.status==='done')===!!e.done)&&(F.block==null||F.block===e.lb+'.'+e.block));
  return `<p style="color:var(--mut);font-size:13px">${f.length} Aufgaben${eg.length?` und ${eg.length} eigene`:''}</p><div class="tasks">${f.map(t=>taskRow(d,t)).join('')}${eg.map(e=>`<a class="task ${e.done?'done':''}" style="--c:${d.lb(e.lb)?.col||'#6a8dff'}" href="${href('f',S.fach,'e',e.id)}"><span class="ck"></span><div><div class="tt">${esc(e.titel||'Eigene Aufgabe')}</div><div class="tm"><span class="pill">eigene</span></div></div><div class="tz">${e.be?e.be+' BE<br>'+dur(e.be):''}</div></a>`).join('')}</div>`;
}
async function viewLB(id,n){
  const d=await loadFach(id);await loadState(id);const l=d.lb(n);if(!l)return await viewHome();
  const s=stats(d,n);
  app.innerHTML=`<div class="crumbs"><a href="#/">Fächer</a> › <a href="${href('f',id)}">${esc(d.name)}</a> › LB ${n}</div>
  <div class="lbhead" style="--c:${l.col}"><div class="ic">LB ${n}</div><div><h1 style="margin:0;font-size:clamp(22px,4vw,32px)">${esc(l.title)}</h1>
  <div class="row" style="margin-top:6px"><span class="pill">${s.n} Aufgaben</span><span class="pill">${s.done} gelöst</span><span class="pill">kam in ${l.b} von 30 langen Aufgaben vor</span><span class="pill">Teil A: ${esc(l.a)}</span></div></div></div>
  <h2>Themen</h2>
  ${l.blocks.map((b,bi)=>`<details class="blk" style="--c:${l.col}" ${bi===0?'open':''}><summary><span>${esc(b.name)}</span><span class="sp"></span><button class="act" data-act="blockfilter" data-k="${n}.${bi}" type="button">passt zu ${d.blkN[n+'.'+bi]||0} Aufgaben</button></summary>
   <div class="items">${b.items.map((it,ii)=>{const k=`${n}.${bi}.${ii}`,st=S.ampel[k]||'neu';return `<div class="it"><button class="dot ${st}" data-act="ampel" data-k="${k}" title="${AMPT[st]}" aria-label="Lernampel: ${AMPT[st]}" type="button"></button><div><b>${esc(it.n)}</b>${it.tags.map(t=>`<span class="tag">${esc(t)}</span>`).join('')}<small>${esc(it.t)}${it.abi.length?' · Abi: '+esc(it.abi.join(', ')):''}</small></div></div>`}).join('')}</div></details>`).join('')}
  <h2 id="aufg">Aufgaben</h2>
  ${F.block&&F.block.startsWith(n+'.')?`<div class="chips"><button class="chip on" data-act="flt" data-k="block" data-v="" type="button">Themenblock: ${esc(l.blocks[+F.block.split('.')[1]].name)} ✕</button></div>`:''}
  ${filterBar(d,false)}
  <div id="tl">${listHTML(d,d.lbT[n]||[],S.eigene.filter(e=>e.lb===n))}</div>
  <div class="row" style="margin-top:14px"><button class="btn" data-act="random" data-lb="${n}" type="button">Zufallsaufgabe aus diesem LB</button><button class="btn" data-act="neweigene" data-lb="${n}" type="button">+ Eigene Aufgabe</button></div>
  <h2>Notizen und Lösungen zum Lernbereich</h2>
  <div class="panel"><textarea id="lbn" data-lb="${n}" placeholder="Notizen zum Lernbereich">${esc((S.lbn[n]||{}).note||'')}</textarea>${filesHTML('lb',String(n))}</div>`;
}
async function viewAlle(id){
  const d=await loadFach(id);await loadState(id);
  app.innerHTML=`<div class="crumbs"><a href="#/">Fächer</a> › <a href="${href('f',id)}">${esc(d.name)}</a> › Alle Aufgaben</div><h1>Alle Aufgaben</h1>
  <input id="sq" type="search" placeholder="Suchen, zum Beispiel Gewinnschwelle" value="${esc(F.q)}" style="margin:12px 0">${filterBar(d,true)}<div id="tl">${listHTML(d,d.T,S.eigene)}</div>`;
  $('#sq').oninput=e=>{F.q=e.target.value;$('#tl').innerHTML=listHTML(d,d.T,S.eigene)};
}
async function viewTask(id,tid){
  const d=await loadFach(id);await loadState(id);const t=d.byId[tid];if(!t)return await viewFach(id);
  const m=d.byId[t.main];const p=pr(t.id);const lbs=d.lbOf(t);const c=(d.lb(lbs[0])||{}).col||'#6a8dff';
  app.innerHTML=`<div class="crumbs"><a href="#/">Fächer</a> › <a href="${href('f',id)}">${esc(d.name)}</a> › ${lbs.map(n=>`<a href="${href('f',id,'lb',n)}">LB ${n}</a>`).join(', ')} › ${esc(t.y)} ${esc(taskLabel(t))}</div>
  <h1 style="font-size:clamp(22px,4vw,32px)">${esc(taskTitle(d,t))}</h1>
  <div class="row" style="margin:10px 0 16px"><span class="pill">${esc(t.y)}</span><span class="pill">${t.part==='A'?'Teil A':'Teil B'} · ${esc(taskLabel(t))}</span><span class="pill">${t.be} BE</span><span class="pill">Richtzeit ${dur(t.be)}</span>${(t.blocks||[]).map(([l,b])=>`<a class="pill c" style="--c:${d.lb(l).col};text-decoration:none" href="${href('f',id,'lb',l)}">LB ${l} · ${esc(d.lb(l).blocks[b].name)}</a>`).join('')}</div>
  ${m&&m.text?`<details class="aus"><summary>Ausgangslage der Gesamtaufgabe</summary><div class="txt" style="margin-top:8px">${esc(m.text)}</div></details>`:''}
  <div class="panel"><div class="txt">${esc(t.text)}</div>${t.ws?'<p style="color:var(--warn);font-size:13px;margin:12px 0 0">Zu dieser Aufgabe gehört eine Grafik oder Tabelle. Sie steht nur im PDF.</p>':''}</div>
  <div class="row"><a class="btn pri" target="_blank" rel="noopener" href="${esc(d.pdfs[t.y])}#page=${t.page}">Prüfung als PDF öffnen (Seite ${t.page})</a><button class="btn" data-act="toggledone" data-id="${esc(t.id)}" type="button">${p.done?'Als offen markieren':'Als gelöst markieren'}</button>
  <span class="grow"></span><span class="timer" id="tm" data-sec="${t.be*MIN_PRO_BE*60}">${t.be*MIN_PRO_BE}:00</span><button class="btn" id="tmb" type="button">Zeit starten</button></div>
  <h2>Notizen</h2><div class="panel"><textarea id="tn" data-id="${esc(t.id)}" placeholder="Eigener Ansatz, Fehler, Merksätze">${esc(p.note||'')}</textarea></div>
  <h2>Deine Lösung</h2><div class="panel">${filesHTML('aufgabe',t.id)}<p style="color:var(--mut);font-size:12.5px;margin:12px 0 0">PDF, Foto oder Textdatei. Die Dateien sind privat und nur mit deinem Login sichtbar.</p></div>`;
  let iv=null;$('#tmb').onclick=()=>{const el=$('#tm');if(iv){clearInterval(iv);iv=null;$('#tmb').textContent='Zeit starten';return}
    let s=+el.dataset.sec;$('#tmb').textContent='Stopp';iv=setInterval(()=>{s--;const a=Math.abs(s);el.textContent=(s<0?'-':'')+Math.floor(a/60)+':'+String(a%60).padStart(2,'0');el.classList.toggle('over',s<0)},1000);window.addEventListener('hashchange',()=>clearInterval(iv),{once:true})};
}
async function viewEigene(id,eid){
  const d=await loadFach(id);await loadState(id);const e=S.eigene.find(x=>x.id===eid);if(!e)return await viewFach(id);
  app.innerHTML=`<div class="crumbs"><a href="#/">Fächer</a> › <a href="${href('f',id)}">${esc(d.name)}</a> › <a href="${href('f',id,'lb',e.lb)}">LB ${e.lb}</a> › Eigene Aufgabe</div><h1 style="font-size:28px">Eigene Aufgabe</h1>
  <div class="panel"><label class="f">Titel</label><input type="text" data-e="${e.id}" data-fld="titel" value="${esc(e.titel)}"><label class="f">Aufgabentext</label><textarea data-e="${e.id}" data-fld="text">${esc(e.text)}</textarea><label class="f">BE (Punkte)</label><input type="number" min="0" max="90" data-e="${e.id}" data-fld="be" value="${e.be??''}"></div>
  <div class="row"><button class="btn" data-act="eigdone" data-id="${e.id}" type="button">${e.done?'Als offen markieren':'Als gelöst markieren'}</button><button class="btn danger" data-act="eigdel" data-id="${e.id}" type="button">Aufgabe löschen</button></div>
  <h2>Notizen</h2><div class="panel"><textarea data-e="${e.id}" data-fld="note">${esc(e.note)}</textarea></div>
  <h2>Deine Lösung</h2><div class="panel">${filesHTML('eigene',e.id)}</div>`;
}

/* ---------- Ereignisse ---------- */
document.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-act]');if(!b||b.tagName==='INPUT')return;const a=b.dataset.act;
  if(a==='flt'){const k=b.dataset.k;let v=b.dataset.v;if(k==='lb')v=+v;if(k==='block'&&!v)v=null;F[k]=v;render();return}
  if(a==='blockfilter'){ev.preventDefault();F.block=b.dataset.k;render();setTimeout(()=>$('#aufg')?.scrollIntoView(),30);return}
  if(a==='ampel'){const k=b.dataset.k;const nx=AMP[(AMP.indexOf(S.ampel[k]||'neu')+1)%4];S.ampel[k]=nx;b.className='dot '+nx;b.title=AMPT[nx];
    const {error}=await sb.from('abi_ampel').upsert({user_id:user.id,fach:S.fach,thema:k,status:nx,updated_at:new Date().toISOString()},{onConflict:'user_id,fach,thema'});if(error)toast('Speichern fehlgeschlagen');return}
  if(a==='toggledone'){await setProg(b.dataset.id,{done:!pr(b.dataset.id).done});render();return}
  if(a==='random'){const d=D[S.fach];const n=+b.dataset.lb||0;const L=(n?d.lbT[n]:d.T).filter(t=>!pr(t.id).done);
    if(!L.length)return toast('Alles gelöst, stark.');const t=L[Math.floor(Math.random()*L.length)];location.hash=href('f',S.fach,'a',enc(t.id));return}
  if(a==='neweigene'){const {data,error}=await sb.from('abi_eigene').insert({fach:S.fach,lb:+b.dataset.lb,titel:'Neue Aufgabe'}).select().single();
    if(error)return toast('Anlegen fehlgeschlagen');S.eigene.push(data);location.hash=href('f',S.fach,'e',data.id);return}
  if(a==='eigdone'){const e=S.eigene.find(x=>x.id===b.dataset.id);e.done=!e.done;await sb.from('abi_eigene').update({done:e.done}).eq('id',e.id);render();return}
  if(a==='eigdel'){if(!confirm('Diese Aufgabe samt Notizen löschen?'))return;const id=b.dataset.id;
    for(const f of S.files.filter(x=>x.typ==='eigene'&&x.ref===id))await sb.storage.from('abi').remove([f.pfad]);
    await sb.from('abi_dateien').delete().eq('typ','eigene').eq('ref',id);await sb.from('abi_eigene').delete().eq('id',id);
    S.files=S.files.filter(x=>!(x.typ==='eigene'&&x.ref===id));const lb=S.eigene.find(x=>x.id===id).lb;S.eigene=S.eigene.filter(x=>x.id!==id);location.hash=href('f',S.fach,'lb',lb);return}
  if(a==='openfile'){openFile(b.dataset.id);return}
  if(a==='delfile'){delFile(b.dataset.id);return}
});
document.addEventListener('change',ev=>{const i=ev.target;if(i.dataset&&i.dataset.act==='upload')uploadFiles(i)});
document.addEventListener('input',ev=>{
  const t=ev.target;
  if(t.id==='tn')debounce('tn',()=>setProg(t.dataset.id,{note:t.value}));
  else if(t.id==='lbn')debounce('lbn',async()=>{const n=+t.dataset.lb;S.lbn[n]={note:t.value};
    const {error}=await sb.from('abi_lb_notizen').upsert({user_id:user.id,fach:S.fach,lb:n,note:t.value,updated_at:new Date().toISOString()},{onConflict:'user_id,fach,lb'});if(error)toast('Speichern fehlgeschlagen')});
  else if(t.dataset&&t.dataset.e){const e=S.eigene.find(x=>x.id===t.dataset.e),f=t.dataset.fld;e[f]=f==='be'?(t.value===''?null:+t.value):t.value;
    debounce('e'+f,async()=>{const {error}=await sb.from('abi_eigene').update({[f]:e[f]}).eq('id',e.id);if(error)toast('Speichern fehlgeschlagen')})}
});
$('#logout').onclick=async()=>{await sb.auth.signOut();user=null;S=null;login()};

/* ---------- Routing ---------- */
let lastKey='';
async function render(){
  if(!user)return;
  const p=location.hash.replace(/^#\/?/,'').split('/').map(decodeURIComponent);
  const key=p.slice(0,3).join('/');
  if(key!==lastKey){F={teil:'all',jahr:'all',block:null,status:'all',lb:0,q:''};lastKey=key}
  try{
    FACH=FACH.length?FACH:await getJSON('data/faecher.json');
    if(p[0]==='f'&&p[1]){
      const id=p[1],r=p[2];
      if(!FACH.find(f=>f.id===id&&f.aktiv))return await viewHome();
      if(!r)return await viewFach(id);
      if(r==='lb')return await viewLB(id,+p[3]);
      if(r==='alle')return await viewAlle(id);
      if(r==='rahmen'){await loadFach(id);return await viewRahmen(id)}
      if(r==='a')return await viewTask(id,p[3]);
      if(r==='e')return await viewEigene(id,p[3]);
      return await viewFach(id);
    }
    return await viewHome();
  }catch(e){console.error(e);app.innerHTML=`<p class="err">Fehler beim Laden: ${esc(e.message||e)}</p>`}
}
window.addEventListener('hashchange',()=>{window.scrollTo(0,0);render()});
async function boot(){
  const {data}=await sb.auth.getSession();
  if(!data.session){user=null;return login()}
  user=data.session.user;S=null;
  const ok=await sb.rpc('abi_ok');
  if(ok.error||ok.data!==true){await sb.auth.signOut();return login('Dieses Konto hat keinen Zugriff auf Road to Abitur.')}
  $('#logout').hidden=false;$('#who').textContent=user.email;
  lastKey='';render();
}
boot();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
