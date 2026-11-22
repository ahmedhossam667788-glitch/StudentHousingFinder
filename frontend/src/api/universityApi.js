import api from './axios'

export const getUniversities = async () => {
  const response = await api.get('/universities')
  return response.data
}