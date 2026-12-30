// Client-side Web Crypto helpers for tamper-evident Skill Passport record hashing and random share tokens.
// Note: These produce deterministic integrity digests for display/verification without storing any PII in public records.

export function generateShareToken(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return 'kpv_' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function computePassportHash(payload: {
  passportId: string;
  candidateId: string;
  assessmentId: string;
  percentage: number;
  verificationMethod: string;
  verificationLevel: number;
  assessmentDate?: string;
}): Promise<string> {
  const canonical = [
    payload.passportId,
    payload.candidateId,
    payload.assessmentId,
    String(Math.round(payload.percentage)),
    payload.verificationMethod,
    String(payload.verificationLevel),
    payload.assessmentDate || '',
  ].join('|');

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(canonical);
    const buf = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback simple checksum only in restricted non-secure environments
  let h = 0;
  for (let i = 0; i < canonical.length; i += 1) {
    h = (Math.imul(31, h) + canonical.charCodeAt(i)) | 0;
  }
  return `fb_${(h >>> 0).toString(16)}`;
}

export function makeCandidatePublicLabel(fullName?: string): string {
  if (!fullName || !fullName.trim()) return 'Verified Candidate';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}.`;
}
