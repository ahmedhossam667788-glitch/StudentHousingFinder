
import { useEffect, useState } from 'react'
import {
  getPendingListings,
  approveListing,
  rejectListing,
} from '../../api/adminApi'

function ManageListings() {
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [processingId, setProcessingId] = useState(null)
  const [imageIndexes, setImageIndexes] = useState({})

  const fetchListings = async () => {
    try {
      setLoading(true)
      setError('')

      const token = localStorage.getItem('token')
      const data = await getPendingListings(token)

      setListings(data.listings || [])
      setImageIndexes({})
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load listings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchListings()
  }, [])

  const changeImage = (listingId, direction, totalImages) => {
    setImageIndexes((previous) => {
      const currentIndex = previous[listingId] || 0

      const nextIndex =
        (currentIndex + direction + totalImages) % totalImages

      return {
        ...previous,
        [listingId]: nextIndex,
      }
    })
  }

  const handleApprove = async (id) => {
    if (!window.confirm('Are you sure you want to approve this listing?')) return

    try {
      setProcessingId(id)
      setError('')

      const token = localStorage.getItem('token')

      await approveListing(id, token)
      await fetchListings()
    } catch (err) {
      setError(err.response?.data?.message || 'Approval failed')
    } finally {
      setProcessingId(null)
    }
  }

  const handleReject = async (id) => {
    const reason = window.prompt('Enter rejection reason:')

    if (!reason?.trim()) return

    try {
      setProcessingId(id)
      setError('')

      const token = localStorage.getItem('token')

      await rejectListing(id, token, reason.trim())
      await fetchListings()
    } catch (err) {
      setError(err.response?.data?.message || 'Rejection failed')
    } finally {
      setProcessingId(null)
    }
  }

  return (
    <main className="manage-listings-page">

      <section className="manage-listings-welcome">
        <div>
          <span className="admin-eyebrow">LISTING MANAGEMENT</span>
          <h1>Manage Room Listings</h1>
          <p>
            Review submitted properties and decide which rooms can appear
            on the student platform.
          </p>
        </div>

        <div className="manage-listings-icon">🏠</div>
      </section>

      <section className="manage-listings-heading">
        <div>
          <h2>Pending Approvals</h2>
          <p>Review each submission before approving it.</p>
        </div>

        <span className="pending-count">
          {listings.length} Pending
        </span>
      </section>

      {error && (
        <div className="admin-error">
          <span>⚠️</span>
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <div className="admin-loading">
          <div className="loading-spinner"></div>
          <p>Loading pending listings...</p>
        </div>
      ) : listings.length === 0 ? (
        <div className="empty-admin-listings">
          <div>📋</div>
          <h2>No Pending Listings</h2>
          <p>All submitted listings have been reviewed.</p>
          <button onClick={fetchListings}>Refresh Listings</button>
        </div>
      ) : (
        <section className="admin-listings-grid">
          {listings.map((listing) => {
            const isProcessing = processingId === listing.listing_id
            const images = listing.images || []
            const currentImageIndex = imageIndexes[listing.listing_id] || 0

            return (
              <article className="admin-listing-card" key={listing.listing_id}>
                <div className="admin-listing-top">
                  <span className="listing-pending-badge">
                    <span></span> Pending Review
                  </span>

                  <span className="listing-reference">
                    ID #{listing.listing_id}
                  </span>
                </div>

                <div className="admin-listing-gallery">
                  {images.length > 0 ? (
                    <>
                      <img
                        src={images[currentImageIndex]?.image_url}
                        alt={`${listing.title} - Image ${currentImageIndex + 1}`}
                        className="admin-listing-gallery-image"
                      />

                      {images.length > 1 && (
                        <>
                          <button
                            type="button"
                            className="admin-gallery-arrow admin-gallery-prev"
                            onClick={() =>
                              changeImage(listing.listing_id, -1, images.length)
                            }
                            aria-label="Previous image"
                          >
                            ‹
                          </button>

                          <button
                            type="button"
                            className="admin-gallery-arrow admin-gallery-next"
                            onClick={() =>
                              changeImage(listing.listing_id, 1, images.length)
                            }
                            aria-label="Next image"
                          >
                            ›
                          </button>
                        </>
                      )}

                      <span className="admin-gallery-counter">
                        {currentImageIndex + 1} / {images.length}
                      </span>
                    </>
                  ) : (
                    <div className="admin-gallery-empty">
                      <span>🏠</span>
                      <p>No images uploaded</p>
                    </div>
                  )}
                </div>

                <div className="admin-listing-body">
                  <h3>{listing.title}</h3>

                  <p className="admin-listing-description">
                    {listing.description || 'No description provided.'}
                  </p>

                  <div className="admin-listing-price">
                    <strong>
                      {Number(listing.price).toLocaleString()} EGP
                    </strong>
                    <span> / month</span>
                  </div>

                  <div className="admin-listing-details">
                    <div>
                      <span>📍</span>
                      <p>
                        <strong>Address</strong>
                        {listing.address || 'Not specified'}
                      </p>
                    </div>

                    <div>
                      <span>🌆</span>
                      <p>
                        <strong>City</strong>
                        {listing.city || 'Not specified'}
                      </p>
                    </div>

                    <div>
                      <span>👥</span>
                      <p>
                        <strong>Gender Policy</strong>
                        {listing.gender_policy || 'Not specified'}
                      </p>
                    </div>
                  </div>

                  <div className="admin-landlord-info">
                    <div className="landlord-avatar">
                      {(listing.landlord_name || 'L').charAt(0).toUpperCase()}
                    </div>

                    <div>
                      <strong>{listing.landlord_name || 'Unknown Landlord'}</strong>
                      <span>{listing.landlord_email || 'No email provided'}</span>
                    </div>
                  </div>
                </div>

                <div className="admin-listing-actions">
                  <button
                    className="approve-button"
                    disabled={isProcessing}
                    onClick={() => handleApprove(listing.listing_id)}
                  >
                    {isProcessing ? 'Processing...' : '✓ Approve Listing'}
                  </button>

                  <button
                    className="reject-button"
                    disabled={isProcessing}
                    onClick={() => handleReject(listing.listing_id)}
                  >
                    ✕ Reject
                  </button>
                </div>
              </article>
            )
          })}
        </section>
      )}
    </main>
  )
}

export default ManageListings
