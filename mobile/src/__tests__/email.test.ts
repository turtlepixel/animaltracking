import { authErrorMessage, cleanOtp, isOtpReady, isValidEmail, normalizeEmail } from '@/email';

test('normalise and validate', () => {
  expect(normalizeEmail('  Ana@Example.COM ')).toBe('ana@example.com');
  expect(isValidEmail('ana@example.com')).toBe(true);
  expect(isValidEmail('ana@example')).toBe(false);
  expect(isValidEmail('ana example.com')).toBe(false);
});
test('otp', () => {
  expect(cleanOtp('12 34-56')).toBe('123456');
  expect(cleanOtp('12345678901')).toBe('1234567890');
  expect(isOtpReady('12345')).toBe(false);
  expect(isOtpReady('123456')).toBe(true);
});
test('error text', () => {
  expect(authErrorMessage({ code: 'otp_expired' })).toBe('That code has expired or is wrong. Request a new one.');
  expect(authErrorMessage({ code: 'over_email_send_rate_limit' })).toBe('Too many emails. Wait a minute and try again.');
  expect(authErrorMessage({ code: 'user_not_found' })).toBe('No account uses that email yet.');
  expect(authErrorMessage(new Error('boom'))).toBe('boom');
  expect(authErrorMessage(null)).toBe('Something went wrong. Try again.');
});
