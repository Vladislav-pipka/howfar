// The chart: money left, month by month. Yellow while there is money, red below zero, the lane marking is the zero line.
import { monthName } from './engine.js';

const NS = 'http://www.w3.org/2000/svg';
const add = (parent, tag, attrs, text) => {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  if (text !== undefined) el.textContent = text;
  parent.append(el);
  return el;
};

const FEES = ['Tuition', 'College bill'];
const isFee = (month) => month.events.some((e) => FEES.includes(e));

export function drawRoad(svg, sim, { start, money, at = null }) {
  const w = svg.clientWidth, h = svg.clientHeight;
  svg.replaceChildren();
  if (!w) return null;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const pad = { l: 66, r: 14, t: 92, b: 30 }, n = sim.months.length;
  const values = sim.months.map((m) => m.left);
  // Far below zero the line may leave the picture, otherwise it would squeeze the interesting part.
  const high = Math.max(...values, 500), low = Math.max(Math.min(...values, 0), -high * 0.7);
  const x = (i) => pad.l + (i + 0.5) / n * (w - pad.l - pad.r);
  const y = (v) => pad.t + (high - v) / (high - low || 1) * (h - pad.t - pad.b);
  const zero = y(0), line = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');

  const defs = add(svg, 'defs', {});
  for (const [id, top, height] of [['above', 0, zero], ['below', zero, h - pad.b - zero]]) {
    add(add(defs, 'clipPath', { id }), 'rect', { x: 0, y: top, width: w, height: Math.max(0, height) });
  }
  for (const [clip, color] of [['above', '#ffcf24'], ['below', '#ff6a5b']]) {
    const g = add(svg, 'g', { 'clip-path': `url(#${clip})` });
    add(g, 'polygon', { points: `${x(0)},${zero} ${line} ${x(n - 1)},${zero}`, fill: color, opacity: 0.22 });
    add(g, 'polyline', { points: line, fill: 'none', stroke: color, 'stroke-width': 4, 'stroke-linejoin': 'round' });
  }
  add(svg, 'line', { x1: pad.l, x2: w - pad.r, y1: zero, y2: zero, stroke: '#fff', 'stroke-width': 3, 'stroke-dasharray': '18 12' });
  add(svg, 'text', { x: pad.l - 8, y: zero + 5, 'text-anchor': 'end' }, money(0));
  if (zero - y(high) > 30) add(svg, 'text', { x: pad.l - 8, y: y(high) + 5, 'text-anchor': 'end' }, money(Math.round(high / 100) * 100));

  for (let i = 0; i < n; i++) {
    if (i % 12 === 0) {
      add(svg, 'line', { x1: x(i), x2: x(i), y1: h - pad.b + 2, y2: h - pad.b + 8, stroke: '#8d98a3', 'stroke-width': 2 });
      add(svg, 'text', { x: x(i), y: h - 6, 'text-anchor': i ? 'middle' : 'start' }, `Year ${i / 12 + 1}`);
    }
    if (isFee(sim.months[i])) add(svg, 'circle', { cx: x(i), cy: zero, r: 6, fill: '#222931', stroke: '#fff', 'stroke-width': 2.5 });
  }

  // Labels of the first events stand on steps, so that they never cover each other.
  const marks = sim.months.flatMap((m) => m.events.filter((e) => !FEES.includes(e) || m.index === 0).map((e) => [m.index, e]));
  const names = [...new Set(marks.map(([i]) => i))].map((i) => [i, marks.filter((m) => m[0] === i).map((m) => m[1]).join(' + ')]);
  const shown = names.slice(0, 3).map(([i, text]) => ({ i, text }));
  if (sim.runsOut !== null) shown.push({ i: sim.runsOut, text: monthName(sim.runsOut, start), stop: true });
  shown.sort((a, b) => a.i - b.i).forEach(({ i, text, stop }, k) => {
    const ty = 14 + k * 21, left = x(i) > w * 0.62;
    add(svg, 'line', { x1: x(i), x2: x(i), y1: ty + 5, y2: stop ? zero : Math.min(y(values[i]) - 5, h - pad.b), stroke: stop ? '#ff9a8f' : '#8d98a3', 'stroke-width': 1.5 });
    add(svg, 'text', { x: x(i) + (left ? -5 : k ? 5 : 0), y: ty, 'text-anchor': left ? 'end' : 'start', style: stop ? 'fill:#ff9a8f;font-size:17px;font-weight:800' : '' }, text);
  });
  if (sim.runsOut !== null) add(svg, 'circle', { cx: x(sim.runsOut), cy: zero, r: 9, fill: '#ff6a5b', stroke: '#fff', 'stroke-width': 3 });
  if (at !== null) {
    add(svg, 'line', { x1: x(at), x2: x(at), y1: pad.t - 8, y2: h - pad.b, stroke: '#fff', 'stroke-width': 1.5 });
    add(svg, 'circle', { cx: x(at), cy: Math.min(y(values[at]), h - pad.b), r: 6, fill: '#fff' });
  }
  return (px) => Math.max(0, Math.min(n - 1, Math.floor((px - pad.l) / (w - pad.l - pad.r) * n)));
}
