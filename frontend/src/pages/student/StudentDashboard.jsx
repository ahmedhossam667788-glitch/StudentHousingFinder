
import { useEffect, useState } from 'react'

import { getUniversities } from '../../api/universityApi'

import {
  getStudentListings,
  getStudentFavorites,
  addStudentFavorite,
  removeStudentFavorite,
  createStudentReservation,
} from '../../api/studentApi'

function StudentDashboard({ user }) {
  const [universities, setUniversities] = useState([])
  const [listings, setListings] = useState([])
  const [favorites, setFavorites] = useState([])

  const [favoriteLoading, setFavoriteLoading] = useState(null)
  const [selectedListing, setSelectedListing] = useState(null)
  const [bookingLoading, setBookingLoading] = useState(false)

  const [filters, setFilters] = useState({
    university_id: user.university_id || '',
    max_distance: '5',
    min_price: '',
    max_price: '',
    gender_policy: '',
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Load universities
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

  // Load favorites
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

  // Handle filter changes
  const handleChange = (e) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value,
    })
  }

  // Search listings
  const handleSearch = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const token = localStorage.getItem('token')

      const searchFilters = Object.fromEntries(
        Object.entries(filters).filter(
          ([, value]) => value !== ''
        )
      )

      const data = await getStudentListings(searchFilters, token)
      setListings(data.listings || [])
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to search listings'
      )
    } finally {
      setLoading(false)
    }
  }

  // Add or remove favorite
  const handleToggleFavorite = async (listingId) => {
    const isFavorite = favorites.some(
      (favorite) =>
        Number(favorite.listing_id) === Number(listingId)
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
      alert(
        err.response?.data?.message ||
        'Failed to update favorites'
      )
    } finally {
      setFavoriteLoading(null)
    }
  }

  // Submit room reservation
  const handleBooking = async (e) => {
    e.preventDefault()

    const formData = new FormData(e.currentTarget)

    const startDate = formData.get('start_date')
    const endDate = formData.get('end_date')

    if (endDate <= startDate) {
      alert('End date must be after start date.')
      return
    }

    setBookingLoading(true)

    try {
      const token = localStorage.getItem('token')

      await createStudentReservation(
        {
          listing_id: selectedListing.listing_id,
          start_date: startDate,
          end_date: endDate,
        },
        token
      )

      alert('Reservation request submitted successfully!')

      setSelectedListing(null)
    } catch (err) {
      alert(
        err.response?.data?.message ||
        'Failed to submit reservation'
      )
    } finally {
      setBookingLoading(false)
    }
  }

  return (
    <main className="student-dashboard">

      <header className="dashboard-header">
        <div>
          <h1>Find Your Student Home</h1>
          <p>Discover available rooms near your university.</p>
        </div>

        <span>Welcome, {user.full_name}</span>
      </header>

      {/* Search Filters */}
      <form className="search-panel" onSubmit={handleSearch}>
        <h2>Find Accommodation</h2>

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
            <label>Minimum Price</label>

            <input
              type="number"
              name="min_price"
              min="0"
              placeholder="Any"
              value={filters.min_price}
              onChange={handleChange}
            />
          </div>

          <div>
            <label>Maximum Price</label>

            <input
              type="number"
              name="max_price"
              min="0"
              placeholder="Any"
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
              <option value="">All</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="any">Any</option>
            </select>
          </div>

        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Searching...' : 'Search Rooms'}
        </button>
      </form>

      {error && (
        <p className="dashboard-error">{error}</p>
      )}

      {/* Booking Form */}
      {selectedListing && (
        <div className="booking-modal">
          <form
            className="booking-form"
            onSubmit={handleBooking}
          >
            <h2>Book {selectedListing.title}</h2>

            <label>Start Date</label>

            <input
              type="date"
              name="start_date"
              min={new Date().toLocaleDateString('en-CA')}
              required
            />

            <label>End Date</label>

            <input
              type="date"
              name="end_date"
              min={new Date().toLocaleDateString('en-CA')}
              required
            />

            <button
              type="submit"
              disabled={bookingLoading}
            >
              {bookingLoading
                ? 'Submitting...'
                : 'Submit Reservation'}
            </button>

            <button
              type="button"
              onClick={() => setSelectedListing(null)}
              disabled={bookingLoading}
            >
              Cancel
            </button>

          </form>
        </div>
      )}

      {/* Available Rooms */}
      <section className="listings-section">
        <h2>Available Rooms</h2>

        {listings.length === 0 ? (
          <p>No rooms found. Try changing your search filters.</p>
        ) : (
          <div className="listings-grid">

            {listings.map((listing) => {
              const isFavorite = favorites.some(
                (favorite) =>
                  Number(favorite.listing_id) ===
                  Number(listing.listing_id)
              )

              return (
                <article
                  className="listing-card"
                  key={listing.listing_id}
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

                    <p>
                      Distance: {listing.distance_km ?? 'N/A'} KM
                    </p>

                    <p>
                      Gender Policy: {listing.gender_policy}
                    </p>

                    <p>
                      Landlord: {listing.landlord_name}
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        handleToggleFavorite(listing.listing_id)
                      }
                      disabled={
                        favoriteLoading === listing.listing_id
                      }
                    >
                      {favoriteLoading === listing.listing_id
                        ? 'Please wait...'
                        : isFavorite
                          ? '❤️ Remove from Favorites'
                          : '🤍 Add to Favorites'}
                    </button>

                    <button
                      type="button"
                      className="book-room-button"
                      onClick={() => setSelectedListing(listing)}
                    >
                      Book Room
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
