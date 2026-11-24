
import { useEffect, useState } from 'react'

import { getUniversities } from '../../api/universityApi'

import {
  getStudentListings,
  getStudentFavorites,
  addStudentFavorite,
  removeStudentFavorite,
} from '../../api/studentApi'

function StudentDashboard({ user, onViewRoom }) {
  const [universities, setUniversities] = useState([])
  const [listings, setListings] = useState([])
  const [favorites, setFavorites] = useState([])
  const [favoriteLoading, setFavoriteLoading] = useState(null)
  const [imageIndexes, setImageIndexes] = useState({})

  const [filters, setFilters] = useState({
    university_id: user.university_id || '',
    max_distance: '5',
    min_price: '',
    max_price: '',
    gender_policy: '',
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchUniversities = async () => {
      try {
        const data = await getUniversities()
        setUniversities(data.universities || [])
      } catch {
        setError('Failed to load universities')
      }
    }

    fetchUniversities()
  }, [])

  useEffect(() => {
    const fetchFavorites = async () => {
      try {
        const token = localStorage.getItem('token')
        const data = await getStudentFavorites(token)
        setFavorites(data.favorites || [])
      } catch (err) {
        console.error('Failed to load favorites:', err)
      }
    }

    fetchFavorites()
  }, [])

  const handleChange = (e) => {
    setFilters((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }))
  }

  const handleSearch = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const token = localStorage.getItem('token')

      const searchFilters = Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value !== '')
      )

      const data = await getStudentListings(searchFilters, token)

      setListings(data.listings || [])
      setImageIndexes({})
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to search listings')
    } finally {
      setLoading(false)
    }
  }

  const changeImage = (listingId, direction, totalImages) => {
    if (totalImages <= 1) return

    setImageIndexes((prev) => {
      const currentIndex = prev[listingId] || 0

      const nextIndex =
        (currentIndex + direction + totalImages) % totalImages

      return {
        ...prev,
        [listingId]: nextIndex,
      }
    })
  }

  const handleToggleFavorite = async (listingId) => {
    const isFavorite = favorites.some(
      (favorite) => Number(favorite.listing_id) === Number(listingId)
    )

    setFavoriteLoading(listingId)

    try {
      const token = localStorage.getItem('token')

      if (isFavorite) {
        await removeStudentFavorite(listingId, token)

        setFavorites((prev) =>
          prev.filter(
            (favorite) =>
              Number(favorite.listing_id) !== Number(listingId)
          )
        )
      } else {
        await addStudentFavorite(listingId, token)

        setFavorites((prev) => [
          ...prev,
          { listing_id: listingId },
        ])
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update favorites')
    } finally {
      setFavoriteLoading(null)
    }
  }

  return (
    <main className="student-dashboard">

      <section className="student-welcome">
        <div>
          <span className="welcome-label">STUDENT PORTAL</span>
          <h2>Find your perfect student home</h2>
          <p>
            Explore comfortable and affordable rooms near your university.
          </p>
        </div>

        <div className="welcome-decoration">⌂</div>
      </section>

      <section className="student-stats">

        <div className="student-stat-card">
          <span className="stat-icon">⌂</span>
          <div>
            <strong>{listings.length}</strong>
            <span>Rooms Found</span>
          </div>
        </div>

        <div className="student-stat-card">
          <span className="stat-icon">♡</span>
          <div>
            <strong>{favorites.length}</strong>
            <span>Saved Favorites</span>
          </div>
        </div>

        <div className="student-stat-card">
          <span className="stat-icon">⌖</span>
          <div>
            <strong>{filters.max_distance || '—'} KM</strong>
            <span>Search Radius</span>
          </div>
        </div>

      </section>

      <section className="search-panel">

        <div className="section-heading">
          <div>
            <span className="section-eyebrow">
              DISCOVER ACCOMMODATION
            </span>
            <h2>Find a room</h2>
            <p>
              Choose your preferences to find suitable accommodation.
            </p>
          </div>

          <span className="search-heading-icon">⌕</span>
        </div>

        <form onSubmit={handleSearch}>

          <div className="filter-grid">

            <div>
              <label>University</label>

              <select
                name="university_id"
                value={filters.university_id}
                onChange={handleChange}
                required
              >
                <option value="">Select university</option>

                {universities.map((university) => (
                  <option
                    key={university.university_id}
                    value={university.university_id}
                  >
                    {university.university_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Maximum Distance (KM)</label>

              <input
                type="number"
                name="max_distance"
                min="0"
                step="0.5"
                value={filters.max_distance}
                onChange={handleChange}
              />
            </div>

            <div>
              <label>Minimum Price (EGP)</label>

              <input
                type="number"
                name="min_price"
                min="0"
                placeholder="Any price"
                value={filters.min_price}
                onChange={handleChange}
              />
            </div>

            <div>
              <label>Maximum Price (EGP)</label>

              <input
                type="number"
                name="max_price"
                min="0"
                placeholder="Any price"
                value={filters.max_price}
                onChange={handleChange}
              />
            </div>

            <div>
              <label>Gender Policy</label>

              <select
                name="gender_policy"
                value={filters.gender_policy}
                onChange={handleChange}
              >
                <option value="">All policies</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="any">Any</option>
              </select>
            </div>

          </div>

          <div className="search-actions">
            <button type="submit" disabled={loading}>
              {loading ? 'Searching...' : '⌕  Search Rooms'}
            </button>
          </div>

        </form>
      </section>

      {error && (
        <p className="dashboard-error">{error}</p>
      )}

      <section className="listings-section">

        <div className="section-heading">
          <div>
            <span className="section-eyebrow">YOUR NEXT HOME</span>
            <h2>Available Rooms</h2>
            <p>
              Accommodation matching your search preferences.
            </p>
          </div>

          <span className="results-count">
            {listings.length} results
          </span>
        </div>

        {listings.length === 0 ? (

          <div className="empty-listings">
            <span>⌂</span>
            <h3>No rooms to display yet</h3>
            <p>
              Choose your university and search filters to discover
              available rooms.
            </p>
          </div>

        ) : (

          <div className="listings-grid">

            {listings.map((listing) => {
              const isFavorite = favorites.some(
                (favorite) =>
                  Number(favorite.listing_id) ===
                  Number(listing.listing_id)
              )

              const images = listing.images || []

              const currentImageIndex =
                imageIndexes[listing.listing_id] || 0

              return (
                <article
                  className="listing-card"
                  key={listing.listing_id}
                >

                  <div className="listing-image">

                    {images.length > 0 ? (
                      <>

                        <img
                          src={images[currentImageIndex]?.image_url}
                          alt={`${listing.title} - Image ${currentImageIndex + 1}`}
                        />

                        {images.length > 1 && (
                          <>

                            <button
                              type="button"
                              className="student-gallery-arrow student-gallery-prev"
                              onClick={() =>
                                changeImage(
                                  listing.listing_id,
                                  -1,
                                  images.length
                                )
                              }
                              aria-label="Previous image"
                            >
                              ‹
                            </button>

                            <button
                              type="button"
                              className="student-gallery-arrow student-gallery-next"
                              onClick={() =>
                                changeImage(
                                  listing.listing_id,
                                  1,
                                  images.length
                                )
                              }
                              aria-label="Next image"
                            >
                              ›
                            </button>

                            <span className="student-gallery-counter">
                              {currentImageIndex + 1} / {images.length}
                            </span>

                          </>
                        )}

                      </>
                    ) : (

                      <div className="listing-image-placeholder">
                        No Image Available
                      </div>

                    )}

                    <span className="listing-price-tag">
                      {listing.price} EGP
                    </span>

                  </div>

                  <div className="listing-content">

                    <div className="listing-card-heading">

                      <h3>{listing.title}</h3>

                      <button
                        type="button"
                        className={`favorite-icon-button ${
                          isFavorite ? 'is-favorite' : ''
                        }`}
                        onClick={() =>
                          handleToggleFavorite(listing.listing_id)
                        }
                        disabled={
                          favoriteLoading === listing.listing_id
                        }
                        aria-label={
                          isFavorite
                            ? 'Remove from favorites'
                            : 'Add to favorites'
                        }
                      >
                        {favoriteLoading === listing.listing_id
                          ? '…'
                          : isFavorite
                            ? '♥'
                            : '♡'}
                      </button>

                    </div>

                    <p className="listing-address">
                      ⌖ {listing.address}
                    </p>

                    <div className="listing-details">
                      <span>
                        ↗ {listing.distance_km ?? 'N/A'} KM
                      </span>

                      <span>{listing.gender_policy}</span>
                    </div>

                    <p className="listing-landlord">
                      Listed by {listing.landlord_name}
                    </p>

                    <button
                      type="button"
                      className="book-room-button"
                      onClick={() => onViewRoom(listing)}
                    >
                      View & Book Room
                    </button>

                  </div>

                </article>
              )
            })}

          </div>

        )}

      </section>

    </main>
  )
}

export default StudentDashboard
