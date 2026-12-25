import test from 'node:test';
import assert from 'node:assert/strict';
import { placeFromPlan, planRequest } from '../js/us.js';
import { simulate } from '../js/engine.js';
import { EXAMPLE } from '../js/example.js';

const answer = EXAMPLE;

test('the college bill is tuition and housing minus grants', () => {
  const p = placeFromPlan(answer, 12);
  assert.equal(p.tuition[0].year, 18975 + 15273 - 26279);
  assert.equal(p.months, 48);
  assert.ok(Math.abs(p.costs[0].month - 3693 / 12) < 1e-9);
});

test('a grant above the bill lowers the other costs, never below zero', () => {
  const rich = structuredClone(answer);
  rich.person.scholarships[0].amount = 36000;
  const p = placeFromPlan(rich, 12);
  assert.equal(p.tuition[0].year, 0);
  assert.ok(Math.abs(p.costs[0].month - (3693 - (36000 - 18975 - 15273)) / 12) < 1e-9);
});

test('first year costs in the engine match the yearly numbers of GradBuddy', () => {
  const r = simulate(placeFromPlan(answer, 12), { savings: 0, help: 0, hours: 0, jobAfter: 0, age: 19, tuition: 0 });
  const paid = r.months.slice(0, 12).reduce((s, m) => s + m.living + m.once, 0);
  assert.ok(Math.abs(paid - (18975 + 15273 + 3693 - 26279)) < 0.01);
});

test('the request carries help and earnings per year', () => {
  const { person } = planRequest({ college: '174066', major: 'Economics', state: 'MN', income: 48000, help: 200, hours: 10, wage: 12 });
  assert.equal(person.parent_contribution, 2400);
  assert.equal(person.student_employment_contribution, Math.round(10 * 52 * 12 * 0.92));
});
