const VERIFIED_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.uk',
  'yahoo.fr',
  'ymail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'proton.me',
  'protonmail.com',
  'pm.me',
  'zoho.com',
  'aol.com',
]);

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  'guerrillamail.com',
  'guerrillamail.net',
  'yopmail.com',
  'yopmail.fr',
  '10minutemail.com',
  'trashmail.com',
  'sharklasers.com',
  'getnada.com',
  'dispostable.com',
  'maildrop.cc',
  'fakeinbox.com',
  'mohmal.com',
  'throwawaymail.com',
  'mintemail.com',
  'tempail.com',
  'emailondeck.com',
  'mailnesia.com',
]);

const EMAIL_FORMAT_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const EDU_NG_DOMAIN_RE = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.edu\.ng$/;

export function isVerifiedEmailDomain(email: string): { valid: boolean; error?: string } {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !EMAIL_FORMAT_RE.test(normalized) || normalized.includes('..')) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }

  const atIndex = normalized.lastIndexOf('@');
  const localPart = normalized.slice(0, atIndex);
  const domain = normalized.slice(atIndex + 1);

  if (!localPart || !domain) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }

  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    return {
      valid: false,
      error: 'Disposable or temporary email addresses are not allowed. Use Gmail, Yahoo, Outlook, iCloud, or your .edu.ng email.',
    };
  }

  if (VERIFIED_EMAIL_DOMAINS.has(domain) || EDU_NG_DOMAIN_RE.test(domain)) {
    return { valid: true };
  }

  return {
    valid: false,
    error: 'Only verified email providers (Gmail, Yahoo, Outlook, iCloud, Proton, Zoho, or .edu.ng) are allowed.',
  };
}
