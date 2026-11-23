import { useEffect, useState } from 'react'

function MyListings({ onNavigate }) {
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchListings = async () => {
      try {
        const token = localStorage.getItem('token')

        const response = await fetch(
          'http://localhost:5000/api/landlord/listings',
          {
            headers: {
              Authorization: 'Bearer ${token}'
            }
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Failed to load listings')
        }

        setListings(data.listings || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchListings()
  }, [])

  return (
    <div className="landlord-page">
      <h1>My Listings</h1>
      <p>View and manage your accommodation listings.</p>

      <button onClick={() => onNavigate('dashboard')}>
        Back to Dashboard
      </button>

      <button onClick={() => onNavigate('create')}>
        Create New Listing
      </button>

      {loading && <p>Loading your listings...</p>}

      {error && <p>Error: {error}</p>}

      {!loading && !error && listings.length === 0 && (
        <p>You haven't created any listings yet.</p>
      )}

      <div className="listings-container">
        {listings.map((listing) => (
          <div className="listing-card" key={listing.listing_id}>
            <h2>{listing.title}</h2>
            <p>{listing.address}</p>
            <p>City: {listing.city || 'Not specified'}</p>
            <p>Price: {listing.price}</p>
            <p>Gender policy: {listing.gender_policy}</p>
            <p>Status: {listing.status}</p>
            <p>
              Availability: {listing.is_available ? 'Available' : 'Unavailable'}
            </p>

            <button
              onClick={() => onNavigate('edit', listing.listing_id)}
            >
              Edit Listing
            </button>

            <button
              onClick={() => onNavigate('images', listing.listing_id)}
            >
              Manage Photos
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default MyListings