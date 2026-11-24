
import { useEffect, useState } from 'react'
import { getStudentFavoriteListings, removeStudentFavorite } from '../../api/studentApi'

function MyFavorites() {
  const [favorites, setFavorites] = useState([])
  const [loading, setLoading] = useState(true)
  const [removingId, setRemovingId] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchFavorites = async () => {
      try {
        const token = localStorage.getItem('token')
        const data = await getStudentFavoriteListings(token)
        setFavorites(data.favorites || [])
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load favorites')
      } finally {
        setLoading(false)
      }
    }
    fetchFavorites()
  }, [])

  const handleRemove = async (listingId) => {
    try {
      setRemovingId(listingId)
      const token = localStorage.getItem('token')
      await removeStudentFavorite(listingId, token)
      setFavorites((prev) =>
        prev.filter((favorite) => Number(favorite.listing_id) !== Number(listingId))
      )
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove favorite')
    } finally {
      setRemovingId(null)
    }
  }

  if (loading) {
    return (
      <main className="favorites-page">
        <div className="favorites-loading">Loading your saved rooms...</div>
      </main>
    )
  }

  return (
    <main className="favorites-page">
      <section className="favorites-welcome">
        <div>
          <span className="section-eyebrow">YOUR SAVED ACCOMMODATION</span>
          <h2>My Favorite Rooms</h2>
          <p>Keep track of the places you love and find your next home.</p>
        </div>
        <div className="favorites-welcome-icon">♡</div>
      </section>

      <section className="favorites-summary">
        <div className="favorites-summary-icon">♥</div>
        <div>
          <strong>{favorites.length}</strong>
          <span>Saved {favorites.length === 1 ? 'Room' : 'Rooms'}</span>
        </div>
      </section>

      {error && <p className="dashboard-error">{error}</p>}

      {favorites.length === 0 ? (
        <div className="empty-favorites">
          <span className="empty-favorites-icon">♡</span>
          <h3>No favorite rooms yet</h3>
          <p>Explore available accommodation and save the rooms you like.</p>
        </div>
      ) : (
        <section className="favorites-list-section">
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">YOUR COLLECTION</span>
              <h2>Saved Accommodation</h2>
              <p>Rooms you have added to your favorites.</p>
            </div>
            <span className="results-count">{favorites.length} saved</span>
          </div>

          <div className="listings-grid">
            {favorites.map((listing) => (
              <article className="listing-card" key={listing.favorite_id}>
                <div className="listing-image">
                  {listing.images?.length > 0 ? (
                    <img src={listing.images[0].image_url} alt={listing.title} />
                  ) : (
                    <div className="listing-image-placeholder">No Image Available</div>
                  )}
                  <span className="listing-price-tag">{listing.price} EGP</span>
                </div>

                <div className="listing-content">
                  <h3>{listing.title}</h3>
                  <p className="listing-address">⌖ {listing.address}</p>

                  <div className="listing-details">
                    <span>{listing.gender_policy}</span>
                  </div>

                  <p className="listing-landlord">Listed by {listing.landlord_name}</p>

                  <button
                    type="button"
                    className="remove-favorite-button"
                    onClick={() => handleRemove(listing.listing_id)}
                    disabled={removingId === listing.listing_id}
                  >
                    {removingId === listing.listing_id
                      ? 'Removing...'
                      : '♥  Remove from Favorites'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}

export default MyFavorites
