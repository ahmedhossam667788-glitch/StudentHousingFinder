
import api from './axios'

const getHeaders = (token) => ({
  headers: {
    Authorization: `Bearer ${token}`,
  },
})

// Dashboard Statistics
export const getAdminStats = async (token) => {
  const response = await api.get(
    '/admin/dashboard/stats',
    getHeaders(token)
  )
  return response.data
}

// Pending Listings
export const getPendingListings = async (token) => {
  const response = await api.get(
    '/admin/listings/pending',
    getHeaders(token)
  )
  return response.data
}

// Manage Users
export const getAdminUsers = async (token) => {
  const response = await api.get(
    '/admin/users',
    getHeaders(token)
  )
  return response.data
}

// Approval History
export const getApprovalHistory = async (token) => {
  const response = await api.get(
    '/admin/approval-history',
    getHeaders(token)
  )
  return response.data
}

// Approve Listing
export const approveListing = async (listingId, token, reason = '') => {
  const response = await api.patch(
    `/admin/listings/${listingId}/approve`,
    { reason },
    getHeaders(token)
  )
  return response.data
}

// Reject Listing
export const rejectListing = async (listingId, token, reason) => {
  const response = await api.patch(
    `/admin/listings/${listingId}/reject`,
    { reason },
    getHeaders(token)
  )
  return response.data
}

// Suspend User
export const suspendUser = async (userId, token) => {
  const response = await api.patch(
    `/admin/users/${userId}/suspend`,
    {},
    getHeaders(token)
  )
  return response.data
}

// Reactivate User
export const reactivateUser = async (userId, token) => {
  const response = await api.patch(
    `/admin/users/${userId}/reactivate`,
    {},
    getHeaders(token)
  )
  return response.data
}
