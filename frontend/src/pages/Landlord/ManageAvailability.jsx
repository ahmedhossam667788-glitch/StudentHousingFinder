import { useEffect, useState } from 'react'

function ManageAvailability({ onNavigate }) {
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [selectedListing, setSelectedListing] = useState('')
  const [periods, setPeriods] = useState([])
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reason, setReason] = useState('')

  const getToken = () => localStorage.getItem('token')

  const fetchListings = async () => {
    try {
      const response = await fetch(
        'http://localhost:5000/api/landlord/availability',
        {
          headers: {
            Authorization: 'Bearer ${getToken()}'
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load listings')
      }

      setListings(data.listings || [])
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchPeriods = async (listingId) => {
    if (!listingId) {
      setPeriods([])
      return
    }

    try {
      const response = await fetch(
        'http://localhost:5000/api/landlord/availability/${listingId}/unavailable-periods',
        {
          headers: {
            Authorization: 'Bearer ${getToken()}'
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load unavailable periods')
      }

      setPeriods(data.periods || [])
    } catch (error) {
      setMessage(error.message)
    }
  }

  useEffect(() => {
    fetchListings()
  }, [])

  useEffect(() => {
    fetchPeriods(selectedListing)
  }, [selectedListing])

  const handleAvailabilityChange = async (listing) => {
    try {
      const response = await fetch(
        'http://localhost:5000/api/landlord/availability/${listing.listing_id}',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ${getToken()}'
          },
          body: JSON.stringify({
            is_available: !listing.is_available
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update availability')
      }

      setMessage('Availability updated successfully!')
      await fetchListings()
    } catch (error) {
      setMessage(error.message)
    }
  }

  const handleAddPeriod = async (e) => {
    e.preventDefault()
    setMessage('')

    try {
      const response = await fetch(
        'http://localhost:5000/api/landlord/availability/${selectedListing}/unavailable-periods',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ${getToken()}'
          },
          body: JSON.stringify({
            start_date: startDate,
            end_date: endDate,
            reason
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to add unavailable period')
      }

      setMessage('Unavailable period added successfully!')
      setStartDate('')
      setEndDate('')
      setReason('')
      await fetchPeriods(selectedListing)
    } catch (error) {
      setMessage(error.message)
    }
  }

  const handleDeletePeriod = async (periodId) => {
    try {
      const response = await fetch(
        'http://localhost:5000/api/landlord/availability/${selectedListing}/unavailable-periods/${periodId}',
        {
          method: 'DELETE',
          headers: {
            Authorization: 'Bearer ${getToken()}'
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete period')
      }

      setMessage('Unavailable period deleted successfully!')
      await fetchPeriods(selectedListing)
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="landlord-page">
      <h1>Manage Availability</h1>

      <button onClick={() => onNavigate('dashboard')}>
        Back to Dashboard
      </button>

      {message && <p>{message}</p>}

      {loading ? (
        <p>Loading listings...</p>
      ) : (
        <>
          <h2>Your Properties</h2>

          {listings.length === 0 && <p>No listings found.</p>}

          {listings.map((listing) => (
            <div key={listing.listing_id} className="listing-card">
              <h3>{listing.title}</h3>

              <p>
                Status: {listing.is_available ? 'Available' : 'Unavailable'}
              </p>

              <button onClick={() => handleAvailabilityChange(listing)}>
                Mark as {listing.is_available ? 'Unavailable' : 'Available'}
              </button>
            </div>
          ))}

          <h2>Unavailable Date Periods</h2>

          <label>Select Property</label>
          <select
            value={selectedListing}
            onChange={(e) => setSelectedListing(e.target.value)}
          >
            <option value="">Choose a property</option>

            {listings.map((listing) => (
              <option key={listing.listing_id} value={listing.listing_id}>
                {listing.title}
              </option>
            ))}
          </select>

          {selectedListing && (
            <>
              <h3>Add Unavailable Period</h3>

              <form onSubmit={handleAddPeriod}>
                <label>Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />

                <label>End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  min={startDate}
                  required
                />

                <label>Reason (optional)</label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />

                <button type="submit">Add Unavailable Period</button>
              </form>

              <h3>Existing Unavailable Periods</h3>

              {periods.length === 0 && (
                <p>No unavailable periods added.</p>
              )}

              {periods.map((period) => (
                <div key={period.period_id} className="listing-card">
                  <p>From: {String(period.start_date).slice(0, 10)}</p>
                  <p>To: {String(period.end_date).slice(0, 10)}</p>
                  <p>Reason: {period.reason || 'Not specified'}</p>

                  <button
                    onClick={() => handleDeletePeriod(period.period_id)}
                  >
                    Delete Period
                  </button>
                </div>
              ))}
            </>
          )}
        </>
      )}
    </div>
  )
}

export default ManageAvailability