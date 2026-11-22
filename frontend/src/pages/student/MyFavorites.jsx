
import { useEffect, useState } from 'react'
import {
  getStudentFavoriteListings,
  removeStudentFavorite,
} from '../../api/studentApi'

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
        setError(
          err.response?.data?.message || 'Failed to load favorites'
        )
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
        prev.filter(
          (favorite) =>
            Number(favorite.listing_id) !== Number(listingId)
        )
      )
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to remove favorite'
      )
    } finally {
      setRemovingId(null)
    }
  }

  if (loading) {
    return <main className="favorites-page"><p>Loading favorites...</p></main>
  }

  return (
    <main className="favorites-page">
      <header className="favorites-header">
        <h1>My Favorite Rooms</h1>
        <p>All the accommodation options you have saved.</p>
      </header>

      {error && <p className="dashboard-error">{error}</p>}

      {favorites.length === 0 ? (
        <div className="empty-favorites">
          <h2>No Favorites Yet</h2>
          <p>Start exploring rooms and save the ones you like.</p>
        </div>
      ) : (
        <div className="listings-grid">
          {favorites.map((listing) => (
            <article
              className="listing-card"
              key={listing.favorite_id}
            >
              <div className="listing-image">
                {listing.images?.length > 0 ? (
                  <img
                    src={listing.images[0].image_url}
                    alt={listing.title}
                  />
                ) : (
                  <div className="listing-image-placeholder">
                    No Image Available
                  </div>
                )}
              </div>

              <div className="listing-content">
                <h3>{listing.title}</h3>
                <p>{listing.address}</p>
                <strong>{listing.price} EGP</strong>
                <p>Gender Policy: {listing.gender_policy}</p>
                <p>Landlord: {listing.landlord_name}</p>

                <button
                  className="remove-favorite-button"
                  onClick={() => handleRemove(listing.listing_id)}
                  disabled={removingId === listing.listing_id}
                >
                  {removingId === listing.listing_id
                    ? 'Removing...'
                    : '❤️ Remove from Favorites'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}

export default MyFavorites
