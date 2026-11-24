
import api from './axios'

export const getLandlordListings = async (token) => {
  const response = await api.get('/landlord/listings', {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const createLandlordListing = async (data, token) => {
  const response = await api.post('/landlord/listings', data, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const updateLandlordListing = async (listingId, data, token) => {
  const response = await api.put(`/landlord/listings/${listingId}`, data, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const getListingImages = async (listingId, token) => {
  const response = await api.get(`/landlord/listings/${listingId}/images`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const uploadListingImages = async (listingId, files, token) => {
  const formData = new FormData()
  files.forEach((file) => formData.append('images', file))

  const response = await api.post(
    `/landlord/listings/${listingId}/images`,
    formData,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'multipart/form-data',
      },
    }
  )
  return response.data
}

export const deleteListingImage = async (listingId, imageId, token) => {
  const response = await api.delete(
    `/landlord/listings/${listingId}/images/${imageId}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  )
  return response.data
}

export const getListingAvailability = async (listingId, token) => {
  const response = await api.get(
    `/landlord/listings/${listingId}/availability`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  )
  return response.data
}

export const updateListingAvailability = async (listingId, isAvailable, token) => {
  const response = await api.patch(
    `/landlord/listings/${listingId}/availability`,
    { is_available: isAvailable },
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  )
  return response.data
}

export const addUnavailablePeriod = async (listingId, data, token) => {
  const response = await api.post(
    `/landlord/listings/${listingId}/unavailable-periods`,
    data,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  )
  return response.data
}

export const deleteUnavailablePeriod = async (listingId, periodId, token) => {
  const response = await api.delete(
    `/landlord/listings/${listingId}/unavailable-periods/${periodId}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  )
  return response.data
}

export const getLandlordReservations = async (token) => {
  const response = await api.get('/landlord/reservations', {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const updateLandlordReservation = async (reservationId, status, token) => {
  const response = await api.patch(
    `/landlord/reservations/${reservationId}`,
    { status },
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  )
  return response.data
}
