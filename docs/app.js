(() => {
const TOPICS = {
  geo: ['Geometry & trig', '#2e7d6b', '#dcefe9'],
  stat: ['Statistics & probability', '#b3541e', '#fbe6d8'],
  fn: ['Functions', '#5b3fa0', '#e8e1f5'],
  num: ['Number & algebra', '#0b4f9c', '#dde8f6'],
  calc: ['Calculus', '#a0215a', '#f6dce8']
};
const PERIODS = [
  { label: 'Last 2 weeks', days: 14 },
  { label: 'The month before', days: 14 + 30 },
  { label: '3 months before that', days: 14 + 30 + 91 },
  { label: '6 months before that', days: 14 + 30 + 91 + 182 },
  { label: 'Earlier', days: Infinity }
];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const view = document.getElementById('view');
let chapters = [], lessons = [], res = {}, taught = [];
let grade = 11, level = 0;
try { grade = +localStorage.getItem('grade') || 11; } catch (e) {}

function parseCSV(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
function parseDate(s) {
  s = (s || '').trim(); let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return new Date(+m[1], m[2] - 1, +m[3]);
  if ((m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})/))) return new Date(+m[3], m[2] - 1, +m[1]);
  return null;
}
const yes = s => /^(true|yes|y|x|1|✓|✔)$/i.test((s || '').trim());

async function loadTaught() {
  const url = (window.SITE_CONFIG || {}).taughtSheetCsv;
  let text = '';
  try { text = await (await fetch(url || 'data/taught.csv', { cache: 'no-store' })).text(); }
  catch (e) { if (url) text = await (await fetch('data/taught.csv')).text(); }
  const rows = parseCSV(text); rows.shift();
  const out = [];
  for (const r of rows) {
    const code = (r[0] || '').trim();
    [[11, 2, 3], [12, 4, 5]].forEach(([g, t, d]) => {
      const date = parseDate(r[d]);
      if (code && (yes(r[t]) || (r[t] === undefined && date)) && date) out.push({ code, grade: g, date });
    });
  }
  return out;
}

function fileButtons(l) {
  const f = l.files || {};
  return `<div class="btns">${f.googleSlides ? `<a class="btn solid" href="${esc(f.googleSlides)}" target="_blank" rel="noopener">Slides</a>` : f.slides ? `<a class="btn solid" href="https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(new URL(f.slides, location.href).href)}" target="_blank" rel="noopener">Slides</a><a class="btn plain" href="${esc(f.slides)}" download>Download PPT</a>` : ''}${f.pdf ? `<a class="btn" href="${esc(f.pdf)}" target="_blank" rel="noopener">Worksheet PDF</a>` : ''}${f.word ? `<a class="btn plain" href="${esc(f.word)}" download>Word</a>` : ''}${f.solutions ? `<a class="btn" href="${esc(f.solutions)}" target="_blank" rel="noopener">Solutions</a>` : ''}</div>`;
}
const fmt = d => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });

function recentHTML() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const items = taught.filter(t => t.grade === grade).sort((a, b) => b.date - a.date).map(t => {
    const age = (today - t.date) / 864e5;
    return { ...t, p: PERIODS.findIndex(p => age < p.days), l: lessons.find(l => l.code === t.code) || { code: t.code, title: '' } };
  });
  const upcoming = items.filter(i => i.date > today).reverse();
  const past = items.filter(i => i.date <= today);
  const tmr = new Date(today); tmr.setDate(tmr.getDate() + 1);
  let html = upcoming.map(i => `<div class="item" style="background:#fff8ef"><span class="date">${esc(fmt(i.date))}</span><span class="code">${esc(i.code)}</span><span class="title">${esc(i.l.title)}</span><span class="tag" style="background:#0b4f9c;color:#fff">${+i.date === +tmr ? 'Tomorrow' : 'Up next'}</span>${fileButtons(i.l)}</div>`).join('');
  for (let p = 0; p <= level; p++) {
    const its = past.filter(i => i.p === p);
    if (p > 0) html += `<div class="head">${PERIODS[p].label}</div>`;
    html += its.length ? its.map((i, k) => `<div class="item"><span class="date">${esc(fmt(i.date))}</span><span class="code">${esc(i.code)}</span><span class="title">${esc(i.l.title)}</span>${p === 0 && k === 0 ? '<span class="tag">Latest</span>' : ''}${fileButtons(i.l)}</div>`).join('')
      : `<div class="empty">${p === 0 ? 'No lessons marked in the last 2 weeks.' : 'No lessons in this period.'}</div>`;
  }
  if (level < PERIODS.length - 1) html += `<div class="more"><button id="more">${level === 0 ? 'See before' : 'See more'}</button></div>`;
  return `<div class="row"><h2>Content Covered</h2><div class="seg" role="group" aria-label="Grade">${[11, 12].map(g => `<button data-g="${g}" aria-pressed="${g === grade}">Grade ${g}</button>`).join('')}</div></div><div class="list" id="recent">${html}</div>`;
}

function renderLessons() {
  const tiles = chapters.map(c => {
    const [name, col, tint] = TOPICS[c.topic] || TOPICS.num;
    const n = lessons.filter(l => l.chapter === c.n).length;
    return `<a class="tile" href="#chapter-${c.n}" style="--c:${col};--tint:${tint}"><span class="top-row"><span class="n">${c.n}</span><span class="pill">${esc(name)}</span></span><span class="t">${esc(c.title)}</span><span class="s">${n ? `${n} lesson${n > 1 ? 's' : ''}` : 'Coming soon'} · Quiz · Revision</span></a>`;
  }).join('');
  view.innerHTML = recentHTML() + `<h2>All chapters</h2><div class="tiles">${tiles}</div>`;
}

function linkList(items, emptyText) {
  return items && items.length ? `<div class="list">${items.map(i => `<div class="item"><span class="title">${esc(i.title)}${i.note ? `<br><span class="muted" style="font-weight:400">${esc(i.note)}</span>` : ''}</span><div class="btns"><a class="btn" href="${esc(i.url)}" target="_blank" rel="noopener">Open</a></div></div>`).join('')}</div>` : `<div class="list"><div class="empty">${emptyText}</div></div>`;
}

function renderChapter(n) {
  const c = chapters.find(c => c.n === n);
  if (!c) return renderLessons();
  const ls = lessons.filter(l => l.chapter === n);
  const byCh = arr => (arr || []).filter(i => i.chapter === n);
  view.innerHTML = `<a class="back" href="#lessons">← All chapters</a><p class="muted">Chapter ${n}</p><h2 style="font-size:clamp(28px,4vw,40px)">${esc(c.title)}</h2>
  <h3>Lessons</h3>${ls.length ? `<div class="list">${ls.map(l => `<div class="item"><span class="code">${esc(l.code)}</span><span class="title">${esc(l.title)}</span>${fileButtons(l)}</div>`).join('')}</div>` : '<div class="list"><div class="empty">Lessons for this chapter are coming soon.</div></div>'}
  <div class="cols"><div><h3>Past quizzes</h3>${linkList(byCh(res.quizzes), 'No quizzes yet.')}</div><div><h3>Revision</h3>${linkList(byCh(res.revision), 'No revision material yet.')}</div></div>`;
  window.scrollTo(0, 0);
}

function route() {
  const h = location.hash.slice(1) || 'lessons';
  const tab = h === 'ia' ? 'ia' : h === 'essentials' ? 'essentials' : (h === 'resources' || h === 'topic-review' || h === 'useful-links' || h === 'tests') ? 'resources' : 'lessons';
  document.querySelectorAll('.tabs a').forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const m = h.match(/^chapter-(\d+)$/);
  if (m) return renderChapter(+m[1]);
  if (tab === 'essentials') { view.innerHTML = `<h2>Course Essentials</h2><p>Key documents for the IB Mathematics: Applications and Interpretation SL course.</p>${linkList(res.essentials, 'Course documents are coming soon.')}`; return; }
  if (tab === 'ia') {
    const samples = res.sampleIAs || [];
    const sHTML = samples.length ? `<div class="list">${samples.map(x => `<div class="item"><span class="title">${esc(x.title)}${x.note ? `<br><span class="muted">${esc(x.note)}</span>` : ''}</span><div class="btns">${(x.files || []).map((f, k) => `<a class="btn${k ? '' : ' solid'}" href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.label)}</a>`).join('')}</div></div>`).join('')}</div>` : '<div class="list"><div class="empty">Sample IAs are coming soon.</div></div>';
    view.innerHTML = `<h2>Internal Assessment</h2><p>Guides, timelines and examples for your IA (mathematical exploration).</p><h2 style="font-size:22px">Sample IAs</h2>${sHTML}<h2 style="font-size:22px;margin-top:28px">IA guides</h2>${linkList(res.ia, 'IA guides are coming soon.')}`;
    return;
  }
  if (h === 'topic-review') {
    const tr = res.topicReview || [];
    const topics = Object.entries(TOPICS).map(([k, [name, col, tint]]) => {
      const items = tr.filter(i => i.topic === k);
      return `<div><h3 style="display:flex;align-items:center;gap:10px"><span class="pill" style="--tint:${tint}">${esc(name)}</span></h3>${items.length ? `<div class="list">${items.map(i => `<div class="item"><span class="title">${esc(i.title)}</span><div class="btns"><a class="btn solid" href="${esc(i.url)}" target="_blank" rel="noopener">Questions</a>${i.solutions ? `<a class="btn" href="${esc(i.solutions)}" target="_blank" rel="noopener">Solutions</a>` : ''}</div></div>`).join('')}</div>` : '<div class="list"><div class="empty">Review questions coming soon.</div></div>'}</div>`;
    }).join('');
    view.innerHTML = `<a class="back" href="#resources">← Additional Resources</a><h2 style="font-size:clamp(28px,4vw,40px)">Topic Review Questions</h2><p class="muted">Question booklets for each IB topic, with solutions.</p><div class="cols">${topics}</div>`;
    return;
  }
  if (h === 'tests') {
  const tests = res.tests || [];
  const testCol = g => { const its = tests.filter(t => t.grade === g); return `<div><h3>Grade ${g}</h3><div class="list">${its.length ? its.map(t => `<div class="item"><span class="title">${esc(t.title)}</span><div class="btns"><a class="btn solid" href="${esc(t.url)}" target="_blank" rel="noopener">Test</a>${t.solutions ? `<a class="btn" href="${esc(t.solutions)}" target="_blank" rel="noopener">Solutions</a>` : ''}</div></div>`).join('') : '<div class="empty">Coming soon.</div>'}</div></div>`; };
    view.innerHTML = `<a class="back" href="#resources">← Additional Resources</a><h2 style="font-size:clamp(28px,4vw,40px)">Previous Tests and Solutions</h2><div class="cols">${testCol(11)}${testCol(12)}</div>`;
    return;
  }
  if (h === 'useful-links') {
    const ul = res.usefulLinks || [];
    const list = ul.length ? `<div class="list">${ul.map(i => `<div class="item"><span class="title">${esc(i.title)}${i.note ? `<br><span class="muted">${esc(i.note)}</span>` : ''}</span><div class="btns"><a class="btn solid" href="${esc(i.url)}" target="_blank" rel="noopener">Visit site</a></div></div>`).join('')}</div>` : '<div class="list"><div class="empty">Useful links are coming soon.</div></div>';
    view.innerHTML = `<a class="back" href="#resources">← Additional Resources</a><h2 style="font-size:clamp(28px,4vw,40px)">Useful Links</h2><p class="muted">Other websites that are helpful for IB Maths AI SL. Each link opens in a new tab.</p>${list}`;
    return;
  }
  if (tab === 'resources') {
    const n = (res.topicReview || []).length;
    view.innerHTML = `<h2>Additional Resources</h2><a class="tile" href="#topic-review" target="_blank" rel="noopener" style="--c:#0b4f9c;max-width:520px;margin-bottom:28px"><span class="t">Topic Review Questions</span><span class="s">${n} question booklets, most with solutions, grouped by IB topic. Opens in a new tab.</span></a><a class="tile" href="#useful-links" target="_blank" rel="noopener" style="--c:#0b4f9c;max-width:520px;margin-bottom:28px"><span class="t">Useful Links</span><span class="s">${(res.usefulLinks || []).length} websites for revision notes, practice questions and IA ideas. Opens in a new tab.</span></a><a class="tile" href="#tests" target="_blank" rel="noopener" style="--c:#0b4f9c;max-width:520px;margin-bottom:28px"><span class="t">Previous Tests and Solutions</span><span class="s">Past tests with solutions for Grade 11 and Grade 12. Opens in a new tab.</span></a><h2 style="font-size:22px">Other resources</h2>${linkList(res.additional, 'More resources are coming soon.')}`;
    return;
  }
  renderLessons();
}

view.addEventListener('click', e => {
  const g = e.target.closest('[data-g]');
  if (g) { grade = +g.dataset.g; level = 0; try { localStorage.setItem('grade', grade); } catch (err) {} renderLessons(); return; }
  if (e.target.id === 'more') { level++; renderLessons(); }
});
window.addEventListener('hashchange', route);

Promise.all([
  fetch('data/chapters.json').then(r => r.json()),
  fetch('data/lessons.json').then(r => r.json()),
  fetch('data/resources.json').then(r => r.json()).catch(() => ({})),
  loadTaught().catch(() => [])
]).then(([c, l, r, t]) => { chapters = c; lessons = l; res = r; taught = t; route(); })
  .catch(() => { view.innerHTML = '<p>Sorry, the lesson list could not be loaded. Please refresh the page.</p>'; });
})();
