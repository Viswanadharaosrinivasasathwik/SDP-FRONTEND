import { jwtDecode } from 'jwt-decode';

/**
 * Normalizes backend Spring Security roles (e.g. ROLE_JOB_SEEKER, JOB_SEEKER,
 * ROLE_RECRUITER, RECRUITER) into CareerLink canonical UI roles.
 */
export function normalizeRole(rawRole) {
  if (!rawRole) return null;
  const upper = String(rawRole).trim().toUpperCase().replace(/^ROLE_/, '');
  if (upper === 'JOB_SEEKER' || upper === 'CANDIDATE') return 'CANDIDATE';
  if (upper === 'RECRUITER') return 'RECRUITER';
  if (upper === 'ADMIN') return 'ADMIN';
  return upper;
}

export function decodeJwtClaims(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const claims = jwtDecode(token);
    const normalizedRole = normalizeRole(claims.role || claims.authorities);
    return {
      sub: claims.sub || claims.email || null,
      email: claims.email || claims.sub || null,
      rawRole: claims.role || null,
      role: normalizedRole,
      userId: claims.userId ?? claims.id ?? claims.profileId ?? claims.recruiterId ?? null,
      exp: claims.exp || null,
      iat: claims.iat || null,
      jti: claims.jti || null,
    };
  } catch {
    return null;
  }
}

export function isTokenExpired(token) {
  const claims = decodeJwtClaims(token);
  if (!claims) return true;
  if (!claims.exp) return false;
  return claims.exp * 1000 <= Date.now();
}
