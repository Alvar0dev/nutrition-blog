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
 * Compute client progress summary metrics from profile and check-in history.
 * @param {{ goal?: string, targetWeightKg?: number|null, heightCm?: number|null }} profile
 * @param {Array<{ date: string, weightKg: number, adherence?: number, energy?: number }>} checkIns
 */
export function computeProgressMetrics(profile = {}, checkIns = []) {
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

  return {
    totalCheckIns,
    latestDate: latest?.date || null,
    latestWeightKg,
    startingWeightKg,
    weightChangeKg,
    deltaToTargetKg,
    bmi,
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

  return `https://wa.me/${WHATSAPP_COACH_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}
