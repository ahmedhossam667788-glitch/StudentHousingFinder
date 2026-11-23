import { useEffect, useState } from 'react'

function LandlordReservations({ onNavigate }) {
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  const fetchReservations = async () => {
    try {
      const token = localStorage.getItem('token')

      const response = await fetch(
        'http://localhost:5000/api/landlord/reservations',
        {
          headers: {
            Authorization: 'Bearer ${token}'
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load reservations')
      }

      setReservations(data.reservations || [])
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReservations()
  }, [])

  const handleStatusChange = async (reservationId, status) => {
    setUpdatingId(reservationId)
    setMessage('')

    try {
      const token = localStorage.getItem('token')

      const response = await fetch(
        'http://localhost:5000/api/landlord/reservations/${reservationId}/status',
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ${token}'
          },
          body: JSON.stringify({ status })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update reservation')
      }

      setMessage('Reservation ${status} successfully!')
      await fetchReservations()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="landlord-page">
      <h1>Reservation Requests</h1>

      <button onClick={() => onNavigate('dashboard')}>
        Back to Dashboard
      </button>

      {message && <p>{message}</p>}

      {loading ? (
        <p>Loading reservation requests...</p>
      ) : reservations.length === 0 ? (
        <p>You don't have any reservation requests yet.</p>
      ) : (
        <div className="reservations-container">
          {reservations.map((reservation) => (
            <div
              className="listing-card"
              key={reservation.reservation_id}
            >
              <h2>{reservation.listing_title}</h2>

              <p>
                Student: {reservation.student_name}
              </p>

              <p>
                Email: {reservation.student_email}
              </p>

              <p>
                Start Date: {String(reservation.start_date).slice(0, 10)}
              </p>

              <p>
                End Date: {reservation.end_date
                  ? String(reservation.end_date).slice(0, 10)
                  : 'Not specified'}
              </p>

              <p>
                Status: {reservation.status}
              </p>

              {reservation.status === 'pending' && (
                <div>
                  <button
                    disabled={updatingId === reservation.reservation_id}
                    onClick={() =>
                      handleStatusChange(
                        reservation.reservation_id,
                        'confirmed'
                      )
                    }
                  >
                    {updatingId === reservation.reservation_id
                      ? 'Updating...'
                      : 'Accept Request'}
                  </button>

                  <button
                    disabled={updatingId === reservation.reservation_id}
                    onClick={() =>
                      handleStatusChange(
                        reservation.reservation_id,
                        'rejected'
                      )
                    }
                  >
                    Reject Request
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default LandlordReservations