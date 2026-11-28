import { apiClient } from './axiosClient';

export const jobService = {
  async getAllJobs() {
    const { data } = await apiClient.get('/job/displayall');
    return Array.isArray(data) ? data : [];
  },

  async getJobById(id) {
    const { data } = await apiClient.get('/job/display', {
      params: { id },
    });
    return data;
  },

  async createJob(payload) {
    const { data } = await apiClient.post('/job/add', payload);
    return data;
  },

  async updateJob(payload) {
    const { data } = await apiClient.put('/job/update', payload);
    return data;
  },

  async deleteJob(id) {
    const { data } = await apiClient.delete(`/job/delete/${id}`);
    return data;
  },

  async fetchExternalJobs() {
    const { data } = await apiClient.get('/job/fetch');
    return Array.isArray(data) ? data : [];
  },
};
