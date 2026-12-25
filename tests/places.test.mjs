import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, SOURCES } from '../js/places.js';
import { simulate } from '../js/engine.js';

test('every number names a source that exists, or says that it is an estimate', () => {
  for (const p of PLACES) {
    for (const x of [...p.costs, ...p.tuition]) assert.ok(x.from === null || SOURCES[x.from], `${p.id}: ${x.label}`);
    assert.ok(SOURCES[p.wageFrom], p.id);
    if (p.grant) assert.ok(SOURCES[p.grant.from] && SOURCES[p.grant.ruleFrom], p.id);
  }
  for (const [name, url] of Object.values(SOURCES)) assert.ok(name && url.startsWith('https://'));
});

test('monthly totals match the totals the universities publish', () => {
  const total = (id, working) => PLACES.find((p) => p.id === id).costs.reduce((s, c) => s + (c.onlyIfWorking && !working ? 0 : c.month), 0);
  // Radboud: 1,689 in all, 269 of it tuition
  assert.equal(total('nijmegen', true), 1689 - 269);
  // Aarhus: general student budget of 1,000
  assert.equal(total('aarhus', true), 1000);
});

test('place ids are unique and every place can be simulated', () => {
  assert.equal(new Set(PLACES.map((p) => p.id)).size, PLACES.length);
  for (const p of PLACES) {
    const r = simulate(p, { savings: 3000, help: 200, hours: 10, jobAfter: 2, age: 19, tuition: 0 });
    assert.equal(r.months.length, 36);
    assert.ok(r.months.every((m) => Number.isFinite(m.left)));
  }
});
