const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MOBILE_REGEX = /^[0-9+\-\s()]{8,16}$/;

export function cleanString(val, maxLen = 500) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export function normalizeEmail(email) {
  return cleanString(email, 180).toLowerCase();
}

export function isValidEmail(email) {
  return EMAIL_REGEX.test(normalizeEmail(email));
}

export function isValidMobile(mobile) {
  const cleaned = cleanString(mobile, 24);
  const digits = cleaned.replace(/\D/g, '');
  return MOBILE_REGEX.test(cleaned) && digits.length >= 10 && digits.length <= 15;
}

export function validatePassword(password) {
  if (typeof password !== 'string') {
    return 'Password is required.';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must contain at least one letter and one number.';
  }
  return null;
}

export function extractDigits(str) {
  return cleanString(str, 24).replace(/[^\d+]/g, '');
}
