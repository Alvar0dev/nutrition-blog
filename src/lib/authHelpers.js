const REQUIRED_FIREBASE_KEYS = ['apiKey', 'authDomain', 'projectId', 'appId'];

const PLACEHOLDER_VALUES = new Set([
  'tu_api_key',
  'tu_sender_id',
  'tu_app_id',
  'your_api_key',
  'your_sender_id',
  'your_app_id',
]);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AUTH_ERROR_MESSAGES = {
  'auth/invalid-email': 'El formato del correo electrónico no es válido.',
  'auth/user-disabled': 'Esta cuenta ha sido deshabilitada. Contacta con Álvaro para más información.',
  'auth/user-not-found': 'No existe ninguna cuenta asociada a este correo electrónico.',
  'auth/wrong-password': 'La contraseña introducida no es correcta.',
  'auth/invalid-credential': 'Correo electrónico o contraseña incorrectos.',
  'auth/too-many-requests':
    'Demasiados intentos fallidos. Espera unos minutos antes de volver a intentarlo.',
  'auth/popup-closed-by-user':
    'Se cerró la ventana de acceso con Google antes de completar el inicio de sesión.',
  'auth/popup-blocked':
    'El navegador bloqueó la ventana emergente de Google. Permite las ventanas emergentes e inténtalo de nuevo.',
  'auth/cancelled-popup-request': 'Se canceló la solicitud de acceso con Google.',
  'auth/network-request-failed':
    'Error de conexión. Revisa tu acceso a internet e inténtalo de nuevo.',
  'auth/operation-not-allowed':
    'Este método de acceso no está habilitado en la configuración de Firebase.',
  'auth/unauthorized-domain':
    'Este dominio no está autorizado en la configuración de Firebase.',
  'auth/configuration-not-found':
    'La autenticación aún no está activada en la configuración de Firebase.',
  'auth/email-already-in-use':
    'Este correo electrónico ya está registrado. Inicia sesión o recupera tu contraseña.',
  'auth/weak-password':
    'La contraseña es demasiado débil. Usa al menos 6 caracteres.',
  'auth/requires-recent-login':
    'Por seguridad, inicia sesión de nuevo antes de realizar este cambio.',
  'auth/invalid-action-code':
    'El enlace de verificación no es válido o ya ha caducado.',
  'auth/expired-action-code':
    'El enlace de verificación ha caducado. Solicita uno nuevo.',
};

const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 80;
const MIN_PASSWORD_LENGTH = 6;

function validateEmailField(email) {
  const trimmedEmail = typeof email === 'string' ? email.trim() : '';

  if (!trimmedEmail) {
    return {
      valid: false,
      email: '',
      error: 'Por favor, introduce tu correo electrónico.',
    };
  }

  if (!EMAIL_PATTERN.test(trimmedEmail)) {
    return {
      valid: false,
      email: '',
      error: 'Introduce un correo electrónico válido.',
    };
  }

  return {
    valid: true,
    email: trimmedEmail,
    error: '',
  };
}

function validatePasswordField(password) {
  if (typeof password !== 'string' || password.trim().length === 0) {
    return {
      valid: false,
      error: 'Por favor, introduce tu contraseña.',
    };
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    };
  }

  return {
    valid: true,
    error: '',
  };
}

/**
 * Checks whether all required Firebase web config fields are present and non-placeholder.
 *
 * @param {Record<string, unknown> | null | undefined} config
 * @returns {boolean}
 */
export function isFirebaseConfigComplete(config) {
  if (!config || typeof config !== 'object') {
    return false;
  }

  return REQUIRED_FIREBASE_KEYS.every((key) => {
    const value = config[key];
    if (typeof value !== 'string') {
      return false;
    }
    const trimmed = value.trim();
    return trimmed.length > 0 && !PLACEHOLDER_VALUES.has(trimmed);
  });
}

/**
 * Validates email and password input before invoking Firebase Authentication.
 *
 * @param {{ email?: string, password?: string }} input
 * @returns {{ valid: boolean, error: string }}
 */
export function validateLoginInput({ email = '', password = '' } = {}) {
  const emailResult = validateEmailField(email);
  if (!emailResult.valid) {
    return { valid: false, error: emailResult.error };
  }

  const passwordResult = validatePasswordField(password);
  if (!passwordResult.valid) {
    return { valid: false, error: passwordResult.error };
  }

  return {
    valid: true,
    error: '',
  };
}

/**
 * Validates and normalizes an email address for password-reset requests.
 *
 * @param {string} email
 * @returns {{ valid: boolean, email: string, error: string }}
 */
export function validateResetEmail(email = '') {
  return validateEmailField(email);
}

/**
 * Validates new client account sign-up fields before calling Firebase Auth.
 *
 * @param {{ name?: string, email?: string, password?: string, confirmPassword?: string }} input
 * @returns {{ valid: boolean, name?: string, email?: string, error: string }}
 */
export function validateSignUpInput({
  name = '',
  email = '',
  password = '',
  confirmPassword = '',
} = {}) {
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  if (trimmedName.length < MIN_NAME_LENGTH || trimmedName.length > MAX_NAME_LENGTH) {
    return {
      valid: false,
      error: `Introduce tu nombre completo (entre ${MIN_NAME_LENGTH} y ${MAX_NAME_LENGTH} caracteres).`,
    };
  }

  const emailResult = validateEmailField(email);
  if (!emailResult.valid) {
    return { valid: false, error: emailResult.error };
  }

  const passwordResult = validatePasswordField(password);
  if (!passwordResult.valid) {
    return { valid: false, error: passwordResult.error };
  }

  if (password !== confirmPassword) {
    return {
      valid: false,
      error: 'Las contraseñas no coinciden.',
    };
  }

  return {
    valid: true,
    name: trimmedName,
    email: emailResult.email,
    error: '',
  };
}

/**
 * Maps a Firebase Authentication error object into a user-friendly Spanish message.
 *
 * @param {{ code?: string } | null | undefined} error
 * @returns {string}
 */
export function getAuthErrorMessage(error) {
  const code = error && typeof error === 'object' ? error.code : undefined;
  if (typeof code === 'string' && Object.hasOwn(AUTH_ERROR_MESSAGES, code)) {
    return AUTH_ERROR_MESSAGES[code];
  }
  return 'No se pudo completar el inicio de sesión. Inténtalo de nuevo más tarde.';
}
