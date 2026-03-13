import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 180000,
})

// ─── Config ──────────────────────────────────────────────────────────────────
export const getModels = () => api.get('/config/models').then(r => r.data.models)
export const getDomains = () => api.get('/config/domains').then(r => r.data.domains)
export const getProvidersStatus = () => api.get('/config/providers-status').then(r => r.data)
export const getApiKeys = () => api.get('/config/api-keys').then(r => r.data)
export const setApiKey = (provider, key) => api.post('/config/api-keys', { provider, key }).then(r => r.data)
export const deleteApiKey = (provider) => api.delete(`/config/api-keys/${provider}`).then(r => r.data)

// ─── Sessions ────────────────────────────────────────────────────────────────
export const getSessions = () => api.get('/sessions').then(r => r.data)
export const getSession = (id) => api.get(`/sessions/${id}`).then(r => r.data)
export const createSession = (data) => api.post('/sessions', data).then(r => r.data)
export const deleteSession = (id) => api.delete(`/sessions/${id}`).then(r => r.data)
export const archiveSession = (id) => api.patch(`/sessions/${id}/archive`).then(r => r.data)

// ─── Generations ─────────────────────────────────────────────────────────────
export const createGeneration = (data) => api.post('/generations', data).then(r => r.data)
export const getGeneration = (id) => api.get(`/generations/${id}`).then(r => r.data)
export const getSessionGenerations = (sessionId) => api.get(`/generations/session/${sessionId}`).then(r => r.data)
export const cancelGeneration = (id) => api.post(`/generations/${id}/cancel`).then(r => r.data)
export const manualEvaluate = (outputId, data) => api.patch(`/generations/outputs/${outputId}/evaluate`, data).then(r => r.data)
export const addToDataset = (outputId) => api.post(`/generations/outputs/${outputId}/add-to-dataset`).then(r => r.data)

// ─── Dataset ─────────────────────────────────────────────────────────────────
export const getDatasetEntries = (params = {}) => api.get('/dataset/entries', { params }).then(r => r.data)
export const getDatasetStats = () => api.get('/dataset/stats').then(r => r.data)
export const exportDataset = (data) =>
  api.post('/dataset/export', data, { responseType: 'blob' }).then(r => r.data)

// ─── Stats ───────────────────────────────────────────────────────────────────
export const getStatsOverview = () => api.get('/stats/overview').then(r => r.data)
export const getSessionLeaderboard = (sessionId) => api.get(`/stats/session/${sessionId}/leaderboard`).then(r => r.data)

// ─── Templates ───────────────────────────────────────────────────────────────
export const getTemplates = () => api.get('/templates').then(r => r.data)
export const getTemplatesByDomain = (domain) => api.get(`/templates/${domain}`).then(r => r.data)
export const createTemplate = (data) => api.post('/templates', data).then(r => r.data)
export const deleteTemplate = (id) => api.delete(`/templates/${id}`).then(r => r.data)

// ─── Helpers ─────────────────────────────────────────────────────────────────
export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
