export const API_GATEWAY_URL =
  import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:2029';

export const AUTH_SERVICE_URL =
  import.meta.env.VITE_AUTH_SERVICE_URL || 'http://localhost:2029';

export const USE_DEV_PROXY =
  import.meta.env.VITE_USE_PROXY !== 'false';

export const STORAGE_KEYS = {
  TOKEN: 'careerlink_token',
  USER: 'careerlink_user',
  PROFILE_META_PREFIX: 'careerlink_profile_meta_',
  JOB_META_PREFIX: 'careerlink_job_meta_',
  APPLICATION_META_PREFIX: 'careerlink_app_meta_',
  RECRUITER_SESSION_PREFIX: 'careerlink_recruiter_meta_',
};
