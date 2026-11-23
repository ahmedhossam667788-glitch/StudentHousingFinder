import { useState } from 'react'

function CreateListing({ onNavigate }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    address: '',
    city: '',
    price: '',
    gender_policy: 'any',
    house_rules: ''
  })

  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    setLoading(true)

    try {
      const token = localStorage.getItem('token')

      const response = await fetch(
        'http://localhost:5000/api/landlord/listings',
        {
          method: 'POST',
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
        throw new Error(data.message || 'Failed to create listing')
      }

      setMessage('Listing created successfully! It is pending admin approval.')

      setFormData({
        title: '',
        description: '',
        address: '',
        city: '',
        price: '',
        gender_policy: 'any',
        house_rules: ''
      })
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="landlord-page">
      <h1>Create New Listing</h1>

      <button onClick={() => onNavigate('dashboard')}>
        Back to Dashboard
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
          required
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

        <button type="submit" disabled={loading}>
          {loading ? 'Creating...' : 'Create Listing'}
        </button>
      </form>

      {message && <p>{message}</p>}
    </div>
  )
}

export default CreateListing