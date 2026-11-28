import { apiClient, authClient } from './axiosClient';

export const authService = {
  async login(credentials) {
    const { data } = await authClient.post('/auth/login', credentials);
    return data;
  },

  async registerCandidate(profilePayload) {
    const { data } = await apiClient.post('/profile/add', profilePayload);
    return data;
  },
};
