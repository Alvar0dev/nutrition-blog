import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isFirebaseConfigComplete,
  validateLoginInput,
  validateSignUpInput,
  validateResetEmail,
  getAuthErrorMessage,
} from '../src/lib/authHelpers.js';
import { getFirebaseAuth, isFirebaseConfigured } from '../src/lib/firebase.js';

test('isFirebaseConfigComplete rejects empty, partial, or template placeholder configs', () => {
  assert.equal(isFirebaseConfigComplete(null), false);
  assert.equal(isFirebaseConfigComplete({}), false);
  assert.equal(
    isFirebaseConfigComplete({
      apiKey: 'tu_api_key',
      authDomain: 'nutricional-coach.firebaseapp.com',
      projectId: 'nutricional-coach',
      appId: 'tu_app_id',
    }),
    false
  );
  assert.equal(
    isFirebaseConfigComplete({
      apiKey: 'AIzaSyTestKey123456',
      authDomain: 'nutricional-coach.firebaseapp.com',
      projectId: 'nutricional-coach',
      appId: '   ',
    }),
    false
  );
  assert.equal(
    isFirebaseConfigComplete({
      apiKey: 'AIzaSyTestKey123456',
      authDomain: 'nutricional-coach.firebaseapp.com',
      projectId: 'nutricional-coach',
      appId: '1:123456789:web:abcdef',
    }),
    true
  );
});

test('validateLoginInput validates email format and password requirements in Spanish', () => {
  const emptyEmail = validateLoginInput({ email: '   ', password: 'secret123' });
  assert.equal(emptyEmail.valid, false);
  assert.match(emptyEmail.error, /correo/i);

  const badEmail = validateLoginInput({ email: 'not-an-email', password: 'secret123' });
  assert.equal(badEmail.valid, false);
  assert.match(badEmail.error, /válido/i);

  const emptyPassword = validateLoginInput({ email: 'cliente@ejemplo.com', password: '' });
  assert.equal(emptyPassword.valid, false);
  assert.match(emptyPassword.error, /contraseña/i);

  const shortPassword = validateLoginInput({ email: 'cliente@ejemplo.com', password: '123' });
  assert.equal(shortPassword.valid, false);
  assert.match(shortPassword.error, /6 caracteres/i);

  const valid = validateLoginInput({ email: '  cliente@ejemplo.com  ', password: 'password123' });
  assert.deepEqual(valid, { valid: true, error: '' });
});

test('getAuthErrorMessage maps Firebase auth error codes to Spanish messages with safe fallback', () => {
  assert.match(getAuthErrorMessage({ code: 'auth/user-not-found' }), /No existe ninguna cuenta/i);
  assert.match(getAuthErrorMessage({ code: 'auth/wrong-password' }), /contraseña/i);
  assert.match(getAuthErrorMessage({ code: 'auth/invalid-credential' }), /incorrectos/i);
  assert.match(getAuthErrorMessage({ code: 'auth/too-many-requests' }), /Demasiados intentos/i);
  assert.match(getAuthErrorMessage({ code: 'auth/popup-closed-by-user' }), /ventana/i);
  assert.match(getAuthErrorMessage({ code: 'auth/network-request-failed' }), /conexión/i);
  assert.match(getAuthErrorMessage({ code: 'auth/configuration-not-found' }), /configuración de Firebase/i);
  assert.match(getAuthErrorMessage({ code: 'auth/unknown-code' }), /No se pudo completar/i);
  assert.match(getAuthErrorMessage({ code: 'toString' }), /No se pudo completar/i);
  assert.match(getAuthErrorMessage(null), /No se pudo completar/i);
});

test('getFirebaseAuth enforces browser-only isolation during SSR/Node execution', () => {
  assert.equal(typeof window, 'undefined');
  assert.equal(isFirebaseConfigured(), false);
  assert.equal(getFirebaseAuth(), null);
});

test('validateResetEmail validates and trims email input in Spanish', () => {
  const empty = validateResetEmail('   ');
  assert.equal(empty.valid, false);
  assert.match(empty.error, /correo/i);

  const invalid = validateResetEmail('sin-arroba');
  assert.equal(invalid.valid, false);
  assert.match(invalid.error, /válido/i);

  const ok = validateResetEmail('  cliente@ejemplo.com  ');
  assert.deepEqual(ok, { valid: true, email: 'cliente@ejemplo.com', error: '' });
});

test('validateSignUpInput validates name, email, password, and confirmation in Spanish', () => {
  const badName = validateSignUpInput({
    name: ' A ',
    email: 'cliente@ejemplo.com',
    password: 'password123',
    confirmPassword: 'password123',
  });
  assert.equal(badName.valid, false);
  assert.match(badName.error, /nombre/i);

  const badEmail = validateSignUpInput({
    name: 'Laura Gómez',
    email: 'bad',
    password: 'password123',
    confirmPassword: 'password123',
  });
  assert.equal(badEmail.valid, false);
  assert.match(badEmail.error, /válido/i);

  const shortPass = validateSignUpInput({
    name: 'Laura Gómez',
    email: 'cliente@ejemplo.com',
    password: '123',
    confirmPassword: '123',
  });
  assert.equal(shortPass.valid, false);
  assert.match(shortPass.error, /6 caracteres/i);

  const mismatch = validateSignUpInput({
    name: 'Laura Gómez',
    email: 'cliente@ejemplo.com',
    password: 'password123',
    confirmPassword: 'password456',
  });
  assert.equal(mismatch.valid, false);
  assert.match(mismatch.error, /coinciden/i);

  const valid = validateSignUpInput({
    name: '  Laura Gómez  ',
    email: '  laura@ejemplo.com  ',
    password: 'password123',
    confirmPassword: 'password123',
  });
  assert.deepEqual(valid, {
    valid: true,
    name: 'Laura Gómez',
    email: 'laura@ejemplo.com',
    error: '',
  });
});

test('getAuthErrorMessage maps sign-up and password-reset error codes in Spanish', () => {
  assert.match(getAuthErrorMessage({ code: 'auth/email-already-in-use' }), /ya está registrado/i);
  assert.match(getAuthErrorMessage({ code: 'auth/weak-password' }), /débil|6 caracteres/i);
  assert.match(getAuthErrorMessage({ code: 'auth/requires-recent-login' }), /inicia sesión de nuevo/i);
  assert.match(getAuthErrorMessage({ code: 'auth/invalid-action-code' }), /enlace.*no es válido|caducado/i);
  assert.match(getAuthErrorMessage({ code: 'auth/expired-action-code' }), /caducado/i);
});
