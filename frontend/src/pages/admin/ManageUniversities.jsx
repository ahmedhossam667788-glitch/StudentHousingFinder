
import { useEffect, useState } from 'react'
import {
  getUniversities,
  addUniversity,
  deleteUniversity
} from '../../api/universityApi'

function ManageUniversities() {
  const [universities, setUniversities] = useState([])
  const [universityName, setUniversityName] = useState('')
  const [address, setAddress] = useState('')
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')

  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const fetchUniversities = async () => {
    try {
      setLoading(true)

      const data = await getUniversities()

      setUniversities(data.universities || [])
      setError('')
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load universities'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUniversities()
  }, [])

  const handleAddUniversity = async (e) => {
    e.preventDefault()

    setError('')
    setSuccess('')

    if (!universityName.trim()) {
      setError('Please enter a university name')
      return
    }

    if (latitude.trim() === '' || longitude.trim() === '') {
      setError('Latitude and Longitude are required')
      return
    }

    const lat = Number(latitude)
    const lng = Number(longitude)

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      setError('Please enter valid coordinates')
      return
    }

    try {
      setAdding(true)

      const token = localStorage.getItem('token')

      const data = await addUniversity(
        {
          university_name: universityName.trim(),
          address: address.trim(),
          latitude: lat,
          longitude: lng
        },
        token
      )

      setUniversities((previous) =>
        [...previous, data.university].sort((a, b) =>
          a.university_name.localeCompare(b.university_name)
        )
      )

      setUniversityName('')
      setAddress('')
      setLatitude('')
      setLongitude('')

      setSuccess('University added successfully')
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to add university'
      )
    } finally {
      setAdding(false)
    }
  }

  const handleDeleteUniversity = async (university) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${university.university_name}"?`
    )

    if (!confirmed) return

    try {
      setDeletingId(university.university_id)
      setError('')
      setSuccess('')

      const token = localStorage.getItem('token')

      await deleteUniversity(university.university_id, token)

      setUniversities((previous) =>
        previous.filter(
          (item) => item.university_id !== university.university_id
        )
      )

      setSuccess('University deleted successfully')
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to delete university'
      )
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="manage-universities">

      {/* Header */}
      <div className="universities-header">
        <div>
          <h2>Manage Universities</h2>
          <p>
            Add universities with their geographical coordinates
            to calculate room distances.
          </p>
        </div>

        <div className="universities-count">
          <strong>{universities.length}</strong>
          <span>Total Universities</span>
        </div>
      </div>

      {/* Add University Form */}
      <div className="university-form-card">
        <h3>Add New University</h3>

        <form onSubmit={handleAddUniversity}>

          <div className="university-form-grid">

            <div className="university-field">
              <label htmlFor="university-name">
                University Name *
              </label>

              <input
                id="university-name"
                type="text"
                placeholder="Enter university name"
                value={universityName}
                onChange={(e) => setUniversityName(e.target.value)}
                required
              />
            </div>

            <div className="university-field">
              <label htmlFor="university-address">
                Address
              </label>

              <input
                id="university-address"
                type="text"
                placeholder="Enter university address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            <div className="university-field">
              <label htmlFor="university-latitude">
                Latitude *
              </label>

              <input
                id="university-latitude"
                type="number"
                step="any"
                placeholder="Example: 29.9631678"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                required
              />
            </div>

            <div className="university-field">
              <label htmlFor="university-longitude">
                Longitude *
              </label>

              <input
                id="university-longitude"
                type="number"
                step="any"
                placeholder="Example: 31.2500"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                required
              />
            </div>

          </div>

          <button type="submit" disabled={adding}>
            {adding ? 'Adding...' : '+ Add University'}
          </button>

        </form>
      </div>

      {/* Messages */}
      {error && <div className="auth-error">{error}</div>}
      {success && <div className="auth-success">{success}</div>}

      {/* Universities List */}
      <div className="universities-list-card">

        <div className="universities-list-header">
          <h3>Existing Universities</h3>

          <button
            type="button"
            onClick={fetchUniversities}
            disabled={loading}
          >
            {loading ? 'Loading...' : '↻ Refresh'}
          </button>
        </div>

        {loading ? (
          <p className="universities-empty">
            Loading universities...
          </p>
        ) : universities.length === 0 ? (
          <p className="universities-empty">
            No universities found.
          </p>
        ) : (

          <div className="universities-table-wrapper">
            <table className="universities-table">

              <thead>
                <tr>
                  <th>#</th>
                  <th>University Name</th>
                  <th>Address</th>
                  <th>Latitude</th>
                  <th>Longitude</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {universities.map((university, index) => (
                  <tr key={university.university_id}>

                    <td>{index + 1}</td>

                    <td className="university-name-cell">
                      {university.university_name}
                    </td>

                    <td>
                      {university.address || 'Not provided'}
                    </td>

                    <td>
                      {university.latitude ?? 'Not provided'}
                    </td>

                    <td>
                      {university.longitude ?? 'Not provided'}
                    </td>

                    <td>
                      <button
                        type="button"
                        className="university-delete-btn"
                        onClick={() =>
                          handleDeleteUniversity(university)
                        }
                        disabled={deletingId !== null}
                      >
                        {deletingId === university.university_id
                          ? 'Deleting...'
                          : 'Delete'}
                      </button>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

      </div>
    </div>
  )
}

export default ManageUniversities
