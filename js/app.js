// The page: reads the controls, runs the engine, writes the result.
import { hoursCurve, monthName, simulate, START, stressTest, waysToFix } from './engine.js';
import { CHECKED, PLACES, SOURCES } from './places.js';
import { EXAMPLE } from './example.js';
import { getPlan, listColleges, listMajors, placeFromPlan, STATES, US_START } from './us.js';
import { drawRoad } from './road.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const KEY = 'howfar1';

const state = {
  view: 'eu', place: 'aarhus', edits: {}, tuition: {},
  eu: { savings: 5000, help: 300, hours: 8, jobAfter: 2, age: 19 },
  us: { savings: 6000, help: 200, hours: 8, jobAfter: 1, age: 18, wage: 12 },
  form: { state: 'MN', income: 48000, college: '', major: '' },
};
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved) for (const k of Object.keys(state)) if (saved[k] !== undefined) state[k] = typeof state[k] === 'object' ? { ...state[k], ...saved[k] } : saved[k];
} catch { /* a private window or an old format: start with the defaults */ }
if (!PLACES.some((p) => p.id === state.place)) state.place = 'aarhus';
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* not important */ } };

let us = null; // the last GradBuddy plan: { answer, form }, or { answer, saved: true } for the example
let pickMonth = null;
let look = null;

const isUs = () => state.view === 'us';
const money = (v) => (isUs() ? '$' : '€') + Math.round(Math.abs(v)).toLocaleString('en-GB');

const CONTROLS = {
  eu: [['savings', 'Money you have saved', 0, 20000, 250], ['help', 'Help from home every month', 0, 1200, 25], ['hours', 'Work in a normal week', 0, 20, 1], ['jobAfter', 'Months until you find a job', 0, 12, 1], ['age', 'Your age when you start', 18, 25, 1]],
  us: [['savings', 'Money you have saved', 0, 40000, 500], ['help', 'Help from home every month', 0, 2500, 50], ['hours', 'Work in a normal week', 0, 20, 1], ['wage', 'Pay for one hour of work', 7, 30, 0.5]],
};
const show = (key, v) => (key === 'savings' || key === 'help' ? money(v) : key === 'wage' ? `$${v}` : key === 'hours' ? `${v} hours` : key === 'jobAfter' ? (v ? `${v} month${v > 1 ? 's' : ''}` : 'at once') : `${v}`);

function drawControls() {
  $('sliders').replaceChildren(...CONTROLS[state.view].map(([key, label, min, max, step]) => {
    const id = `in-${key}`, mine = state[state.view];
    const out = el('output', { textContent: show(key, mine[key]) });
    out.htmlFor = id;
    const input = el('input', { type: 'range', id, min, max, step, value: mine[key] });
    input.oninput = () => { mine[key] = +input.value; out.textContent = show(key, mine[key]); update(); };
    return el('div', { className: 'slider' }, el('label', { htmlFor: id }, label, out), input);
  }));
}

// A place with the numbers the student has typed over ours.
function withEdits(place) {
  const mine = state.edits[place.id];
  if (!mine) return place;
  const pick = (key, old) => (Number.isFinite(mine[key]) ? mine[key] : old);
  return {
    ...place, costs: place.costs.map((c) => ({ ...c, month: pick(c.key, c.month) })),
    deposit: pick('deposit', place.deposit), moving: pick('moving', place.moving),
    wage: Number.isFinite(mine.wage) ? { any: mine.wage } : place.wage,
  };
}

function current() {
  if (isUs()) return us && { place: withEdits(placeFromPlan(us.answer, state.us.wage)), student: { ...state.us, tuition: 0 }, start: US_START };
  const place = withEdits(PLACES.find((p) => p.id === state.place));
  return { place, student: { ...state.eu, tuition: state.tuition[place.id] ?? 0 }, start: START };
}

function drawSign() {
  const sign = $('sign');
  if (isUs() && !us) return sign.replaceChildren(el('p', { textContent: 'Pick a US college. The sign will show how many months your money lasts there.' }));
  const list = isUs() ? [current()] : PLACES.map((p) => ({ place: withEdits(p), student: { ...state.eu, tuition: state.tuition[p.id] ?? 0 } }));
  const rows = list.map((x) => ({ ...x, sim: simulate(x.place, x.student) })).sort((a, b) => a.sim.reached - b.sim.reached);
  const before = new Map([...sign.children].map((n) => [n.dataset.id, n.getBoundingClientRect().top]));
  const focus = document.activeElement?.dataset?.id;
  sign.replaceChildren(...rows.map(({ place, sim }) => {
    const n = sim.reached;
    const far = sim.runsOut === null ? el('strong', { className: 'end', textContent: 'to graduation' }) : el('strong', { textContent: n }, el('small', { textContent: n === 1 ? 'month' : 'months' }));
    const row = el('button', {}, el('i'), el('span', {}, el('b', { textContent: place.city }), el('small', { textContent: place.sub })), far);
    row.dataset.id = place.id;
    row.setAttribute('aria-pressed', isUs() || place.id === state.place);
    row.onclick = () => { if (!isUs()) { state.place = place.id; pickMonth = null; update(); } };
    return row;
  }));
  // Places change their order on the sign: let them slide instead of jump.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (const n of sign.children) {
      const d = (before.get(n.dataset.id) ?? 0) - n.getBoundingClientRect().top;
      if (before.has(n.dataset.id) && Math.abs(d) > 2) n.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
    }
  }
  if (focus) sign.querySelector(`[data-id="${focus}"]`)?.focus();
}

const card = (value, text, bad) => el('div', {}, el('strong', { textContent: value, className: bad ? 'bad' : '' }), el('span', { textContent: text }));

function drawResult() {
  const now = current();
  $('result').hidden = !now;
  $('plan').hidden = !(isUs() && us);
  if (!now) return;
  const { place, student, start } = now, sim = simulate(place, student), ends = sim.runsOut;
  const name = place.city + (place.id.startsWith('riga') ? `, ${place.sub}` : '');

  const word = el('em', { textContent: ends === null ? 'graduation' : monthName(ends, start), className: ends === null ? '' : 'bad' });
  $('say').replaceChildren(`${name}: your money ${ends === null ? 'lasts until' : 'ends in'} `, word);
  $('say2').textContent = ends === null
    ? `At the worst moment you still have ${money(sim.lowest)}.`
    : `That is month ${ends + 1} of ${sim.total}. By graduation you would be ${money(sim.months.at(-1).left)} short.`;
  look = drawRoad($('road'), sim, { start, money, at: pickMonth });
  $('road').setAttribute('aria-label', `Money left in ${name}, month by month`);
  readMonth(sim, start);

  const fix = waysToFix(place, student);
  $('fixes').hidden = !fix;
  if (fix) {
    const h = fix.hours;
    $('fix-title').textContent = `${h === null ? 'Two' : 'Three'} ways to reach graduation. One is enough.`;
    $('fix').replaceChildren(
      card(`+${money(fix.savings)}`, 'more savings before you leave'),
      card(`+${money(fix.help)} a month`, 'more help from home or a scholarship'),
      h === null ? card('Not with work', 'Even 20 hours a week cannot fix this alone.', true) : card(`${h} hours a week`, `of work instead of ${student.hours}`),
    );
  }

  $('stress').replaceChildren(...stressTest(place, student).map(({ id, label, result }) => {
    const r = result.runsOut, text = id === 'bill' ? label.replace('600', money(600)) : label;
    // The money may end in the same month and still leave a bigger hole.
    const more = sim.months.at(-1).left - result.months.at(-1).left;
    return card(r === null ? 'Still fine' : r === ends && more > 1 ? `${money(more)} more missing` : `Ends ${monthName(r, start)}`, student.hours === 0 && id === 'job' ? 'You do not plan to work, so nothing changes.' : `${text}.`, r !== null && (r !== ends || more > 1));
  }));

  drawBars(place, student, sim);
  if (isUs()) drawPlan();
  drawNumbers(place, student);
}

function drawBars(place, student, sim) {
  const curve = hoursCurve(place, student), first = curve.find((c) => c.reached === sim.total);
  let jump = null;
  for (let i = 1; i < curve.length; i++) if (!jump || curve[i].reached - curve[i - 1].reached > jump.by) jump = { at: i, by: curve[i].reached - curve[i - 1].reached };
  $('hours-title').textContent = !first ? 'Work alone is not enough here' : first.hours === 0 ? 'You do not have to work here' : `${first.hours} hour${first.hours > 1 ? 's' : ''} of work a week take${first.hours > 1 ? '' : 's'} you to graduation`;
  const need = place.grant && Math.ceil(place.grant.hours);
  $('hours-text').textContent = [
    jump.by > 1 && first?.hours !== 0 ? `The biggest step is from ${jump.at - 1} to ${jump.at} hours: ${jump.by} more months.` : '',
    need ? `From about ${need} hours a week, EU students can also ask for the ${place.grant.name}, about ${money(place.grant.month)} a month.` : '',
    !place.grant && !isUs() ? 'There is no grant for working students here, so every hour counts the same.' : '',
  ].filter(Boolean).join(' ');
  $('bars').replaceChildren(...curve.map((c) => {
    const b = el('button', { className: c.reached === sim.total ? 'full' : '', title: `${c.hours} hours: ${c.reached} months` }, el('span'), String(c.hours));
    b.firstChild.style.height = `${c.reached / sim.total * 85}%`;
    b.setAttribute('aria-pressed', c.hours === student.hours);
    b.setAttribute('aria-label', `${c.hours} hours a week: ${c.reached} months`);
    b.onclick = () => { state[state.view].hours = c.hours; drawControls(); update(); $('bars').children[c.hours].focus({ preventScroll: true }); };
    return b;
  }));
}

function readMonth(sim, start) {
  const box = $('read');
  if (pickMonth === null || !sim.months[pickMonth]) return box.replaceChildren(`Point at the chart to see a single month.${sim.months.some((m) => m.index && m.events.some((e) => /Tuition|College/.test(e))) ? ' White dots are payments to the university.' : ''}`);
  const m = sim.months[pickMonth], parts = [['help', m.help], ['pay', m.pay], ['grant', m.grant]].filter(([, v]) => v > 0).map(([n, v]) => `${n} ${money(v)}`);
  const out = [`living ${money(m.living)}`, m.once > 0 ? `${m.events.filter((e) => !/starts/.test(e)).join(' and ').toLowerCase()} ${money(m.once)}` : ''].filter(Boolean);
  box.replaceChildren(el('b', { textContent: `${monthName(m.index, start)}: ${m.left < 0 ? 'minus ' : ''}${money(m.left)} left. ` }), `In: ${parts.join(', ') || 'nothing'}. Out: ${out.join(', ')}.`);
}

const num = (key, label, value, from, step = 5) => ({ key, label, value, from, step });
function drawNumbers(place, student) {
  const table = $('numbers');
  if (table.contains(document.activeElement)) return; // do not take the field away while the student is typing
  $('num-title').textContent = `The numbers behind ${place.city}`;
  $('tuition').replaceChildren(...(place.tuition.length > 1 ? place.tuition.map((t, i) => {
    const b = el('button', { textContent: `${t.label}: ${t.year ? `${money(t.year)} a year` : 'free'}` });
    b.setAttribute('aria-pressed', i === student.tuition);
    b.onclick = () => { state.tuition[place.id] = i; update(); };
    return b;
  }) : []));
  const mine = Object.keys(place.wage).length === 1 ? place.wage.any : null;
  const rows = [
    ...place.costs.map((c) => num(c.key, `${c.label}, a month`, c.month, c.from)),
    ...(isUs() ? [] : [num('deposit', 'Deposit (you may get it back later)', place.deposit, null), num('moving', 'Ticket and first things', place.moving, null)]),
    ...(isUs() ? [] : [num('wage', mine === null ? 'Pay for one hour, before tax (goes up with age by law)' : 'Pay for one hour, before tax', mine ?? place.wage[student.age] ?? place.wage[21], place.wageFrom, 0.1)]),
  ];
  const head = el('thead', {}, el('tr', {}, ...['What', isUs() ? 'US dollars' : 'Euros', 'Where it comes from'].map((t) => el('th', { textContent: t, scope: 'col' }))));
  const link = (from) => (SOURCES[from] ? el('a', { textContent: SOURCES[from][0], href: SOURCES[from][1], target: '_blank', rel: 'noopener' }) : isUs() ? 'GradBuddy' : 'Our estimate');
  const extra = [];
  const t = place.tuition[student.tuition] ?? place.tuition[0];
  if (isUs()) {
    const y = place.yearly;
    extra.push([`College bill for the first year: ${money(y.tuition)} tuition + ${money(y.room)} housing and food - ${money(y.grants)} grants`, money(t.year), 'GradBuddy']);
  } else extra.push(['Tuition, a year', t.year ? money(t.year) : 'free', link(t.from)]);
  if (place.grant) extra.push([`${place.grant.name}, a month (from ${Math.ceil(place.grant.hours)} hours of work a week)`, money(place.grant.month), el('span', {}, link(place.grant.from), ', ', link(place.grant.ruleFrom))]);
  table.replaceChildren(head, el('tbody', {}, ...extra.map(([a, b, c]) => el('tr', {}, el('td', { textContent: a }), el('td', { textContent: b }), el('td', {}, c))), ...rows.map((r) => {
    const input = el('input', { type: 'number', min: 0, max: 100000, step: 'any', value: Math.round(r.value * 100) / 100, id: `n-${r.key}` });
    input.setAttribute('aria-label', r.label);
    input.oninput = () => {
      const v = parseFloat(input.value), mineNow = (state.edits[place.id] ??= {});
      if (Number.isFinite(v) && v >= 0) mineNow[r.key] = v; else delete mineNow[r.key];
      update();
    };
    return el('tr', {}, el('td', { textContent: r.label }), el('td', {}, input), el('td', {}, link(r.from)));
  })));
  $('reset').hidden = !state.edits[place.id] || !Object.keys(state.edits[place.id]).length;
  $('note').textContent = isUs() ? 'Costs, grants and pay come from the GradBuddy Plan API. The college bill is split into two payments a year.' : `${place.note} Checked on ${CHECKED}.`;
}

function drawPlan() {
  const x = us.answer.explanation ?? {};
  $('plan-title').textContent = x.title ?? '';
  $('plan-lead').textContent = x.lead ?? (x.details ?? []).join(' ');
  $('plan-note').textContent = us.saved
    ? 'This is a saved answer for $200 of help a month and 8 hours of work a week, so it does not follow the sliders.'
    : 'It uses your family income, help from home and work. It does not know about your savings, because this page does not send them.';
  const url = us.answer.link?.url ?? '';
  $('plan-link').hidden = !url.startsWith('https://');
  if (url.startsWith('https://')) $('plan-link').href = url;
}

function update() {
  save();
  drawSign();
  drawResult();
  if (isUs() && us && !us.saved) refreshPlan();
}

// USA: the lists come from the API as well, so only real colleges and majors can be picked.
let colleges = [], timer = 0, asked = 0;
const say = (text) => { $('us-msg').textContent = text; };
const problem = (e) => {
  const offline = e instanceof TypeError;
  say(offline ? 'GradBuddy cannot be reached from this page right now.' : `That did not work: ${e.message}.`);
  $('us-example').hidden = !offline;
};
$('us-example').onclick = () => {
  us = { answer: EXAMPLE, saved: true };
  $('us-example').hidden = true;
  say('Saved answer from 26 December 2026: University of Minnesota, Economics, family income $48,000.');
  pickMonth = null;
  update();
};
async function loadState() {
  try {
    say('Loading colleges...');
    colleges = await listColleges($('us-state').value);
    $('us-colleges').replaceChildren(...colleges.map((c) => el('option', { value: c.name })));
    say(`${colleges.length} college${colleges.length === 1 ? '' : 's'} in ${$('us-state').value}.`);
    $('us-example').hidden = true;
    if (chosen()) loadMajors();
  } catch (e) { problem(e); }
}
const chosen = () => colleges.find((c) => c.name.toLowerCase() === $('us-college').value.trim().toLowerCase());
async function loadMajors() {
  const c = chosen();
  if (!c) return;
  try {
    $('us-majors').replaceChildren(...(await listMajors(c.unit_id)).map((m) => el('option', { value: m.name })));
    $('us-major').placeholder = 'Start typing a major';
  } catch (e) { problem(e); }
}
const usForm = (id) => ({ college: id, major: $('us-major').value.trim(), state: $('us-state').value, income: Math.max(0, +$('us-income').value || 0), help: state.us.help, hours: state.us.hours, wage: state.us.wage });
async function askPlan(form) {
  const mine = ++asked, answer = await getPlan(form);
  if (mine === asked) us = { answer, form };
  return mine === asked;
}
function refreshPlan() { // help and hours changed: ask again, but only when the slider rests
  const { form } = us, s = state.us;
  if (form.help === s.help && form.hours === s.hours && form.wage === s.wage) return;
  clearTimeout(timer);
  timer = setTimeout(async () => {
    try { if (await askPlan({ ...us.form, help: s.help, hours: s.hours, wage: s.wage })) drawPlan(); } catch (e) { problem(e); }
  }, 600);
}
$('us-form').onsubmit = async (e) => {
  e.preventDefault();
  const c = chosen();
  if (!c) return say('Pick a college from the list first.');
  if (!$('us-major').value.trim()) return say('Pick a major from the list too.');
  const go = e.target.querySelector('.go');
  go.disabled = true;
  say('Asking GradBuddy...');
  try {
    if (await askPlan(usForm(c.unit_id))) { say('Done. Move the sliders, everything updates.'); pickMonth = null; update(); }
  } catch (err) { problem(err); }
  go.disabled = false;
};
$('us-state').append(...STATES.map((s) => el('option', { value: s, textContent: s })));
for (const k of ['state', 'income', 'college', 'major']) $(`us-${k}`).value = state.form[k];
$('us-form').oninput = () => { for (const k of ['state', 'income', 'college', 'major']) state.form[k] = $(`us-${k}`).value; save(); };
$('us-state').onchange = () => { $('us-college').value = $('us-major').value = state.form.college = state.form.major = ''; loadState(); };
$('us-college').onchange = loadMajors;

function setView(view) {
  state.view = view;
  pickMonth = null;
  $('tab-eu').setAttribute('aria-pressed', view === 'eu');
  $('tab-us').setAttribute('aria-pressed', view === 'us');
  $('us-form').hidden = view !== 'us';
  $('lead').textContent = view === 'us'
    ? 'GradBuddy knows what a US college costs in a year. HowFar shows what that means month by month.'
    : 'A yearly budget hides the bad month. Set your numbers and see when the money ends in each city.';
  drawControls();
  update();
  if (view === 'us' && !colleges.length) loadState();
}
$('tab-eu').onclick = () => setView('eu');
$('tab-us').onclick = () => setView('us');
$('reset').onclick = () => { delete state.edits[current().place.id]; update(); };

const road = $('road');
const redraw = () => { const n = current(); if (n) { const sim = simulate(n.place, n.student); look = drawRoad(road, sim, { start: n.start, money, at: pickMonth }); readMonth(sim, n.start); } };
road.onpointermove = road.onpointerdown = (e) => { if (look) { const m = look(e.clientX - road.getBoundingClientRect().left); if (m !== pickMonth) { pickMonth = m; redraw(); } } };
road.onkeydown = (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step || !current()) return;
  e.preventDefault();
  pickMonth = Math.max(0, Math.min((current().place.months ?? 36) - 1, (pickMonth ?? -1) + step));
  redraw();
};
const watch = new ResizeObserver(redraw);
watch.observe(road);
setView(state.view === 'us' ? 'us' : 'eu');
