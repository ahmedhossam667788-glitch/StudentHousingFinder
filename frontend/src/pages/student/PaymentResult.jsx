
import { useEffect, useState } from 'react'
import { verifyStudentPayment } from '../../api/studentApi'

function PaymentResult() {
  const [status, setStatus] = useState('verifying')
  const [message, setMessage] = useState('Verifying your payment with Kashier...')
  const [reservationId] = useState(
    new URLSearchParams(window.location.search).get('reservationId')
  )

  useEffect(() => {
    const verifyPayment = async () => {
      const token = localStorage.getItem('token')

      if (!token) {
        setStatus('error')
        setMessage('Please log in to verify your payment.')
        return
      }

      if (!reservationId) {
        setStatus('error')
        setMessage('Reservation ID is missing.')
        return
      }

      try {
        const result = await verifyStudentPayment(reservationId, token)

        if (result.verified) {
          setStatus('success')
          setMessage('Your deposit payment was verified successfully.')
        } else {
          setStatus('pending')
          setMessage(
            result.message || 'Payment has not been confirmed yet.'
          )
        }
      } catch (error) {
        console.error('Payment verification error:', error)

        setStatus('error')
        setMessage(
          error.response?.data?.message ||
          'Could not verify your payment. Please try again.'
        )
      }
    }

    verifyPayment()
  }, [reservationId])

  const goToReservations = () => {
    window.location.assign('/')
  }

  return (
    <div className="payment-result-page">
      <div className="payment-result-card">

        {status === 'verifying' && (
          <>
            <div className="payment-result-icon">⏳</div>
            <h1>Verifying Payment</h1>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="payment-result-icon">✓</div>
            <h1>Payment Successful</h1>
          </>
        )}

        {status === 'pending' && (
          <>
            <div className="payment-result-icon">!</div>
            <h1>Payment Not Confirmed</h1>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="payment-result-icon">✕</div>
            <h1>Verification Error</h1>
          </>
        )}

        <p>{message}</p>

        {reservationId && (
          <p className="payment-reservation-id">
            Reservation ID: {reservationId}
          </p>
        )}

        {status !== 'verifying' && (
          <button onClick={goToReservations}>
            Back to Home
          </button>
        )}

      </div>
    </div>
  )
}

export default PaymentResult
