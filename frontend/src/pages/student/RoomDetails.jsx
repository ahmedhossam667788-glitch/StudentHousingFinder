
import { useState } from 'react'
import {
  createStudentReservation,
  createPaymentCheckout,
} from '../../api/studentApi'

function RoomDetails({ listing, onBack }) {
  const [imageIndex, setImageIndex] = useState(0)
  const [bookingLoading, setBookingLoading] = useState(false)
  const [bookingError, setBookingError] = useState('')
  const [bookingSuccess, setBookingSuccess] = useState('')

  const images = listing?.images || []

  const latitude = Number(listing?.latitude)
  const longitude = Number(listing?.longitude)

  const hasValidLocation =
    listing?.latitude !== null &&
    listing?.latitude !== undefined &&
    listing?.longitude !== null &&
    listing?.longitude !== undefined &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180

  const today = new Date()
  const minDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  const changeImage = (direction) => {
    if (images.length <= 1) return

    setImageIndex((prev) =>
      (prev + direction + images.length) % images.length
    )
  }

  const handleBooking = async (e) => {
    e.preventDefault()

    setBookingError('')
    setBookingSuccess('')

    const form = e.currentTarget
    const formData = new FormData(form)

    const startDate = formData.get('start_date')
    const endDate = formData.get('end_date')

    if (startDate < minDate) {
      setBookingError('Start date cannot be in the past.')
      return
    }

    if (endDate <= startDate) {
      setBookingError('End date must be after start date.')
      return
    }

    setBookingLoading(true)

    try {
      const token = localStorage.getItem('token')

      if (!token) {
        throw new Error('Please log in again to continue.')
      }

      // Step 1: Create reservation and calculate deposit
      const reservationResponse = await createStudentReservation(
        {
          listing_id: listing.listing_id,
          start_date: startDate,
          end_date: endDate,
        },
        token
      )

      const reservationId =
        reservationResponse.reservation?.reservation_id ||
        reservationResponse.reservation_id

      if (!reservationId) {
        throw new Error('Reservation was created but its ID was not returned.')
      }

      // Step 2: Create Kashier checkout session
      setBookingSuccess('Reservation created. Preparing secure payment...')

      const paymentResponse = await createPaymentCheckout(
        reservationId,
        token
      )

      if (!paymentResponse.sessionUrl) {
        throw new Error('Payment session URL was not returned.')
      }

      // Step 3: Redirect student to Kashier
      window.location.assign(paymentResponse.sessionUrl)

    } catch (err) {
      setBookingError(
        err.response?.data?.message ||
        err.message ||
        'Failed to create reservation or payment session.'
      )

      setBookingSuccess('')
      setBookingLoading(false)
    }
  }

  if (!listing) {
    return (
      <main className="room-details-page">
        <p>Room details are not available.</p>
        <button type="button" onClick={onBack}>
          Back to Rooms
        </button>
      </main>
    )
  }

  return (
    <main className="room-details-page">

      <button
        type="button"
        className="room-back-button"
        onClick={onBack}
      >
        ← Back to Rooms
      </button>

      <section className="room-details-hero">

        <div className="room-details-heading">
          <span className="section-eyebrow">
            ROOM DETAILS
          </span>

          <h1>{listing.title}</h1>

          <p className="room-details-address">
            ⌖ {listing.address}, {listing.city}
          </p>
        </div>

        <div className="room-details-price">
          <strong>{listing.price} EGP</strong>
          <span>Per month</span>
        </div>

      </section>

      <section className="room-details-gallery">

        <div className="room-main-image">

          {images.length > 0 ? (
            <>
              <img
                src={images[imageIndex]?.image_url}
                alt={`${listing.title} - Image ${imageIndex + 1}`}
              />

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    className="room-gallery-arrow room-gallery-prev"
                    onClick={() => changeImage(-1)}
                    aria-label="Previous image"
                  >
                    ‹
                  </button>

                  <button
                    type="button"
                    className="room-gallery-arrow room-gallery-next"
                    onClick={() => changeImage(1)}
                    aria-label="Next image"
                  >
                    ›
                  </button>

                  <span className="room-gallery-counter">
                    {imageIndex + 1} / {images.length}
                  </span>
                </>
              )}
            </>
          ) : (
            <div className="room-no-image">
              <span>⌂</span>
              <p>No room images available</p>
            </div>
          )}

        </div>

        {images.length > 1 && (
          <div className="room-thumbnail-list">
            {images.map((image, index) => (
              <button
                type="button"
                key={image.image_id || index}
                className={`room-thumbnail ${
                  imageIndex === index ? 'active' : ''
                }`}
                onClick={() => setImageIndex(index)}
                aria-label={`Show image ${index + 1}`}
              >
                <img
                  src={image.image_url}
                  alt={`Room view ${index + 1}`}
                />
              </button>
            ))}
          </div>
        )}

      </section>

      <div className="room-details-layout">

        <div className="room-details-main">

          <section className="room-info-card">
            <span className="section-eyebrow">
              ABOUT THIS ACCOMMODATION
            </span>

            <h2>Room Overview</h2>

            <p className="room-description">
              {listing.description || 'No description provided.'}
            </p>

            <div className="room-info-grid">

              <div className="room-info-item">
                <span>Monthly Price</span>
                <strong>{listing.price} EGP</strong>
              </div>

              <div className="room-info-item">
                <span>Gender Policy</span>
                <strong>{listing.gender_policy || 'Not specified'}</strong>
              </div>

              <div className="room-info-item">
                <span>Distance</span>
                <strong>
                  {listing.distance_km ?? 'N/A'} KM
                </strong>
              </div>

              <div className="room-info-item">
                <span>Listed By</span>
                <strong>{listing.landlord_name || 'Landlord'}</strong>
              </div>

            </div>
          </section>

          <section className="room-info-card">
            <span className="section-eyebrow">
              LOCATION
            </span>

            <h2>Explore the Location</h2>

            <p className="room-description">
              {listing.address}, {listing.city}
            </p>

            {hasValidLocation ? (
              <div className="room-map-container">
                <iframe
                  title="Room location map"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${longitude - 0.008}%2C${latitude - 0.008}%2C${longitude + 0.008}%2C${latitude + 0.008}&layer=mapnik&marker=${latitude}%2C${longitude}`}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            ) : (
              <div className="room-map-unavailable">
                Location coordinates are not available for this room.
              </div>
            )}

          </section>

          <section className="room-info-card">

            <span className="section-eyebrow">
              HOUSE INFORMATION
            </span>

            <h2>House Rules</h2>

            <p className="room-description">
              {listing.house_rules || 'No specific house rules provided.'}
            </p>

          </section>

        </div>

        <aside className="room-booking-card">

          <span className="section-eyebrow">
            MAKE IT YOUR NEXT HOME
          </span>

          <h2>Request a Reservation</h2>

          <p>
            Select your preferred dates and pay the 20% deposit
            to submit your reservation for review.
          </p>

          <div className="booking-price">
            <strong>{listing.price} EGP</strong>
            <span>/ month</span>
          </div>

          <form onSubmit={handleBooking}>

            <label htmlFor="room-start-date">
              Check-in Date
            </label>

            <input
              id="room-start-date"
              type="date"
              name="start_date"
              min={minDate}
              required
              disabled={bookingLoading}
            />

            <label htmlFor="room-end-date">
              Check-out Date
            </label>

            <input
              id="room-end-date"
              type="date"
              name="end_date"
              min={minDate}
              required
              disabled={bookingLoading}
            />

            {bookingError && (
              <p className="room-booking-error">
                {bookingError}
              </p>
            )}

            {bookingSuccess && (
              <p className="room-booking-success">
                {bookingSuccess}
              </p>
            )}

            <button
              type="submit"
              className="room-submit-booking"
              disabled={bookingLoading}
            >
              {bookingLoading
                ? 'Preparing Payment...'
                : 'Continue to Secure Payment'}
            </button>

          </form>

          <p className="booking-note">
            Your reservation will be sent to the landlord after
            the deposit payment is verified.
          </p>

        </aside>

      </div>

    </main>
  )
}

export default RoomDetails
