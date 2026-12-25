import test from 'node:test';
import assert from 'node:assert/strict';
import { getsGrant, hourlyWage, hoursCurve, monthName, simulate, stressTest, waysToFix, WEEKS } from '../js/engine.js';

// A tiny place with round numbers, so that every result can be checked by hand.
const simple = {
  tuition: [{ year: 0 }, { year: 1200 }], feeMonths: [0, 5], months: 12, rise: 0,
  costs: [{ key: 'rent', month: 300 }, { key: 'food', month: 200 }],
  deposit: 300, moving: 0, wage: { any: 10 }, keep: 1,
};
const me = { savings: 2300, help: 100, hours: 0, jobAfter: 0, age: 19, tuition: 0 };

test('money runs out in the month a hand calculation gives', () => {
  // 2300 - 300 deposit = 2000, then 400 less every month: exactly 0 after month 5, below zero in the sixth
  const r = simulate(simple, me);
  assert.equal(r.months[4].left, 0);
  assert.equal(r.runsOut, 5);
  assert.equal(r.reached, 5);
});

test('tuition is split over the payment months', () => {
  const r = simulate(simple, { ...me, tuition: 1 });
  assert.equal(r.months[0].once, 300 + 600);
  assert.equal(r.months[5].once, 600);
  assert.equal(r.months[6].once, 0);
});

test('pay starts only after the job is found', () => {
  const r = simulate(simple, { ...me, hours: 10, jobAfter: 3 });
  assert.equal(r.months[2].pay, 0);
  assert.ok(Math.abs(r.months[3].pay - 100 * WEEKS) < 1e-9);
});

test('each fix alone reaches the end, and a little less does not', () => {
  const fix = waysToFix(simple, me);
  assert.equal(simulate(simple, { ...me, savings: me.savings + fix.savings }).runsOut, null);
  assert.notEqual(simulate(simple, { ...me, savings: me.savings + fix.savings - 50 }).runsOut, null);
  assert.equal(simulate(simple, { ...me, help: me.help + fix.help }).runsOut, null);
  assert.notEqual(simulate(simple, { ...me, help: me.help + fix.help - 5 }).runsOut, null);
  assert.equal(simulate(simple, { ...me, hours: fix.hours }).runsOut, null);
  assert.notEqual(simulate(simple, { ...me, hours: fix.hours - 1 }).runsOut, null);
});

test('no fixes are offered when the money already lasts', () => {
  assert.equal(waysToFix(simple, { ...me, savings: 99999 }), null);
});

test('wages follow the age where the law says so', () => {
  const nl = { 18: 9.56, 19: 11.47, 20: 13.38, 21: 15.29 };
  assert.equal(hourlyWage(nl, 19), 11.47);
  assert.equal(hourlyWage(nl, 25), 15.29);
  assert.equal(hourlyWage(nl, 17), 9.56);
  assert.equal(hourlyWage({ any: 5 }, 19), 5);
});

test('the grant needs enough hours and comes after the wait', () => {
  const place = { ...simple, keepWithGrant: 0.5, grant: { month: 400, hours: 10, waits: 2 } };
  assert.equal(getsGrant(place, 9), false);
  assert.equal(getsGrant(place, 10), true);
  const r = simulate(place, { ...me, hours: 10, jobAfter: 1 });
  assert.deepEqual(r.months.slice(1, 4).map((m) => m.grant), [0, 0, 400]);
  assert.ok(Math.abs(r.months[3].pay - 50 * WEEKS) < 1e-9); // more tax once the grant is there
});

test('prices rise once a year', () => {
  const r = simulate({ ...simple, months: 24, rise: 0.1 }, me);
  assert.equal(r.months[11].living, 500);
  assert.ok(Math.abs(r.months[12].living - 550) < 1e-9);
});

test('a bad surprise never makes the money last longer', () => {
  const s = { ...me, hours: 8, jobAfter: 2 };
  const base = simulate(simple, s).reached;
  for (const { result } of stressTest(simple, s)) assert.ok(result.reached <= base);
});

test('hours curve and month names', () => {
  const c = hoursCurve(simple, me, 5);
  assert.equal(c.length, 6);
  assert.equal(c[0].reached, 5);
  assert.equal(monthName(0), 'September 2027');
  assert.equal(monthName(4), 'January 2028');
  assert.equal(monthName(35), 'August 2030');
});

test('a higher college bill is tested only where a college bill exists', () => {
  const s = { ...me, hours: 8, jobAfter: 2 };
  const ids = (place) => stressTest(place, s).map((x) => x.id);
  assert.deepEqual(ids(simple).includes('fee'), false);
  const us = { ...simple, deposit: 0, feeName: 'College bill', feeMonths: [0], tuition: [{ year: 1000 }], costs: [{ key: 'other', month: 100 }] };
  assert.deepEqual(ids(us), ['job', 'fee', 'bill']);
  const { result } = stressTest(us, s).find((x) => x.id === 'fee');
  assert.equal(Math.round(result.months[0].once), 1200);
});
