/**
 * Pure domain helpers for the private client tracking portal:
 * input validation, progress calculations, Spanish Firestore error mapping,
 * and WhatsApp check-in summary URL construction.
 */

export const WHATSAPP_COACH_NUMBER = '34655397061';

export const GOAL_OPTIONS = [
  { value: 'perdida-grasa', label: 'Pérdida de grasa' },
  { value: 'ganancia-muscular', label: 'Ganancia muscular' },
  { value: 'recomposicion', label: 'Recomposición corporal' },
  { value: 'salud-habitos', label: 'Salud y hábitos' },
  { value: 'rendimiento', label: 'Rendimiento deportivo' },
];

export const DEFAULT_CLIENT_PROFILE = {
  goal: GOAL_OPTIONS[0].value,
  targetWeightKg: null,
  heightCm: null,
  notes: '',
};

const VALID_GOAL_VALUES = new Set(GOAL_OPTIONS.map((option) => option.value));

export const FIRESTORE_ERROR_MESSAGES = {
  'permission-denied':
    'No tienes permisos en Firestore para acceder a este panel o la base de datos aún no está habilitada. Puedes seguir preparando tu resumen y enviarlo por WhatsApp.',
  unavailable:
    'No se pudo conectar con Firestore en este momento. Tus datos escritos se conservan en pantalla; inténtalo de nuevo o envía tu check-in por WhatsApp.',
  'deadline-exceeded':
    'La conexión con Firestore tardó demasiado en responder. Tus datos se conservan en pantalla; inténtalo de nuevo o usa WhatsApp.',
  unauthenticated:
    'Tu sesión ha caducado. Vuelve a iniciar sesión para guardar cambios en la nube.',
  'failed-precondition':
    'Cloud Firestore aún no está inicializado en este proyecto de Firebase. Consulta docs/FIREBASE_TUTORIAL.md o envía tu resumen por WhatsApp.',
  'resource-exhausted':
    'Se alcanzó temporalmente el límite gratuito diario de Firestore. Podrás guardar cambios mañana o enviar tu resumen por WhatsApp.',
};

/**
 * Resolve the human-readable Spanish label for a client goal identifier.
 * @param {string} goalValue
 * @returns {string}
 */
export function getGoalLabel(goalValue) {
  const found = GOAL_OPTIONS.find((option) => option.value === goalValue);
  return found ? found.label : 'Personalizado';
}

/**
 * Return today's local calendar date formatted as YYYY-MM-DD.
 * @returns {string}
 */
export function getTodayIsoDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseNumericInput(raw) {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : NaN;
  }
  if (typeof raw !== 'string') {
    return NaN;
  }
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) {
    return NaN;
  }
  return Number(normalized);
}

function parseOptionalBoundedNumber(raw, { min, max, integer = false, errorMessage }) {
  if (raw === null || raw === undefined || (typeof raw === 'string' && raw.trim() === '')) {
    return { valid: true, value: null };
  }

  const parsed = parseNumericInput(raw);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    return { valid: false, error: errorMessage };
  }

  if (integer && !Number.isInteger(parsed)) {
    return { valid: false, error: errorMessage };
  }

  return {
    valid: true,
    value: integer ? parsed : Number(parsed.toFixed(1)),
  };
}

function isValidIsoCalendarDate(dateStr) {
  if (typeof dateStr !== 'string') {
    return false;
  }
  const trimmed = dateStr.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));

  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

const MS_PER_DAY = 86_400_000;

function getIsoWeekStartDayIndex(dateStr) {
  if (!isValidIsoCalendarDate(dateStr)) {
    return null;
  }
  const [year, month, day] = dateStr.trim().split('-').map(Number);
  const utcMs = Date.UTC(year, month - 1, day);
  const dayOfWeek = new Date(utcMs).getUTCDay();
  const offsetToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  return Math.floor(utcMs / MS_PER_DAY) - offsetToMonday;
}

function formatShortDateLabel(isoDate) {
  const parts = String(isoDate || '').split('-');
  if (parts.length !== 3) {
    return String(isoDate || '');
  }
  return `${parts[2]}/${parts[1]}`;
}

/**
 * Validate and normalize client goal profile form values.
 * @param {Record<string, unknown>} input
 * @returns {{ valid: true, value: { goal: string, targetWeightKg: number|null, heightCm: number|null, notes: string } } | { valid: false, error: string }}
 */
export function validateProfileInput(input = {}) {
  const goal = typeof input.goal === 'string' ? input.goal.trim() : '';
  if (!VALID_GOAL_VALUES.has(goal)) {
    return { valid: false, error: 'Selecciona un objetivo nutricional válido.' };
  }

  const targetWeight = parseOptionalBoundedNumber(input.targetWeightKg, {
    min: 30,
    max: 300,
    errorMessage: 'El peso objetivo debe estar entre 30 y 300 kg.',
  });
  if (!targetWeight.valid) {
    return targetWeight;
  }

  const height = parseOptionalBoundedNumber(input.heightCm, {
    min: 100,
    max: 250,
    integer: true,
    errorMessage: 'La estatura debe ser un número entero entre 100 y 250 cm.',
  });
  if (!height.valid) {
    return height;
  }

  const notes = typeof input.notes === 'string' ? input.notes.trim() : '';
  if (notes.length > 500) {
    return {
      valid: false,
      error: 'Las notas del perfil no pueden superar los 500 caracteres.',
    };
  }

  return {
    valid: true,
    value: {
      goal,
      targetWeightKg: targetWeight.value,
      heightCm: height.value,
      notes,
    },
  };
}

/**
 * Validate and normalize a client tracking check-in entry.
 * @param {Record<string, unknown>} input
 * @returns {{ valid: true, value: { date: string, weightKg: number, adherence: number, energy: number, notes: string } } | { valid: false, error: string }}
 */
export function validateCheckInInput(input = {}) {
  const date = typeof input.date === 'string' ? input.date.trim() : '';
  if (!isValidIsoCalendarDate(date)) {
    return { valid: false, error: 'Introduce una fecha válida (AAAA-MM-DD).' };
  }

  const weightKg = parseNumericInput(input.weightKg);
  if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 300) {
    return { valid: false, error: 'El peso registrado debe estar entre 30 y 300 kg.' };
  }

  const adherence = parseNumericInput(input.adherence);
  if (!Number.isInteger(adherence) || adherence < 1 || adherence > 10) {
    return {
      valid: false,
      error: 'La adherencia debe ser un número entero entre 1 y 10.',
    };
  }

  const energy = parseNumericInput(input.energy);
  if (!Number.isInteger(energy) || energy < 1 || energy > 5) {
    return {
      valid: false,
      error: 'El nivel de energía debe ser un número entero entre 1 y 5.',
    };
  }

  const notes = typeof input.notes === 'string' ? input.notes.trim() : '';
  if (notes.length > 400) {
    return {
      valid: false,
      error: 'Las notas del check-in no pueden superar los 400 caracteres.',
    };
  }

  return {
    valid: true,
    value: {
      date,
      weightKg: Number(weightKg.toFixed(1)),
      adherence,
      energy,
      notes,
    },
  };
}

/**
 * Return a new array of check-ins sorted newest date first.
 * Ties on the same date break by createdAtMs descending.
 * @param {Array<{ date: string, createdAtMs?: number }>} checkIns
 * @returns {Array}
 */
export function sortCheckInsDesc(checkIns = []) {
  return [...checkIns].sort((a, b) => {
    const dateCompare = String(b?.date || '').localeCompare(String(a?.date || ''));
    if (dateCompare !== 0) {
      return dateCompare;
    }
    return (Number(b?.createdAtMs) || 0) - (Number(a?.createdAtMs) || 0);
  });
}

/**
 * Compute consecutive ISO-week check-in streak metrics (Monday-based weeks).
 * Multiple check-ins in the same ISO week count once. A streak remains active
 * if the most recent check-in occurred in the current week or the immediately
 * preceding week relative to `referenceDate`.
 * @param {Array<{ date?: string }>} checkIns
 * @param {string} [referenceDate]
 * @returns {{ currentWeeks: number, bestWeeks: number, totalWeeks: number, loggedThisWeek: boolean, isActive: boolean }}
 */
export function computeWeeklyStreak(checkIns = [], referenceDate = getTodayIsoDate()) {
  const weekSet = new Set();
  for (const item of checkIns) {
    const weekStart = getIsoWeekStartDayIndex(item?.date);
    if (weekStart !== null) {
      weekSet.add(weekStart);
    }
  }

  const uniqueWeeks = [...weekSet].sort((a, b) => b - a);
  const totalWeeks = uniqueWeeks.length;

  if (totalWeeks === 0) {
    return {
      currentWeeks: 0,
      bestWeeks: 0,
      totalWeeks: 0,
      loggedThisWeek: false,
      isActive: false,
    };
  }

  let bestWeeks = 1;
  let running = 1;
  for (let i = 1; i < uniqueWeeks.length; i += 1) {
    if (uniqueWeeks[i - 1] - uniqueWeeks[i] === 7) {
      running += 1;
      if (running > bestWeeks) {
        bestWeeks = running;
      }
    } else {
      running = 1;
    }
  }

  const refWeekStart = getIsoWeekStartDayIndex(referenceDate) ?? uniqueWeeks[0];
  const loggedThisWeek = weekSet.has(refWeekStart);
  const latestWeekStart = uniqueWeeks[0];

  let currentWeeks = 0;
  if (latestWeekStart >= refWeekStart - 7) {
    currentWeeks = 1;
    for (let i = 1; i < uniqueWeeks.length; i += 1) {
      if (uniqueWeeks[i - 1] - uniqueWeeks[i] === 7) {
        currentWeeks += 1;
      } else {
        break;
      }
    }
  }

  return {
    currentWeeks,
    bestWeeks,
    totalWeeks,
    loggedThisWeek,
    isActive: currentWeeks > 0,
  };
}

/**
 * Build a pure SVG geometry model for the client's chronological weight evolution chart.
 * @param {Array<{ id?: string, date?: string, weightKg?: number|string, createdAtMs?: number }>} checkIns
 * @param {{ targetWeightKg?: number|null, width?: number, height?: number, maxPoints?: number }} [options]
 */
export function buildWeightChartModel(
  checkIns = [],
  { targetWeightKg = null, width = 640, height = 220, maxPoints = 12 } = {}
) {
  const padding = { top: 22, right: 20, bottom: 32, left: 48 };
  const plotWidth = Math.max(1, width - padding.left - padding.right);
  const plotHeight = Math.max(1, height - padding.top - padding.bottom);

  const validEntries = checkIns
    .filter(
      (item) =>
        isValidIsoCalendarDate(item?.date) &&
        item?.weightKg !== null &&
        item?.weightKg !== undefined &&
        Number.isFinite(Number(item.weightKg))
    )
    .map((item) => ({
      id: item.id || `${item.date}-${item.weightKg}`,
      date: item.date.trim(),
      weightKg: Number(Number(item.weightKg).toFixed(1)),
      createdAtMs: Number(item.createdAtMs) || 0,
    }))
    .sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      if (dateCompare !== 0) {
        return dateCompare;
      }
      return a.createdAtMs - b.createdAtMs;
    });

  const sliced = maxPoints > 0 ? validEntries.slice(-maxPoints) : validEntries;

  if (sliced.length === 0) {
    return {
      hasData: false,
      width,
      height,
      padding,
      points: [],
      polylinePoints: '',
      areaPath: '',
      yTicks: [],
      targetLine: null,
      minWeightKg: null,
      maxWeightKg: null,
    };
  }

  const weights = sliced.map((entry) => entry.weightKg);
  const minWeightKg = Math.min(...weights);
  const maxWeightKg = Math.max(...weights);

  const parsedTarget =
    targetWeightKg !== null &&
    targetWeightKg !== undefined &&
    targetWeightKg !== '' &&
    Number.isFinite(Number(targetWeightKg))
      ? Number(Number(targetWeightKg).toFixed(1))
      : null;

  const scaleValues = parsedTarget !== null ? [...weights, parsedTarget] : weights;
  const rawMin = Math.min(...scaleValues);
  const rawMax = Math.max(...scaleValues);
  const rawSpan = rawMax - rawMin;
  const margin = rawSpan > 0 ? Math.max(0.5, Number((rawSpan * 0.15).toFixed(1))) : 1.5;

  const domainMin = Number((rawMin - margin).toFixed(1));
  const domainMax = Number((rawMax + margin).toFixed(1));
  const domainSpan = Math.max(0.1, domainMax - domainMin);

  const mapY = (weight) =>
    Number((padding.top + ((domainMax - weight) / domainSpan) * plotHeight).toFixed(1));

  const points = sliced.map((entry, index) => {
    const x =
      sliced.length === 1
        ? Number((padding.left + plotWidth / 2).toFixed(1))
        : Number((padding.left + (index / (sliced.length - 1)) * plotWidth).toFixed(1));
    const y = mapY(entry.weightKg);

    return {
      ...entry,
      shortLabel: formatShortDateLabel(entry.date),
      x,
      y,
    };
  });

  const polylinePoints = points.map((point) => `${point.x},${point.y}`).join(' ');
  const baselineY = Number((padding.top + plotHeight).toFixed(1));
  const areaPath =
    points.length >= 2
      ? [
          `M ${points[0].x},${points[0].y}`,
          ...points.slice(1).map((point) => `L ${point.x},${point.y}`),
          `L ${points[points.length - 1].x},${baselineY}`,
          `L ${points[0].x},${baselineY}`,
          'Z',
        ].join(' ')
      : '';

  const midWeight = Number(((domainMax + domainMin) / 2).toFixed(1));
  const yTicks = [domainMax, midWeight, domainMin].map((value) => ({
    value,
    label: `${value.toFixed(1)}`,
    y: mapY(value),
  }));

  const targetLine =
    parsedTarget !== null
      ? {
          weightKg: parsedTarget,
          y: mapY(parsedTarget),
        }
      : null;

  return {
    hasData: true,
    width,
    height,
    padding,
    points,
    polylinePoints,
    areaPath,
    yTicks,
    targetLine,
    minWeightKg,
    maxWeightKg,
  };
}

/**
 * Compute client progress summary metrics from profile and check-in history.
 * @param {{ goal?: string, targetWeightKg?: number|null, heightCm?: number|null }} profile
 * @param {Array<{ date: string, weightKg: number, adherence?: number, energy?: number }>} checkIns
 * @param {{ referenceDate?: string }} [options]
 */
export function computeProgressMetrics(profile = {}, checkIns = [], options = {}) {
  const ordered = sortCheckInsDesc(checkIns);
  const totalCheckIns = ordered.length;
  const latest = ordered[0] || null;
  const earliest = ordered[totalCheckIns - 1] || null;

  const latestWeightKg =
    latest && Number.isFinite(Number(latest.weightKg)) ? Number(latest.weightKg) : null;
  const startingWeightKg =
    earliest && Number.isFinite(Number(earliest.weightKg)) ? Number(earliest.weightKg) : null;

  const weightChangeKg =
    totalCheckIns >= 2 && latestWeightKg !== null && startingWeightKg !== null
      ? Number((latestWeightKg - startingWeightKg).toFixed(1))
      : null;

  const targetWeight =
    profile?.targetWeightKg !== null &&
    profile?.targetWeightKg !== undefined &&
    Number.isFinite(Number(profile.targetWeightKg))
      ? Number(profile.targetWeightKg)
      : null;

  const deltaToTargetKg =
    latestWeightKg !== null && targetWeight !== null
      ? Number((latestWeightKg - targetWeight).toFixed(1))
      : null;

  const heightCm =
    profile?.heightCm !== null &&
    profile?.heightCm !== undefined &&
    Number.isFinite(Number(profile.heightCm))
      ? Number(profile.heightCm)
      : null;

  const bmi =
    latestWeightKg !== null && heightCm !== null && heightCm > 0
      ? Number((latestWeightKg / (heightCm / 100) ** 2).toFixed(1))
      : null;

  const weeklyStreak = computeWeeklyStreak(ordered, options?.referenceDate);

  return {
    totalCheckIns,
    latestDate: latest?.date || null,
    latestWeightKg,
    startingWeightKg,
    weightChangeKg,
    deltaToTargetKg,
    bmi,
    weeklyStreak,
  };
}

function normalizeFirestoreCode(error) {
  const rawCode = typeof error?.code === 'string' ? error.code : '';
  return rawCode.replace(/^firestore\//, '');
}

/**
 * Convert a Firestore error object into a contextual Spanish message for the user.
 * @param {unknown} error
 * @returns {string}
 */
export function getFirestoreErrorMessage(error) {
  const code = normalizeFirestoreCode(error);
  return (
    FIRESTORE_ERROR_MESSAGES[code] ||
    'No se pudo sincronizar con la nube en este momento. Tus cambios locales siguen en pantalla.'
  );
}

/**
 * Determine whether an error indicates missing Firestore DB setup, permission rules, or offline connectivity.
 * @param {unknown} error
 * @returns {boolean}
 */
export function isFirestoreSetupOrOfflineError(error) {
  const code = normalizeFirestoreCode(error);
  return (
    code === 'permission-denied' ||
    code === 'unavailable' ||
    code === 'failed-precondition' ||
    code === 'deadline-exceeded'
  );
}

/**
 * Build an encoded WhatsApp URL sharing the client's check-in summary with the coach.
 * @param {{
 *   clientName?: string,
 *   clientEmail?: string,
 *   profile?: { goal?: string, targetWeightKg?: number|null, heightCm?: number|null },
 *   checkIn?: { date?: string, weightKg?: number|string, adherence?: number|string, energy?: number|string, notes?: string } | null,
 *   metrics?: { deltaToTargetKg?: number|null, bmi?: number|null } | null,
 * }} payload
 * @returns {string}
 */
export function buildCheckInWhatsAppUrl({
  clientName,
  clientEmail,
  profile = {},
  checkIn = null,
  metrics = null,
} = {}) {
  const who = clientName || clientEmail || 'Cliente del portal';
  const lines = [
    `Hola Álvaro, soy ${who} y comparto mi actualización desde el Área Privada:`,
    `Objetivo: ${getGoalLabel(profile?.goal)}`,
  ];

  if (profile?.targetWeightKg !== null && profile?.targetWeightKg !== undefined && profile?.targetWeightKg !== '') {
    lines.push(`Peso objetivo: ${profile.targetWeightKg} kg`);
  }

  if (checkIn) {
    if (checkIn.date) lines.push(`Fecha check-in: ${checkIn.date}`);
    if (checkIn.weightKg !== undefined && checkIn.weightKg !== null && checkIn.weightKg !== '') {
      lines.push(`Peso actual: ${checkIn.weightKg} kg`);
    }
    if (checkIn.adherence !== undefined && checkIn.adherence !== null && checkIn.adherence !== '') {
      lines.push(`Adherencia: ${checkIn.adherence}/10`);
    }
    if (checkIn.energy !== undefined && checkIn.energy !== null && checkIn.energy !== '') {
      lines.push(`Energía: ${checkIn.energy}/5`);
    }
    if (checkIn.notes) {
      lines.push(`Notas: ${checkIn.notes}`);
    }
  }

  if (metrics?.deltaToTargetKg !== null && metrics?.deltaToTargetKg !== undefined) {
    const sign = metrics.deltaToTargetKg > 0 ? '+' : '';
    lines.push(`Diferencia vs objetivo: ${sign}${metrics.deltaToTargetKg} kg`);
  }

  if (metrics?.bmi !== null && metrics?.bmi !== undefined) {
    lines.push(`IMC estimado: ${metrics.bmi}`);
  }

  if (metrics?.weeklyStreak?.currentWeeks > 0) {
    const weeks = metrics.weeklyStreak.currentWeeks;
    lines.push(`Racha semanal: ${weeks} ${weeks === 1 ? 'semana' : 'semanas'}`);
  }

  return `https://wa.me/${WHATSAPP_COACH_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}

const CSV_FORMULA_PREFIX_RE = /^(?:[\t\r\n ]*[=+\-@]|[\t\r])/;

/**
 * Escape a cell value according to RFC 4180 and neutralize spreadsheet formula injection.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeCsvCell(value) {
  if (value === null || value === undefined) {
    return '';
  }

  let text = String(value);
  if (typeof value === 'string' && CSV_FORMULA_PREFIX_RE.test(text)) {
    text = `'${text}`;
  }

  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

/**
 * Serialize client check-in history into a UTF-8 BOM CSV string sorted newest-first.
 * @param {Array<{ date?: string, weightKg?: number|string, adherence?: number|string, energy?: number|string, notes?: string }>} checkIns
 * @returns {string}
 */
export function buildCheckInsCsv(checkIns = []) {
  const headers = ['Fecha', 'Peso (kg)', 'Adherencia (1-10)', 'Energía (1-5)', 'Notas'];
  const rows = sortCheckInsDesc(Array.isArray(checkIns) ? checkIns : []).map((item) =>
    [
      escapeCsvCell(item?.date ?? ''),
      escapeCsvCell(item?.weightKg ?? ''),
      escapeCsvCell(item?.adherence ?? ''),
      escapeCsvCell(item?.energy ?? ''),
      escapeCsvCell(item?.notes ?? ''),
    ].join(',')
  );

  return `\uFEFF${[headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')}\r\n`;
}
