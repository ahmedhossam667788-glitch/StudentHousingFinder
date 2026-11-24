
import api from './axios'

export const getUniversities = async () => {
  const response = await api.get('/universities')
  return response.data
}

export const addUniversity = async (universityData, token) => {
  const response = await api.post('/universities', universityData, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}

export const deleteUniversity = async (universityId, token) => {
  const response = await api.delete(`/universities/${universityId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}
