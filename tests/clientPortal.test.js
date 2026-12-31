import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GOAL_OPTIONS,
  DEFAULT_CLIENT_PROFILE,
  validateProfileInput,
  validateCheckInInput,
  sortCheckInsDesc,
  computeWeeklyStreak,
  buildWeightChartModel,
  computeProgressMetrics,
  getFirestoreErrorMessage,
  buildCheckInWhatsAppUrl,
  escapeCsvCell,
  buildCheckInsCsv,
} from '../src/lib/clientPortalHelpers.js';
import {
  addClientCheckIn,
  updateClientCheckIn,
  deleteClientCheckIn,
} from '../src/lib/clientPortalService.js';
import { getFirebaseDb } from '../src/lib/firebase.js';

test('validateProfileInput accepts valid goal, optional metrics, and normalizes decimal comma', () => {
  const result = validateProfileInput({
    goal: GOAL_OPTIONS[0].value,
    targetWeightKg: '72,5',
    heightCm: '178',
    notes: '  Entreno 4 días a la semana  ',
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, {
    goal: 'perdida-grasa',
    targetWeightKg: 72.5,
    heightCm: 178,
    notes: 'Entreno 4 días a la semana',
  });
});

test('validateProfileInput rejects invalid goal and out-of-range measurements in Spanish', () => {
  const badGoal = validateProfileInput({ ...DEFAULT_CLIENT_PROFILE, goal: 'desconocido' });
  assert.equal(badGoal.valid, false);
  assert.match(badGoal.error, /objetivo/i);

  const badWeight = validateProfileInput({ ...DEFAULT_CLIENT_PROFILE, targetWeightKg: '15' });
  assert.equal(badWeight.valid, false);
  assert.match(badWeight.error, /30 y 300/);

  const badHeight = validateProfileInput({ ...DEFAULT_CLIENT_PROFILE, heightCm: '90' });
  assert.equal(badHeight.valid, false);
  assert.match(badHeight.error, /100 y 250/);
});

test('validateCheckInInput validates date, weight, adherence (1-10), energy (1-5), and notes', () => {
  const ok = validateCheckInInput({
    date: '2026-12-15',
    weightKg: '74,3',
    adherence: '8',
    energy: 4,
    notes: '  Semana estable  ',
  });

  assert.equal(ok.valid, true);
  assert.deepEqual(ok.value, {
    date: '2026-12-15',
    weightKg: 74.3,
    adherence: 8,
    energy: 4,
    notes: 'Semana estable',
  });

  assert.equal(
    validateCheckInInput({
      date: '2026-02-31',
      weightKg: 74,
      adherence: 8,
      energy: 4,
    }).valid,
    false
  );

  assert.equal(
    validateCheckInInput({
      date: '2026-12-15',
      weightKg: 74,
      adherence: 11,
      energy: 4,
    }).valid,
    false
  );

  assert.equal(
    validateCheckInInput({
      date: '2026-12-15',
      weightKg: 74,
      adherence: 8,
      energy: 0,
    }).valid,
    false
  );
});

test('sortCheckInsDesc orders newest date first without mutating source array', () => {
  const original = [
    { id: '1', date: '2026-12-01', weightKg: 76 },
    { id: '2', date: '2026-12-15', weightKg: 74.5 },
    { id: '3', date: '2026-12-08', weightKg: 75.2 },
  ];

  const sorted = sortCheckInsDesc(original);
  assert.deepEqual(
    sorted.map((item) => item.id),
    ['2', '3', '1']
  );
  assert.deepEqual(
    original.map((item) => item.id),
    ['1', '2', '3']
  );
});

test('computeProgressMetrics calculates latest weight, trend, delta to target, and BMI', () => {
  const metrics = computeProgressMetrics(
    { goal: 'perdida-grasa', targetWeightKg: 72, heightCm: 175 },
    [
      { id: 'a', date: '2026-12-01', weightKg: 78 },
      { id: 'b', date: '2026-12-15', weightKg: 75.5 },
    ]
  );

  assert.equal(metrics.totalCheckIns, 2);
  assert.equal(metrics.latestDate, '2026-12-15');
  assert.equal(metrics.latestWeightKg, 75.5);
  assert.equal(metrics.startingWeightKg, 78);
  assert.equal(metrics.weightChangeKg, -2.5);
  assert.equal(metrics.deltaToTargetKg, 3.5);
  assert.equal(metrics.bmi, 24.7);
});

test('getFirestoreErrorMessage returns contextual Spanish fallbacks for permission and offline codes', () => {
  const denied = getFirestoreErrorMessage({ code: 'permission-denied' });
  assert.match(denied, /permisos|WhatsApp/i);

  const unavailable = getFirestoreErrorMessage({ code: 'firestore/unavailable' });
  assert.match(unavailable, /conectar|WhatsApp/i);

  const fallback = getFirestoreErrorMessage(new Error('unexpected'));
  assert.match(fallback, /sincronizar/i);
});

test('buildCheckInWhatsAppUrl builds a safe encoded link to the coach WhatsApp number', () => {
  const url = buildCheckInWhatsAppUrl({
    clientName: 'Carlos Test',
    profile: { goal: 'perdida-grasa', targetWeightKg: 72, heightCm: 175 },
    checkIn: {
      date: '2026-12-15',
      weightKg: 75.5,
      adherence: 9,
      energy: 4,
      notes: 'Todo bien',
    },
    metrics: {
      deltaToTargetKg: 3.5,
      bmi: 24.7,
    },
  });

  assert.ok(url.startsWith('https://wa.me/34655397061?text='));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.match(decoded, /Carlos Test/);
  assert.match(decoded, /75\.5 kg/);
  assert.match(decoded, /9\/10/);
  assert.match(decoded, /24\.7/);
});

test('computeWeeklyStreak counts consecutive ISO weeks, deduplicates same-week check-ins, and handles year boundaries', () => {
  const streak = computeWeeklyStreak(
    [
      { id: '1', date: '2027-01-05', weightKg: 74.0 }, // ISO week starting Mon 2027-01-04
      { id: '2', date: '2026-12-30', weightKg: 74.4 }, // ISO week starting Mon 2026-12-28
      { id: '3', date: '2026-12-28', weightKg: 74.6 }, // duplicate in same week as id 2
      { id: '4', date: '2026-12-23', weightKg: 75.0 }, // ISO week starting Mon 2026-12-21
      // gap on week of 2026-12-14
      { id: '5', date: '2026-12-09', weightKg: 75.8 }, // ISO week starting Mon 2026-12-07
      { id: '6', date: '2026-12-02', weightKg: 76.2 }, // ISO week starting Mon 2026-11-30
    ],
    '2027-01-06'
  );

  assert.deepEqual(streak, {
    currentWeeks: 3,
    bestWeeks: 3,
    totalWeeks: 5,
    loggedThisWeek: true,
    isActive: true,
  });
});

test('computeWeeklyStreak keeps streak active when last check-in was previous calendar week and resets after a full missed week', () => {
  const stillActive = computeWeeklyStreak(
    [
      { id: '1', date: '2026-12-16', weightKg: 75.0 }, // week of 2026-12-14
      { id: '2', date: '2026-12-09', weightKg: 75.5 }, // week of 2026-12-07
    ],
    '2026-12-23' // week of 2026-12-21 (1 week after last check-in)
  );

  assert.equal(stillActive.currentWeeks, 2);
  assert.equal(stillActive.bestWeeks, 2);
  assert.equal(stillActive.loggedThisWeek, false);
  assert.equal(stillActive.isActive, true);

  const broken = computeWeeklyStreak(
    [
      { id: '1', date: '2026-12-09', weightKg: 75.5 }, // week of 2026-12-07
      { id: '2', date: '2026-12-02', weightKg: 76.0 }, // week of 2026-11-30
    ],
    '2026-12-23' // missed full week of 2026-12-14
  );

  assert.equal(broken.currentWeeks, 0);
  assert.equal(broken.bestWeeks, 2);
  assert.equal(broken.loggedThisWeek, false);
  assert.equal(broken.isActive, false);

  const empty = computeWeeklyStreak([], '2026-12-23');
  assert.deepEqual(empty, {
    currentWeeks: 0,
    bestWeeks: 0,
    totalWeeks: 0,
    loggedThisWeek: false,
    isActive: false,
  });
});

test('buildWeightChartModel orders points chronologically, maps bounded SVG coordinates, and computes target line', () => {
  const model = buildWeightChartModel(
    [
      { id: 'b', date: '2026-12-15', weightKg: 75.5 },
      { id: 'a', date: '2026-12-01', weightKg: 78.0 },
      { id: 'c', date: '2026-12-22', weightKg: 74.8 },
    ],
    { targetWeightKg: 72.0, width: 640, height: 220 }
  );

  assert.equal(model.hasData, true);
  assert.equal(model.points.length, 3);
  assert.deepEqual(
    model.points.map((p) => p.date),
    ['2026-12-01', '2026-12-15', '2026-12-22']
  );
  assert.deepEqual(
    model.points.map((p) => p.shortLabel),
    ['01/12', '15/12', '22/12']
  );
  assert.equal(model.minWeightKg, 74.8);
  assert.equal(model.maxWeightKg, 78.0);
  assert.ok(model.points[0].x < model.points[1].x && model.points[1].x < model.points[2].x);
  // Lower weight sits lower on Y-axis (larger SVG y value)
  assert.ok(model.points[0].y < model.points[2].y);
  assert.ok(model.targetLine !== null);
  assert.equal(model.targetLine.weightKg, 72.0);
  assert.ok(model.targetLine.y > model.points[2].y);
  assert.equal(model.yTicks.length, 3);
  assert.ok(model.polylinePoints.split(' ').length === 3);
  assert.ok(model.areaPath.startsWith('M '));
});

test('buildWeightChartModel safely handles empty, single-point, and flat-weight series without NaN', () => {
  const empty = buildWeightChartModel([]);
  assert.equal(empty.hasData, false);
  assert.deepEqual(empty.points, []);

  const single = buildWeightChartModel([{ id: '1', date: '2026-12-23', weightKg: 75.0 }]);
  assert.equal(single.hasData, true);
  assert.equal(single.points.length, 1);
  assert.ok(Number.isFinite(single.points[0].x));
  assert.ok(Number.isFinite(single.points[0].y));

  const flat = buildWeightChartModel([
    { id: '1', date: '2026-12-16', weightKg: 75.0 },
    { id: '2', date: '2026-12-23', weightKg: 75.0 },
  ]);
  assert.equal(flat.points.length, 2);
  assert.equal(flat.points[0].y, flat.points[1].y);
  assert.ok(Number.isFinite(flat.points[0].y));
});

test('computeProgressMetrics includes weeklyStreak and WhatsApp summary reports active streak when present', () => {
  const metrics = computeProgressMetrics(
    { goal: 'perdida-grasa', targetWeightKg: 72, heightCm: 175 },
    [
      { id: 'a', date: '2026-12-16', weightKg: 76.2 },
      { id: 'b', date: '2026-12-23', weightKg: 75.5 },
    ],
    { referenceDate: '2026-12-23' }
  );

  assert.equal(metrics.weeklyStreak.currentWeeks, 2);
  assert.equal(metrics.weeklyStreak.bestWeeks, 2);
  assert.equal(metrics.weeklyStreak.loggedThisWeek, true);

  const url = buildCheckInWhatsAppUrl({
    clientName: 'Carlos Test',
    profile: { goal: 'perdida-grasa', targetWeightKg: 72 },
    checkIn: { date: '2026-12-23', weightKg: 75.5, adherence: 9, energy: 4 },
    metrics,
  });
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.match(decoded, /Racha semanal: 2 semanas/);
});

test('getFirebaseDb returns null during Node SSR execution', async () => {
  assert.equal(typeof window, 'undefined');
  assert.equal(await getFirebaseDb(), null);
});

test('escapeCsvCell applies RFC 4180 quoting and neutralizes CSV/formula injection payloads', () => {
  assert.equal(escapeCsvCell(''), '');
  assert.equal(escapeCsvCell(null), '');
  assert.equal(escapeCsvCell(74.5), '74.5');
  assert.equal(escapeCsvCell('Bien, con energía'), '"Bien, con energía"');
  assert.equal(escapeCsvCell('Nota "especial"\nLínea 2'), '"Nota ""especial""\nLínea 2"');

  // Formula-injection neutralization (raw and leading-whitespace trimmed)
  assert.equal(escapeCsvCell('=CMD("calc")'), '"\'=CMD(""calc"")"');
  assert.equal(escapeCsvCell('  +1+1'), "'  +1+1");
  assert.equal(escapeCsvCell('-2+3,5'), '"\'-2+3,5"');
  assert.equal(escapeCsvCell('@SUM(A1:A2)'), "'@SUM(A1:A2)");
  assert.equal(escapeCsvCell('\tpayload'), "'\tpayload");
  assert.equal(escapeCsvCell('\rpayload'), '"\'\rpayload"');
});

test('buildCheckInsCsv prepends UTF-8 BOM, formats sorted check-ins with CRLF, and handles empty list', () => {
  const emptyCsv = buildCheckInsCsv([]);
  assert.equal(emptyCsv, '\uFEFFFecha,Peso (kg),Adherencia (1-10),Energía (1-5),Notas\r\n');

  const source = [
    {
      id: 'old',
      date: '2026-12-21',
      weightKg: 75.4,
      adherence: 8,
      energy: 4,
      notes: 'Buen inicio, sin hambre',
    },
    {
      id: 'new',
      date: '2026-12-28',
      weightKg: 74.8,
      adherence: 9,
      energy: 5,
      notes: '=HYPERLINK("https://evil.example")',
    },
  ];

  const csv = buildCheckInsCsv(source);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.deepEqual(
    source.map((item) => item.id),
    ['old', 'new']
  );

  const lines = csv.slice(1).split('\r\n');
  assert.equal(lines[0], 'Fecha,Peso (kg),Adherencia (1-10),Energía (1-5),Notas');
  assert.equal(
    lines[1],
    '2026-12-28,74.8,9,5,"\'=HYPERLINK(""https://evil.example"")"'
  );
  assert.equal(lines[2], '2026-12-21,75.4,8,4,"Buen inicio, sin hambre"');
  assert.equal(lines[3], '');
});

test('updateClientCheckIn, addClientCheckIn, and deleteClientCheckIn validate UID, ID, payload, and SSR guard before Firestore', async () => {
  await assert.rejects(
    () =>
      updateClientCheckIn('', 'chk-1', {
        date: '2026-12-30',
        weightKg: 74.5,
        adherence: 8,
        energy: 4,
        notes: '',
      }),
    (err) => err.code === 'firestore/unauthenticated'
  );

  await assert.rejects(
    () =>
      updateClientCheckIn('uid-1', '   ', {
        date: '2026-12-30',
        weightKg: 74.5,
        adherence: 8,
        energy: 4,
        notes: '',
      }),
    (err) => err.code === 'validation/invalid-argument'
  );

  await assert.rejects(
    () =>
      updateClientCheckIn('uid-1', 'chk-1', {
        date: '2026-02-31',
        weightKg: 74.5,
        adherence: 8,
        energy: 4,
        notes: '',
      }),
    (err) => err.code === 'validation/invalid-argument'
  );

  await assert.rejects(
    () =>
      updateClientCheckIn('uid-1', 'chk-1', {
        date: '2026-12-30',
        weightKg: 74.5,
        adherence: 8,
        energy: 4,
        notes: 'Actualizado',
      }),
    (err) => err.code === 'firestore/unavailable'
  );

  // Regression guard for sibling shared-validation functions
  await assert.rejects(
    () => addClientCheckIn('uid-1', { date: 'bad', weightKg: 74.5, adherence: 8, energy: 4 }),
    (err) => err.code === 'validation/invalid-argument'
  );
  await assert.rejects(
    () => deleteClientCheckIn('uid-1', ' '),
    (err) => err.code === 'validation/invalid-argument'
  );
});

// Covers S3: additional CSV injection (including Unicode whitespace), malformed input, tie-break ordering, and zero-weight preservation
test('escapeCsvCell and buildCheckInsCsv handle non-array input, tie-break ordering, zero weight, and multiline or Unicode-spaced formula payloads', () => {
  assert.equal(escapeCsvCell(0), '0');
  assert.equal(escapeCsvCell(-42.5), '-42.5');
  assert.equal(escapeCsvCell(false), 'false');
  assert.equal(escapeCsvCell('\n=1+1'), '"\'\n=1+1"');
  assert.equal(escapeCsvCell(' \r\n -2,5'), '"\' \r\n -2,5"');
  assert.equal(escapeCsvCell('\u00A0=1+1'), "'\u00A0=1+1");
  assert.equal(escapeCsvCell('\nLínea normal'), '"\nLínea normal"');

  const emptyHeader = '\uFEFFFecha,Peso (kg),Adherencia (1-10),Energía (1-5),Notas\r\n';
  assert.equal(buildCheckInsCsv(null), emptyHeader);
  assert.equal(buildCheckInsCsv(undefined), emptyHeader);

  const csv = buildCheckInsCsv([
    {
      id: 'older',
      date: '2026-12-28',
      weightKg: 75.0,
      adherence: 8,
      energy: 4,
      notes: 'Primero',
      createdAtMs: 100,
    },
    {
      id: 'newer',
      date: '2026-12-28',
      weightKg: 74.6,
      adherence: 9,
      energy: 5,
      notes: 'Segundo',
      createdAtMs: 200,
    },
    {
      id: 'zero',
      date: '2026-12-21',
      weightKg: 0,
      adherence: '+1',
      energy: '-1',
      notes: '@SUM(1)',
    },
    null,
  ]);
  const lines = csv.slice(1).split('\r\n');
  assert.equal(lines[1], '2026-12-28,74.6,9,5,Segundo');
  assert.equal(lines[2], '2026-12-28,75,8,4,Primero');
  assert.equal(lines[3], "2026-12-21,0,'+1,'-1,'@SUM(1)");
});

// Covers S3: exhaustive boundary and non-string guards for updateClientCheckIn
test('updateClientCheckIn rejects non-string or path-like IDs and out-of-bounds payloads while passing valid boundaries to SSR guard', async () => {
  const base = { date: '2026-12-30', weightKg: 74.5, adherence: 8, energy: 4, notes: '' };

  for (const badId of [null, undefined, 123, '', '   ', 'a/b']) {
    await assert.rejects(
      () => updateClientCheckIn('uid-1', badId, base),
      (err) => err.code === 'validation/invalid-argument'
    );
  }

  for (const badPayload of [
    { ...base, date: '2026-02-29' },
    { ...base, weightKg: 29.9 },
    { ...base, weightKg: 300.1 },
    { ...base, weightKg: Number.NaN },
    { ...base, adherence: 0 },
    { ...base, adherence: 5.5 },
    { ...base, energy: 6 },
    { ...base, notes: 'a'.repeat(401) },
  ]) {
    await assert.rejects(
      () => updateClientCheckIn('uid-1', 'chk-1', badPayload),
      (err) => err.code === 'validation/invalid-argument'
    );
  }

  await assert.rejects(
    () =>
      updateClientCheckIn('uid-1', 'chk-1', {
        date: '2024-02-29',
        weightKg: 30,
        adherence: 1,
        energy: 5,
        notes: `  ${'a'.repeat(400)}  `,
      }),
    (err) => err.code === 'firestore/unavailable'
  );
});
