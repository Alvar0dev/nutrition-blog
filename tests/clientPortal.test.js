import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GOAL_OPTIONS,
  DEFAULT_CLIENT_PROFILE,
  validateProfileInput,
  validateCheckInInput,
  sortCheckInsDesc,
  computeProgressMetrics,
  getFirestoreErrorMessage,
  buildCheckInWhatsAppUrl,
} from '../src/lib/clientPortalHelpers.js';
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

test('getFirebaseDb returns null during Node SSR execution', async () => {
  assert.equal(typeof window, 'undefined');
  assert.equal(await getFirebaseDb(), null);
});
