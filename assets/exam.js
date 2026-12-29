(() => {
// A Certificate written exam, 2027 pattern. Questions per subject = marks in data/subjects.json / MARK
const MINUTES = 180, MARK = 2.5, KEY = 'ncca-exam';
const app = document.getElementById('app'), $ = id => document.getElementById(id), L = ['A', 'B', 'C', 'D'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del: k => { try { localStorage.removeItem(k); } catch {} } };
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const LANGS = [['en', 'English'], ['ta', 'தமிழ்'], ['both', 'Both / இரண்டும்']];
let lang = 'both', subs = null, bank = {}, X = null, tick = null;
try { lang = localStorage.getItem('ncca-lang') || 'both'; } catch {}
const T = (en, ta) => lang === 'en' ? esc(en) : lang === 'ta' ? esc(ta) : `${esc(en)}<span class="ta">${esc(ta)}</span>`;
const optT = (q, l) => T(q.options[L.indexOf(l)], q.to[L.indexOf(l)]);
const chips = () => `<div class="chips" id="langs">${LANGS.map(([k, t]) => `<button class="chip" data-lang="${k}" aria-pressed="${k === lang}">${t}</button>`).join('')}</div>`;
const paper = s => s.id === 'wt' ? 'II' : s.group === 'army' ? 'IV' : 'III';
const PAPERS = { II: ['Paper II – Weapon Training', 'தாள் II – ஆயுதப் பயிற்சி'], III: ['Paper III – Miscellaneous Subjects', 'தாள் III – பொதுப் பாடங்கள்'], IV: ['Paper IV – Army Specialised Subjects', 'தாள் IV – இராணுவச் சிறப்புப் பாடங்கள்'] };
const level = p => p >= 70 ? 'A' : p >= 55 ? 'B' : p >= 33 ? 'C' : 'Fail';

function view(html) { clearInterval(tick); app.innerHTML = html; window.scrollTo(0, 0); }
async function getJson(f) { const r = await fetch(f); if (!r.ok) throw new Error(f); return r.json(); }
async function load() {
  if (subs) return;
  const list = (await getJson('data/subjects.json')).subjects;
  await Promise.all(list.map(async s => { for (const q of (await getJson(s.file)).questions) bank[s.id + '-' + q.n] = { ...q, s }; }));
  subs = list;
}
app.addEventListener('click', ev => { const b = ev.target.closest('[data-lang]'); if (!b) return; lang = b.dataset.lang; try { localStorage.setItem('ncca-lang', lang); } catch {} X?.result ? result() : X ? draw() : home(); });

function home() {
  X = null; const old = store.get(KEY), open = old && old.end > Date.now();
  view(`<div class="card"><h2>A Certificate Full Mock Exam</h2>${chips()}
  <div class="facts"><div><b>140</b>questions</div><div><b>180</b>minutes</div><div><b>+2.5</b>correct</div><div><b>0</b>wrong</div></div>
  <p>${T('Total 350 marks. There are no negative marks, so answer every question.', 'மொத்தம் 350 மதிப்பெண்கள். தவறான விடைக்கு மதிப்பெண் குறைக்கப்படாது. எனவே எல்லா வினாக்களுக்கும் விடையளிக்கவும்.')}</p>
  <p>${T('Your answers are saved on this phone. If the page closes, open it again and continue. The clock does not stop.', 'உங்கள் விடைகள் இந்தக் கைபேசியில் சேமிக்கப்படும். பக்கம் மூடப்பட்டால் மீண்டும் திறந்து தொடரலாம். நேரம் நிற்காது.')}</p>
  <p>${T('No login is needed. Your result is not sent to anyone. Take a screenshot to show your ANO.', 'உள்நுழைவு தேவையில்லை. உங்கள் முடிவு யாருக்கும் அனுப்பப்படாது. உங்கள் ANO-விடம் காட்ட ஸ்கிரீன்ஷாட் எடுத்துக்கொள்ளவும்.')}</p>
  <div class="nav"><button class="btn red" id="go">${open ? 'Continue exam / தேர்வைத் தொடரவும்' : 'Start exam / தேர்வைத் தொடங்கவும்'}</button></div><p class="msg bad-t" id="msg" aria-live="polite"></p></div>
  <p class="mute small">Question bank courtesy: 8 GUJ BN NCC, Junagadh (based on the Revised NCC Precis 2025). Tamil translation for 1/11 (TN) SIG COY NCC.</p>`);
  $('go').onclick = async () => { $('go').disabled = true; try { await load(); begin(); } catch { $('msg').textContent = 'Questions could not be loaded. Please check the internet and try again.'; $('go').disabled = false; } };
}
function begin() {
  let a = store.get(KEY);
  if (!a || a.end <= Date.now() || !a.ids.every(i => bank[i])) {
    const ids = subs.flatMap(s => mix(Object.keys(bank).filter(k => bank[k].s === s)).slice(0, s.marks / MARK)), order = {};
    for (const i of ids) order[i] = bank[i].options.some(o => /^(both|all|none|neither)\b/i.test(o)) ? L : mix(L);
    a = { ids, order, picks: {}, i: 0, end: Date.now() + MINUTES * 6e4 };
  }
  X = a; store.set(KEY, X);
  view(`<div class="card"><div class="bar"><b id="pos"></b><span class="timer" id="time" role="timer"></span></div><div id="lg"></div><p class="mute small" id="sub"></p><p class="qtext" id="q"></p><div class="opts" id="opts"></div>
  <div class="nav"><button class="btn alt" id="prev">Previous</button><button class="btn" id="next">Next</button></div>
  <details><summary>All questions (<span id="done"></span> answered)</summary><div class="dots" id="dots"></div></details><div class="nav"><button class="btn red" id="end">Submit exam</button></div></div>`);
  $('prev').onclick = () => move(X.i - 1); $('next').onclick = () => move(X.i + 1);
  $('opts').onclick = ev => { const b = ev.target.closest('[data-o]'); if (b) { X.picks[X.ids[X.i]] = b.dataset.o; draw(); } };
  $('dots').onclick = ev => { const b = ev.target.closest('[data-j]'); if (b) move(+b.dataset.j); };
  $('end').onclick = ev => { const b = ev.currentTarget, left = X.ids.length - Object.keys(X.picks).length; if (b.dataset.sure) return finish(); b.dataset.sure = 1; b.textContent = left ? `${left} unanswered. Tap again to submit` : 'Tap again to submit'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Submit exam'; }, 4000); };
  tick = setInterval(clock, 500); draw(); clock();
}
const move = i => { if (i >= 0 && i < X.ids.length) { X.i = i; draw(); } };
function clock() { const t = Math.max(0, X.end - Date.now()), p = n => String(n).padStart(2, '0'); $('time').textContent = `${Math.floor(t / 36e5)}:${p(Math.floor(t / 6e4) % 60)}:${p(Math.floor(t / 1000) % 60)}`; if (!t) finish(); }
function draw() {
  const id = X.ids[X.i], q = bank[id]; store.set(KEY, X);
  $('lg').innerHTML = chips(); $('pos').textContent = `Question ${X.i + 1} of ${X.ids.length}`;
  $('sub').textContent = lang === 'en' ? q.s.name : lang === 'ta' ? q.s.ta : `${q.s.name} – ${q.s.ta}`; $('q').innerHTML = T(q.q, q.tq);
  $('opts').innerHTML = X.order[id].map((l, k) => `<button class="opt${X.picks[id] === l ? ' sel' : ''}" data-o="${l}" aria-pressed="${X.picks[id] === l}"><b>${L[k]}</b><span>${optT(q, l)}</span></button>`).join('');
  $('prev').disabled = !X.i; $('next').disabled = X.i === X.ids.length - 1; $('done').textContent = Object.keys(X.picks).length;
  $('dots').innerHTML = X.ids.map((z, k) => `<button data-j="${k}" class="${X.picks[z] ? 'done ' : ''}${k === X.i ? 'on' : ''}" aria-label="Question ${k + 1}${X.picks[z] ? ', answered' : ''}">${k + 1}</button>`).join('');
}
function finish() { clearInterval(tick); store.del(KEY); X.result = true; result(); }
function result() {
  const rows = subs.map(s => { const g = X.ids.filter(i => bank[i].s === s); return { s, p: paper(s), n: g.length, c: g.filter(i => X.picks[i] === bank[i].answer).length }; });
  const c = rows.reduce((t, r) => t + r.c, 0), done = Object.keys(X.picks).length, n = X.ids.length, pct = Math.round(c / n * 1000) / 10;
  view(`<div class="card"><h2>A Certificate mock exam: result</h2>${chips()}<div class="facts"><div><b>${c * MARK} / ${n * MARK}</b>written marks</div><div><b>${pct}%</b>score</div><div><b>${level(pct)}</b>level</div></div>
  <div class="facts"><div><b class="ok-t">${c}</b>correct</div><div><b class="bad-t">${done - c}</b>wrong</div><div><b>${n - done}</b>blank</div></div>
  <p class="small mute">${T('The level uses written marks only. The real grade also adds 150 practical marks, and you must pass each paper.', 'இந்த நிலை எழுத்துத் தேர்வு மதிப்பெண்களை மட்டும் கொண்டது. உண்மையான தரத்தில் 150 செய்முறை மதிப்பெண்களும் சேரும். ஒவ்வொரு தாளிலும் தேர்ச்சி பெற வேண்டும்.')}</p><div class="nav"><button class="btn" id="bk">Back / பின்செல்</button></div></div>
  <div class="card"><h2>Subject-wise marks</h2><div class="tw"><table>${Object.keys(PAPERS).map(p => { const g = rows.filter(r => r.p === p), sum = k => g.reduce((t, r) => t + r[k], 0); return `<tr><th>${T(...PAPERS[p])}</th><th class="n">Correct</th><th class="n">Marks</th></tr>${g.map(r => `<tr><td>${T(r.s.name, r.s.ta)}${r.c / r.n < .5 ? ' <b class="bad-t">Revise</b>' : ''}</td><td class="n">${r.c} / ${r.n}</td><td class="n">${r.c * MARK} / ${r.n * MARK}</td></tr>`).join('')}<tr><td><b>Total</b></td><td class="n"><b>${sum('c')} / ${sum('n')}</b></td><td class="n"><b>${sum('c') * MARK} / ${sum('n') * MARK}</b></td></tr>`; }).join('')}</table></div></div>
  <div class="card"><h2>Review answers</h2><label class="ck"><input type="checkbox" id="ow"><span>Show wrong and blank only</span></label><div id="rev"></div></div>`);
  const rev = () => { $('rev').innerHTML = X.ids.map((i, k) => { const q = bank[i], y = X.picks[i], ok = y === q.answer; return ok && $('ow').checked ? '' : `<div class="rev"><p>${k + 1}. ${T(q.q, q.tq)}</p><div>Your answer: ${y ? `<span class="${ok ? 'ok-t' : 'bad-t'}">${optT(q, y)}</span>` : '<span class="mute">Left blank</span>'}</div>${ok ? '' : `<div>Correct answer: <span class="ok-t">${optT(q, q.answer)}</span></div>`}</div>`; }).join('') || '<p>No wrong answers. Well done!</p>'; };
  $('ow').onchange = rev; rev(); $('bk').onclick = home;
}
home();
})();
