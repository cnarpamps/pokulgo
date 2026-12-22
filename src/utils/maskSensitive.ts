export function maskEmail(raw?: string | null): string {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value) return '';

  const atIndex = value.indexOf('@');
  if (atIndex === -1) {
    if (value.startsWith('@')) return value;
    if (value.length <= 2) return '*'.repeat(value.length);
    return `${value[0]}${'*'.repeat(Math.min(5, value.length - 1))}`;
  }

  const local = value.slice(0, atIndex);
  const domain = value.slice(atIndex + 1);

  let maskedLocal = '***';
  if (local.length === 1) {
    maskedLocal = '*';
  } else if (local.length === 2) {
    maskedLocal = `${local[0]}*`;
  } else if (local.length <= 4) {
    maskedLocal = `${local[0]}**${local[local.length - 1]}`;
  } else {
    maskedLocal = `${local.slice(0, 2)}****${local[local.length - 1]}`;
  }

  if (!domain) {
    return `${maskedLocal}@***`;
  }

  const lastDot = domain.lastIndexOf('.');
  if (lastDot <= 0) {
    return `${maskedLocal}@${domain[0]}***`;
  }

  const domainName = domain.slice(0, lastDot);
  const tld = domain.slice(lastDot + 1);
  const maskedDomainName =
    domainName.length <= 1 ? '*' : `${domainName[0]}***`;

  return `${maskedLocal}@${maskedDomainName}.${tld}`;
}

export function maskEmailOrHandle(raw?: string | null): string {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value) return '';
  if (value.startsWith('@')) return value;
  if (value.includes('@')) return maskEmail(value);
  return value;
}

export function maskPersonName(raw?: string | null): string {
  const clean = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : '';
  if (!clean) return '****';
  return clean
    .split(' ')
    .filter(Boolean)
    .map((part) => {
      const chars = Array.from(part);
      if (chars.length <= 1) return '*';
      const first = chars[0];
      const starsCount = Math.min(6, Math.max(2, chars.length - 1));
      return `${first}${'*'.repeat(starsCount)}`;
    })
    .join(' ');
}

export function maskUsername(raw?: string | null): string {
  const clean = typeof raw === 'string' ? raw.trim().replace(/^@+/, '') : '';
  if (!clean) return '';
  const chars = Array.from(clean);
  if (chars.length <= 1) return '@***';
  const starsCount = Math.min(6, Math.max(3, chars.length - 1));
  return `@${chars[0]}${'*'.repeat(starsCount)}`;
}

export function canViewUncensoredLeagueNames(viewer?: { role?: string } | null): boolean {
  return viewer?.role === 'admin';
}
