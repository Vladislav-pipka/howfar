// All numbers of the European part. Every cost points to a source, or is marked as our own estimate (from: null).
// Money is in euros. Danish amounts are converted with the rate that Aarhus University uses on its page.
export const DKK = 7.46;
export const CHECKED = '26 December 2026';

export const SOURCES = {
  lu: ['University of Latvia: Economics BA, fee 2026/27', 'https://www.lu.lv/en/studies/study-programmes-1/bachelors-study-programmes/economics/'],
  luDorm: ['University of Latvia: student hotels, prices from July 2026', 'https://www.lu.lv/en/studies/student-life/accommodation/'],
  rigaFood: ['Study in Europe: cost of living in Riga', 'https://www.studyineurope.eu/ja/student-cost-of-living-in-riga/'],
  rigaBus: ['Rīgas satiksme: ticket list', 'https://www.rigassatiksme.lv/files/bilesu_veidu_saraksts_25_06_2025.pdf'],
  lvWage: ['Latvia: minimum wage 820 € a month from January 2027', 'https://www.vgk.lv/blogs/thread/1156-valdiba-apstiprina-minimalo-algu-820-eiro-no-2027-gada-1-janvara'],
  taltech: ['TalTech: no tuition fee for EU citizens (except Business School)', 'https://taltech.ee/en/admissions'],
  tlu: ['Tallinn University: bachelor fees 2027/28, 4,600 to 5,800 €', 'https://www.tlu.ee/en/tuition-fees'],
  tluLife: ['Tallinn University: cost of living', 'https://www.tlu.ee/en/cost-living'],
  estonia: ['Study in Estonia: living costs', 'https://studyinestonia.ee/living/living-costs'],
  tallinnBus: ['TalTech welcome guide 2026: free transport for registered residents', 'https://haldus.taltech.ee/sites/default/files/2026-07/Welcome%20Guide%202026_International%20Degree%20Students_01-07-2026_A5.pdf'],
  eeWage: ['ERR News: Estonian minimum wage 2027', 'https://news.err.ee/1610206051/estonia-s-minimum-wage-rises-to-997-in-2027'],
  nlFee: ['Radboud University: statutory fee 2027/28', 'https://www.ru.nl/en/students/studying/tuition-fees/tuition-fee-amounts'],
  nlLife: ['Radboud University: student costs (Nibud survey 2024)', 'https://www.ru.nl/opleidingen/studeren-aan-de-radboud-universiteit/financien/kosten-en-uitgaven'],
  nlWage: ['Dutch government: minimum wage by age, January 2027', 'https://www.rijksoverheid.nl/themas/werk/minimumloon/bedragen-minimumloon/bedragen-minimumloon-2027'],
  nlGrant: ['DUO: basic grant 2027', 'https://duo.nl/particulier/student-finance/amounts.jsp'],
  nlRule: ['DUO: 32 hours a month rule for EU students', 'https://duo.nl/particulier/student-finance-citizens-eu-eer-switzerland-or-uk/eligibility.jsp'],
  dkFee: ['European Commission: no tuition fee for EU students', 'https://education.ec.europa.eu/et/study-in-europe/country-profiles/denmark'],
  dkLife: ['Aarhus University: cost of living, June 2026', 'https://international.au.dk/life/lifeindenmark/costofliving'],
  dkGrant: ['su.dk: SU grant 2027, 7,608 DKK before tax', 'https://www.su.dk/satser/videregaaende-uddannelser-satser-for-su-til-udeboende'],
  dkRule: ['a-kasser.dk: 10 to 12 hours a week for EU students', 'https://www.a-kasser.dk/study-in-denmark-eu-eea-citizen/'],
};

const cost = (key, label, month, from, extra = {}) => ({ key, label, month, from, ...extra });

export const PLACES = [
  {
    id: 'riga-home', city: 'Riga', sub: 'living with parents', country: 'Latvia',
    tuition: [{ label: 'Paid place', year: 2800, from: 'lu' }, { label: 'State-funded place', year: 0, from: 'lu' }],
    feeMonths: [0, 5],
    costs: [
      cost('rent', 'Rent', 0, null),
      cost('food', 'Food you pay for yourself', 90, null),
      cost('transport', 'Student bus ticket', 12, 'rigaBus'),
      cost('other', 'Phone, clothes, going out', 110, null),
    ],
    deposit: 0, moving: 0,
    wage: { any: 4.9 }, wageFrom: 'lvWage', keep: 0.89,
    note: 'The hourly wage is the monthly minimum divided by about 167 hours.',
  },
  {
    id: 'riga-dorm', city: 'Riga', sub: 'shared dorm room', country: 'Latvia',
    tuition: [{ label: 'Paid place', year: 2800, from: 'lu' }, { label: 'State-funded place', year: 0, from: 'lu' }],
    feeMonths: [0, 5],
    costs: [
      cost('rent', 'Bed in a double room', 167, 'luDorm'),
      cost('food', 'Groceries', 170, 'rigaFood'),
      cost('transport', 'Student bus ticket', 12, 'rigaBus'),
      cost('other', 'Phone, clothes, going out', 130, null),
    ],
    deposit: 167, moving: 100,
    wage: { any: 4.9 }, wageFrom: 'lvWage', keep: 0.89,
    note: 'The hourly wage is the monthly minimum divided by about 167 hours.',
  },
  {
    id: 'tallinn', city: 'Tallinn', sub: 'shared dorm room', country: 'Estonia',
    tuition: [{ label: 'TalTech, IT or engineering', year: 0, from: 'taltech' }, { label: 'Tallinn University, in English', year: 5000, from: 'tlu' }],
    feeMonths: [0, 5],
    costs: [
      cost('rent', 'Place in a shared dorm room', 250, 'tluLife'),
      cost('food', 'Food', 300, 'estonia'),
      cost('transport', 'Transport (free once you register)', 0, 'tallinnBus'),
      cost('other', 'Phone, clothes, going out', 120, null),
    ],
    deposit: 250, moving: 200,
    wage: { any: 5.93 }, wageFrom: 'eeWage', keep: 0.96,
    note: 'TalTech teaches only a few bachelor programmes in English. Check that yours is one of them.',
  },
  {
    id: 'nijmegen', city: 'Nijmegen', sub: 'room in a shared flat', country: 'Netherlands',
    tuition: [{ label: 'Any public university', year: 2771, from: 'nlFee' }],
    feeMonths: [0],
    costs: [
      cost('rent', 'Room', 561, 'nlLife'),
      cost('food', 'Groceries', 244, 'nlLife'),
      cost('books', 'Books', 53, 'nlLife'),
      cost('transport', 'Transport', 79, 'nlLife'),
      cost('health', 'Dutch health insurance (needed once you work)', 158, 'nlLife', { onlyIfWorking: true }),
      cost('other', 'Phone, clothes, going out', 325, 'nlLife'),
    ],
    deposit: 561, moving: 300,
    wage: { 18: 9.56, 19: 11.47, 20: 13.38, 21: 15.29 }, wageFrom: 'nlWage', keep: 0.95,
    grant: { month: 335.1, hours: 7.4, from: 'nlGrant', ruleFrom: 'nlRule', name: 'Dutch basic grant', waits: 2 },
    note: 'You keep the Dutch grant only if you graduate within ten years. Otherwise it becomes a loan. We count tuition as one payment in September; many universities also let you pay in parts.',
  },
  {
    id: 'aarhus', city: 'Aarhus', sub: 'student room', country: 'Denmark',
    tuition: [{ label: 'Any public university', year: 0, from: 'dkFee' }],
    feeMonths: [0],
    costs: [
      cost('rent', 'Room', 475, 'dkLife'),
      cost('food', 'Food and utilities', 300, 'dkLife'),
      cost('books', 'Books', 25, 'dkLife'),
      cost('transport', 'Local transport', 30, 'dkLife'),
      cost('other', 'Phone, internet, going out', 170, 'dkLife'),
    ],
    deposit: 950, moving: 350,
    wage: { any: 138.67 / DKK }, wageFrom: 'dkLife', keep: 0.81, keepWithGrant: 0.6,
    grant: { month: 800, hours: 11, from: 'dkLife', ruleFrom: 'dkRule', name: 'Danish SU grant', waits: 2 },
    note: 'SU for 2027 is 7,608 DKK (about 1,020 €) before tax. We use about 800 € after tax, as in the Aarhus example. Many bachelor programmes are taught in Danish.',
  },
];
