'use strict';
// Builds the PDF report from the plans that match a visitor's choices. Uses pdfmake (vendor/, MIT licence), loaded only when needed.

const COLORS = { ink: '#22211d', soft: '#565249', faint: '#6b675d', rule: '#cfcabe', green: '#006b45', mint: '#bee2c8', stone: '#ebe8e1' };
const PER_TAG = 8, PER_IMPACT = 4, CLOSEST = 10, MAX_PLANS = 60, MATRIX_ROWS = 14, MATRIX_COLS = 6; // how much each section shows

// One question per category, for the "Questions for your own plan" section
const QUESTIONS = {
  Forest: 'Which forests protect people, water or slopes here, and who looks after them as the climate gets hotter and drier?',
  Grassland: 'How will grazing be managed in dry years so that grassland can recover?',
  Desert: 'Which areas are drying out or losing soil, and what is already slowing that down?',
  Floodplain: 'Where does the river need room, and what is being built there now?',
  Mountain: 'How do slopes, snow and glaciers affect landslides and water supply here, and how is that changing?',
  Wetland: 'Which wetlands already store floodwater or shelter the coast, and are they protected?',
  Riparian: 'Where would planting along streams cool the water, slow runoff and hold the banks?',
  Marine: 'Which reefs, seagrass beds or fishing grounds do people depend on, and what else is putting them under strain?',
  Freshwater: 'How will rivers, lakes and groundwater change, and who has first call on the water in a dry year?',
  Agricultural: 'Which crops and livestock are most exposed, and which changes could farmers afford to try first?',
  Coastal: 'Which stretches of coast would you protect, which would you adapt, and where might people eventually need to move?',
  Rural: 'How would people far from services get warnings, water and help in an emergency?',
  Urban: 'Which neighborhoods are hottest or flood most often, and who lives there?',
  Historic: 'Which historic places could be damaged, and what can be done without harming their character?',
  Cultural: 'Which places and practices matter most to people here, and how could the climate affect them?',
  'Mountain Communities': 'Which roads, homes and water sources could be cut off by landslides, floods or fire?',
  Agriculture: 'What advice, seed, insurance or credit would farmers need before they could change what they do?',
  Energy: 'Which parts of the power supply could fail in heat, floods or drought, and what must keep running?',
  Forestry: 'How will the choice of trees, thinning and planting change as conditions shift?',
  Transportation: 'Which roads, bridges and transit lines does everyone rely on, and which are exposed?',
  'Land Use': 'Do zoning and building rules still allow new homes in places that will flood, burn or erode?',
  Water: 'How much water could be saved, reused or stored before new supply is needed?',
  Waste: 'Could floods or heat damage landfills, sewers or treatment plants, and what would that release?',
  Fisheries: 'How are fish stocks moving or shrinking, and what other income could fishing families have?',
  Tourism: 'Which seasons, beaches or landscapes does tourism depend on, and what happens if they change?',
  Food: 'Where does food come from, and what happens if one source fails?',
  'Extreme Weather': 'Who receives warnings today, who is missed, and what do people do when a warning comes?',
  'Climate Adaptation': 'Who will be responsible for adaptation, and how will progress be measured?',
  'Sea Level Rise': 'What sea level are you planning for, by what year, and which assets last longer than that?',
  'Renewable Energy': 'Could local solar, wind or storage keep clinics, pumps and shelters running during outages?',
  'Water Insecurity': 'Who runs short of water first in a drought, and what is the plan for them?',
  'Biodiversity Loss': 'Which species and habitats need room to move, and what stands in their way?',
  'Food Insecurity': 'Who already struggles to buy food, and how would a failed harvest or price rise affect them?',
  'GHG Mitigation': 'Which adaptation measures would also cut emissions, and which would add to them?',
  Displacement: 'Who might have to move, and how will they take part in deciding when and where?',
  'Social Inequality': 'Who is most at risk, who has the least say, and how will both be included from the start?',
  'Extreme Heat': 'Where can people cool down for free, and who checks on those living alone?',
  'Wildfire Risk': 'Which homes and roads are most exposed to fire, and who maintains the cleared space around them?',
  'Ocean Acidification': 'Which shellfish, reefs or fisheries would be affected first, and is anyone measuring it?',
  'Severe Storms': 'Which buildings can be used as shelters, and can they withstand the strongest storms expected?',
  Chaparral: 'How close are homes to chaparral, and how is fire risk managed without stripping hillsides bare?',
  Scrub: 'Where does scrub hold soil in place or shelter wildlife, and what is replacing it?',
  Woodlands: 'Which woodlands are still healthy, and will young trees survive hotter, drier summers?',
  Military: 'How do bases and local communities share plans for flooding, water, power and access roads?',
  'Wildland-Urban Interface': 'How many homes sit next to wildland, and do people there know when and how to leave?',
  Biomass: 'Where would the wood or waste come from, and who would live next to the plant?',
  'Economic Development': 'Which local jobs are most exposed to the climate, and which new ones could adaptation create?',
  'Environmental Justice': 'Which communities already carry the most pollution and risk, and are they first in line for protection?',
  Migration: 'Is climate already one of the reasons people leave or arrive, and are services ready for that?',
  'Carbon Sequestration': 'Which natural areas could store carbon and also reduce flood, heat or erosion risk?',
};
const STEPS = [
  ['Explore hazards', 'List the hazards you already face, and look up how each is expected to change. Note what people value most and could lose.'],
  ['Assess vulnerability and risk', 'Work out who and what is exposed, how badly they could be harmed, and how well they could cope.'],
  ['Investigate options', 'Gather possible measures. The adaptation and measures sections are a starting list. Ask the places to learn from what worked and what they would change.'],
  ['Prioritize and plan', 'Choose a few measures, and give each one an owner, a budget and a date.'],
  ['Take action', 'Start with what is ready now, check progress each year, and change course when conditions or evidence change.'],
];

// Kinds of measure, for the "Approaches compared" section. A measure belongs to the first kind whose words it uses.
const APPROACHES = [
  ['Warnings, data and monitoring', 'Knowing sooner what is coming, and telling people in time.', /warning|forecast|monitor|\bmap(s|ping)?\b|database|\bdata\b|surveillance|weather station|climate information|survey|\bstudy|assess|track/i],
  ['Rules and planning', 'Changing where and how things are built or used.', /\bcode|zoning|land use|\bplan(s|ning)?\b|standard|polic(y|ies)|regulat|\blaw|setback|require|protected area|no net loss|guideline|\bban\b/i],
  ['Working with nature', 'Using living systems to absorb water, heat and waves.', /mangrove|wetland|forest|\btrees?\b|reef|ecosystem|nature|green (space|infra|roof)|habitat|restor|replant|biodivers|shade|parks?\b|riverbank|rangeland|graz/i],
  ['Water and farming practices', 'Using less water, and changing what is grown and how.', /irrigat|crop|\bseed|farm|livestock|animal|catchment|stormwater|spring|moringa|soil|rainwater|wastewater|reuse|recycled water|aquifer|groundwater|reservoir|\bdam|\bwater|fish/i],
  ['Built protection and services', 'Strengthening structures, power, transport and health services.', /\bbuild|infrastructure|drain|seawall|shelter|\broads?\b|\bpower|solar|\bgrid|clinic|health|retrofit|\broof|cooling|energy|\brail|transit|landfill|\bwind\b|hydro|\bports?\b|desalin|bridge/i],
  ['Support, training and finance', 'Giving people the means and skills to act.', /\btrain|\bfund|financ|insurance|credit|cooperative|teach|school|campaign|awareness|women|young|support|income|econom/i],
];
const approachOf = (text) => (APPROACHES.find(([, , re]) => re.test(text)) || APPROACHES[5])[0];

const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
// Names that contain "and" or a comma are separated by semicolons, so each stays distinct
const listNames = (a) => (a.length > 1 && a.some((t) => / and |,/.test(t)) ? a.join('; ') : list(a));
const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const tally = (items) => { const n = new Map(); for (const t of items) n.set(t, (n.get(t) || 0) + 1); return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); };

/** Plans that carry at least one chosen tag in every group where something was chosen, best matches first. */
function matchPlans(plans, chosen, level) {
  const groups = Object.entries(chosen).filter(([, tags]) => tags.length), all = groups.flatMap(([, tags]) => tags);
  return plans
    .filter((p) => groups.length && (!level || p.level === level) && groups.every(([g, tags]) => tags.some((t) => p[g].includes(t))))
    .map((p) => ({ ...p, hits: [...new Set(all.filter((t) => p.all.includes(t)))] }))
    .sort((a, b) => b.hits.length - a.hits.length || b.notes.length - a.notes.length || a.title.localeCompare(b.title));
}

/** Impacts or measures for one tag. Takes turns between places, so no single plan fills the list. */
function notesFor(kind, tag, plans, all) {
  const byPlan = plans.map((p) => p.notes.filter((m) => m.kind === kind && m.tags.includes(tag)).map((m) => ({ ...m, plan: p, score: m.tags.filter((t) => all.includes(t)).length }))
    .sort((a, b) => b.score - a.score)).filter((l) => l.length);
  byPlan.sort((a, b) => b[0].score - a[0].score || (b[0].plan.level !== 'Country or territory') - (a[0].plan.level !== 'Country or territory'));
  const out = []; for (let i = 0; byPlan.some((l) => l[i]); i++) for (const l of byPlan) if (l[i]) out.push(l[i]);
  return out;
}

// A statement that rewords an example from the same page: most of its words are also in the example
const stems = (t) => new Set((t.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).filter((w) => !/^(the|and|for|with|that|from|are|will|would)$/.test(w)).map((w) => w.slice(0, 5)));
function restates(note, example) {
  if (note.plan.link !== example.link || String(note.page) !== String(example.page)) return false;
  const a = stems(note.text), b = stems(example.text);
  return [...a].filter((w) => b.has(w)).length >= a.size * 0.6;
}

const place = (p) => (p.level === 'Country or territory' ? p.title : [p.title, p.level !== 'State' && p.state, p.country].filter(Boolean).join(', '));
const planLabel = (p) => p.doc + (p.year ? ` (${p.year})` : '');

/* The guide: what plans contain, section by section, for each category (tabs Ecosystems, Human Landscapes, Sectors, and Challenges and Responses of the sheet). */
const PARTS = [['A', 'Setting the scene'], ['B', 'Climate risks'], ['C', 'Adaptation'], ['D', 'Cutting emissions'], ['E', 'Making it happen']];
const NOTE = /\s*Examples marked .General example. come from [^.]*\./;
const sentences = (t) => t.split(/(?<=[.!?])\s+(?=[A-Z])/).filter(Boolean);
/** "• Text (Place, p. 12)" and the link on the same line of the links cell */
function toExamples(text, links) {
  const urls = (links || '').split('\n').map((x) => x.trim());
  return (text || '').split('\n').map((l, i) => { const m = l.match(/^\s*•?\s*(General example: )?(.*) \(([^()]*), p\. (\d+)\)\s*$/); return m && /^https:/.test(urls[i] || '') ? { general: !!m[1], text: m[2], place: m[3], page: m[4], link: urls[i] } : null; }).filter(Boolean);
}
/** Sections of one part for the chosen categories. A section that several categories share appears once. */
function mergeSections(part, picks, guide) {
  const by = new Map(), about = [];
  for (const pick of picks) for (const [i, r] of (guide.get(`${pick.group}|${pick.tag}`) || []).entries()) {
    if (r.part[0] !== part) continue;
    if (r.section === 'Whole part') { about.push({ pick, ...r }); continue; }
    const name = r.section.replace(/^\d+\.\s*/, '');
    if (!by.has(name)) by.set(name, { name, part, shared: r.type === 'Shared', desc: r.desc, rows: [], at: 0 });
    const s = by.get(name); s.rows.push({ pick, text: r.text, examples: r.examples }); s.at += i;
  }
  const all = [...by.values()], order = SHARED_ORDER;
  return { about, sections: all.sort((x, y) => y.shared - x.shared || (x.shared ? order.indexOf(x.name) - order.indexOf(y.name) : y.rows.length - x.rows.length || x.at / x.rows.length - y.at / y.rows.length)) };
}
const SHARED_ORDER = ['Executive summary', 'Introduction', 'Local circumstances', 'Laws, policies and institutions', 'How the plan was developed', 'Past and projected climate', 'Impacts and vulnerability', 'Loss and damage', 'Vision, goals and priorities', 'Emissions inventory, forecast and targets', 'Measures by sector', 'Equity and inclusion', 'Action plan', 'Costs and funding', 'Technology, research and skills', 'Governance and coordination', 'Monitoring, reporting and updating', 'Annexes'];
/** What is true for several chosen categories is said once; what is specific to one is labelled with it. */
function mergeText(rows) {
  if (rows.length === 1) return { common: rows[0].text.replace(NOTE, ''), own: [] };
  const lines = rows.map((r) => sentences(r.text.replace(NOTE, ''))), n = tally(lines.flat()).reduce((m, [t, c]) => m.set(t, c), new Map());
  const common = [...new Set(lines.flat().filter((t) => n.get(t) > 1 && !/^Found in connection/.test(t)))].join(' ');
  const COUNT = /^Found in connection with (.+) in (\d+) of the (\d+) plans searched\.$/, counts = lines.flat().map((t) => t.match(COUNT)).filter(Boolean);
  const found = counts.length ? ` Found in connection with ${list(counts.map((m, i) => `${m[1]} in ${m[2]} of the ${m[3]} plans${i ? '' : ' searched'}`))}.` : '';
  lines.forEach((l, i) => { lines[i] = l.filter((t) => !COUNT.test(t)); });
  return { common: (common + found).trim(), own: rows.map((r, i) => ({ tag: r.pick.tag, text: lines[i].filter((t) => n.get(t) === 1).map((t) => t.replace(/^(For|On) [^,.]+, (\w)/, (m, w, c) => c.toUpperCase())).join(' ') })).filter((x) => x.text) };
}
/** Examples take turns between categories. Plans that match the whole selection come first, others only if there are none. */
function pickExamples(rows, byLink, picked, matchedLinks, used) {
  const max = rows.length === 1 ? (picked.length === 1 ? 4 : 3) : Math.min(6, rows.length * 2);
  const seen = new Set(), pools = rows.map((r) => r.examples.map((e) => ({ ...e, plan: byLink.get(e.link), fits: matchedLinks.has(e.link) }))
    .map((e) => ({ ...e, score: (e.plan ? picked.filter((t) => e.plan.all.includes(t)).length : 0) - (e.general ? 5 : 0) })).sort((x, y) => y.score - x.score));
  const all = pools.flat(), good = all.filter((e) => e.fits && !e.general), ok = good.length ? (e) => e.fits && !e.general : all.some((e) => e.fits) ? (e) => e.fits : () => true, limit = all.some((e) => e.fits) ? max : 2;
  const out = [];
  for (let more = true; more && out.length < limit;) { more = false; for (const l of pools) { const e = out.length < limit && l.find((x) => ok(x) && !seen.has(x.text) && !used.has(x.text)); if (e) { seen.add(e.text); used.add(e.text); out.push(e); more = true; } } }
  return out;
}

const reportTitle = (picked) => `Adaptation trends: ${list(picked)}`;

function buildReport({ plans, chosen, level, forPlace, today, letter, url, database, guide = new Map() }) {
  const GROUP_NAMES = { eco: 'Ecosystems', land: 'Human Landscapes', sectors: 'Sectors', topics: 'Challenges and Responses' };
  const picks = Object.entries(chosen).flatMap(([g, tags]) => tags.map((tag) => ({ group: GROUP_NAMES[g], tag })));
  const matched = matchPlans(plans, chosen, level), picked = [...new Set(picks.map((x) => x.tag))], several = picks.length > 1;
  const width = letter ? 612 : 595.28, inner = width - 112;
  // Each statement appears once. The choices take turns, so one of them can't use up all the statements they share.
  const share = (kind, max) => {
    const used = new Set(), pool = picked.map((tag) => notesFor(kind, tag, matched, picked).filter((x) => !shownText.has(norm(x.text)) && !shownExamples.some((e) => restates(x, e)))), shown = picked.map(() => []);
    for (let more = true; more;) { more = false; pool.forEach((l, i) => { const next = shown[i].length < max && l.find((x) => !used.has(x.id)); if (next) { used.add(next.id); shown[i].push(next); more = true; } }); }
    return shown.map((l, i) => ({ shown: l, total: l.length + pool[i].filter((x) => !used.has(x.id)).length }));
  };
  // The guide sections, with the examples each one shows
  const byLink = new Map(plans.map((x) => [x.link, x])), matchedLinks = new Set(matched.map((x) => x.link)), used = new Set();
  const parts = Object.fromEntries(PARTS.map(([k]) => { const m = mergeSections(k, picks, guide); m.sections.forEach((s) => { s.text = mergeText(s.rows); }); return [k, m]; }));
  for (const wide of [false, true]) for (const [k] of PARTS) for (const s of parts[k].sections) if ((s.rows.length > 1) === wide) s.examples = pickExamples(s.rows, byLink, picked, matchedLinks, used);
  const guided = PARTS.some(([k]) => parts[k].sections.length), specific = [...parts.C.sections, ...parts.D.sections].filter((s) => !s.shared);
  const overlap = specific.filter((s) => s.rows.length > 1).sort((x, y) => y.rows.length - x.rows.length);
  // Statements already used as examples are not repeated
  const norm = (t) => t.replace(/\.$/, ''), shownText = new Set([...used].map(norm));
  const shownExamples = PARTS.flatMap(([k]) => parts[k].sections.flatMap((s) => s.examples));
  const impactShare = share('Impact', PER_IMPACT), measureShare = share('Measure', PER_TAG);
  const sections = picked.map((tag, i) => ({ tag, plans: matched.filter((p) => p.all.includes(tag)), impacts: impactShare[i], ...measureShare[i] }));
  // Everything the matching plans say about the chosen subjects, for the counts and comparisons
  const relevant = matched.flatMap((p) => p.notes.filter((m) => m.tags.some((t) => picked.includes(t))).map((m) => ({ ...m, plan: p })));
  const impacts = relevant.filter((m) => m.kind === 'Impact'), measures = relevant.filter((m) => m.kind === 'Measure');
  const HAZARDS = ['Extreme Weather', 'Sea Level Rise', 'Water Insecurity', 'Extreme Heat', 'Wildfire Risk', 'Severe Storms', 'Biodiversity Loss', 'Food Insecurity', 'Displacement', 'Social Inequality'];
  const hazards = tally(impacts.flatMap((m) => m.tags.filter((t) => HAZARDS.includes(t))));
  const approaches = APPROACHES.map(([name, about]) => { const m = measures.filter((x) => approachOf(x.text) === name); return { name, about, n: m.length, places: new Set(m.map((x) => x.plan.link)).size, ex: m.sort((a, b) => b.tags.filter((t) => picked.includes(t)).length - a.tags.filter((t) => picked.includes(t)).length)[0] }; }).filter((a) => a.n).sort((a, b) => b.n - a.n);
  const countries = new Set(matched.map((p) => p.country)).size, years = matched.map((p) => +p.year).filter(Boolean), levels = tally(matched.map((p) => p.level));
  const others = (g) => tally(matched.flatMap((p) => p[g])).filter(([t]) => !picked.includes(t));
  const nMeasures = measures.length;

  let number = 0;
  const h1 = (t) => ({ text: [{ text: `${++number}  `, color: COLORS.faint }, t], style: 'h1', tocItem: true, headlineLevel: 1 });
  const p = (t, extra) => ({ text: t, style: 'body', ...extra });
  const bullets = (items) => ({ ul: items.map((t) => ({ text: t.text || t, margin: [0, 0, 0, 4] })), style: 'body', markerColor: COLORS.green });
  const link = (text, to) => ({ text, link: to, color: COLORS.green, decoration: 'underline' });
  const hair = { hLineWidth: (i, n) => (i === 0 || i === n.table.body.length ? 0 : .5), vLineWidth: () => 0, hLineColor: () => COLORS.rule, paddingLeft: (i) => (i ? 8 : 0), paddingRight: () => 0, paddingTop: () => 5, paddingBottom: () => 5 };
  const bar = (rows, full = (inner - 20) / 2) => {
    const max = rows[0]?.[1] || 1, w = Math.min(full, 330) - 104 - 8 - 26;
    return { table: { widths: [104, w + 26], body: rows.map(([t, v]) => [{ text: t, style: 'small' }, { columnGap: 0, columns: [{ canvas: [{ type: 'rect', x: 0, y: 1, w: Math.max(2, w * v / max), h: 6, color: COLORS.green }], width: Math.max(2, w * v / max) }, { text: String(v), style: 'small', width: 20, margin: [5, 0, 0, 0] }] }]) },
      layout: { ...hair, paddingTop: () => 2, paddingBottom: () => 2 } };
  };
  const measure = (m) => ({ unbreakable: true, margin: [0, 0, 0, 9], stack: [
    { text: m.text, style: 'body', margin: [0, 0, 0, 1] },
    { text: [{ text: place(m.plan), bold: true, color: COLORS.ink }, ` · ${planLabel(m.plan)} · `, link(m.page ? `page ${m.page}` : 'open PDF', m.plan.link)], style: 'small' }] });

  const example = (e) => ({ unbreakable: true, margin: [12, 0, 0, 6], stack: [
    { text: (e.fits ? e.general ? 'General example: ' : '' : 'From a plan outside your selection: ') + e.text + (/[.!?]$/.test(e.text) ? '' : '.'), style: 'body', margin: [0, 0, 0, 1] },
    { text: [{ text: e.place, bold: true, color: COLORS.ink }, ...(e.plan ? [` · ${planLabel(e.plan)}`] : []), ' · ', link(`page ${e.page}`, e.link)], style: 'small' }] });
  const guideSection = (s, i) => [
    { text: [{ text: `${number}.${i + 1}  `, color: COLORS.faint, bold: false }, s.name], style: 'h2', headlineLevel: 2 },
    ...(several ? [{ text: s.rows.length === picks.length ? 'All of your choices' : `For: ${list([...new Set(s.rows.map((r) => r.pick.tag))])}`, style: 'small', color: COLORS.green, margin: [0, 0, 0, 3], headlineLevel: 2 }] : []),
    p(s.desc, { italics: true, margin: [0, 0, 0, 4], headlineLevel: 2 }),
    ...(s.text.common ? [p(s.text.common)] : []),
    ...(s.text.own.length ? [{ ul: s.text.own.map((x) => ({ text: [{ text: `${x.tag}: `, bold: true }, x.text], margin: [0, 0, 0, 3] })), style: 'body', markerColor: COLORS.green }] : []),
    ...(s.examples.length ? [{ text: s.examples.length === 1 ? 'Example' : 'Examples', style: 'h3', margin: [12, 0, 0, 3], headlineLevel: 3 }, ...s.examples.map(example)] : []),
  ];
  const chapter = (k, title) => {
    const m = parts[k]; if (!m.sections.length) return [];
    const about = m.about[0], heading = h1(title), extra = [...new Set(m.about.flatMap((x) => sentences(x.text.replace(NOTE, '')).filter((t) => /^In connection with/.test(t))))];
    const split = several && m.sections.some((s) => !s.shared), out = [heading, ...(about ? [p(about.desc)] : []), ...(extra.length > 1 ? [bullets(extra)] : extra.map((t) => p(t)))];
    let group = '';
    m.sections.forEach((s, i) => {
      const g = !split || s.shared ? '' : s.rows.length > 1 ? 'Topics that serve several of your choices' : 'Topics for one of your choices';
      if (g && g !== group) out.push({ text: g, style: 'band', headlineLevel: 2 }); group = g || group;
      out.push(...guideSection(s, i));
    });
    return out;
  };
  const matrix = () => {
    const rows = [...overlap, ...specific.filter((s) => s.rows.length === 1)].slice(0, MATRIX_ROWS), has = (s, x) => s.rows.some((r) => r.pick === x);
    if (picks.length > MATRIX_COLS) return { table: { headerRows: 1, dontBreakRows: true, widths: [190, '*'], body: [['Topic', 'Matters for'].map((t) => ({ text: t, style: 'th' })), ...rows.map((s) => [{ text: s.name, style: 'small', color: COLORS.ink }, { text: s.rows.map((r) => r.pick.tag).join(', '), style: 'small' }])] }, layout: hair, margin: [0, 2, 0, 8] };
    const dot = (on) => (on ? { canvas: [{ type: 'ellipse', x: 5, y: 4, r1: 3.6, r2: 3.6, color: COLORS.green }] } : { text: '–', style: 'small', color: COLORS.faint });
    return { table: { headerRows: 1, dontBreakRows: true, widths: [170, ...picks.map(() => '*')], body: [[{ text: 'Topic', style: 'th' }, ...picks.map((x) => ({ text: x.tag, style: 'th' }))], ...rows.map((s) => [{ text: s.name, style: 'small', color: COLORS.ink }, ...picks.map((x) => dot(has(s, x)))])] }, layout: hair, margin: [0, 2, 0, 8] };
  };

  const top = others('sectors').slice(0, 3).map((x) => x[0]), topTopics = others('topics').slice(0, 3).map((x) => x[0]);
  const chosenRows = [['Ecosystems', chosen.eco], ['Human landscapes', chosen.land], ['Sectors', chosen.sectors], ['Challenges and responses', chosen.topics], ['Type of place', level ? [level] : []]].filter((r) => r[1]?.length);
  const levelNames = { 'Country or territory': ['country or territory', 'countries or territories'], State: ['state', 'states'], County: ['county', 'counties'], City: ['city', 'cities'], Tribe: ['tribe', 'tribes'] };

  const content = [
    // Cover
    { text: 'CLIMATE ADAPTATION REPORT', style: 'eyebrow', margin: [0, 52, 0, 16] },
    { text: 'Adaptation trends:', style: 'title' },
    { text: list(picked), style: 'subtitle' },
    ...(forPlace ? [{ text: [{ text: 'Prepared for  ', color: COLORS.faint }, forPlace], style: 'body', margin: [0, 18, 0, 0], fontSize: 13 }] : []),
    { canvas: [{ type: 'line', x1: 0, y1: 0, x2: inner, y2: 0, lineWidth: .7, lineColor: COLORS.ink }], margin: [0, 28, 0, 14] },
    { columns: [[String(matched.length), matched.length === 1 ? 'matching plan' : 'matching plans'], [String(countries), countries === 1 ? 'country or territory' : 'countries and territories'], [String(nMeasures), nMeasures === 1 ? 'planned measure' : 'planned measures']].map(([v, l]) => ({ stack: [{ text: v, style: 'figure' }, { text: l, style: 'small' }] })) },
    { text: [`Created on ${today} from `, link('Worldwide Climate Action Plans', database), ', a database by Complexity Group.'], style: 'small', margin: [0, 26, 0, 0] },
    { toc: { title: { text: 'Contents', style: 'h2', margin: [0, 20, 0, 6] }, textStyle: { fontSize: 10, lineHeight: 1.1 }, numberStyle: { color: COLORS.faint } } },

    { ...h1('Summary'), pageBreak: 'before' },
    bullets([
      `${count(matched.length, 'plan')} from ${count(countries, 'country or territory', 'countries and territories')} ${matched.length === 1 ? 'matches' : 'match'} this selection${years.length ? (Math.min(...years) === Math.max(...years) ? `, published in ${years[0]}` : `, published between ${Math.min(...years)} and ${Math.max(...years)}`) : ''}. By type of place: ${list(levels.map(([l, n]) => `${n} ${levelNames[l][n === 1 ? 0 : 1]}`))}.`,
      ...(several && overlap.length ? [{ text: [{ text: 'Where your choices meet: ', bold: true }, `${listNames(overlap.slice(0, 4).map((s) => s.name.toLowerCase()))}. Work on these topics can serve more than one of your choices.`] }] : []),
      ...(!several && specific.length ? [{ text: [{ text: 'Topics to plan for: ', bold: true }, `${listNames(specific.slice(0, 5).map((s) => s.name.toLowerCase()))}.`] }] : []),
      ...(hazards.length ? [`Among the impacts these plans describe, the most common ${hazards.length === 1 ? 'concern is' : 'concerns are'} ${list(hazards.slice(0, 3).map(([t]) => t.toLowerCase()))}.`] : []),
      ...(approaches.length ? [`Of the ${count(measures.length, 'planned measure')} summarized for your selection, the largest group is ${approaches[0].name.toLowerCase()} (${approaches[0].n})${approaches[1] ? `, followed by ${approaches[1].name.toLowerCase()} (${approaches[1].n})` : ''}.`] : []),
      ...(top.length ? [`Beyond your selection, these plans most often cover ${list(top)}${topTopics.length ? `. The challenges and responses they most often cover are ${list(topTopics)}` : ''}.`] : []),
    ]),

    h1('What this report covers'),
    p('The report draws on plans in the database that match these choices:'),
    { table: { widths: [110, '*'], body: chosenRows.map(([k, v]) => [{ text: k, style: 'label' }, { text: v.join(', '), style: 'body', margin: [0, 0, 0, 0] }]) }, layout: hair, margin: [0, 2, 0, 10] },
    p(several ? 'A plan matches when it has at least one of your choices in every group you used. Plans that share the most choices come first.' : 'A plan matches when it is listed under this category in the database.'),
    ...(guided ? [p(`The parts that follow keep the order of a climate action plan. Each section says what it is for, what existing plans put in it, and how some of them did it. You can use them as an outline for your own plan.${several ? ' A section that applies to several of your choices appears once, with what is particular to each choice listed under it.' : ''}`),
      p('A count such as “in 30 of the 42 plans searched” comes from a word search of the plans that could be read, so it is approximate. Its total is the number of readable plans searched for that category, so it can differ from the number of matching plans in this report. A “general example” comes from a plan with your category but is about something else.', { style: 'small', margin: [0, 0, 0, 8] })] : []),

    ...(several && specific.length ? [h1('How your choices connect'),
      p(overlap.length ? `${count(overlap.length, 'topic')} in the adaptation and emissions parts ${overlap.length === 1 ? 'matters' : 'matter'} for more than one of your choices. ${overlap.length === 1 ? 'It comes' : 'They come'} first here and in those parts, because one measure may do several jobs.` : 'None of the topics in the adaptation and emissions parts is shared by your choices, so each is covered separately.'),
      matrix(), ...(specific.length > MATRIX_ROWS ? [p(`Showing ${MATRIX_ROWS} of ${specific.length} topics. The others are in the parts below.`, { style: 'small' })] : [])] : []),

    ...chapter('A', 'Setting the scene'),
    ...(parts.B.sections.length ? chapter('B', 'Climate risks') : hazards.length || sections.some((s) => s.impacts.shown.length) ? [h1('Climate risks')] : []),
    ...(hazards.length ? [{ unbreakable: true, margin: [0, 6, 0, 8], stack: [{ text: 'Most common concerns', style: 'h2' }, p('Number of impact summaries from the matching plans that mention each one.', { style: 'small', margin: [0, 0, 0, 4] }), bar(hazards.slice(0, 6), inner)] }] : []),
    ...(sections.some((s) => s.impacts.shown.length) ? [{ text: 'More impacts from the matching plans', style: 'h2', headlineLevel: 2, margin: [0, 10, 0, 5] },
      ...sections.filter((s) => s.impacts.shown.length).flatMap((s) => [...(several ? [{ text: s.tag, style: 'h3', headlineLevel: 2, margin: [0, 6, 0, 4] }] : []), ...s.impacts.shown.map(measure)])] : []),
    ...chapter('C', 'Adaptation'),
    ...chapter('D', 'Cutting emissions'),
    ...chapter('E', 'Making it happen'),

    ...(sections.some((s) => s.shown.length) ? [h1('More measures from the matching plans'),
      p(`Planned measures not already shown as examples. Page numbers count from the first page of the PDF file.${several ? ' A measure that fits several of your choices appears once.' : ''}`),
      ...sections.filter((s) => s.shown.length).flatMap((s) => [
        ...(several ? [{ text: s.tag, style: 'h2', headlineLevel: 2 }] : []),
        ...(s.total > s.shown.length ? [{ text: `Showing ${s.shown.length} of ${s.total}.`, style: 'small', margin: [0, 0, 0, 8], headlineLevel: 2 }] : [{ text: '', margin: [0, 0, 0, 4] }]),
        ...s.shown.map(measure)])] : []),

    ...(approaches.length ? [h1('Approaches compared'),
      p('All the measures summarized for your selection, sorted by how they work. A plan rarely relies on one approach, so look for a mix that fits your place. Sorting is automatic and approximate.'),
      { table: { headerRows: 1, dontBreakRows: true, widths: [130, 50, 40, '*'], body: [['Approach', 'Measures', 'Plans', 'Example'].map((t) => ({ text: t, style: 'th' })), ...approaches.map((a) => [{ stack: [{ text: a.name, style: 'label', bold: true, color: COLORS.ink }, { text: a.about, style: 'small' }] }, { text: String(a.n), style: 'small' }, { text: String(a.places), style: 'small' }, { text: [{ text: `${place(a.ex.plan)}: `, color: COLORS.ink }, a.ex.text], style: 'small' }])] }, layout: hair, margin: [0, 2, 0, 6] }] : []),

    h1('Places to learn from'),
    p(several ? 'These plans share the most of your choices. Reading a few in full, and contacting the people behind them, will tell you more than this summary can.' : 'These plans have the most statements on your category. Reading a few in full, and contacting the people behind them, will tell you more than this summary can.'),
    { table: { headerRows: 1, dontBreakRows: true, widths: several ? [130, '*', 150] : [170, '*'], body: [['Place', 'Plan', ...(several ? ['Shared choices'] : [])].map((t) => ({ text: t, style: 'th' })), ...matched.slice(0, CLOSEST).map((x) => [{ text: place(x), style: 'small', color: COLORS.ink }, { text: link(planLabel(x), x.link), style: 'small' }, ...(several ? [{ text: x.hits.join(', '), style: 'small' }] : [])])] }, layout: hair, margin: [0, 2, 0, 6] },

    h1('Questions for your own plan'),
    p('Questions to discuss locally before choosing measures. They are prompts by Complexity Group and do not come from the plans.'),
    { table: { dontBreakRows: true, widths: [110, '*'], body: [...picked.map((t) => [t, QUESTIONS[t] || 'What is changing here, who is affected first, and what is already being done?']), ...(several && overlap.length ? [['Your choices together', `Which measures for ${overlap[0].name.toLowerCase()} would help with ${list([...new Set(overlap[0].rows.map((r) => r.pick.tag))].slice(0, 4))} at once, and could any of them make one better and another worse?`]] : [])].map(([t, q]) => [{ text: t, style: 'label', bold: true, color: COLORS.ink }, { text: q, style: 'body', margin: [0, 0, 0, 0] }]) }, layout: hair, margin: [0, 2, 0, 6] },

    h1('Steps to get started'),
    p(['The order follows the five Steps to Resilience in the ', link('U.S. Climate Resilience Toolkit', 'https://toolkit.climate.gov/steps-to-resilience/steps-resilience-overview'), '. The advice under each step is Complexity Group’s.']),
    { ol: STEPS.map(([t, d]) => ({ text: [{ text: `${t}. `, bold: true }, d], margin: [0, 0, 0, 5] })), style: 'body' },

    h1('Limits of this report'),
    bullets([
      'A measure in a plan is an intention. The report does not show whether it was funded, carried out or worked.',
      'It shows a few examples, impacts and measures from the plans, not all of them. A subject that is missing here may still be in a plan.',
      'Claude (Opus 5.6), an AI model, wrote the section descriptions, chose the passages and summarized them, and many come from plans in other languages. Check the page in the plan before you rely on or quote anything.',
      'Statements such as “most plans” describe the plans in the database, which is not a complete list of the world’s plans.',
      'Most categories were assigned by counting words in each document, so some plans may be missing or included by mistake.',
      'What suits one place may not suit another. Local data, local knowledge and professional advice are still needed.',
    ]),

    h1('Plans in this report'),
    p(matched.length > MAX_PLANS ? `The ${MAX_PLANS} closest matches of ${matched.length}. The rest are in the online database.` : `${matched.length === 1 ? 'The matching plan' : 'All matching plans, closest matches first'}. Each title opens the document.`),
    { table: { headerRows: 1, dontBreakRows: true, widths: [170, '*', 32], body: [['Place', 'Plan', 'Year'].map((t) => ({ text: t, style: 'th' })), ...matched.slice(0, MAX_PLANS).map((x) => [{ text: place(x), style: 'small', color: COLORS.ink }, { text: link(x.doc, x.link), style: 'small' }, { text: x.year || '–', style: 'small' }])] }, layout: { ...hair, paddingTop: () => 3, paddingBottom: () => 3 }, margin: [0, 2, 0, 6] },

    h1('About this report'),
    p(['Report generator: ', link(url.replace('https://', '').replace(/\/$/, ''), url)]),
    p(['Suggested citation: Complexity Group. (' + today.match(/\d{4}/)[0] + '). ', { text: reportTitle(picked), italics: true }, ` [Report created on ${today}]. Climate Adaptation Report Generator. ${url}`]),
    p('The generator is free software under the GNU General Public License v3.0. The plans remain under their publishers’ terms.'),
  ];

  return { matched, nMeasures, parts, doc: {
    info: { title: reportTitle(picked), author: 'Complexity Group', subject: 'Climate adaptation report', creator: url },
    pageSize: letter ? 'LETTER' : 'A4', pageMargins: [56, 60, 56, 60], lang: 'en',
    footer: (page, pages) => (page === 1 ? '' : { columns: [{ text: (reportTitle(picked).length > 90 ? `Adaptation trends: ${picked.length} choices` : reportTitle(picked)), style: 'small' }, { text: `${page} of ${pages}`, style: 'small', alignment: 'right', width: 60 }], margin: [56, 22, 56, 0] }),
    background: (page) => (page === 1 ? { canvas: [{ type: 'rect', x: 0, y: 0, w: width, h: letter ? 792 : 841.89, color: COLORS.stone }] } : null),
    // Keeps a heading together with what follows it
    pageBreakBefore: (n, after) => n.headlineLevel === 1 ? n.startPosition.verticalRatio > .74 : n.headlineLevel === 2 && (n.style === 'h2' || n.style === 'band') && n.startPosition.verticalRatio > .8 || n.headlineLevel === 3 && n.startPosition.verticalRatio > .9,
    defaultStyle: { font: 'Newsreader', fontSize: 11, lineHeight: 1.22, color: COLORS.ink },
    styles: {
      eyebrow: { font: 'Manrope', bold: true, fontSize: 8.5, characterSpacing: 1.1 }, title: { font: 'NewsreaderLight', fontSize: 40, lineHeight: 1 }, subtitle: { font: 'NewsreaderLight', italics: true, fontSize: 21, lineHeight: 1.12, color: COLORS.green, margin: [0, 10, 0, 0] },
      figure: { font: 'NewsreaderLight', fontSize: 34, lineHeight: 1 }, h1: { fontSize: 19, lineHeight: 1.1, margin: [0, 20, 0, 8] }, h2: { fontSize: 14, bold: true, margin: [0, 10, 0, 1] }, band: { font: 'Manrope', bold: true, fontSize: 9, color: COLORS.green, margin: [0, 14, 0, 0] }, h3: { font: 'Manrope', bold: true, fontSize: 8.5, margin: [0, 4, 0, 3] },
      body: { margin: [0, 0, 0, 7] }, small: { fontSize: 9.5, lineHeight: 1.3, color: COLORS.soft }, th: { font: 'Manrope', bold: true, fontSize: 8 }, label: { font: 'Manrope', fontSize: 8.5, lineHeight: 1.3, color: COLORS.soft },
    },
    content } };
}

if (typeof module !== 'undefined') module.exports = { buildReport, matchPlans, toExamples, mergeSections };
