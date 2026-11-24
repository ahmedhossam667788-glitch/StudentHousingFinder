
import api from './axios'

export const getStudentListings = async (filters, token) => {
  const response = await api.get('/student/listings', {
    params: filters,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}

export const getStudentFavorites = async (token) => {
  const response = await api.get('/student/favorites', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}

export const addStudentFavorite = async (listingId, token) => {
  const response = await api.post(
    `/student/favorites/${listingId}`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  return response.data
}

export const removeStudentFavorite = async (listingId, token) => {
  const response = await api.delete(`/student/favorites/${listingId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}

export const getStudentFavoriteListings = async (token) => {
  const response = await api.get('/student/favorites', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}

export const createStudentReservation = async (reservationData, token) => {
  const response = await api.post(
    '/student/reservations',
    reservationData,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  return response.data
}

export const getStudentReservations = async (token) => {
  const response = await api.get('/student/reservations', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}

export const cancelStudentReservation = async (reservationId, token) => {
  const response = await api.patch(
    `/student/reservations/${reservationId}/cancel`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  return response.data
}

export const createPaymentCheckout = async (reservationId, token) => {
  const response = await api.post(
    `/payments/reservations/${reservationId}/checkout`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  return response.data
}

// Verify payment with the backend
export const verifyStudentPayment = async (reservationId, token) => {
  const response = await api.get(
    `/payments/reservations/${reservationId}/verify`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  return response.data
}
