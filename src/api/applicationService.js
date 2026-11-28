import { apiClient } from './axiosClient';
import { STORAGE_KEYS } from '../config/apiConfig';

export function getApplicationMeta(appId, jobId, profileId) {
  try {
    if (appId) {
      const raw = localStorage.getItem(`${STORAGE_KEYS.APPLICATION_META_PREFIX}${appId}`);
      if (raw) return JSON.parse(raw);
    }
    if (jobId && profileId) {
      const rawPair = localStorage.getItem(
        `${STORAGE_KEYS.APPLICATION_META_PREFIX}pair_${jobId}_${profileId}`
      );
      if (rawPair) return JSON.parse(rawPair);
    }
    return {};
  } catch {
    return {};
  }
}

export function saveApplicationMeta(appId, jobId, profileId, meta) {
  try {
    const payload = JSON.stringify(meta);
    if (appId) {
      localStorage.setItem(`${STORAGE_KEYS.APPLICATION_META_PREFIX}${appId}`, payload);
    }
    if (jobId && profileId) {
      localStorage.setItem(
        `${STORAGE_KEYS.APPLICATION_META_PREFIX}pair_${jobId}_${profileId}`,
        payload
      );
    }
  } catch {
    // ignore storage quota errors
  }
}

export const applicationService = {
  async getAllApplications() {
    const { data } = await apiClient.get('/application/displayall');
    return Array.isArray(data) ? data : [];
  },

  async getApplicationById(id) {
    const { data } = await apiClient.get('/application/display', {
      params: { id },
    });
    return data;
  },

  async createApplication({ jobId, profileId, coverNote, candidateSnapshot }) {
    const { data } = await apiClient.post('/application/add', {
      jobId,
      profileId,
    });
    saveApplicationMeta(data?.id, jobId, profileId, {
      coverNote: coverNote || '',
      candidateSnapshot: candidateSnapshot || null,
      submittedAt: data?.appliedDate || new Date().toISOString(),
    });
    return data;
  },

  async updateApplicationStatus(id, status) {
    const { data } = await apiClient.put('/application/update', {
      id,
      status,
    });
    return data;
  },

  async deleteApplication(id) {
    const { data } = await apiClient.delete(`/application/delete/${id}`);
    return data;
  },
};
