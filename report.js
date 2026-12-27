'use strict';
// Builds the PDF report from the plans that match a visitor's choices. Uses pdfmake (vendor/, MIT licence), loaded only when needed.

const COLORS = { ink: '#22211d', soft: '#565249', faint: '#6b675d', rule: '#cfcabe', green: '#006b45', mint: '#bee2c8', stone: '#ebe8e1' };
const PER_TAG = 10, PER_IMPACT = 4, CLOSEST = 10, MAX_PLANS = 60; // how much each section shows

// One question per tag, for section 8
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
  Mountainous: 'Which roads, homes and water sources could be cut off by landslides, floods or fire?',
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
  'Carbon Sequestration': 'Which natural areas could store carbon and also reduce flood, heat or erosion risk?',
};
const STEPS = [
  ['Explore hazards', 'List the hazards you already face, and look up how each is expected to change. Note what people value most and could lose.'],
  ['Assess vulnerability and risk', 'Work out who and what is exposed, how badly they could be harmed, and how well they could cope.'],
  ['Investigate options', 'Gather possible measures. Section 4 is a starting list. Ask the places in section 7 what worked and what they would change.'],
  ['Prioritize and plan', 'Choose a few measures, and give each one an owner, a budget and a date.'],
  ['Take action', 'Start with what is ready now, check progress each year, and change course when conditions or evidence change.'],
];

// Kinds of measure, for the comparison in section 5. A measure belongs to the first kind whose words it uses.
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

const place = (p) => (p.level === 'Country or territory' ? p.title : [p.title, p.level !== 'State' && p.state, p.country].filter(Boolean).join(', '));
const planLabel = (p) => p.doc + (p.year ? ` (${p.year})` : '');

function buildReport({ plans, chosen, level, forPlace, today, letter, url, database }) {
  const matched = matchPlans(plans, chosen, level), picked = Object.values(chosen).flat();
  const width = letter ? 612 : 595.28, inner = width - 112;
  // Each statement appears once. The choices take turns, so one of them can't use up all the statements they share.
  const share = (kind, max) => {
    const used = new Set(), pool = picked.map((tag) => notesFor(kind, tag, matched, picked)), shown = picked.map(() => []);
    for (let more = true; more;) { more = false; pool.forEach((l, i) => { const next = shown[i].length < max && l.find((x) => !used.has(x.id)); if (next) { used.add(next.id); shown[i].push(next); more = true; } }); }
    return shown.map((l, i) => ({ shown: l, total: l.length + pool[i].filter((x) => !used.has(x.id)).length }));
  };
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

  const h1 = (n, t, id) => ({ text: [{ text: `${n}  `, color: COLORS.faint }, t], style: 'h1', tocItem: true, id, headlineLevel: 1 });
  const p = (t, extra) => ({ text: t, style: 'body', ...extra });
  const bullets = (items) => ({ ul: items.map((t) => ({ text: t.text || t, margin: [0, 0, 0, 4] })), style: 'body', markerColor: COLORS.green });
  const link = (text, to) => ({ text, link: to, color: COLORS.green, decoration: 'underline' });
  const hair = { hLineWidth: (i, n) => (i === 0 || i === n.table.body.length ? 0 : .5), vLineWidth: () => 0, hLineColor: () => COLORS.rule, paddingLeft: (i) => (i ? 8 : 0), paddingRight: () => 0, paddingTop: () => 5, paddingBottom: () => 5 };
  const bar = (rows, full = (inner - 20) / 2) => {
    const max = rows[0]?.[1] || 1, w = Math.min(full, 330) - 104 - 8 - 26;
    return { table: { widths: [104, w + 26], body: rows.map(([t, v]) => [{ text: t, style: 'small' }, { columnGap: 0, columns: [{ canvas: [{ type: 'rect', x: 0, y: 3, w: Math.max(2, w * v / max), h: 6, color: COLORS.green }], width: Math.max(2, w * v / max) }, { text: String(v), style: 'small', width: 20, margin: [5, 0, 0, 0] }] }]) },
      layout: { ...hair, paddingTop: () => 2, paddingBottom: () => 2 } };
  };
  const measure = (m) => ({ unbreakable: true, margin: [0, 0, 0, 9], stack: [
    { text: m.text, style: 'body', margin: [0, 0, 0, 1] },
    { text: [{ text: place(m.plan), bold: true, color: COLORS.ink }, ` · ${planLabel(m.plan)} · `, link(m.page ? `page ${m.page}` : 'open PDF', m.plan.link)], style: 'small' }] });

  const top = others('sectors').slice(0, 3).map((x) => x[0]), topTopics = others('topics').slice(0, 3).map((x) => x[0]);
  const chosenRows = [['Ecosystems', chosen.eco], ['Landscapes', chosen.land], ['Sectors', chosen.sectors], ['Topics', chosen.topics], ['Type of place', level ? [level] : []]].filter((r) => r[1]?.length);
  const levelNames = { 'Country or territory': ['country or territory', 'countries or territories'], State: ['state', 'states'], County: ['county', 'counties'], City: ['city', 'cities'], Tribe: ['tribe', 'tribes'] };

  const content = [
    // Cover
    { text: 'CLIMATE ADAPTATION REPORT', style: 'eyebrow', margin: [0, 96, 0, 18] },
    { text: 'How others plan to adapt', style: 'title' },
    { text: list(picked), style: 'subtitle' },
    ...(forPlace ? [{ text: [{ text: 'Prepared for  ', color: COLORS.faint }, forPlace], style: 'body', margin: [0, 18, 0, 0], fontSize: 13 }] : []),
    { canvas: [{ type: 'line', x1: 0, y1: 0, x2: inner, y2: 0, lineWidth: .7, lineColor: COLORS.ink }], margin: [0, 40, 0, 16] },
    { columns: [[String(matched.length), matched.length === 1 ? 'matching plan' : 'matching plans'], [String(countries), countries === 1 ? 'country or territory' : 'countries and territories'], [String(nMeasures), nMeasures === 1 ? 'planned measure' : 'planned measures']].map(([v, l]) => ({ stack: [{ text: v, style: 'figure' }, { text: l, style: 'small' }] })) },
    { text: [`Created on ${today} from `, link('Worldwide Climate Action Plans', database), ', a database by Complexity Group.'], style: 'small', margin: [0, 44, 0, 0] },
    { toc: { title: { text: 'Contents', style: 'h2', margin: [0, 26, 0, 8] }, textStyle: { fontSize: 10.5 }, numberStyle: { color: COLORS.faint } } },

    // 1
    { ...h1(1, 'Summary'), pageBreak: 'before' },
    bullets([
      `${count(matched.length, 'plan')} from ${count(countries, 'country or territory', 'countries and territories')} match this selection${years.length ? `, published between ${Math.min(...years)} and ${Math.max(...years)}` : ''}. By type of place: ${list(levels.map(([l, n]) => `${n} ${levelNames[l][n === 1 ? 0 : 1]}`))}.`,
      ...(hazards.length ? [`Among the impacts these plans describe, the most common concerns are ${list(hazards.slice(0, 3).map(([t]) => t.toLowerCase()))}.`] : []),
      ...(approaches.length ? [`Of the ${count(measures.length, 'planned measure')} summarized for your selection, the largest group is ${approaches[0].name.toLowerCase()} (${approaches[0].n})${approaches[1] ? `, followed by ${approaches[1].name.toLowerCase()} (${approaches[1].n})` : ''}.`] : []),
      ...sections.filter((s) => s.shown.length).slice(0, 4).map((s) => ({ text: [{ text: `${s.tag}: `, bold: true }, `${count(s.plans.length, 'plan')}. An example from ${place(s.shown[0].plan)}: ${s.shown[0].text}`] })),
      ...(top.length ? [`Beyond your selection, these plans most often cover ${list(top)}${topTopics.length ? `, and the topics ${list(topTopics)}` : ''}. Measures in those areas may be worth planning together.`] : []),
    ]),

    // 2
    h1(2, 'What this report covers'),
    p('The report draws on plans in the database that match these choices:'),
    { table: { widths: [110, '*'], body: chosenRows.map(([k, v]) => [{ text: k, style: 'small' }, { text: v.join(', '), style: 'body', margin: [0, 0, 0, 0] }]) }, layout: hair, margin: [0, 2, 0, 10] },
    p('A plan is included when it has at least one chosen tag in every group you used. Plans that share the most tags with your selection come first.'),

    // 3
    { unbreakable: true, stack: [h1(3, 'Climate impacts'),
      p('What the plans say is already happening or expected. An impact that fits several of your choices appears once.'),
      ...(hazards.length ? [{ text: 'Most common concerns', style: 'h3' }, p('Number of impact summaries that mention each one.', { style: 'small' }), bar(hazards.slice(0, 6), inner)] : [])], margin: [0, 0, 0, 8] },
    ...(sections.some((s) => s.impacts.shown.length) ? sections.filter((s) => s.impacts.shown.length).flatMap((s) => [{ text: s.tag, style: 'h2', headlineLevel: 2, margin: [0, 8, 0, 5] }, ...s.impacts.shown.map(measure)]) : [p('No impacts have been summarized for this selection yet. See the plans in section 11.')]),

    // 4
    h1(4, 'What others are planning'),
    p('Each measure is a short summary of a passage in the plan. Page numbers count from the first page of the PDF file. A measure that fits several of your choices appears once.'),
    ...sections.flatMap((s) => [
      { text: s.tag, style: 'h2', headlineLevel: 2 },
      { text: s.shown.length ? `${count(s.plans.length, 'matching plan')} with this tag.${s.total > s.shown.length ? ` Showing ${s.shown.length} of ${s.total} measures.` : ''}` : `${count(s.plans.length, 'matching plan')} with this tag. ${s.plans.length ? 'No further measures were summarized for it, so see the plans in section 11.' : ''}`, style: 'small', margin: [0, 0, 0, 8], headlineLevel: 2 },
      ...s.shown.map(measure)]),

    // 5
    h1(5, 'Approaches compared'),
    p('The same measures sorted by how they work. A plan rarely relies on one approach, so look for a mix that fits your place. Sorting is automatic and approximate.'),
    { table: { headerRows: 1, dontBreakRows: true, widths: [130, 50, 40, '*'], body: [['Approach', 'Measures', 'Plans', 'Example'].map((t) => ({ text: t, style: 'th' })), ...approaches.map((a) => [{ stack: [{ text: a.name, style: 'small', bold: true, color: COLORS.ink }, { text: a.about, style: 'small' }] }, { text: String(a.n), style: 'small' }, { text: String(a.places), style: 'small' }, { text: [{ text: `${place(a.ex.plan)}: `, color: COLORS.ink }, a.ex.text], style: 'small' }])] }, layout: hair, margin: [0, 2, 0, 6] },

    // 6
    h1(6, 'What these plans have in common'),
    p('Number of matching plans with each tag, most common first.'),
    { columns: [['Sectors', 'sectors'], ['Topics', 'topics']].map(([t, g]) => ({ stack: [{ text: t, style: 'h3' }, bar(tally(matched.flatMap((x) => x[g])).slice(0, 8))] })), columnGap: 20, margin: [0, 4, 0, 6], unbreakable: true },
    { columns: [['Landscapes', 'land'], ['Ecosystems', 'eco']].map(([t, g]) => { const r = tally(matched.flatMap((x) => x[g])).slice(0, 8); return { stack: [{ text: t, style: 'h3' }, r.length ? bar(r) : p('No tags')] }; }), columnGap: 20, margin: [0, 4, 0, 6], unbreakable: true },

    // 7
    h1(7, 'Places to learn from'),
    p('These plans share the most tags with your selection. Reading a few in full, and contacting the people behind them, will tell you more than this summary can.'),
    { table: { headerRows: 1, dontBreakRows: true, widths: [130, '*', 150], body: [['Place', 'Plan', 'Shared tags'].map((t) => ({ text: t, style: 'th' })), ...matched.slice(0, CLOSEST).map((x) => [{ text: place(x), style: 'small', color: COLORS.ink }, { text: link(planLabel(x), x.link), style: 'small' }, { text: x.hits.join(', '), style: 'small' }])] }, layout: hair, margin: [0, 2, 0, 6] },

    // 8
    h1(8, 'Questions for your own plan'),
    p('Questions to discuss locally before choosing measures. Complexity Group wrote these as prompts; they do not come from the plans.'),
    { table: { dontBreakRows: true, widths: [110, '*'], body: picked.map((t) => [{ text: t, style: 'small', bold: true, color: COLORS.ink }, { text: QUESTIONS[t] || 'What is changing here, who is affected first, and what is already being done?', style: 'body', margin: [0, 0, 0, 0] }]) }, layout: hair, margin: [0, 2, 0, 6] },

    // 9
    h1(9, 'Steps to get started'),
    p(['The order follows the five Steps to Resilience in the ', link('U.S. Climate Resilience Toolkit', 'https://toolkit.climate.gov/steps-to-resilience/steps-resilience-overview'), '. The advice under each step is Complexity Group’s.']),
    { ol: STEPS.map(([t, d]) => ({ text: [{ text: `${t}. `, bold: true }, d], margin: [0, 0, 0, 5] })), style: 'body' },

    // 10
    h1(10, 'Limits of this report'),
    bullets([
      'A measure in a plan is an intention. The report does not show whether it was funded, carried out or worked.',
      'It shows a few impacts and measures from each plan, not all of them. A subject that is missing here may still be in the plan.',
      'Claude, an AI model, selected and summarized the passages, and many come from plans in other languages. Check the page in the plan before you rely on or quote anything.',
      'Some matching plans have no summaries yet. They count in the totals and appear in section 11.',
      'Most tags come from counting words in each document, so some plans may be missing or included by mistake.',
      'What suits one place may not suit another. Local data, local knowledge and professional advice are still needed.',
    ]),

    // 11
    h1(11, 'Plans in this report'),
    p(matched.length > MAX_PLANS ? `The ${MAX_PLANS} closest matches of ${matched.length}. The rest are in the online database.` : 'All matching plans, closest matches first. Each title opens the document.'),
    { table: { headerRows: 1, dontBreakRows: true, widths: [170, '*', 32], body: [['Place', 'Plan', 'Year'].map((t) => ({ text: t, style: 'th' })), ...matched.slice(0, MAX_PLANS).map((x) => [{ text: place(x), style: 'small', color: COLORS.ink }, { text: link(x.doc, x.link), style: 'small' }, { text: x.year || '–', style: 'small' }])] }, layout: { ...hair, paddingTop: () => 3, paddingBottom: () => 3 }, margin: [0, 2, 0, 6] },

    // 12
    h1(12, 'About this report'),
    p(['Report generator: ', link(url.replace('https://', '').replace(/\/$/, ''), url)]),
    p(['Suggested citation: Complexity Group. (2026). ', { text: 'Climate Adaptation Report Generator', italics: true }, ` [Web application]. ${url} (report created on ${today} for: ${list(picked)}).`]),
    p('The generator is free software under the GNU General Public License v3.0. The plans remain under their publishers’ terms.'),
  ];

  return { matched, nMeasures, doc: {
    info: { title: `How others plan to adapt: ${list(picked)}`, author: 'Complexity Group', subject: 'Climate adaptation report', creator: url },
    pageSize: letter ? 'LETTER' : 'A4', pageMargins: [56, 60, 56, 60], lang: 'en',
    footer: (page, pages) => (page === 1 ? '' : { columns: [{ text: `How others plan to adapt: ${list(picked)}`.slice(0, 90), style: 'small' }, { text: `${page} of ${pages}`, style: 'small', alignment: 'right', width: 60 }], margin: [56, 22, 56, 0] }),
    background: (page) => (page === 1 ? { canvas: [{ type: 'rect', x: 0, y: 0, w: width, h: letter ? 792 : 841.89, color: COLORS.stone }] } : null),
    // Keeps a heading together with what follows it
    pageBreakBefore: (n, after) => n.headlineLevel === 1 ? n.startPosition.verticalRatio > .78 : n.headlineLevel === 2 && n.style === 'h2' && n.startPosition.verticalRatio > .82,
    defaultStyle: { font: 'Newsreader', fontSize: 11, lineHeight: 1.22, color: COLORS.ink },
    styles: {
      eyebrow: { font: 'Manrope', bold: true, fontSize: 8.5, characterSpacing: 1.1 }, title: { font: 'NewsreaderLight', fontSize: 40, lineHeight: 1 }, subtitle: { font: 'NewsreaderLight', italics: true, fontSize: 21, lineHeight: 1.12, color: COLORS.green, margin: [0, 10, 0, 0] },
      figure: { font: 'NewsreaderLight', fontSize: 34, lineHeight: 1 }, h1: { fontSize: 19, lineHeight: 1.1, margin: [0, 20, 0, 8] }, h2: { fontSize: 14, bold: true, margin: [0, 10, 0, 1] }, h3: { font: 'Manrope', bold: true, fontSize: 8.5, margin: [0, 4, 0, 3] },
      body: { margin: [0, 0, 0, 7] }, small: { font: 'Manrope', fontSize: 8.5, lineHeight: 1.3, color: COLORS.soft }, th: { font: 'Manrope', bold: true, fontSize: 8 },
    },
    content } };
}

if (typeof module !== 'undefined') module.exports = { buildReport, matchPlans };
