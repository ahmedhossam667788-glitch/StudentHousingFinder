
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
      setError(
        err.response?.data?.message ||
        'Failed to load reservations'
      )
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
      setError(
        err.response?.data?.message ||
        'Failed to cancel reservation'
      )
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
        <p>Loading reservations...</p>
      </main>
    )
  }

  return (
    <main className="reservations-page">
      <header className="reservations-header">
        <h1>My Reservations</h1>
        <p>Track and manage your room reservation requests.</p>
      </header>

      {error && (
        <p className="dashboard-error">{error}</p>
      )}

      {reservations.length === 0 ? (
        <div className="empty-reservations">
          <h2>No Reservations Yet</h2>
          <p>You haven't booked any rooms yet.</p>
        </div>
      ) : (
        <div className="reservations-list">
          {reservations.map((reservation) => (
            <article
              className="reservation-card"
              key={reservation.reservation_id}
            >
              <div className="reservation-info">
                <h2>{reservation.title}</h2>

                <p>{reservation.address}</p>

                <p>
                  <strong>Price:</strong>{' '}
                  {reservation.price} EGP
                </p>

                <p>
                  <strong>Start Date:</strong>{' '}
                  {String(reservation.start_date).slice(0, 10)}
                </p>

                <p>
                  <strong>End Date:</strong>{' '}
                  {reservation.end_date
                    ? String(reservation.end_date).slice(0, 10)
                    : 'Not specified'}
                </p>

                <p>
                  <strong>Reservation ID:</strong>{' '}
                  {reservation.reservation_id}
                </p>
              </div>

              <div className="reservation-actions">
                <span
                  className={`reservation-status ${getStatusClass(
                    reservation.status
                  )}`}
                >
                  {reservation.status.toUpperCase()}
                </span>

                {reservation.status === 'pending' && (
                  <button
                    className="cancel-reservation-button"
                    onClick={() =>
                      handleCancel(reservation.reservation_id)
                    }
                    disabled={
                      cancelLoading === reservation.reservation_id
                    }
                  >
                    {cancelLoading === reservation.reservation_id
                      ? 'Cancelling...'
                      : 'Cancel Reservation'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}

export default MyReservations
