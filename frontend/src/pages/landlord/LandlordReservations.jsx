
import { useEffect, useState } from 'react'
import {
  getLandlordReservations,
  updateLandlordReservation,
} from '../../api/landlordApi'

function LandlordReservations() {
  const token = localStorage.getItem('token')

  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [filter, setFilter] = useState('all')

  const loadReservations = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await getLandlordReservations(token)
      setReservations(data.reservations || [])
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load reservations'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadReservations()
  }, [])

  const handleUpdate = async (reservationId, status) => {
    const action = status === 'confirmed' ? 'confirm' : 'reject'

    if (!window.confirm(`Are you sure you want to ${action} this reservation?`)) {
      return
    }

    try {
      setUpdatingId(reservationId)
      setError('')
      setMessage('')

      await updateLandlordReservation(reservationId, status, token)

      setMessage(
        status === 'confirmed'
          ? 'Reservation confirmed successfully'
          : 'Reservation rejected successfully'
      )

      await loadReservations()
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to update reservation'
      )
    } finally {
      setUpdatingId(null)
    }
  }

  const pendingCount = reservations.filter(
    (reservation) => reservation.status === 'pending'
  ).length

  const confirmedCount = reservations.filter(
    (reservation) => reservation.status === 'confirmed'
  ).length

  const rejectedCount = reservations.filter(
    (reservation) => reservation.status === 'rejected'
  ).length

  const filteredReservations = reservations.filter((reservation) => {
    return filter === 'all' || reservation.status === filter
  })

  const formatDate = (date) => {
    if (!date) return 'Not specified'

    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) return date

    return parsedDate.toLocaleDateString()
  }

  const getStatusLabel = (status) => {
    const labels = {
      pending: 'Pending Review',
      confirmed: 'Confirmed',
      rejected: 'Rejected',
      cancelled: 'Cancelled',
    }

    return labels[status] || status
  }

  if (loading) {
    return (
      <main className="landlord-reservations-page">
        <div className="landlord-loading">
          <div className="loading-spinner"></div>
          <p>Loading reservations...</p>
        </div>
      </main>
    )
  }

  return (
    <main className="landlord-reservations-page">

      <section className="landlord-reservations-welcome">
        <div>
          <span className="landlord-eyebrow">BOOKING MANAGEMENT</span>
          <h1>Manage Reservations</h1>
          <p>
            Review student booking requests and manage reservations
            for your listed rooms.
          </p>
        </div>

        <div className="landlord-reservations-icon">📅</div>
      </section>

      {error && (
        <div className="landlord-alert landlord-alert-error">
          ⚠️ {error}
        </div>
      )}

      {message && (
        <div className="landlord-alert landlord-alert-success">
          ✓ {message}
        </div>
      )}

      <section className="landlord-reservation-stats">
        <article className="landlord-reservation-stat">
          <div className="landlord-stat-icon purple">📋</div>
          <div>
            <p>Total Reservations</p>
            <h3>{reservations.length}</h3>
          </div>
        </article>

        <article className="landlord-reservation-stat">
          <div className="landlord-stat-icon orange">◷</div>
          <div>
            <p>Pending Requests</p>
            <h3>{pendingCount}</h3>
          </div>
        </article>

        <article className="landlord-reservation-stat">
          <div className="landlord-stat-icon green">✓</div>
          <div>
            <p>Confirmed</p>
            <h3>{confirmedCount}</h3>
          </div>
        </article>

        <article className="landlord-reservation-stat">
          <div className="landlord-stat-icon red">✕</div>
          <div>
            <p>Rejected</p>
            <h3>{rejectedCount}</h3>
          </div>
        </article>
      </section>

      <section className="landlord-reservations-section">
        <div className="landlord-reservations-heading">
          <div>
            <h2>Reservation Requests</h2>
            <p>Review and manage all student reservations.</p>
          </div>

          <button
            className="landlord-refresh-button"
            onClick={loadReservations}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </div>

        <div className="landlord-reservation-filters">
          {[
            { value: 'all', label: 'All', count: reservations.length },
            { value: 'pending', label: 'Pending', count: pendingCount },
            { value: 'confirmed', label: 'Confirmed', count: confirmedCount },
            { value: 'rejected', label: 'Rejected', count: rejectedCount },
          ].map((item) => (
            <button
              key={item.value}
              className={filter === item.value ? 'active-filter' : ''}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
              <span>{item.count}</span>
            </button>
          ))}
        </div>

        {filteredReservations.length > 0 ? (
          <div className="landlord-reservations-grid">
            {filteredReservations.map((reservation) => (
              <article
                className="landlord-reservation-card"
                key={reservation.reservation_id}
              >
                <div className="landlord-reservation-card-header">
                  <div className="landlord-reservation-room-icon">⌂</div>

                  <span
                    className={`landlord-reservation-status ${reservation.status}`}
                  >
                    {getStatusLabel(reservation.status)}
                  </span>
                </div>

                <h3>{reservation.title || 'Room Reservation'}</h3>

                <div className="landlord-reservation-student">
                  <div className="landlord-student-avatar">
                    {(reservation.student_name || 'S')
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <div>
                    <strong>
                      {reservation.student_name || 'Student'}
                    </strong>
                    <span>Student</span>
                  </div>
                </div>

                <div className="landlord-reservation-details">
                  <div>
                    <span>Email</span>
                    <strong>{reservation.student_email || 'Not provided'}</strong>
                  </div>

                  <div>
                    <span>Start Date</span>
                    <strong>{formatDate(reservation.start_date)}</strong>
                  </div>

                  <div>
                    <span>End Date</span>
                    <strong>{formatDate(reservation.end_date)}</strong>
                  </div>

                  <div>
                    <span>Reservation ID</span>
                    <strong>#{reservation.reservation_id}</strong>
                  </div>
                </div>

                {reservation.status === 'pending' ? (
                  <div className="landlord-reservation-actions">
                    <button
                      className="landlord-confirm-button"
                      disabled={updatingId === reservation.reservation_id}
                      onClick={() =>
                        handleUpdate(reservation.reservation_id, 'confirmed')
                      }
                    >
                      {updatingId === reservation.reservation_id
                        ? 'Updating...'
                        : '✓ Confirm'}
                    </button>

                    <button
                      className="landlord-reject-button"
                      disabled={updatingId === reservation.reservation_id}
                      onClick={() =>
                        handleUpdate(reservation.reservation_id, 'rejected')
                      }
                    >
                      ✕ Reject
                    </button>
                  </div>
                ) : (
                  <div className="landlord-reservation-final-status">
                    {reservation.status === 'confirmed'
                      ? '✓ Reservation confirmed'
                      : reservation.status === 'rejected'
                        ? '✕ Reservation rejected'
                        : `Reservation ${reservation.status}`}
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="landlord-empty-state landlord-reservations-empty">
            <span>📅</span>
            <h3>No Reservations Found</h3>
            <p>
              {reservations.length === 0
                ? 'Student booking requests will appear here.'
                : 'There are no reservations matching this filter.'}
            </p>
          </div>
        )}

        {filteredReservations.length > 0 && (
          <div className="landlord-reservations-footer">
            Showing {filteredReservations.length} of {reservations.length} reservations
          </div>
        )}
      </section>
    </main>
  )
}

export default LandlordReservations
