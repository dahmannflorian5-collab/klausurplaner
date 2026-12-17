// Gemeinsamer Code für index.html (Desktop) und handy.html (Handy).
// Wird nach supabase.js, config.js und spotify.js und vor dem Inline-Script der Seite geladen.
// Alles hier ist global (Top-Level), damit die Seiten-Scripts darauf zugreifen können.
// Seitenspezifisches (Rendering, Layout, Funktionen mit unterschiedlichem Inhalt) bleibt in der jeweiligen HTML-Datei.

const $ = id => document.getElementById(id);
const H = 56, START = 7, HOURS = 13;
const CLAUDE = 'https://claude.ai/project/01a1ee5f-b344-73e1-b6c3-105888915370';
const ANW = 'https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=qt0rsct5QUSy5N_CVo4cL3rgETMB10BLpgFf5TwfFoZUM0JPNVNLM1BGWFA0SjZFR1UyNUVRVThKNSQlQCN0PWcu&origin=QRCode';
const ABI = 'https://dahmannflorian5-collab.github.io/abitur/';
const NAME = 'Florian';
const WD = ['So','Mo','Di','Mi','Do','Fr','Sa'], WDL = ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const MN = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const SUBJ = {Deutsch:'#8e4ec6',Mathe:'#a8692f',Englisch:'#3e63dd',Geschichte:'#c99a00',Ethik:'#d6409f',Informatik:'#0b97b3',Chemie:'#3d9a3d',VBWL:'#0f8a80',Kunst:'#c2562a',Sport:'#e08a1f',Physik:'#5b5bd6'};
const RULES = [[/ethik/i,'Ethik'],[/chemie/i,'Chemie'],[/sport/i,'Sport'],[/englisch/i,'Englisch'],[/kunst/i,'Kunst'],[/volks|betriebs|vbw/i,'VBWL'],[/mathe/i,'Mathe'],[/geschicht/i,'Geschichte'],[/informatik/i,'Informatik'],[/deutsch/i,'Deutsch'],[/spanisch/i,'Spanisch'],[/wirtschaft und recht|^wr\b/i,'WR']];
const TYP = {stunde:['Stunden','#3e63dd'],klausur:['Prüfungen','#e5484d'],aufgabe:['Aufgaben','#3d9a3d'],termin:['Termine','#64748b']};
const ARTEN = {klausur:['Klausur','LK','Test','Kurzkontrolle','Mündliche Prüfung','Präsentation','Komplexe Leistung','Experiment','Rede','VorAbi'], aufgabe:['Hausaufgabe','Abgabe','Aufgabe','Übung'], termin:[]};
const LST = ['LK','Klausur','Abgabe','Präsentation','Komplexe Leistung','Experiment','Rede','VorAbi'];
const ic = k => `<span class="ic"><svg viewBox="0 0 24 24">${I[k]}</svg></span>`;

/* ---------- Hilfsfunktionen ---------- */
const day0 = d => { const x = new Date(d); x.setHours(0,0,0,0); return x; };
const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const mon = d => { const x = day0(d); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
const ymd = d => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
const pd = s => new Date(s + 'T00:00');
const toMin = t => { const [h,m] = t.split(':').map(Number); return h*60 + m; };
const hm = t => t ? String(t).slice(0,5) : '';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kw = d => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const w = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - w); return Math.ceil(((t - Date.UTC(t.getUTCFullYear(),0,1)) / 864e5 + 1) / 7); };
const diff = ds => Math.round((pd(ds) - day0(new Date())) / 864e5);
const rel = n => n === 0 ? 'heute' : n === 1 ? 'morgen' : n === -1 ? 'gestern' : n > 1 ? 'in ' + n + ' Tagen' : 'vor ' + (-n) + ' Tagen';
const dshort = ds => { const d = pd(ds); return d.getDate() + '. ' + MN[d.getMonth()].slice(0,3) + (MN[d.getMonth()].length > 4 ? '.' : ''); };
const subjOf = n => { for (const [r, s] of RULES) if (r.test(n || '')) return s; return n || ''; };
const isGrau = e => !!e && !!(e.grau || e.optional);
const col = e => isGrau(e) ? '#9aa0a8' : e.typ === 'klausur' ? '#e5484d' : e.art === 'Ferien' ? '#2f9e6b' : e.typ === 'termin' ? '#64748b' : SUBJ[e.fach] || '#8b95a3';
const size = b => b > 1e6 ? (b/1e6).toFixed(1).replace('.',',') + ' MB' : Math.max(1, Math.round(b/1e3)) + ' kB';
const lbl = e => e.typ === 'klausur' ? (e.art || 'Klausur') + (e.fach ? ' · ' + e.fach : '') : e.typ === 'aufgabe' ? (e.art || 'Aufgabe') + (e.fach ? ' · ' + e.fach : '') : e.typ === 'stunde' ? 'Stunde' + (e.kurs ? ' · ' + e.kurs : '') : 'Termin';
const ls = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch(e){ return d; } };
const lsw = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch(e){ return false; } };
const lsj = (k, d) => { try { const v = JSON.parse(ls(k, 'null')); return v == null ? d : v; } catch(e){ return d; } };
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random()*16|0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
const dur = e => e.bis ? toMin(e.bis) : toMin(e.von) + (e.typ === 'klausur' ? 60 : 30);
const lessonTitle = p => { const s = subjOf(p.fach); return /^tests?$/i.test(p.fach) ? 'Tests' : s + (/^leistungskurs/i.test(p.fach) ? ' LK' : ''); };

/* ---------- Zustand ---------- */
let sb = null, uid = null, channel = null, started = false, syncing = false, flushing = false, pullTimer = null;
let entries = [], mods = [], files = [], plan = [], dated = [], untisAt = null, settings = {}, outbox = [], news = [], grades = [], finals = [];
let cur = day0(new Date()), view = 'woche', page = 'kal', sel = null, editId = null, fty = 'aufgabe', editMod = null, editPid = null;
let typesOn = {stunde:true, klausur:true, aufgabe:true, termin:true};
const THEMES = ['auto','light','dark'], TL = {auto:'Auto', light:'Hell', dark:'Dunkel'};
let theme = ls('kp-theme', 'auto'); if (!TL[theme]) theme = 'auto';
const mq = matchMedia('(max-width:760px)');
let narrow = mq.matches;
const ck = () => 'kp2-data-' + uid, ok_ = () => 'kp2-outbox-' + uid;

function saveCache(){ lsw(ck(), JSON.stringify({entries, mods, files, plan, dated, untisAt, settings, grades, finals})); lsw(ok_(), JSON.stringify(outbox)); }
function loadCache(){ const c = lsj(ck(), {}); entries = c.entries || []; mods = c.mods || []; files = c.files || []; plan = c.plan || []; dated = c.dated || []; untisAt = c.untisAt || null; settings = c.settings || {}; grades = c.grades || []; finals = c.finals || []; outbox = lsj(ok_(), []); }
function setSync(t){ $('sync').textContent = t; $('sync').hidden = !t; }
let tt;
// Meldung immer sichtbar: liegt ein Dialog offen, kommt sie in den Dialog (sonst verdeckt der Dialog sie)
function toast(m){ const t = $('toast'), d = [...document.querySelectorAll('dialog[open]')].pop(), host = d || document.body; if (t.parentNode !== host) host.appendChild(t); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); }
// Fehlerhaftes Feld rot markieren, hineinspringen und Meldung zeigen; die Markierung verschwindet bei der nächsten Eingabe oder beim Schließen
function bad(id, m){
  const el = $(id); toast(m); if (!el) return;
  const clear = () => el.removeAttribute('aria-invalid');
  el.setAttribute('aria-invalid', 'true'); el.focus();
  el.addEventListener('input', clear, {once: true}); el.addEventListener('change', clear, {once: true});
  const d = el.closest('dialog'); if (d) d.addEventListener('close', clear, {once: true});
}

const normE = r => ({id:r.id, typ:r.typ, titel:r.titel, fach:r.fach || '', art:r.art || '', modul_id:r.modul_id || null, datum:r.datum, von:hm(r.von), bis:hm(r.bis), raum:r.raum || '', thema:r.thema || '', notiz:r.notiz || '', stand:r.stand || 'Nicht begonnen', ergebnis:r.ergebnis || '', done:!!r.done, vorlaeufig:!!r.vorlaeufig, pruefung_id:r.pruefung_id || null});
const normM = r => ({id:r.id, fach:r.fach, name:r.name, von:r.von, bis:r.bis, status:r.status, leistungen:r.leistungen || []});
const rowE = e => ({id:e.id, user_id:uid, typ:e.typ, titel:e.titel, fach:e.fach || null, art:e.art || null, modul_id:e.modul_id || null, datum:e.datum, von:e.von || null, bis:e.bis || null, raum:e.raum || null, thema:e.thema || null, notiz:e.notiz || null, stand:e.stand || null, ergebnis:e.ergebnis || null, done:!!e.done, vorlaeufig:!!e.vorlaeufig, pruefung_id:e.pruefung_id || null});
const rowM = m => ({id:m.id, user_id:uid, fach:m.fach, name:m.name, von:m.von, bis:m.bis, status:m.status, leistungen:m.leistungen});
const modById = id => mods.find(m => m.id === id);

/* ---------- Speichern und Abgleichen ---------- */
const isNet = err => !err.code && /fetch|network|load failed|timeout/i.test(err.message || '');
function queue(op){
  if (op.k === 'plan' && outbox.some(o => o.k === 'plan')) { saveCache(); flush(); return; }
  outbox.push(op); saveCache(); flush();
}
let flushP = null;
function flush(){
  if (!flushP) flushP = doFlush().finally(() => { flushP = null; });
  return flushP;
}
async function doFlush(){
  if (flushing || !sb || !uid) return;
  if (!navigator.onLine){ if (outbox.length) setSync('Offline · wird später abgeglichen'); return; }
  flushing = true;
  if (outbox.length) setSync('Speichere …');
  while (outbox.length){
    const op = outbox[0]; let res;
    try {
      if (op.k === 'up') res = await sb.from(op.t).upsert(op.row);
      else if (op.k === 'del') res = await sb.from(op.t).delete().eq('id', op.id);
      else if (op.k === 'plan') res = await sb.from('planner').upsert({user_id: uid, plan}, {onConflict: 'user_id'});
    } catch(e){ res = {error: {message: String(e && e.message || e)}}; }
    if (res && res.error){
      if (isNet(res.error)){ setSync('Offline · wird später abgeglichen'); break; }
      toast('Nicht gespeichert: ' + res.error.message);
    }
    outbox.shift(); saveCache();
  }
  flushing = false;
  if (!outbox.length) setSync('Auf allen Geräten gesichert');
}
async function pull(){
  if (!sb || !uid || !navigator.onLine) return false;
  await flush(); if (outbox.length) return false;
  try {
    const [a, b, c, d, s, g, fg] = await Promise.all([
      sb.from('entries').select('*'), sb.from('modules').select('*'), sb.from('files').select('*'),
      sb.from('planner').select('plan,dated,untis_synced_at').eq('user_id', uid).maybeSingle(),
      sb.from('user_settings').select('*').eq('user_id', uid).maybeSingle(),
      sb.from('grades').select('*'),
      sb.from('final_grades').select('fach,halbjahr,punkte,updated_at')
    ]);
    const err = [a, b, c, d, s].find(r => r.error);
    if (err){ setSync('Server nicht erreichbar · zeige gespeicherten Stand'); return false; }
    if (outbox.length) return false;
    entries = a.data.map(normE); mods = b.data.map(normM); files = c.data; if (!g.error) grades = g.data.map(normG); if (!fg.error) finals = fg.data.map(r => ({fach: r.fach, halbjahr: r.halbjahr, punkte: +r.punkte}));
    if (d.data){ plan = Array.isArray(d.data.plan) ? d.data.plan : []; dated = Array.isArray(d.data.dated) ? d.data.dated : []; untisAt = d.data.untis_synced_at; }
    else await sb.from('planner').upsert({user_id: uid}, {onConflict: 'user_id'});
    settings = s.data || {};
    saveCache(); render(); if (sel) drawDr(); heroSync();
    setSync('Auf allen Geräten gesichert');
    return true;
  } catch(e){ setSync('Server nicht erreichbar · zeige gespeicherten Stand'); return false; }
}
// Realtime: Änderungen direkt einarbeiten statt alle Tabellen neu zu laden (nur Stundenplan/Einstellungen/Module laden neu)
const RT = {entries: [() => entries, v => entries = v, r => normE(r)], files: [() => files, v => files = v, r => r], grades: [() => grades, v => grades = v, r => normG(r)]};
let rtT = null;
function applyRt(t, p){
  const h = RT[t];
  if (!h || flushing || outbox.length) return schedulePull();
  const list = h[0](), id = (p.new && p.new.id) || (p.old && p.old.id);
  if (!id) return schedulePull();
  if (p.eventType === 'DELETE') h[1](list.filter(x => x.id !== id));
  else { const i = list.findIndex(x => x.id === id), o = h[2](Object.assign({}, i >= 0 ? list[i] : {}, p.new)); if (i >= 0) list[i] = o; else list.push(o); }
  clearTimeout(rtT); rtT = setTimeout(() => { saveCache(); render(); if (sel) drawDr(); }, 150);
}
function schedulePull(){ clearTimeout(pullTimer); pullTimer = setTimeout(() => { if (!flushing && !outbox.length) pull(); }, 600); }
function listen(){
  if (channel || !sb) return;
  channel = sb.channel('kp-' + uid);
  ['entries','modules','files','planner','user_settings','grades','final_grades'].forEach(t => channel.on('postgres_changes', {event: '*', schema: 'public', table: t}, p => applyRt(t, p)));
  channel.subscribe();
}

/* ---------- WebUntis ---------- */
function untisDue(){
  if (!untisAt) return true;
  const last = new Date(untisAt), now = new Date(), t = new Date(); t.setHours(6, 45, 0, 0);
  return now - last > 24 * 36e5 || (now >= t && last < t);
}
const fmtTs = d => new Date(d).toLocaleString('de-DE', {weekday:'short', day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'});
let untisMsg = '';
async function untisSync(force){
  if (!sb || !uid || syncing || !navigator.onLine) return;
  if (!force && !untisDue()) return;
  syncing = true; untisMsg = 'Gleiche mit WebUntis ab …'; if (page === 'std') render();
  try {
    await flush();
    const { data, error } = await sb.functions.invoke('untis-sync', { body: { force: !!force } });
    if (error){ let m = error.message || 'Fehler'; try { const j = await error.context.json(); if (j && j.error) m = j.error; } catch(e){} throw new Error(m); }
    if (data && data.ok === false) throw new Error(data.error || 'Unbekannter Fehler');
    if (data && Array.isArray(data.plan)){ plan = data.plan; if (Array.isArray(data.dated)) dated = data.dated; untisAt = data.syncedAt || new Date().toISOString(); saveCache(); untisMsg = ''; }
    else untisMsg = data && data.skipped ? 'WebUntis: ' + data.skipped : '';
  } catch(e){ untisMsg = 'WebUntis-Abgleich fehlgeschlagen: ' + e.message; }
  finally { syncing = false; render(); }
}

/* ---------- Startbild ---------- */
function showHero(src){
  const old = $('hero').querySelector('img'); if (old) old.remove();
  if (src){ const im = new Image(); im.alt = ''; im.src = src; $('hero').querySelector('svg').after(im); }
  $('hreset').hidden = !src;
}
const blobToData = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
async function heroSync(){
  const p = settings.hero_path || '', have = ls('kp2-heropath-' + uid, '');
  if (p === have){ showHero(p ? ls('kp2-hero-' + uid, '') : ''); return; }
  if (!p){ lsw('kp2-hero-' + uid, null); lsw('kp2-heropath-' + uid, null); showHero(''); return; }
  try {
    const { data, error } = await sb.storage.from('dateien').download(p); if (error) throw error;
    const url = await blobToData(data);
    lsw('kp2-hero-' + uid, url); lsw('kp2-heropath-' + uid, p); showHero(url);
  } catch(e){ /* Bild kommt beim nächsten Mal */ }
}
/* Sonnenstand für Dresden (nach dem bekannten SunCalc-Verfahren) */
const LAT = 51.05, LNG = 13.74, RAD = Math.PI / 180, J1970 = 2440588, J2000 = 2451545, OBL = RAD * 23.4397;
function sunTimes(date){
  const toDays = d => d.valueOf() / 864e5 - 0.5 + J1970 - J2000, fromJ = j => new Date((j + 0.5 - J1970) * 864e5);
  const lw = RAD * -LNG, phi = RAD * LAT, d = toDays(date), n = Math.round(d - 0.0009 - lw / (2 * Math.PI));
  const ds = 0.0009 + lw / (2 * Math.PI) + n, M = RAD * (357.5291 + 0.98560028 * ds);
  const L = M + RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + RAD * 102.9372 + Math.PI;
  const dec = Math.asin(Math.sin(OBL) * Math.sin(L)), noon = J2000 + ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
  const w = Math.acos((Math.sin(-0.833 * RAD) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)));
  const set = J2000 + 0.0009 + (w + lw) / (2 * Math.PI) + n + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
  return { rise: fromJ(noon - (set - noon)), set: fromJ(set) };
}
const hhmm2 = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
function greeting(d){
  const m = d.getHours() * 60 + d.getMinutes();
  return m < 300 ? 'Gute Nacht' : m < 480 ? 'Guten Start in den Tag' : m < 660 ? 'Guten Morgen' : m < 840 ? 'Schönen Mittag' : m < 1080 ? 'Guten Nachmittag' : m < 1320 ? 'Schönen Abend' : 'Gute Nacht';
}
function drawSun(){
  const now = new Date(), t0 = sunTimes(now);
  let day = now >= t0.rise && now <= t0.set, a, b;
  if (day){ a = t0.rise; b = t0.set; }
  else if (now > t0.set){ a = t0.set; b = sunTimes(add(now, 1)).rise; }
  else { a = sunTimes(add(now, -1)).set; b = t0.rise; }
  const f = Math.max(0, Math.min(1, (now - a) / (b - a))), th = Math.PI * f, cx = 130, cy = 118, r = 108;
  const x = cx - r * Math.cos(th), y = cy - r * Math.sin(th);
  const body = day
    ? `<circle cx="${x}" cy="${y}" r="22" fill="#ffd54a" opacity=".22"/><circle cx="${x}" cy="${y}" r="11" fill="#ffd54a"/>`
    : `<circle cx="${x}" cy="${y}" r="20" fill="#f4f1de" opacity=".14"/><circle cx="${x}" cy="${y}" r="10" fill="#f4f1de" mask="url(#mm)"/>`;
  $('sun').innerHTML = `<svg viewBox="0 0 260 140" aria-hidden="true"><defs><mask id="mm"><rect x="0" y="0" width="260" height="140" fill="#fff"/><circle cx="${x + 5}" cy="${y - 4}" r="9" fill="#000"/></mask></defs>
    <path d="M10 ${cy} H250" stroke="rgba(255,255,255,.45)" stroke-width="1"/>
    <path d="M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.5" stroke-dasharray="3 5"/>
    <path d="M${cx - r} ${cy} A${r} ${r} 0 0 1 ${x} ${y}" fill="none" stroke="${day ? '#ffe28a' : '#d9d6f5'}" stroke-width="2.5" stroke-linecap="round"/>${body}
    <text x="${cx - r}" y="${cy + 16}" text-anchor="middle">${day ? '↑ ' : '↓ '}${hhmm2(a)}</text><text x="${cx + r}" y="${cy + 16}" text-anchor="middle">${day ? '↓ ' : '↑ '}${hhmm2(b)}</text></svg>
    <div class="lab"><span class="tm2">${hhmm2(now)}</span><span class="gr">${greeting(now)}, ${NAME}</span></div>`;
  $('sun').setAttribute('aria-label', greeting(now) + ', ' + hhmm2(now) + ' Uhr. ' + (day ? 'Sonnenuntergang ' + hhmm2(b) : 'Sonnenaufgang ' + hhmm2(b)) + ' Uhr.');
}
// Vorbereitungsstand: verknüpfte Übungen (pruefung_id) zur nächsten Prüfung
function prepTxt(nx){
  const u = entries.filter(i => i.pruefung_id === nx.id), d = u.filter(i => i.done).length;
  return u.length ? ` · ${d}/${u.length} Übungen erledigt` : ' · <b>⚠ noch keine Übung geplant</b>';
}
function heroCap(){
  const t = new Date(); drawSun();
  const wk = entries.filter(i => i.typ === 'aufgabe' && !i.done && diff(i.datum) >= 0 && diff(i.datum) < 7).length;
  const nx = entries.filter(i => i.typ === 'klausur' && diff(i.datum) >= 0).sort((a,b) => (a.datum + a.von).localeCompare(b.datum + b.von))[0];
  $('hcap').innerHTML = `<h2>${WDL[t.getDay()]}, ${t.getDate()}. ${MN[t.getMonth()]}</h2><p><span><b>${wk}</b> offene ${wk === 1 ? 'Aufgabe' : 'Aufgaben'} in den nächsten 7 Tagen</span>${nx ? `<span>Nächste Prüfung: <b>${esc(nx.titel)}</b> ${rel(diff(nx.datum))}${prepTxt(nx)}</span>` : ''}</p>`;
}

/* ---------- Tagesschau-Laufband ---------- */
function drawNews(){
  const tk = $('tick'), trk = $('trk');
  if (!news.length){ tk.hidden = true; return; }
  const one = news.map(n => `<a href="${esc(n.url)}" target="_blank" rel="noopener" class="${n.eil ? 'eil' : ''}">${n.dach ? `<b>${esc(n.dach)}</b>` : ''}<span>${esc(n.titel)}</span></a>`).join('');
  trk.innerHTML = one + one.replace(/<a /g, '<a tabindex="-1" aria-hidden="true" ');
  tk.hidden = false;
  requestAnimationFrame(() => { trk.style.setProperty('--dur', Math.max(40, trk.scrollWidth / 2 / 55) + 's'); });
}
async function loadNews(){
  const c = window.KP_CONFIG || {};
  if (!navigator.onLine || !c.SUPABASE_URL) return;
  try {
    const r = await fetch(c.SUPABASE_URL + '/functions/v1/news', { headers: { apikey: c.SUPABASE_KEY } });
    const j = await r.json();
    if (j && j.ok && Array.isArray(j.items) && j.items.length){ news = j.items; lsw('kp2-news', JSON.stringify(news)); drawNews(); }
  } catch(e){ /* Laufband bleibt beim letzten Stand */ }
}

/* ---------- Ereignisse eines Tages ---------- */
function clashes(l){
  return entries.filter(i => i.datum === l.datum && (i.typ === 'klausur' || i.typ === 'aufgabe') &&
    (i.von ? toMin(i.von) < toMin(l.bis) && dur(i) > toMin(l.von) : i.fach && i.fach === l.fach));
}
const infoTxt = l => l.clash.map(c => (c.art || (c.typ === 'aufgabe' ? 'Aufgabe' : 'Prüfung')) + ': ' + c.titel).join(' · ');
function datedRange(){ if (!dated.length || !untisAt) return null; const m = mon(new Date(untisAt)); return [ymd(m), ymd(add(m, 13))]; }
/* ---------- Ferien ---------- */
// Ferien stehen in entries als Termin mit art = 'Ferien'. datum = Starttag, das Ende steht im Titel,
// z. B. „Weihnachtsferien (23.12.2026 – 02.01.2027)“ oder „Winterferien (08.02. – 19.02.2027)“.
// Ohne Zeitraum im Titel (z. B. „Ferientag (Brückentag)“) gilt nur der Starttag.
const FER_RE = /\s*\((\d{1,2})\.(\d{1,2})\.(?:(\d{4}))?\s*[–—-]\s*(\d{1,2})\.(\d{1,2})\.(?:(\d{4}))?\)\s*$/;
function ferienRanges(){
  return entries.filter(e => e.art === 'Ferien' && e.datum).map(e => {
    const t = String(e.titel || ''), m = t.match(FER_RE), start = e.datum;
    let end = start;
    if (m){
      const sy = +start.slice(0, 4);
      let ey = m[6] ? +m[6] : sy;
      let cand = ey + '-' + m[5].padStart(2, '0') + '-' + m[4].padStart(2, '0');
      if (!m[6] && cand < start) cand = (ey + 1) + cand.slice(4); // Jahreswechsel ohne Jahr im Titel
      if (cand >= start) end = cand;
    }
    return {id: e.id, start, end, name: t.replace(FER_RE, '').trim() || 'Ferien', entry: e};
  });
}
const ferienOn = ds => ferienRanges().find(r => ds >= r.start && ds <= r.end) || null;

function lessonsOn(ds){
  const wd = pd(ds).getDay(), rng = datedRange(), useD = rng && ds >= rng[0] && ds <= rng[1], frei = !!ferienOn(ds);
  const tpl = p => ({id:'p' + p.id + '@' + ds, pid:p.id, typ:'stunde', titel:isGrau(p) ? p.fach : lessonTitle(p), fach:subjOf(p.fach), raw:p.fach, kurs:p.kurs || '', lehrer:p.lehrer || '', datum:ds, von:p.von, bis:p.bis, raum:p.raum && p.raum !== '---' ? p.raum : '', untis:!!p.untis, optional:!!p.optional, grau:isGrau(p)});
  const base = useD
    ? dated.filter(x => x.datum === ds && x.von && x.bis).map((x, i) => ({id:'pd' + i + '-' + x.von.replace(':', '') + '@' + ds, typ:'stunde', titel:lessonTitle(x), fach:subjOf(x.fach), raw:x.fach, kurs:x.kurs || '', lehrer:x.lehrer || '', datum:ds, von:x.von, bis:x.bis, raum:x.raum && x.raum !== '---' ? x.raum : '', raumAlt:x.raumAlt || '', untis:true, notiz:x.notiz || '', info:x.info || '', text:x.text || '', vertretung:x.vertretung || '', status:x.status || '', statusDetail:x.statusDetail || ''}))
    : frei ? [] // Ferien: Wochenvorlage ausblenden (echte WebUntis-Stunden mit Datum bleiben oben erhalten)
    : plan.filter(p => p.untis && p.tag === wd && p.von && p.bis).map(tpl);
  const own = plan.filter(p => !p.untis && (p.datum ? p.datum === ds : p.tag === wd) && p.von && p.bis).map(tpl);
  return base.concat(own).map(l => { l.clash = l.status === 'CANCELLED' ? [] : clashes(l); return l; });
}
const LINKS = {Informatik: ['Seite deines Informatik-Lehrers', 'https://docalvers.de/svp/informatik/inf13.html']};
const linkOf = o => o && LINKS[o.fach];
const vl = e => e.vorlaeufig ? ' vl' : '';
const STAT = {CANCELLED:'Entfällt', CHANGED:'Geändert', ADDITIONAL:'Zusatzstunde', SUBSTITUTION:'Vertretung', EXAM:'Prüfung', IRREGULAR:'Geändert'};
function evOn(ds){
  const fer = ferienOn(ds);
  const its = entries.filter(i => i.datum === ds && typesOn[i.typ] && !(fer && i.art === 'Ferien'));
  const les = typesOn.stunde ? lessonsOn(ds) : [];
  // Banner „Ferien“ an jedem Ferientag; id des echten Eintrags, damit Klick/Bearbeiten wie gewohnt funktioniert
  const ban = fer ? [Object.assign({}, fer.entry, {datum: ds, titel: fer.name, von: null, bis: null})] : [];
  return ban.concat(les, its).sort((a,b) => (a.von || '').localeCompare(b.von || ''));
}
function getEv(id){
  if (!id) return null;
  if (id[0] === 'p'){ const k = id.lastIndexOf('@'), ds = id.slice(k + 1); return lessonsOn(ds).find(e => e.id === id) || null; }
  return entries.find(i => i.id === id) || modById(id) || null;
}
const isMod = o => o && o.name !== undefined && o.leistungen !== undefined;
const cbx = e => e.typ === 'aufgabe' ? `<input type="checkbox" class="cb" data-done="${e.id}" ${e.done ? 'checked' : ''} aria-label="Erledigt">` : '';
const tag = e => e.typ === 'klausur' ? `<span class="tag">${esc(e.art || 'Klausur')}</span>` : '';
const isFach = o => !!o && o.__fach !== undefined;
const fachKey = s => ({__fach: s, id: 'fach:' + s, name: s});
const filesOf = o => files.filter(f => isFach(o) ? (!f.entry_id && !f.module_id && f.fach === o.__fach) : isMod(o) ? f.module_id === o.id : f.entry_id === o.id);
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch(e){ return ''; } };

function layout(evs){
  evs.sort((a,b) => a.s - b.s || b.en - a.en);
  let cl = [], lanes = [], end = -1;
  const done_ = () => { cl.forEach(x => x.n = lanes.length); cl = []; lanes = []; };
  for (const x of evs){
    if (cl.length && x.s >= end){ done_(); end = -1; }
    let i = lanes.findIndex(t => t <= x.s);
    if (i < 0){ i = lanes.length; lanes.push(x.en); } else lanes[i] = x.en;
    x.l = i; cl.push(x); end = Math.max(end, x.en);
  }
  done_();
}

/* ---------- Ansichten ---------- */
function modCur(fach){
  const ms = mods.filter(m => m.fach === fach).sort((a,b) => a.von.localeCompare(b.von));
  return ms.find(m => diff(m.von) <= 0 && diff(m.bis) >= 0) || ms.find(m => diff(m.von) > 0) || ms[ms.length - 1];
}
function fileRow(f, rm){
  if (f.url) return `<div class="file"><a class="fl" href="${esc(f.url)}" target="_blank" rel="noopener"><span class="fi lk" style="--fc:#3e63dd">↗</span><div><b>${esc(f.name || hostOf(f.url))}</b><small>${esc(hostOf(f.url) || f.url)}</small></div></a>${rm ? `<button class="icb rmf" data-rmf="${f.id}" aria-label="Link löschen">×</button>` : ''}</div>`;
  const ext = (f.name.split('.').pop() || '').toLowerCase(), img = /^image\//.test(f.mime || '') || /^(jpe?g|png|gif|webp|heic)$/.test(ext);
  const fc = ext === 'pdf' ? '#e5484d' : img ? '#3d9a3d' : /docx?|pages|odt/.test(ext) ? '#3e63dd' : /pptx?|key|odp/.test(ext) ? '#e08a1f' : /xlsx?|csv|numbers/.test(ext) ? '#0f8a80' : '#64748b';
  return `<div class="file"><a class="fl" data-path="${esc(f.path)}" target="_blank" rel="noopener" href="#"><span class="fi" style="--fc:${fc}">${img ? `<img data-thumb="${esc(f.path)}" alt="">` : esc(ext.toUpperCase().slice(0,4))}</span><div><b>${esc(f.name)}</b><small>${size(f.size)}</small></div></a>${rm ? `<button class="icb rmf" data-rmf="${f.id}" aria-label="Datei löschen">×</button>` : ''}</div>`;
}
async function fillLinks(root){
  const as = [...root.querySelectorAll('[data-path]')]; if (!as.length || !sb || !navigator.onLine) return;
  const paths = [...new Set(as.map(a => a.dataset.path))];
  const { data } = await sb.storage.from('dateien').createSignedUrls(paths, 3600);
  if (!data) return;
  const m = {}; data.forEach(d => { if (d.signedUrl) m[d.path] = d.signedUrl; });
  as.forEach(a => { if (m[a.dataset.path]) a.href = m[a.dataset.path]; });
  root.querySelectorAll('[data-thumb]').forEach(i => { if (m[i.dataset.thumb]) i.src = m[i.dataset.thumb]; });
}
const LIMIT = 1024 * 1024 * 1024;

/* ---------- Fächer: Übersichten und Zusammenfassungen ---------- */
let faeSel = null, faeMod = '';
const faeSubs = () => [...new Set(Object.keys(SUBJ).concat(files.filter(f => f.fach).map(f => f.fach)))];
const matOf = s => files.filter(f => (!f.entry_id && !f.module_id && f.fach === s) || (f.module_id && (modById(f.module_id) || {}).fach === s));
function vFae(back){
  if (!faeSel || !faeSubs().includes(faeSel)){
    faeSel = null;
    return back + `<p class="fint">Wähle ein Fach, um Übersichten, Zusammenfassungen und Links zu den Lernbereichen zu sammeln.</p><div class="fgrid">${faeSubs().map(s => { const n = matOf(s).length, m = mods.filter(x => x.fach === s).length;
      return `<button class="fcard" data-fae="${esc(s)}" style="--c:${SUBJ[s] || '#8b95a3'}"><b>${esc(s)}</b><small>${n ? n + (n === 1 ? ' Eintrag' : ' Einträge') : 'Noch leer'}${m ? ' · ' + m + (m === 1 ? ' Modul' : ' Module') : ''}</small></button>`; }).join('')}</div>`;
  }
  const s = faeSel, c = SUBJ[s] || '#8b95a3', ms = mods.filter(m => m.fach === s).sort((a, b) => a.von.localeCompare(b.von)), gen = filesOf(fachKey(s));
  if (faeMod && !ms.some(m => m.id === faeMod)) faeMod = '';
  const empty = '<p class="note" style="color:var(--mut)">Noch nichts hinterlegt.</p>';
  return `<button class="back" data-fae="">‹ Alle Fächer</button><div class="fhd" style="--c:${c}"><span class="pill" style="--c:${c}"><i></i>Fach</span><h2>${esc(s)}</h2>${s === 'VBWL' ? '<a class="btn pri" href="' + ABI + '#/f/wirtschaft" style="margin-top:10px;text-decoration:none">Road to Abitur öffnen ›</a>' : ''}</div>
    <div class="fadd" style="--c:${c}"><h3>Übersicht oder Zusammenfassung hinzufügen</h3>
      <label>Lernbereich / Modul (optional)<select id="faMod"><option value="">Allgemein – ganzes Fach</option>${ms.map(m => `<option value="${m.id}"${m.id === faeMod ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>
      ${linkForm('fa')}
      <label class="drop" id="fadrop"><input type="file" id="fafin" multiple hidden>Dateien hierher ziehen oder <u>auswählen</u></label><p class="up" id="famsg" hidden></p></div>
    <div class="sec fsec"><h3>Allgemein</h3>${gen.map(f => fileRow(f, true)).join('') || empty}</div>
    ${ms.map(m => `<div class="sec fsec"><h3><button class="lnk" data-id="${m.id}">${esc(m.name)}</button> <small>${dshort(m.von)} – ${dshort(m.bis)}</small></h3>${filesOf(m).map(f => fileRow(f, true)).join('') || empty}</div>`).join('')}`;
}
function wireFae(){
  fillLinks($('body'));
  const sel_ = $('faMod'); if (!sel_) return;
  sel_.onchange = () => { faeMod = sel_.value; };
  const target = () => faeMod ? modById(faeMod) : fachKey(faeSel);
  wireLink('fa', target);
  const dz = $('fadrop');
  $('fafin').onchange = ev => { upload(target(), ev.target.files); ev.target.value = ''; };
  dz.ondragover = ev => { ev.preventDefault(); dz.classList.add('over'); };
  dz.ondragleave = () => dz.classList.remove('over');
  dz.ondrop = ev => { ev.preventDefault(); dz.classList.remove('over'); upload(target(), ev.dataTransfer.files); };
}
const ownerOf = f => f.entry_id ? entries.find(e => e.id === f.entry_id) : f.module_id ? mods.find(m => m.id === f.module_id) : f.fach ? fachKey(f.fach) : undefined;
const finished = o => !o ? true : isFach(o) ? false : isMod(o) ? (o.status === 'Erledigt' || diff(o.bis) < -14) : (diff(o.datum) < -14 && (o.typ !== 'aufgabe' || o.done));
function storageHtml(){
  const real = files.filter(f => f.path), used = real.reduce((s, f) => s + (+f.size || 0), 0), pct = Math.min(100, used / LIMIT * 100);
  const old = real.filter(f => finished(ownerOf(f))).sort((a, b) => b.size - a.size);
  const sum = old.reduce((s, f) => s + (+f.size || 0), 0);
  return `<div class="stor"><div class="ms"><b>Speicher</b><span>${size(used)} von 1 GB belegt · ${real.length} ${real.length === 1 ? 'Datei' : 'Dateien'}${files.length > real.length ? ' · ' + (files.length - real.length) + ' Links' : ''}</span></div>
    <div class="prog big"><i style="width:${Math.max(pct, used ? 1 : 0)}%;background:${pct > 85 ? 'var(--red)' : 'var(--ink)'}"></i></div>
    ${old.length ? `<details class="clean"><summary>Platz schaffen: ${old.length} ${old.length === 1 ? 'Datei' : 'Dateien'} aus abgeschlossenen Modulen und Aufgaben (${size(sum)})</summary>
      <p class="up">Vorgeschlagen werden Dateien von Modulen, die beendet sind, und von Prüfungen und erledigten Aufgaben, die mehr als zwei Wochen zurückliegen.</p>
      ${old.map(f => { const o = ownerOf(f); return `<label class="cf"><input type="checkbox" data-cf="${f.id}" checked><span><b>${esc(f.name)}</b><small>${o ? esc(o.titel || o.name) : 'ohne Zuordnung'} · ${size(f.size)}</small></span></label>`; }).join('')}
      <button class="btn del" id="cleanBtn">Ausgewählte löschen</button></details>` : '<p class="up">Keine Dateien aus abgeschlossenen Modulen oder Aufgaben.</p>'}</div>`;
}
async function cleanUp(){
  const ids = [...document.querySelectorAll('[data-cf]:checked')].map(i => i.dataset.cf); if (!ids.length) return;
  if (!navigator.onLine){ toast('Löschen geht nur mit Internet'); return; }
  const fs = files.filter(f => ids.includes(f.id));
  const st = await sb.storage.from('dateien').remove(fs.map(f => f.path));
  if (st && st.error){ toast('Fehler: ' + st.error.message); return; }
  const r = await sb.from('files').delete().in('id', ids);
  if (r.error){ toast('Fehler: ' + r.error.message); return; }
  files = files.filter(f => !ids.includes(f.id)); saveCache(); render();
  toast(ids.length + (ids.length === 1 ? ' Datei' : ' Dateien') + ' gelöscht, ' + size(fs.reduce((s, f) => s + (+f.size || 0), 0)) + ' frei');
}
function renderFiles(){
  const owners = entries.concat(mods).concat([...new Set(files.filter(f => !f.entry_id && !f.module_id && f.fach).map(f => f.fach))].map(fachKey)).filter(o => filesOf(o).length);
  $('body').innerHTML = storageHtml() + (owners.length ? '<div class="ls">' + owners.map(o => `<div class="dh">${esc(o.titel || o.name)}<span>${isFach(o) ? 'Fach · Übersichten' : isMod(o) ? 'Modul · ' + esc(o.fach) : esc(lbl(o)) + ' · ' + dshort(o.datum)}</span></div>` + filesOf(o).map(f => fileRow(f, false)).join('') + (isFach(o) ? `<button class="more" data-fae="${esc(o.__fach)}" style="margin-bottom:6px">Öffnen</button>` : `<button class="more" data-id="${o.id}" style="margin-bottom:6px">Öffnen</button>`)).join('') + '</div>'
    : '<div class="empty">Noch keine Dateien oder Links. Öffne eine Aufgabe, ein Modul oder ein Fach und füge Dateien oder Links hinzu.</div>');
  fillLinks($('body'));
}

/* ---------- Noten ---------- */
const GARTEN = ['Klausur','LK','Test','Mündlich','Präsentation','Komplexe Leistung','Sonstiges'];
// Halbjahr: Aug–Jan = /I, Feb–Jul = /II; Schuljahr 2026/27 = Klasse 13
function hjOf(ds){ const d = pd(ds), y = d.getFullYear(), m = d.getMonth() + 1; const sy = m >= 8 ? y : y - 1; return (13 + sy - 2026) + (m >= 8 || m === 1 ? '/I' : '/II'); }
const normG = r => ({id: r.id, fach: r.fach, titel: r.titel || '', art: r.art || '', punkte: +r.punkte, gewicht: +r.gewicht || 1, datum: r.datum, halbjahr: r.halbjahr || hjOf(r.datum), entry_id: r.entry_id || null, untis_id: r.untis_id || null, untis_punkte: r.untis_punkte == null ? null : +r.untis_punkte, konflikt: !!r.konflikt, quelle: r.quelle || 'manuell'});
const rowG = g => ({id: g.id, user_id: uid, fach: g.fach, titel: g.titel || null, art: g.art || null, punkte: g.punkte, gewicht: g.gewicht, datum: g.datum, halbjahr: g.halbjahr, entry_id: g.entry_id || null, konflikt: !!g.konflikt});
const pkt2note = p => (17 - p) / 3;
const fmtN = n => n.toFixed(1).replace('.', ',');
const LKF = ['VBWL','Mathe']; // Leistungskurse: Klausuren zählen 50 %, sonst 1/3
// Leistungskurse: Klausuren zählen 50 %, sonst 1/3
const mean = list => { const w = list.reduce((s, g) => s + g.gewicht, 0); return w ? list.reduce((s, g) => s + g.punkte * g.gewicht, 0) / w : null; };
const avg = list => { if (!list.length) return null; const k = mean(list.filter(g => g.art === 'Klausur')), o = mean(list.filter(g => g.art !== 'Klausur')); if (k == null) return o; if (o == null) return k; const wk = LKF.includes(list[0].fach) ? 1 / 2 : 1 / 3; return k * wk + o * (1 - wk); };
// Halbjahresnote, die der Lehrer in WebUntis festlegt: ersetzt den berechneten Fachschnitt
const finalOf = (f, hj) => { const x = finals.find(g => g.fach === f && g.halbjahr === hj); return x ? +x.punkte : null; };
const fachSchnitte = hj => { const l = grades.filter(g => g.halbjahr === hj), fs = [...new Set(l.map(g => g.fach).concat(finals.filter(g => g.halbjahr === hj).map(g => g.fach)))];
  return fs.map(f => { const calc = avg(l.filter(g => g.fach === f)), fin = finalOf(f, hj); return {fach: f, wert: fin != null ? fin : calc, calc, fin}; }).filter(x => x.wert != null).sort((a, b) => b.wert - a.wert); };
const gesamt = hj => { const s = fachSchnitte(hj); return s.length ? s.reduce((a, x) => a + x.wert, 0) / s.length : null; };
const pcol = p => p >= 13 ? '#2f9e44' : p >= 10 ? '#3d9a3d' : p >= 7 ? '#c99a00' : p >= 5 ? '#e08a1f' : '#e5484d';
let gHj = '', editG = null;
function openGrade(id, pre){
  const g = id ? grades.find(x => x.id === id) : null; editG = g ? g.id : null;
  const subs = Object.keys(SUBJ);
  $('gFach').innerHTML = subs.map(s => `<option>${s}</option>`).join('');
  $('gArt').innerHTML = GARTEN.map(a => `<option>${a}</option>`).join('');
  $('gft').textContent = g ? 'Note bearbeiten' : 'Neue Note';
  $('gFach').value = g ? g.fach : (pre && SUBJ[pre.fach] ? pre.fach : subs[0]);
  $('gArt').value = g ? (GARTEN.includes(g.art) ? g.art : 'Sonstiges') : (pre && GARTEN.includes(pre.art) ? pre.art : 'Klausur');
  $('gTitel').value = g ? g.titel : (pre && pre.titel) || '';
  $('gPkt').value = g ? String(g.punkte).replace('.', ',') : '';
  $('gGew').value = g ? String(g.gewicht) : '1';
  $('gDat').value = g ? g.datum : (pre && pre.datum) || ymd(new Date());
  $('gEntry').value = g ? (g.entry_id || '') : (pre && pre.entry_id) || '';
  $('gDel').hidden = !g; delete $('gDel').dataset.sure; $('gDel').textContent = 'Löschen';
  gPrev(); $('gdlg').showModal();
}
function gPrev(){ const p = parseFloat(String($('gPkt').value).replace(',', '.')); $('gNote').textContent = isNaN(p) || p < 0 || p > 15 ? '' : 'entspricht Note ' + fmtN(pkt2note(p)); }

/* ---------- Push-Mitteilungen ---------- */
const VAPID = 'BJQhW9V8lzWtfkV0EVauxSul3jr5wuXxWUD32yfzYC3KZ7K5aqRCUv_yDdCGvD0tl57ft9cMxnfdC_JVRseKjRQ';
const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let pushSub = null, pushBusy = false, pushMsg = '';
const b64u = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function pushState(){ if (!pushOk()) return null; try { const r = await navigator.serviceWorker.ready; pushSub = await r.pushManager.getSubscription(); } catch(e){ pushSub = null; } return pushSub; }
async function pushOn(){
  if (pushBusy) return; pushBusy = true; pushMsg = 'Wird eingerichtet …'; render();
  try {
    if (!navigator.onLine) throw new Error('Zum Einschalten brauchst du Internet.');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error(perm === 'denied' ? 'Mitteilungen sind für diese Seite blockiert. Erlaube sie in den Einstellungen deines Handys.' : 'Keine Erlaubnis erteilt.');
    const reg = await navigator.serviceWorker.ready;
    pushSub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64u(VAPID)});
    const j = pushSub.toJSON();
    const r = await sb.from('push_subs').upsert({endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, geraet: isIOS ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android' : 'Browser'}, {onConflict: 'endpoint'});
    if (r.error) throw new Error(r.error.message);
    pushMsg = 'Aktiv auf diesem Gerät.'; toast('Mitteilungen eingeschaltet');
  } catch(e){ pushMsg = e.message || String(e); }
  pushBusy = false; render();
}
async function pushOff(){
  pushBusy = true; render();
  try { if (pushSub){ const ep = pushSub.endpoint; await pushSub.unsubscribe(); await sb.from('push_subs').delete().eq('endpoint', ep); } pushSub = null; pushMsg = 'Ausgeschaltet.'; } catch(e){ pushMsg = e.message || String(e); }
  pushBusy = false; render();
}
async function pushTest(){
  pushMsg = 'Sende Test …'; render();
  try { const { data, error } = await sb.functions.invoke('push', { body: { action: 'test' } }); if (error) throw error; pushMsg = data && data.sent ? 'Test gesendet – die Mitteilung sollte gleich kommen.' : 'Kein Gerät gefunden. Schalte die Mitteilungen bitte neu ein.'; }
  catch(e){ pushMsg = 'Test fehlgeschlagen: ' + (e.message || e); }
  render();
}

/* ---------- Tablet-Widget (KWGT) ---------- */
const WIDGET_BASE = 'https://waxijjoxvsswxjwykrpx.supabase.co/functions/v1/widget?k=';
function widgetHtml(){
  const tk = settings && settings.widget_token;
  if (!tk) return '<p class="empty emp">Der Widget-Schlüssel wird noch geladen. Bitte kurz online gehen und die Seite neu öffnen.</p>';
  const url = WIDGET_BASE + tk;
  const F = [
    ['★ Alles in einem (nur 1 Text nötig)', '$wg(gv(u), json, ".alles")$'],
    ['Überschrift (Tag)', '$wg(gv(u), json, ".tag")$'],
    ['Jetzt / als Nächstes', '$wg(gv(u), json, ".jetzt")$'],
    ['Stunden des Tages', '$wg(gv(u), json, ".heute")$'],
    ['Nächste Prüfung', '$wg(gv(u), json, ".pruefung")$ · $wg(gv(u), json, ".pruefung_wann")$'],
    ['Nächste 5 Prüfungen', '$wg(gv(u), json, ".pruefungen")$'],
    ['Aufgaben (7 Tage)', '$wg(gv(u), json, ".aufgaben")$'],
    ['Noten-Schnitt', 'Schnitt $wg(gv(u), json, ".schnitt")$ Punkte · Note $wg(gv(u), json, ".note")$'],
  ];
  const cp = (v, l) => `<button class="btn cpb" data-copy="${esc(v)}">${l || 'Kopieren'}</button>`;
  return `<div class="pbox"><b>Dein Widget-Link</b><p class="hint" style="margin:4px 0 8px">Geheim halten – wer den Link hat, sieht deine Stunden, Prüfungen und Noten.</p>
    <div class="cpr"><code>${esc(url)}</code>${cp(url)}</div></div>
    <h3 class="psh sh">So richtest du das Widget ein (KWGT)</h3>
    <div class="pbox"><ol class="wst">
      <li>Im Play Store <b>KWGT Kustom Widget Maker</b> installieren.</li>
      <li>Auf dem Startbildschirm lange tippen → <b>Widgets</b> → <b>KWGT</b> → Größe 4×2 oder 4×4 auf den Bildschirm ziehen.</li>
      <li>Auf das leere Widget tippen → <b>Erstellen</b>.</li>
      <li>Reiter <b>Globale Variablen</b> → <b>+</b> → Typ <b>Text</b>, Name <code>u</code>, als Wert den Widget-Link oben einfügen.</li>
      <li>Reiter <b>Elemente</b> → <b>+</b> → <b>Text</b>. Beim Text auf das Feld tippen und eine der Formeln unten einfügen. Für jede Zeile ein eigenes Text-Element.</li>
      <li>Oben auf das <b>Speichern</b>-Symbol tippen. Fertig.</li>
    </ol><p class="hint" style="margin:8px 0 0">Das Widget aktualisiert sich automatisch alle paar Minuten. Ab 17 Uhr und am Wochenende zeigt es schon den nächsten Schultag.</p></div>
    <h3 class="psh sh">Formeln zum Kopieren</h3>
    <div class="pbox fl">${F.map(([l, f]) => `<div class="cpr"><span><b>${l}</b><code>${esc(f)}</code></span>${cp(f)}</div>`).join('')}</div>`;
}

/* ---------- Detailpanel ---------- */
function gcal(e){
  const p = n => String(n).padStart(2,'0'), d = e.datum.replace(/-/g,'');
  let dates;
  if (e.von){ const s = new Date(e.datum + 'T' + e.von), en = new Date(e.datum + 'T00:00'); en.setMinutes(dur(e));
    const f = x => x.getFullYear() + p(x.getMonth()+1) + p(x.getDate()) + 'T' + p(x.getHours()) + p(x.getMinutes()) + '00'; dates = f(s) + '/' + f(en); }
  else { const n = add(pd(e.datum), 1); dates = d + '/' + n.getFullYear() + p(n.getMonth()+1) + p(n.getDate()); }
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({action:'TEMPLATE', text: e.titel, dates, details: [e.thema, e.notiz].filter(Boolean).join('\n'), location: e.raum || ''});
}
function openDr(id){ sel = id; drawDr(); $('dr').classList.add('open'); }
function closeDr(){ sel = null; $('dr').classList.remove('open'); }
function filesSec(o){
  return `<div class="sec"><h3>Dateien und Links</h3>${filesOf(o).map(f => fileRow(f, true)).join('')}${linkForm('')}<label class="drop" id="drop"><input type="file" id="fin" multiple hidden>Dateien hierher ziehen oder <u>auswählen</u></label><p class="up" id="upmsg" hidden></p></div>`;
}
function uebSec(k){
  const us = entries.filter(u => u.pruefung_id === k.id).sort((a,b) => a.datum.localeCompare(b.datum)), dn = us.filter(u => u.done).length;
  return `<div class="sec"><h3>Übungen${us.length ? ` <span style="color:var(--mut);font-weight:500">${dn}/${us.length} erledigt</span>` : ''} <button class="btn sm" id="padd">+ Übung</button></h3>${us.length ? us.map(t => `<div class="mrow ${t.done ? 'done' : ''}" data-id="${t.id}" style="--c:${col(t)}">${cbx(t)}<span>${esc(t.titel)}</span><small>${dshort(t.datum)}</small></div>`).join('') : '<p class="note" style="color:var(--mut)">Noch keine Übungen für diese Prüfung.</p>'}</div>`;
}
function drawMod(m){
  const ts = modTasks(m).sort((a,b) => a.datum.localeCompare(b.datum)), d1 = diff(m.bis), c = SUBJ[m.fach] || '#8b95a3';
  $('dr').innerHTML = `<div class="dhd" style="--c:${c}"><div style="flex:1"><span class="pill" style="--c:${c}"><i></i>Modul · ${esc(m.fach)}</span><h2>${esc(m.name)}</h2></div><button class="icb" id="drx" aria-label="Schließen">×</button></div>
    <dl class="kv"><dt>Zeitraum</dt><dd>${dshort(m.von)} – ${dshort(m.bis)} <span style="color:var(--mut)">(${diff(m.von) > 0 ? 'startet ' + rel(diff(m.von)) : d1 < 0 ? 'beendet' : 'noch ' + d1 + ' Tage'})</span></dd>
    <dt>Status</dt><dd><select data-mstat="${m.id}">${['Nicht begonnen','In Bearbeitung','Erledigt'].map(o => `<option${o === m.status ? ' selected' : ''}>${o}</option>`).join('')}</select></dd>
    ${linkOf(m) ? `<dt>Link</dt><dd><a class="lnk" href="${esc(linkOf(m)[1])}" target="_blank" rel="noopener">${esc(linkOf(m)[0])} ↗</a></dd>` : ''}
    <dt>Leistungen</dt><dd>${m.leistungen.length ? `<span class="lst">${m.leistungen.map(l => `<span class="pill" style="--c:${c}">${esc(l)}</span>`).join('')}</span>` : '<span style="color:var(--mut)">keine</span>'}</dd></dl>
    <div class="sec"><h3>Aufgaben und Prüfungen <button class="btn sm" id="madd">+ Aufgabe oder Prüfung</button></h3>${ts.length ? ts.map(t => `<div class="mrow ${t.done ? 'done' : ''}" data-id="${t.id}" style="--c:${col(t)}">${t.typ === 'aufgabe' ? cbx(t) : `<span class="tag" style="margin:0">${esc(t.art || 'Prüfung')}</span>`}<span>${esc(t.titel)}</span><small>${dshort(t.datum)}</small></div>`).join('') : '<p class="note" style="color:var(--mut)">Noch nichts verknüpft.</p>'}</div>
    ${filesSec(m)}<div class="dft"><button class="btn del" id="mdel">Löschen</button><button class="btn" id="medit">Bearbeiten</button></div>`;
  wireDr(m);
  $('madd').onclick = () => openForm(null, {fach: m.fach, modul_id: m.id, datum: ymd(new Date()) < m.von ? m.von : ymd(new Date())});
  $('medit').onclick = () => openMod(m);
  $('mdel').onclick = ev => sure(ev, () => delMod(m), ts.length ? 'Löschen? Aufgaben bleiben erhalten' : 'Wirklich löschen?');
}
function sure(ev, fn, txt){
  const b = ev.currentTarget;
  if (b.dataset.sure) fn(); else { b.dataset.sure = 1; b.textContent = txt || 'Wirklich löschen?'; }
}
function linkForm(p){ return `<div class="lkf"><input id="${p}lkU" type="url" inputmode="url" placeholder="Link einfügen, z. B. https://…" autocomplete="off"><input id="${p}lkN" placeholder="Name (optional)" autocomplete="off"><button type="button" class="btn" id="${p}lkB">+ Link</button></div>`; }
function wireLink(p, target){
  const b = $(p + 'lkB'); if (!b) return;
  const go_ = () => { if (addLink(target(), $(p + 'lkU').value, $(p + 'lkN').value)) { $(p + 'lkU').value = ''; $(p + 'lkN').value = ''; } };
  b.onclick = go_; $(p + 'lkU').onkeydown = $(p + 'lkN').onkeydown = ev => { if (ev.key === 'Enter'){ ev.preventDefault(); go_(); } };
}
function normUrl(u){
  u = String(u || '').trim(); if (!u) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) && x.hostname.includes('.') ? x.href : ''; } catch(e){ return ''; }
}
function addLink(o, u, n){
  const url = normUrl(u); if (!url){ toast('Bitte einen gültigen Link eingeben'); return false; }
  const row = {id: uuid(), user_id: uid, entry_id: isFach(o) || isMod(o) ? null : o.id, module_id: isMod(o) ? o.id : null, fach: isFach(o) ? o.__fach : null, name: String(n || '').trim() || hostOf(url), size: 0, mime: null, path: null, url};
  files.push(row); queue({k:'up', t:'files', row}); saveCache(); if (sel) drawDr(); render(); toast('Link hinzugefügt'); return true;
}
function wireDr(o){
  fillLinks($('dr')); wireLink('', () => o);
  const dz = $('drop');
  if (dz){
    $('fin').onchange = ev => { upload(o, ev.target.files); ev.target.value = ''; };
    dz.ondragover = ev => { ev.preventDefault(); dz.classList.add('over'); };
    dz.ondragleave = () => dz.classList.remove('over');
    dz.ondrop = ev => { ev.preventDefault(); dz.classList.remove('over'); upload(o, ev.dataTransfer.files); };
  }
  if ($('del')) $('del').onclick = ev => sure(ev, () => delEntry(o));
  if ($('edit')) $('edit').onclick = () => openForm(o);
}

/* ---------- Dateien ---------- */
const safeName = n => n.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\w.\-]+/g, '_').slice(-80) || 'datei';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function retry(fn, n = 3){
  let r;
  for (let i = 0; i < n; i++){
    try { r = await fn(); } catch(e){ r = {error: {message: String(e && e.message || e)}}; }
    if (!r || !r.error) return r;
    if (/already exists|duplicate/i.test(r.error.message || '')) return {error: null};
    if (i < n - 1) await sleep(700 * (i + 1));
  }
  return r;
}
// Sorgt dafür, dass der Eintrag bzw. das Modul auf dem Server existiert, bevor Dateien daran hängen
async function ensureOwner(o){
  if (isFach(o)) return true;
  await flush();
  if (!outbox.some(op => op.row && op.row.id === o.id)) return true;
  const r = await retry(() => isMod(o) ? sb.from('modules').upsert(rowM(o)) : sb.from('entries').upsert(rowE(o)));
  if (r && r.error){ toast('Eintrag konnte nicht gespeichert werden: ' + r.error.message); return false; }
  return true;
}
let upQ = Promise.resolve();
function upload(o, list){ const fs = [...list]; upQ = upQ.then(() => doUpload(o, fs)).catch(e => toast('Hochladen fehlgeschlagen: ' + (e && e.message || e))); return upQ; }
async function doUpload(o, fs){
  if (!fs.length) return;
  if (!navigator.onLine){ toast('Dateien hochladen geht nur mit Internet'); return; }
  if (!sb || !uid){ toast('Bitte zuerst anmelden'); return; }
  const msg = () => $('upmsg') || $('famsg');
  const show = t => { const m = msg(); if (m){ m.hidden = !t; m.textContent = t || ''; } };
  show('Bereite Hochladen vor …');
  if (!(await ensureOwner(o))){ show(''); return; }
  let n = 0; const bad = [];
  for (const f of fs){
    if (f.size > 50 * 1024 * 1024){ bad.push(f.name + ' (größer als 50 MB)'); continue; }
    if (!f.size){ bad.push(f.name + ' (leere Datei)'); continue; }
    show('Lade ' + f.name + ' hoch …');
    const id = uuid(), path = `${uid}/${isFach(o) ? 'fach-' + safeName(o.__fach) : o.id}/${id}-${safeName(f.name)}`;
    const up = await retry(() => sb.storage.from('dateien').upload(path, f, {contentType: f.type || 'application/octet-stream', upsert: true}));
    if (up && up.error){ bad.push(f.name + ' (' + up.error.message + ')'); continue; }
    const row = {id, user_id: uid, entry_id: isMod(o) || isFach(o) ? null : o.id, module_id: isMod(o) ? o.id : null, fach: isFach(o) ? o.__fach : null, name: f.name, size: f.size, mime: f.type || null, path};
    const r = await retry(() => sb.from('files').upsert(row));
    if (r && r.error){ sb.storage.from('dateien').remove([path]); bad.push(f.name + ' (' + r.error.message + ')'); continue; }
    files.push(row); n++; saveCache(); if (sel) drawDr(); render();
  }
  show('');
  saveCache(); if (sel) drawDr(); render();
  if (bad.length) toast((n ? n + ' hochgeladen, ' : '') + 'nicht geklappt: ' + bad.join(', '));
  else if (n) toast(n === 1 ? 'Datei hochgeladen' : n + ' Dateien hochgeladen');
}
async function delFile(id){
  const f = files.find(x => x.id === id); if (!f) return;
  if (!f.path){ files = files.filter(x => x.id !== id); queue({k:'del', t:'files', id}); if (sel) drawDr(); render(); toast('Link gelöscht'); return; }
  if (!navigator.onLine){ toast('Löschen geht nur mit Internet'); return; }
  await sb.storage.from('dateien').remove([f.path]);
  const r = await sb.from('files').delete().eq('id', id);
  if (r.error){ toast('Fehler: ' + r.error.message); return; }
  files = files.filter(x => x.id !== id); saveCache(); if (sel) drawDr(); render(); toast('Datei gelöscht');
}
function delEntry(e){
  const fs = filesOf(e);
  if (fs.some(f => f.path) && sb && navigator.onLine) sb.storage.from('dateien').remove(fs.filter(f => f.path).map(f => f.path));
  files = files.filter(f => f.entry_id !== e.id);
  entries = entries.filter(i => i.id !== e.id);
  queue({k:'del', t:'entries', id:e.id}); closeDr(); render(); toast('Gelöscht');
}
function delMod(m){
  const fs = filesOf(m);
  if (fs.some(f => f.path) && sb && navigator.onLine) sb.storage.from('dateien').remove(fs.filter(f => f.path).map(f => f.path));
  files = files.filter(f => f.module_id !== m.id);
  entries.forEach(i => { if (i.modul_id === m.id) i.modul_id = null; });
  mods = mods.filter(x => x.id !== m.id);
  queue({k:'del', t:'modules', id:m.id}); closeDr(); render(); toast('Modul gelöscht');
}

/* ---------- Formular: Aufgabe, Prüfung, Termin ---------- */
const subjList = () => Object.keys(SUBJ).concat([...new Set(entries.map(e => e.fach).concat(mods.map(m => m.fach)))].filter(s => s && !SUBJ[s]));
function fillMods(fach, val){
  const subs = subjList().filter(s => (!fach || s === fach) && mods.some(m => m.fach === s));
  $('fMod').innerHTML = '<option value="">Kein Modul</option>' + subs.map(s => `<optgroup label="${esc(s)}">` + mods.filter(m => m.fach === s).sort((a,b) => a.von.localeCompare(b.von)).map(m => `<option value="${m.id}"${m.id === val ? ' selected' : ''}>${esc(m.name)}${diff(m.von) <= 0 && diff(m.bis) >= 0 ? ' (aktuell)' : ''}</option>`).join('') + '</optgroup>').join('');
}
function pruOf(e){ return e && e.pruefung_id ? entries.find(x => x.id === e.pruefung_id && x.typ === 'klausur') : null; }
const isUeb = () => fty === 'aufgabe' && $('fArt').value === 'Übung';
function fillPru(fach, val){
  const ks = entries.filter(k => k.typ === 'klausur' && (k.id === val || ((!fach || k.fach === fach) && diff(k.datum) >= 0))).sort((a,b) => a.datum.localeCompare(b.datum));
  $('fPru').innerHTML = '<option value="">Keine bestimmte Prüfung</option>' + ks.map(k => `<option value="${k.id}"${k.id === val ? ' selected' : ''}>${esc((k.art || 'Prüfung') + (k.fach && !fach ? ' ' + k.fach : '') + ': ' + k.titel)} · ${dshort(k.datum)}</option>`).join('');
}
function updPru(){ $('lPru').hidden = !isUeb(); }
function setTy(t, art){
  fty = t; document.querySelectorAll('#tys button').forEach(b => b.setAttribute('aria-pressed', b.dataset.ty === t));
  const a = ARTEN[t]; $('lArt').hidden = !a.length; $('lThema').hidden = $('lErg').hidden = t !== 'klausur'; $('lMod').hidden = t === 'termin';
  $('fArt').innerHTML = a.map(x => `<option>${x}</option>`).join('') + (art && !a.includes(art) ? `<option>${esc(art)}</option>` : '');
  if (art) $('fArt').value = art;
  updPru();
}
function openForm(e, pre){
  editId = e ? e.id : null; $('ft').textContent = e ? 'Eintrag bearbeiten' : 'Neuer Eintrag';
  const v = e || Object.assign({typ: page === 'pru' ? 'klausur' : 'aufgabe', datum: ymd(view === 'woche' && page === 'kal' ? cur : new Date())}, pre || {});
  $('fFach').innerHTML = '<option value="">Kein Fach</option>' + subjList().map(s => `<option>${esc(s)}</option>`).join('');
  setTy(v.typ, v.art); $('tys').hidden = !!e;
  $('fTitel').value = v.titel || ''; $('fFach').value = v.fach || ''; fillMods(v.fach || '', v.modul_id || ''); fillPru(v.fach || '', v.pruefung_id || ''); updPru();
  $('fDatum').value = v.datum || ''; $('fVon').value = v.von || ''; $('fBis').value = v.bis || ''; $('fRaum').value = v.raum || '';
  $('fThema').value = v.thema || ''; $('fNotiz').value = v.notiz || ''; $('fErg').value = v.ergebnis || ''; $('fFiles').value = ''; $('fLink').value = ''; $('fVl').checked = !!v.vorlaeufig;
  $('dlg').showModal();
}

/* ---------- Formular: Modul ---------- */
function openMod(m){
  editMod = m ? m.id : null; $('mft').textContent = m ? 'Modul bearbeiten' : 'Neues Modul';
  const v = m || {fach: 'Deutsch', name: '', von: ymd(new Date()), bis: ymd(add(new Date(), 28)), status: 'Nicht begonnen', leistungen: []};
  $('mFach').innerHTML = subjList().map(s => `<option>${esc(s)}</option>`).join('');
  $('mFach').value = v.fach; $('mName').value = v.name; $('mVon').value = v.von; $('mBis').value = v.bis; $('mStat').value = v.status; $('mErr').hidden = true;
  $('mLst').innerHTML = LST.concat(v.leistungen.filter(l => !LST.includes(l))).map(l => `<label><input type="checkbox" value="${esc(l)}"${v.leistungen.includes(l) ? ' checked' : ''}>${esc(l)}</label>`).join('');
  $('mdlg').showModal();
}

/* ---------- Formular: eigene Stunde ---------- */
function openLesson(p){
  editPid = p ? p.id : null; $('sft').textContent = p ? 'Stunde bearbeiten' : 'Neue Stunde';
  $('sTag').value = p ? p.tag : 1; $('sVon').value = p ? p.von : ''; $('sBis').value = p ? p.bis : ''; $('sFach').value = p ? p.fach : ''; $('sRaum').value = p ? p.raum || '' : '';
  $('sfl').innerHTML = Object.keys(SUBJ).map(s => `<option value="${s}">`).join('');
  let d0 = day0(typeof cur !== 'undefined' && cur ? cur : new Date()); if (d0.getDay() === 0) d0 = add(d0, 1); else if (d0.getDay() === 6) d0 = add(d0, 2);
  $('sEin').checked = !!(p && p.datum); $('sDat').value = p && p.datum ? p.datum : ymd(d0); einSync();
  $('sdlg').showModal();
}
function einSync(){ const on = $('sEin').checked; $('sDatL').hidden = !on; $('sTagL').hidden = on; $('sDat').required = on; }

/* ---------- Bedienung ---------- */
/* Wischen in der Wochenansicht */
let tx0 = null, ty0 = null;
function applyTheme(){ if (theme === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', theme); }

/* ---------- Anmeldung ---------- */
function showLogin(msg){ $('app').hidden = true; $('login').hidden = false; closeDr(); $('lmsg').textContent = msg || 'Bitte anmelden.'; $('lerr').hidden = true; }
function showApp(){ $('login').hidden = true; $('app').hidden = false; }
async function logout(){
  if (outbox.length && !navigator.onLine){ toast('Es gibt noch ungespeicherte Änderungen. Bitte zuerst mit dem Internet verbinden.'); return; }
  await flush();
  try { if (channel) await sb.removeChannel(channel); await sb.auth.signOut(); } catch(e){}
  [ck(), ok_(), 'kp2-hero-' + uid, 'kp2-heropath-' + uid, 'kp2-user'].forEach(k => lsw(k, null));
  channel = null; started = false; uid = null; entries = []; mods = []; files = []; plan = []; outbox = []; settings = {};
  showHero(''); showLogin('Du wurdest abgemeldet.');
}
async function startApp(id){
  uid = id; lsw('kp2-user', id); loadCache(); showApp(); render(); drawNews();
  showHero(ls('kp2-hero-' + uid, ''));
  if (started) return; started = true;
  if (!navigator.onLine){ setSync('Offline · zeige gespeicherten Stand'); return; }
  setSync('Gleiche ab …');
  if (await pull()){ listen(); untisSync(false); seen(); }
  loadNews();
}
function seen(){
  if (!sb || !uid || !navigator.onLine) return;
  if (settings.last_seen && Date.now() - new Date(settings.last_seen) < 6 * 36e5) return;
  settings.last_seen = new Date().toISOString();
  sb.from('user_settings').upsert({user_id: uid, last_seen: settings.last_seen}, {onConflict: 'user_id'}).then(() => {}, () => {});
}
async function recheck(){
  if (!sb || !navigator.onLine) return;
  let s = null; try { s = (await sb.auth.getSession()).data.session; } catch(e){}
  if (!s){ if (uid) showLogin('Bitte erneut anmelden.'); return; }
  if (!started) return startApp(s.user.id);
  if (await pull()){ listen(); untisSync(false); seen(); }
  loadNews();
}
