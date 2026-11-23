import { useEffect, useState } from 'react'

function EditListing({ listingId, onNavigate }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    address: '',
    city: '',
    price: '',
    gender_policy: 'any',
    house_rules: ''
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const fetchListing = async () => {
      try {
        const token = localStorage.getItem('token')

        const response = await fetch(
          'http://localhost:5000/api/landlord/listings',
          {
            headers: {
              Authorization: 'Bearer ${token}'
            }
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Failed to load listing')
        }

        const listing = data.listings.find(
          (item) => item.listing_id === Number(listingId)
        )

        if (!listing) {
          throw new Error('Listing not found')
        }

        setFormData({
          title: listing.title || '',
          description: listing.description || '',
          address: listing.address || '',
          city: listing.city || '',
          price: listing.price || '',
          gender_policy: listing.gender_policy || 'any',
          house_rules: listing.house_rules || ''
        })
      } catch (error) {
        setMessage(error.message)
      } finally {
        setLoading(false)
      }
    }

    fetchListing()
  }, [listingId])

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')

    try {
      const token = localStorage.getItem('token')

      const response = await fetch(
        'http://localhost:5000/api/landlord/listings/${listingId}',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ${token}'
          },
          body: JSON.stringify({
            ...formData,
            price: Number(formData.price)
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update listing')
      }

      setMessage('Listing updated successfully!')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p>Loading listing...</p>
  }

  return (
    <div className="landlord-page">
      <h1>Edit Listing</h1>

      <button onClick={() => onNavigate('listings')}>
        Back to My Listings
      </button>

      <form onSubmit={handleSubmit}>
        <label>Property Title</label>
        <input
          name="title"
          value={formData.title}
          onChange={handleChange}
          required
        />

        <label>Description</label>
        <textarea
          name="description"
          value={formData.description}
          onChange={handleChange}
        />

        <label>Address</label>
        <input
          name="address"
          value={formData.address}
          onChange={handleChange}
          required
        />

        <label>City</label>
        <input
          name="city"
          value={formData.city}
          onChange={handleChange}
        />

        <label>Monthly Price</label>
        <input
          type="number"
          name="price"
          value={formData.price}
          onChange={handleChange}
          min="1"
          step="0.01"
          required
        />

        <label>Gender Policy</label>
        <select
          name="gender_policy"
          value={formData.gender_policy}
          onChange={handleChange}
        >
          <option value="any">Any</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
        </select>

        <label>House Rules</label>
        <textarea
          name="house_rules"
          value={formData.house_rules}
          onChange={handleChange}
        />

        <button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

      {message && <p>{message}</p>}
    </div>
  )
}

export default EditListing