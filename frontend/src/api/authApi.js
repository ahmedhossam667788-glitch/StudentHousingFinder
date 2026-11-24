
import api from './axios'

export const registerUser = async (userData) => {
  const response = await api.post('/auth/register', userData)
  return response.data
}

export const loginUser = async (credentials) => {
  const response = await api.post('/auth/login', credentials)
  return response.data
}

export const updateProfile = async (profileData, token) => {
  const response = await api.patch('/auth/profile', profileData, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}
