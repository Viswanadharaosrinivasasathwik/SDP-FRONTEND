import { STORAGE_KEYS } from '../config/apiConfig';

export function getProfileMeta(email) {
  if (!email) return {};
  try {
    const raw = localStorage.getItem(
      `${STORAGE_KEYS.PROFILE_META_PREFIX}${email.toLowerCase()}`
    );
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveProfileMeta(email, meta) {
  if (!email) return;
  try {
    const existing = getProfileMeta(email);
    localStorage.setItem(
      `${STORAGE_KEYS.PROFILE_META_PREFIX}${email.toLowerCase()}`,
      JSON.stringify({ ...existing, ...meta })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function parseSkillTags(skillsString) {
  if (!skillsString) return [];
  if (Array.isArray(skillsString)) return skillsString.filter(Boolean);
  return String(skillsString)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function computeProfileCompletion(profile, meta = {}) {
  if (!profile) return 0;
  const checks = [
    Boolean(profile.fullName?.trim()),
    Boolean(profile.email?.trim()),
    Boolean(profile.contact?.trim()),
    Boolean(profile.location?.trim()),
    parseSkillTags(profile.skills).length >= 2,
    Boolean(profile.education?.trim()),
    Boolean(profile.experience?.trim()),
    Boolean(profile.resumeUrl?.trim() || meta.resumeFileName),
    Boolean(meta.headline?.trim()),
    Boolean(meta.linkedinUrl?.trim() || meta.portfolioUrl?.trim()),
  ];
  const passed = checks.filter(Boolean).length;
  return Math.round((passed / checks.length) * 100);
}
