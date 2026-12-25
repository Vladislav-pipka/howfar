// The model. No page code here, so every rule can be tested on its own.
//
// It walks through the study months one by one:
//   money left = money before + help from home + pay after tax + grant - costs - tuition
// The month in which this drops below zero is the answer to "how far".

export const WEEKS = 52 / 12; // weeks in an average month
export const RISE = 0.03; // prices, pay and grants go up once a year by this share

export const START = { year: 2027, month: 8 }; // September 2027, months count from 0
const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function monthName(index, start = START) {
  const m = start.month + index;
  return `${NAMES[m % 12]} ${start.year + Math.floor(m / 12)}`;
}

/** Hourly pay for a student of this age. Some countries pay young people less by law. */
export function hourlyWage(wage, age) {
  if (wage.any !== undefined) return wage.any;
  const ages = Object.keys(wage).map(Number).sort((a, b) => a - b);
  let best = ages[0];
  for (const a of ages) if (a <= age) best = a;
  return wage[best];
}

/** Does this many hours a week give the right to the work-based grant? */
export const getsGrant = (place, hours) => Boolean(place.grant) && hours >= place.grant.hours;

/**
 * place:   one entry of places.js
 * student: { savings, help, hours, jobAfter, age, tuition } - tuition is the index of the chosen kind of place
 * bad:     what goes wrong, for the stress test: { jobLate, rentUp, feeUp, bill: { month, amount } }
 */
export function simulate(place, student, bad = {}) {
  const total = place.months ?? 36;
  const rise = place.rise ?? RISE;
  const hours = Math.max(0, student.hours);
  const jobStart = student.jobAfter + (bad.jobLate ?? 0);
  const grantRight = getsGrant(place, hours);
  const grantStart = grantRight ? jobStart + place.grant.waits : Infinity;
  const fee = (place.tuition[student.tuition ?? 0] ?? place.tuition[0]).year * (1 + (bad.feeUp ?? 0));

  let left = student.savings;
  let lowest = Infinity;
  let runsOut = null;
  const months = [];

  for (let m = 0; m < total; m++) {
    const year = Math.floor(m / 12);
    const up = (1 + rise) ** year;
    const working = hours > 0 && m >= jobStart;
    const granted = m >= grantStart;

    let pay = 0;
    if (working) {
      const keep = granted ? place.keepWithGrant ?? place.keep : place.keep;
      pay = hours * WEEKS * hourlyWage(place.wage, student.age + year) * keep * up;
    }
    const grant = granted ? place.grant.month * up : 0;

    let living = 0;
    for (const c of place.costs) {
      if (c.onlyIfWorking && !working) continue;
      living += c.month * up * (c.key === 'rent' ? 1 + (bad.rentUp ?? 0) : 1);
    }

    let once = 0;
    const events = [];
    if (m === 0 && place.deposit + place.moving > 0) {
      once += place.deposit + place.moving;
      events.push('Deposit and moving');
    }
    if (fee > 0 && place.feeMonths.includes(m % 12)) {
      once += (fee / place.feeMonths.length) * up;
      events.push(place.feeName ?? 'Tuition');
    }
    if (bad.bill && bad.bill.month === m) {
      once += bad.bill.amount;
      events.push('Sudden bill');
    }
    if (hours > 0 && m === jobStart) events.push('Job starts');
    if (m === grantStart) events.push('Grant starts');

    left += student.help + pay + grant - living - once;
    lowest = Math.min(lowest, left);
    if (left < 0 && runsOut === null) runsOut = m;
    months.push({ index: m, left, help: student.help, pay, grant, living, once, events });
  }
  return { months, runsOut, lowest, total, reached: runsOut ?? total, grant: grantRight };
}

const roundUp = (x, step) => Math.ceil(x / step - 1e-9) * step;

/** Three separate ways to make the money last until the end. Each one alone is enough; null means it cannot work alone. */
export function waysToFix(place, student, maxHours = 20) {
  const now = simulate(place, student);
  if (now.runsOut === null) return null;
  const savings = roundUp(-now.lowest, 50);
  // Help comes every month, so by month m it has been paid m + 1 times.
  const help = roundUp(Math.max(...now.months.map((x) => -x.left / (x.index + 1))), 5);
  let hours = null;
  for (let h = Math.floor(student.hours) + 1; h <= maxHours; h++) {
    if (simulate(place, { ...student, hours: h }).runsOut === null) { hours = h; break; }
  }
  return { savings, help, hours };
}

export const SURPRISES = [
  { id: 'job', label: 'You find a job 3 months later', bad: { jobLate: 3 } },
  { id: 'rent', label: 'Rent is 20% higher', bad: { rentUp: 0.2 }, fits: (place) => place.costs.some((c) => c.key === 'rent' && c.month > 0) },
  { id: 'fee', label: 'You lose a part of your grant: the college bill is 20% higher', bad: { feeUp: 0.2 }, fits: (place) => Boolean(place.feeName) },
  { id: 'bill', label: 'A 600 bill in month 8 (laptop, dentist)', bad: { bill: { month: 7, amount: 600 } } },
];

export const stressTest = (place, student) => SURPRISES.filter((s) => !s.fits || s.fits(place)).map((s) => ({ ...s, result: simulate(place, student, s.bad) }));

/** Months reached for every number of working hours from 0 to max. Shows the jump where a grant begins. */
export function hoursCurve(place, student, max = 20) {
  return Array.from({ length: max + 1 }, (_, h) => ({ hours: h, reached: simulate(place, { ...student, hours: h }).reached }));
}
