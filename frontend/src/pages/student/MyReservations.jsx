
import { useEffect, useState } from 'react'
import {
  getStudentReservations,
  cancelStudentReservation,
} from '../../api/studentApi'

function MyReservations() {
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelLoading, setCancelLoading] = useState(null)

  const fetchReservations = async () => {
    try {
      setLoading(true)
      setError('')
      const token = localStorage.getItem('token')
      const data = await getStudentReservations(token)
      setReservations(data.reservations || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load reservations')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReservations()
  }, [])

  const handleCancel = async (reservationId) => {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this reservation?'
    )
    if (!confirmed) return

    try {
      setCancelLoading(reservationId)
      const token = localStorage.getItem('token')
      await cancelStudentReservation(reservationId, token)
      await fetchReservations()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel reservation')
    } finally {
      setCancelLoading(null)
    }
  }

  const getStatusClass = (status) => {
    switch (status) {
      case 'confirmed':
        return 'status-confirmed'
      case 'rejected':
        return 'status-rejected'
      case 'cancelled':
        return 'status-cancelled'
      default:
        return 'status-pending'
    }
  }

  if (loading) {
    return (
      <main className="reservations-page">
        <div className="reservations-loading">Loading your reservations...</div>
      </main>
    )
  }

  const pendingCount = reservations.filter((r) => r.status === 'pending').length
  const confirmedCount = reservations.filter((r) => r.status === 'confirmed').length

  return (
    <main className="reservations-page">
      <section className="reservations-welcome">
        <div>
          <span className="section-eyebrow">STUDENT BOOKING CENTER</span>
          <h2>My Reservations</h2>
          <p>Keep track of your accommodation requests and booking status.</p>
        </div>
        <div className="reservations-welcome-icon">▤</div>
      </section>

      <section className="reservation-stats">
        <div className="reservation-stat-card">
          <span className="reservation-stat-icon">▤</span>
          <div>
            <strong>{reservations.length}</strong>
            <span>Total Reservations</span>
          </div>
        </div>
        <div className="reservation-stat-card">
          <span className="reservation-stat-icon pending-icon">◷</span>
          <div>
            <strong>{pendingCount}</strong>
            <span>Pending Requests</span>
          </div>
        </div>
        <div className="reservation-stat-card">
          <span className="reservation-stat-icon confirmed-icon">✓</span>
          <div>
            <strong>{confirmedCount}</strong>
            <span>Confirmed Bookings</span>
          </div>
        </div>
      </section>

      {error && <p className="dashboard-error">{error}</p>}

      {reservations.length === 0 ? (
        <div className="empty-reservations">
          <span className="empty-reservations-icon">▤</span>
          <h3>No reservations yet</h3>
          <p>You haven't booked any rooms. Explore available accommodation to get started.</p>
        </div>
      ) : (
        <section className="reservations-list-section">
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">BOOKING HISTORY</span>
              <h2>Your Reservations</h2>
              <p>Review the details and status of each request.</p>
            </div>
            <span className="results-count">{reservations.length} bookings</span>
          </div>

          <div className="reservations-list">
            {reservations.map((reservation) => (
              <article className="reservation-card" key={reservation.reservation_id}>
                <div className="reservation-info">
                  <div className="reservation-title-row">
                    <h2>{reservation.title}</h2>
                    <span className={`reservation-status ${getStatusClass(reservation.status)}`}>
                      {reservation.status}
                    </span>
                  </div>

                  <p className="reservation-address">⌖ {reservation.address}</p>

                  <div className="reservation-details-grid">
                    <div className="reservation-detail">
                      <span>PRICE</span>
                      <strong>{reservation.price} EGP</strong>
                    </div>
                    <div className="reservation-detail">
                      <span>START DATE</span>
                      <strong>{String(reservation.start_date).slice(0, 10)}</strong>
                    </div>
                    <div className="reservation-detail">
                      <span>END DATE</span>
                      <strong>
                        {reservation.end_date
                          ? String(reservation.end_date).slice(0, 10)
                          : 'Not specified'}
                      </strong>
                    </div>
                    <div className="reservation-detail">
                      <span>BOOKING ID</span>
                      <strong>#{reservation.reservation_id}</strong>
                    </div>
                  </div>
                </div>

                {reservation.status === 'pending' && (
                  <div className="reservation-actions">
                    <button
                      type="button"
                      className="cancel-reservation-button"
                      onClick={() => handleCancel(reservation.reservation_id)}
                      disabled={cancelLoading === reservation.reservation_id}
                    >
                      {cancelLoading === reservation.reservation_id
                        ? 'Cancelling...'
                        : 'Cancel Reservation'}
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}

export default MyReservations
