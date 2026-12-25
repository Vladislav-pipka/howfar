// The American part. GradBuddy knows the yearly price of a US college; this file turns it into months.
import { WEEKS } from './engine.js';

const API = 'https://plan.gradbuddy.io/v1';
export const US_START = { year: 2027, month: 7 }; // August 2027
export const US_KEEP = 0.92; // our estimate: share of a small student wage that is left after payroll tax

export const STATES = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');

async function ask(path, options) {
  const r = await fetch(API + path, options);
  if (!r.ok) throw new Error(`GradBuddy answered with ${r.status}`);
  return r.json();
}

export const listColleges = async (state) =>
  (await ask(`/colleges?state=${encodeURIComponent(state)}`)).filter((c) => c.degrees.includes('bachelors'));

/** Only what this college really teaches. If GradBuddy does not know that for a college, all majors are shown. */
export async function listMajors(id) {
  const { majors } = await ask(`/colleges/${encodeURIComponent(id)}/majors?degree_type=bachelors`);
  const taught = majors.filter((m) => m.at_school);
  return taught.length ? taught : majors;
}

/** One plan. What the family gives and the student earns is sent along, so both parts use the same numbers. */
export function planRequest({ college, major, state, income, help, hours, wage }) {
  return {
    person: {
      college, major, degree_type: 'bachelors', state, family_income: income,
      parent_contribution: Math.round(help * 12),
      student_employment_contribution: Math.round(hours * WEEKS * 12 * wage * US_KEEP),
    },
  };
}

export const getPlan = (form) =>
  ask('/plan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(planRequest(form)) });

/** GradBuddy's yearly numbers as a place for the engine. The college bills twice a year, grants are taken off the bill. */
export function placeFromPlan(answer, wage) {
  const p = answer.person;
  const grants = (p.scholarships ?? []).reduce((sum, s) => sum + (s.is_recurring ? s.amount : 0), 0);
  const bill = Math.max(0, p.tuition + p.room_and_board - grants);
  const over = Math.max(0, grants - p.tuition - p.room_and_board); // a grant above the bill helps with other costs
  return {
    id: 'us', city: answer.context?.college_name ?? 'Your college', sub: p.major, country: 'USA',
    months: 12 * (p.graduation_time ?? 4), rise: p.tuition_increase_rate ?? 0.03,
    tuition: [{ label: 'College bill after grants', year: bill }], feeMonths: [0, 5], feeName: 'College bill',
    costs: [{ key: 'other', label: 'Books, travel, other', month: Math.max(0, p.other_expenses - over) / 12 }],
    deposit: 0, moving: 0, wage: { any: wage }, keep: US_KEEP,
    yearly: { tuition: p.tuition, room: p.room_and_board, other: p.other_expenses, grants },
  };
}
