import axios from 'axios'

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '').replace(/\/api$/, '')
const apiBaseUrl = rawApiUrl ? `${rawApiUrl}/api` : '/api'

const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 60000,
})

// Health
export const getHealth = () => api.get('/health').then((r) => r.data)

// Universities
export const getUniversityMeta = () => api.get('/universities/meta').then((r) => r.data)
export const getGlobalUniversities = (params = {}) =>
  api.get('/universities/global', { params }).then((r) => r.data)
export const searchUniversities = (params = {}) =>
  api.get('/universities/search', { params }).then((r) => r.data)
export const getUniversityDetail = (id) =>
  api.get(`/universities/${id}`).then((r) => r.data)
export const compareUniversities = (universityIds, chatId = null) =>
  api
    .post('/universities/compare', { university_ids: universityIds, chat_id: chatId })
    .then((r) => r.data)
export const refineUniversities = (chatId, instruction) =>
  api.post('/universities/refine', { chat_id: chatId, instruction }, { timeout: 180000 }).then((r) => r.data)

// Chat & Student Profile
export const startChat = (chatId = null) =>
  api.post('/chat/start', { chat_id: chatId }).then((r) => r.data)
export const sendChatMessage = (chatId, message, inputMode = 'text') =>
  api
    .post('/chat/message', { chat_id: chatId, message, input_mode: inputMode }, { timeout: 180000 })
    .then((r) => r.data)
export const getChatHistory = (chatId) => api.get(`/chat/${chatId}`).then((r) => r.data)
export const clearChatHistory = (chatId) => api.delete(`/chat/${chatId}`).then((r) => r.data)
export const getChatProfile = (chatId) => api.get(`/chat/${chatId}/profile`).then((r) => r.data)
export const getChatRecommendations = (chatId) =>
  api.get(`/chat/${chatId}/recommendations`).then((r) => r.data)

// Recommendations
export const generateRecommendations = (chatId, limit = 6) =>
  api.post('/recommendations/generate', { chat_id: chatId, limit }, { timeout: 180000 }).then((r) => r.data)

// Audio (ElevenLabs Scribe STT & TTS)
export const speechToText = (audioBlob, filename = 'recording.webm') => {
  const form = new FormData()
  form.append('file', audioBlob, filename)
  return api
    .post('/audio/speech-to-text', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    })
    .then((r) => r.data)
}

export const textToSpeech = async (text) => {
  const response = await api.post(
    '/audio/text-to-speech',
    { text },
    { responseType: 'blob', timeout: 60000 }
  )
  return URL.createObjectURL(response.data)
}

// Maps (SerpApi Google Maps / Nominatim)
export const getUniversityLocation = (params) =>
  api.get('/maps/university-location', { params }).then((r) => r.data)
export const getUniversitiesInArea = (params) =>
  api.get('/maps/universities-in-area', { params }).then((r) => r.data)
export const getNearbyPlaces = (params) =>
  api.get('/maps/nearby', { params }).then((r) => r.data)
export const getDirectionsLink = (params) =>
  api.get('/maps/directions', { params }).then((r) => r.data)

// Scholarships
export const getScholarships = (params = {}) =>
  api.get('/scholarships', { params }).then((r) => r.data)

// Applications
export const getApplications = (params = {}) =>
  api.get('/applications', { params }).then((r) => r.data)
export const createApplication = (payload) =>
  api.post('/applications', payload).then((r) => r.data)
export const updateApplication = (id, payload) =>
  api.patch(`/applications/${id}`, payload).then((r) => r.data)
export const deleteApplication = (id) =>
  api.delete(`/applications/${id}`).then((r) => r.data)

export default api
