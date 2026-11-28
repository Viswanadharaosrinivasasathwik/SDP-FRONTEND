import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../api/authService';
import { profileService } from '../api/profileService';
import { jobService } from '../api/jobService';
import { STORAGE_KEYS } from '../config/apiConfig';
import { decodeJwtClaims, isTokenExpired, normalizeRole } from '../utils/jwt';
import { getProfileMeta, saveProfileMeta } from '../utils/profileHelpers';

const AuthContext = createContext(null);

function getRecruiterMeta(email) {
  if (!email) return null;
  try {
    const raw = localStorage.getItem(
      `${STORAGE_KEYS.RECRUITER_SESSION_PREFIX}${email.toLowerCase()}`
    );
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveRecruiterMeta(email, meta) {
  if (!email) return;
  try {
    localStorage.setItem(
      `${STORAGE_KEYS.RECRUITER_SESSION_PREFIX}${email.toLowerCase()}`,
      JSON.stringify(meta)
    );
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEYS.TOKEN));
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    setToken(null);
    setUser(null);
  }, []);

  const hydrateUserFromToken = useCallback(async (jwtToken, loginPayload = null) => {
    if (!jwtToken || isTokenExpired(jwtToken)) {
      clearSession();
      return null;
    }

    const claims = decodeJwtClaims(jwtToken);
    if (!claims || !claims.email) {
      clearSession();
      return null;
    }

    const email = loginPayload?.email || claims.email;
    const recruiterMeta = getRecruiterMeta(email);
    const backendRole = normalizeRole(loginPayload?.role || claims.rawRole || claims.role);
    const resolvedRole =
      backendRole === 'RECRUITER'
        ? 'RECRUITER'
        : recruiterMeta?.registeredAsRecruiter
        ? 'RECRUITER'
        : backendRole || 'CANDIDATE';

    let resolvedProfile = null;
    let resolvedUserId = claims.userId || null;
    let resolvedName = email.split('@')[0];

    if (resolvedRole === 'CANDIDATE') {
      try {
        const profiles = await profileService.getAllProfiles();
        const match = profiles.find(
          (p) => p.email?.toLowerCase() === email.toLowerCase()
        );
        if (match) {
          const meta = getProfileMeta(email);
          resolvedProfile = { ...match, ...meta };
          resolvedUserId = match.id;
          resolvedName = match.fullName || resolvedName;
        }
      } catch {
        // Fallback to cached user if profile endpoint temporarily unavailable
        try {
          const cached = JSON.parse(localStorage.getItem(STORAGE_KEYS.USER) || 'null');
          if (cached?.email?.toLowerCase() === email.toLowerCase()) {
            resolvedProfile = cached.profile || null;
            resolvedUserId = cached.userId || resolvedUserId;
            resolvedName = cached.fullName || resolvedName;
          }
        } catch {
          // ignore
        }
      }
    } else if (resolvedRole === 'RECRUITER') {
      resolvedName = recruiterMeta?.fullName || resolvedName;
      resolvedUserId = recruiterMeta?.recruiterId || resolvedUserId;

      try {
        const jobs = await jobService.getAllJobs();
        const matchedJob = jobs.find(
          (j) => j.recruiter?.email?.toLowerCase() === email.toLowerCase()
        );
        if (matchedJob?.recruiter) {
          resolvedUserId = matchedJob.recruiter.id;
          resolvedName = matchedJob.recruiter.name || resolvedName;
        } else if (!resolvedUserId) {
          const anyRecruiterJob = jobs.find((j) => j.recruiter?.id);
          resolvedUserId = anyRecruiterJob?.recruiter?.id || 1;
        }
      } catch {
        resolvedUserId = resolvedUserId || 1;
      }
    }

    const sessionUser = {
      userId: resolvedUserId,
      email,
      fullName: resolvedName,
      role: resolvedRole,
      rawRole: claims.rawRole || loginPayload?.role || resolvedRole,
      companyName: recruiterMeta?.companyName || '',
      profile: resolvedProfile,
      claims,
    };

    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(sessionUser));
    setUser(sessionUser);
    return sessionUser;
  }, [clearSession]);

  useEffect(() => {
    let active = true;

    async function initAuth() {
      const storedToken = localStorage.getItem(STORAGE_KEYS.TOKEN);
      if (!storedToken || isTokenExpired(storedToken)) {
        if (active) {
          clearSession();
          setLoading(false);
        }
        return;
      }

      // Optimistically set cached user while hydrating live data
      try {
        const cached = JSON.parse(localStorage.getItem(STORAGE_KEYS.USER) || 'null');
        if (cached && active) {
          setUser(cached);
        }
      } catch {
        // ignore
      }

      await hydrateUserFromToken(storedToken);
      if (active) setLoading(false);
    }

    initAuth();

    const onUnauthorized = () => {
      clearSession();
    };
    window.addEventListener('careerlink:unauthorized', onUnauthorized);

    return () => {
      active = false;
      window.removeEventListener('careerlink:unauthorized', onUnauthorized);
    };
  }, [clearSession, hydrateUserFromToken]);

  const login = useCallback(
    async ({ email, password }) => {
      const response = await authService.login({ email: email.trim(), password });
      const jwtToken = response?.token;
      if (!jwtToken) {
        throw new Error('Authentication server did not return a valid token.');
      }

      localStorage.setItem(STORAGE_KEYS.TOKEN, jwtToken);
      setToken(jwtToken);

      const sessionUser = await hydrateUserFromToken(jwtToken, response);
      return sessionUser;
    },
    [hydrateUserFromToken]
  );

  const register = useCallback(
    async (formValues) => {
      const selectedRole = formValues.role === 'RECRUITER' ? 'RECRUITER' : 'CANDIDATE';
      const email = formValues.email.trim();

      const profilePayload = {
        fullName: formValues.fullName.trim(),
        email,
        password: formValues.password,
        contact: formValues.contact.trim(),
        location: formValues.location?.trim() || 'Remote',
        skills:
          selectedRole === 'RECRUITER'
            ? formValues.skills?.trim() || 'Talent Acquisition, Recruiting'
            : formValues.skills?.trim() || 'Communication, Problem Solving',
        education:
          selectedRole === 'RECRUITER'
            ? formValues.education?.trim() || 'Corporate Recruiting'
            : formValues.education?.trim() || 'Bachelor Degree',
        experience:
          selectedRole === 'RECRUITER'
            ? formValues.experience?.trim() || 'Talent Partner'
            : formValues.experience?.trim() || '0-2 years',
        resumeUrl: formValues.resumeUrl?.trim() || '',
        role: selectedRole === 'RECRUITER' ? 'RECRUITER' : 'JOB_SEEKER',
      };

      await authService.registerCandidate(profilePayload);

      if (selectedRole === 'RECRUITER') {
        saveRecruiterMeta(email, {
          registeredAsRecruiter: true,
          fullName: formValues.fullName.trim(),
          companyName: formValues.companyName?.trim() || 'Enterprise Corp',
          recruiterId: Number(formValues.recruiterId) || 1,
        });
      } else {
        saveProfileMeta(email, {
          headline: formValues.headline?.trim() || '',
        });
      }

      // Immediately log in so the new user gets a live JWT
      const sessionUser = await login({ email, password: formValues.password });
      return sessionUser;
    },
    [login]
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const refreshProfile = useCallback(async () => {
    const activeToken = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (!activeToken) return null;
    return hydrateUserFromToken(activeToken);
  }, [hydrateUserFromToken]);

  const updateLocalUserProfile = useCallback((updatedProfile) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = {
        ...prev,
        fullName: updatedProfile.fullName || prev.fullName,
        userId: updatedProfile.id || prev.userId,
        profile: updatedProfile,
      };
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = {
    user,
    token,
    role: user?.role || null,
    isAuthenticated: Boolean(user && token && !isTokenExpired(token)),
    loading,
    login,
    register,
    logout,
    refreshProfile,
    updateLocalUserProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
