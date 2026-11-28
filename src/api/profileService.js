import { apiClient } from './axiosClient';

export const profileService = {
  async getAllProfiles() {
    const { data } = await apiClient.get('/profile/displayall');
    return Array.isArray(data) ? data : [];
  },

  async getProfileById(id) {
    const { data } = await apiClient.get('/profile/display', {
      params: { id },
    });
    return data;
  },

  async createProfile(payload) {
    const { data } = await apiClient.post('/profile/add', payload);
    return data;
  },

  async updateProfile(payload) {
    const { data } = await apiClient.put('/profile/update', payload);
    return data;
  },

  async deleteProfile(id) {
    const { data } = await apiClient.delete(`/profile/delete/${id}`);
    return data;
  },
};
