/**
 * Cloud Firestore Spark persistence layer for the private client portal.
 * All operations are strictly scoped to `clients/{uid}` and dynamically import
 * `firebase/firestore` only when called inside an authenticated browser session.
 */

import { getFirebaseDb } from './firebase.js';
import {
  DEFAULT_CLIENT_PROFILE,
  sortCheckInsDesc,
  validateCheckInInput,
  validateProfileInput,
} from './clientPortalHelpers.js';

function assertAuthenticatedUid(uid) {
  if (typeof uid !== 'string' || !uid.trim()) {
    const error = new Error('Tu sesión ha caducado. Vuelve a iniciar sesión.');
    error.code = 'firestore/unauthenticated';
    throw error;
  }
  return uid.trim();
}

function assertCheckInId(checkInId) {
  const safeId = typeof checkInId === 'string' ? checkInId.trim() : '';
  if (!safeId || safeId.includes('/')) {
    const error = new Error('Identificador de check-in no válido.');
    error.code = 'validation/invalid-argument';
    throw error;
  }
  return safeId;
}

function assertValidCheckInInput(checkInInput) {
  const validation = validateCheckInInput(checkInInput);
  if (!validation.valid) {
    const error = new Error(validation.error);
    error.code = 'validation/invalid-argument';
    throw error;
  }
  return validation.value;
}

async function loadFirestoreContext() {
  const db = await getFirebaseDb();
  if (!db) {
    const error = new Error('Firestore no está disponible en este entorno.');
    error.code = 'firestore/unavailable';
    throw error;
  }
  const firestore = await import('firebase/firestore');
  return { db, ...firestore };
}

/**
 * Load the authenticated user's profile document and recent check-ins.
 * @param {string} uid
 */
export async function loadClientPortalData(uid) {
  const safeUid = assertAuthenticatedUid(uid);
  const { db, doc, getDoc, collection, query, orderBy, limit, getDocs } =
    await loadFirestoreContext();

  const profileRef = doc(db, 'clients', safeUid);
  const checkinsRef = collection(db, 'clients', safeUid, 'checkins');
  const checkinsQuery = query(checkinsRef, orderBy('date', 'desc'), limit(60));

  const [profileSnap, checkinsSnap] = await Promise.all([
    getDoc(profileRef),
    getDocs(checkinsQuery),
  ]);

  const rawProfile = profileSnap.exists() ? profileSnap.data() : {};
  const profile = {
    goal:
      typeof rawProfile.goal === 'string' && rawProfile.goal
        ? rawProfile.goal
        : DEFAULT_CLIENT_PROFILE.goal,
    targetWeightKg:
      typeof rawProfile.targetWeightKg === 'number' ? rawProfile.targetWeightKg : null,
    heightCm: typeof rawProfile.heightCm === 'number' ? rawProfile.heightCm : null,
    notes: typeof rawProfile.notes === 'string' ? rawProfile.notes : '',
  };

  const checkIns = checkinsSnap.docs.map((docSnap) => {
    const data = docSnap.data() || {};
    return {
      id: docSnap.id,
      date: typeof data.date === 'string' ? data.date : '',
      weightKg: typeof data.weightKg === 'number' ? data.weightKg : 0,
      adherence: typeof data.adherence === 'number' ? data.adherence : 1,
      energy: typeof data.energy === 'number' ? data.energy : 1,
      notes: typeof data.notes === 'string' ? data.notes : '',
      createdAtMs: typeof data.createdAtMs === 'number' ? data.createdAtMs : 0,
    };
  });

  return {
    profile,
    checkIns: sortCheckInsDesc(checkIns),
  };
}

/**
 * Validate and persist the authenticated user's nutrition profile in `clients/{uid}`.
 * @param {string} uid
 * @param {Record<string, unknown>} profileInput
 */
export async function saveClientProfile(uid, profileInput) {
  const safeUid = assertAuthenticatedUid(uid);
  const validation = validateProfileInput(profileInput);
  if (!validation.valid) {
    const error = new Error(validation.error);
    error.code = 'validation/invalid-argument';
    throw error;
  }

  const { db, doc, setDoc, serverTimestamp } = await loadFirestoreContext();
  const profileRef = doc(db, 'clients', safeUid);

  await setDoc(
    profileRef,
    {
      ...validation.value,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return validation.value;
}

/**
 * Validate and append a new check-in under `clients/{uid}/checkins`.
 * @param {string} uid
 * @param {Record<string, unknown>} checkInInput
 */
export async function addClientCheckIn(uid, checkInInput) {
  const safeUid = assertAuthenticatedUid(uid);
  const validated = assertValidCheckInInput(checkInInput);

  const { db, collection, addDoc, serverTimestamp } = await loadFirestoreContext();
  const checkinsRef = collection(db, 'clients', safeUid, 'checkins');
  const createdAtMs = Date.now();

  const docRef = await addDoc(checkinsRef, {
    ...validated,
    createdAtMs,
    createdAt: serverTimestamp(),
  });

  return {
    id: docRef.id,
    ...validated,
    createdAtMs,
  };
}

/**
 * Validate and update an existing check-in owned by the authenticated user.
 * Preserves immutable `createdAt`/`createdAtMs` fields on the server document.
 * @param {string} uid
 * @param {string} checkInId
 * @param {Record<string, unknown>} checkInInput
 */
export async function updateClientCheckIn(uid, checkInId, checkInInput) {
  const safeUid = assertAuthenticatedUid(uid);
  const safeCheckInId = assertCheckInId(checkInId);
  const validated = assertValidCheckInInput(checkInInput);

  const { db, doc, updateDoc, serverTimestamp } = await loadFirestoreContext();
  const checkInRef = doc(db, 'clients', safeUid, 'checkins', safeCheckInId);

  await updateDoc(checkInRef, {
    ...validated,
    updatedAt: serverTimestamp(),
  });

  return {
    id: safeCheckInId,
    ...validated,
  };
}

/**
 * Delete a check-in owned by the authenticated user.
 * @param {string} uid
 * @param {string} checkInId
 */
export async function deleteClientCheckIn(uid, checkInId) {
  const safeUid = assertAuthenticatedUid(uid);
  const safeCheckInId = assertCheckInId(checkInId);

  const { db, doc, deleteDoc } = await loadFirestoreContext();
  await deleteDoc(doc(db, 'clients', safeUid, 'checkins', safeCheckInId));
}
