'use strict';
// Plans come from the "Database" tab of Complexity Group's "Worldwide Database of Climate Action Plans" Google Sheet,
// impacts and measures from its "Summaries" tab, and what plans contain in each section from the tabs "Ecosystems",
// "Human Landscapes", "Sectors" and "Challenges and Responses". All are read live, and the copies in data/ are used if that fails.
const SHEET = 'https://docs.google.com/spreadsheets/d/1WPhG3RhsqLI_gF92wrfnA4-otBluKeudzkTijYJ2VNw/export?format=csv&gid=';
const PLANS = [SHEET + '86603214', 'data/climate_action_plans.csv'];
const NOTES = [SHEET + '1794097474', 'data/plan_notes.csv'];
const GUIDE = { Ecosystems: '2067919930', 'Human Landscapes': '840237878', Sectors: '594431982', 'Challenges and Responses': '1082240009' }, GUIDE_COPY = 'data/plan_sections.csv';
const SAVED_ON = 'December 26, 2026';
const PAGE_URL = 'https://www.complexitygroup.org/report-generator-climate-adaptation-plans/', DATABASE_URL = 'https://www.complexitygroup.org/database-worldwide-climate-action-plans/';
// Spelling variants in the sheet, merged so that each tag appears once in the filters
const SAME = { mountainous: 'Mountain Communities', wui: 'Wildland-Urban Interface', wetlands: 'Wetland', floodplains: 'Floodplain', coasta: 'Coastal', watshoe: 'Washoe', mountains: 'Mountain', grasslands: 'Grassland', 'food systems': 'Food' };

const $ = (q) => document.querySelector(q);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
const tags = (...cells) => [...new Set(cells.flatMap((c) => clean(c).split(',')).map((t) => t.trim()).filter(Boolean)
  .map((t) => SAME[t.toLowerCase()] || t[0].toUpperCase() + t.slice(1)))].sort();

// CSV with quoted cells that can hold commas and line breaks
function parse(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift().map(clean);
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] || ''])));
}
function toPlan(r) {
  const full = clean(r['Plan Name']), tribe = clean(r.Tribe), city = clean(r.City), state = clean(r['US State']), county = clean(r.County).replace(/ County$/i, '');
  const country = (clean(r.Country).match(/\(([^)]+)\)$/) || [])[1] || clean(r.Country).replace(/^(Turkiye) Republic of$/, 'Türkiye').replace(/^(.+), ((?:Democratic )?Republic of(?: the)?)$/, '$2 $1');
  const level = city ? 'City' : county ? 'County' : tribe ? 'Tribe' : state ? 'State' : 'Country or territory';
  const p = { level, country, state, doc: full.split(' - ')[0].replace(/\s*\(\d{4}\)$/, ''), year: clean(r['Publication Date']), link: clean(r['PDF Link']),
    title: { City: city, County: `${county} County`, Tribe: `${tribe} Tribe`, State: state, 'Country or territory': country }[level],
    eco: tags(r['Terrestrial Ecosystem'], r['Aquatic Ecosystem']), land: tags(r['Human Landscape']), sectors: tags(r.Sectors), topics: tags(r['Challenges and Responses'] || r.Topics), notes: [] };
  p.all = [...p.eco, ...p.land, ...p.sectors, ...p.topics];
  return p;
}

const GROUPS = { eco: 'Ecosystems', land: 'Human Landscapes', sectors: 'Sectors', topics: 'Challenges and Responses' };
let plans = [], guide = new Map();
const chosen = () => Object.fromEntries(Object.keys(GROUPS).map((g) => [g, [...document.querySelectorAll(`#groups input[name=${g}]:checked`)].map((i) => i.value)]));

function detail(c, impacts, measures) {
  const picks = Object.entries(c).flatMap(([g, v]) => v.map((tag) => ({ group: GROUPS[g], tag }))), found = ['A', 'B', 'C', 'D', 'E'].flatMap((k) => mergeSections(k, picks, guide).sections), both = found.filter((s) => !s.shared && s.rows.length > 1).length;
  const extra = [impacts && plural(impacts, 'climate impact'), measures && plural(measures, 'planned measure')].filter(Boolean).join(' and ');
  return [found.length && `The report will have ${plural(found.length, 'plan section')}${picks.length > 1 ? `, with ${both ? plural(both, 'topic') : 'no topics'} shared by your choices` : ''}.`, extra && `It will also draw on ${extra}.`].filter(Boolean).join(' ');
}
function update() {
  const c = chosen(), any = Object.values(c).some((v) => v.length), found = matchPlans(plans, c, $('#level').value), picked = Object.values(c).flat();
  const notes = found.flatMap((p) => p.notes.filter((n) => n.tags.some((t) => picked.includes(t)))), n = (kind) => notes.filter((x) => x.kind === kind).length;
  $('#match').textContent = !any ? 'Pick at least one category.' : found.length ? `${plural(found.length, 'plan')} ${found.length === 1 ? 'matches' : 'match'} your choices.` : 'No plans match all of these choices.';
  $('#detail').textContent = any && found.length ? detail(c, n('Impact'), n('Measure')) : any ? 'Try removing a choice, or using fewer groups.' : '';
  $('#cite-title').textContent = any ? reportTitle([...new Set(picked)]) : 'Adaptation trends: [your choices]';
  $('#go').disabled = false; $('#need').hidden = true; $('#clear').hidden = !any; $('#said').textContent = '';
}

const script = (src) => new Promise((ok, no) => { const s = el('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Could not load ' + src)); document.head.append(s); });
const base64 = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error('Could not load ' + url); const b = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
let ready;
function loadPdfTools() {
  ready = ready || (async () => {
    const files = ['Newsreader-Light', 'Newsreader-Regular', 'Newsreader-Medium', 'Newsreader-Italic', 'Manrope-Medium', 'Manrope-Bold'].map((f) => f + '.ttf');
    const [data] = await Promise.all([Promise.all(files.map((f) => base64('vendor/' + f))), script('vendor/pdfmake.min.js')]);
    pdfMake.vfs = Object.fromEntries(files.map((f, i) => [f, data[i]]));
    const [light, regular, medium, italic, sans, sansBold] = files;
    pdfMake.fonts = { Newsreader: { normal: regular, bold: medium, italics: italic, bolditalics: italic }, NewsreaderLight: { normal: light, bold: medium, italics: italic, bolditalics: italic }, Manrope: { normal: sans, bold: sansBold, italics: sans, bolditalics: sansBold } };
  })().catch((e) => { ready = null; throw e; });
  return ready;
}
async function create(e) {
  e.preventDefault();
  if ($('#go').disabled) return;
  // Nothing to report on yet: take the visitor to the categories and say what is needed
  const now = chosen(), any = Object.values(now).some((v) => v.length);
  if (!any || !matchPlans(plans, now, $('#level').value).length) {
    $('#need').textContent = any ? 'No plans match all of your choices. Remove one, or use fewer groups, then create your report.' : 'Pick at least one category below, then create your report.';
    $('#need').hidden = false; $('#need').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    ($('#groups input:checked') || $('#groups input')).focus({ preventScroll: true });
    return;
  }
  $('#go').disabled = true; $('#said').textContent = 'Creating your report. This can take a few seconds.';
  try {
    await loadPdfTools();
    const c = chosen(), place = clean($('#place').value), today = new Date();
    const { doc, matched } = buildReport({ plans, guide, chosen: c, level: $('#level').value, forPlace: place, letter: /-(US|CA|MX|PH)$/i.test(navigator.language),
      today: today.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), url: PAGE_URL, database: DATABASE_URL });
    const slug = (s) => s.normalize('NFD').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const day = [today.getFullYear(), today.getMonth() + 1, today.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    const name = `Climate-Adaptation-Report_${slug(place || Object.values(c).flat().slice(0, 3).join(' '))}_${day}.pdf`;
    await new Promise((ok, no) => { try { pdfMake.createPdf(doc).download(name, ok); } catch (err) { no(err); } });
    $('#said').textContent = `Your report on ${plural(matched.length, 'plan')} is ready: ${name}. Look in your downloads.`;
  } catch (err) { console.error(err); $('#said').textContent = 'The report could not be created. Please reload the page and try again.'; }
  $('#go').disabled = false;
}

async function load(urls) {
  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (res.ok) { const rows = parse(await res.text()); if (rows.length) return { rows, live: url.startsWith('https:') }; }
    } catch (e) { console.warn(e); }
  }
  throw new Error('No data');
}
async function loadGuide() {
  let rows;
  try { rows = (await Promise.all(Object.entries(GUIDE).map(async ([g, gid]) => (await load([SHEET + gid])).rows.map((r) => ({ Group: g, ...r }))))).flat(); }
  catch (e) { console.warn(e); rows = (await load([GUIDE_COPY])).rows; }
  const out = new Map();
  for (const r of rows) {
    const key = `${clean(r.Group)}|${SAME[clean(r.Category).toLowerCase()] || clean(r.Category)}`; if (!clean(r.Section)) continue;
    if (!out.has(key)) out.set(key, []);
    out.get(key).push({ part: clean(r.Part), section: clean(r.Section), type: clean(r['Section Type']), desc: clean(r['What It Is Meant to Describe']), text: clean(r['What the Plans Include']), examples: toExamples(r['Interesting Examples (PDF Page)'], r['PDF Links (Same Order as the Examples)']) });
  }
  return out;
}
(async () => {
  try {
    const [a, b, g] = await Promise.all([load(PLANS), load(NOTES), loadGuide().catch((e) => { console.error(e); return new Map(); })]);
    guide = g;
    plans = a.rows.filter((r) => clean(r['Plan Name']) && /^https:/.test(clean(r['PDF Link']))).map(toPlan);
    // A statement belongs to one exact PDF, so statements about a replaced document are never shown
    const byLink = new Map(plans.map((p) => [p.link, p]));
    b.rows.forEach((r, id) => { const p = byLink.get(clean(r['PDF Link'])), text = clean(r.Summary), kind = clean(r.Kind); if (p && text && /^(Impact|Measure)$/.test(kind)) p.notes.push({ id, kind, text, page: clean(r.Page), tags: tags(r.Tags) }); });
    for (const [g, name] of Object.entries(GROUPS)) {
      const n = new Map(); for (const p of plans) for (const t of p[g]) n.set(t, (n.get(t) || 0) + 1);
      const set = el('fieldset'), box = el('div', null, 'chips'); set.append(el('legend', name), box);
      [...n].sort((x, y) => x[0].localeCompare(y[0])).forEach(([t, v]) => { const l = el('label', null, 'chip'), i = el('input'), s = el('span', t); i.type = 'checkbox'; i.name = g; i.value = t; s.append(el('em', v)); l.append(i, s); box.append(l); });
      $('#groups').append(set);
    }
    const names = { 'Country or territory': 'Countries and territories', State: 'US states', County: 'Counties', City: 'Cities', Tribe: 'Tribes' };
    Object.entries(names).forEach(([v, t]) => { if (plans.some((p) => p.level === v)) $('#level').append(new Option(t, v)); });
    const countries = new Set(plans.map((p) => p.country)).size;
    $('#headline').replaceChildren(el('mark', plural(plans.length, 'climate plan')), ` from ${plural(countries, 'country or territory', 'countries and territories')}`);
    $('#lede').textContent = 'Useful if your place has no climate plan yet, if you are updating one, or if you want to see how others facing similar conditions are preparing.';
    const examples = [...guide.values()].flat().flatMap((r) => r.examples), sources = new Set([...examples.map((x) => x.link), ...plans.filter((p) => p.notes.length).map((p) => p.link)]).size;
    $('#covered').textContent = `So far they come from ${sources} of the ${plans.length} plans. The other plans still count in the totals and appear in the list of plans.`;
    $('#status').textContent = a.live ? 'They are read from its live list.' : `This page is using a copy saved on ${SAVED_ON}.`;
    $('#cite-year').textContent = new Date().getFullYear(); $('#cite-date').textContent = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    update();
  } catch (e) { console.error(e); $('#match').textContent = 'The plans could not be loaded. Please try again later.'; }
})();
$('#form').addEventListener('change', update);
$('#form').addEventListener('submit', create);
$('#place').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
$('#clear').addEventListener('click', () => { document.querySelectorAll('#groups input:checked').forEach((i) => { i.checked = false; }); update(); $('#groups input').focus(); });

// Introduction text: four lines or fewer stay in the first column; longer text runs in two.
function fitIntro(c){c.classList.add('one');let n=0;for(const p of c.children)n+=Math.round(p.offsetHeight/parseFloat(getComputedStyle(p).lineHeight));c.classList.toggle('one',n<=4)}
const introSizes=new ResizeObserver(es=>requestAnimationFrame(()=>es.forEach(e=>fitIntro(e.target))));
document.querySelectorAll('.intro .cols').forEach(c=>introSizes.observe(c));
