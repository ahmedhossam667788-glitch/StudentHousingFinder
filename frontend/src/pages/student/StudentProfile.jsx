
import { useEffect, useState } from 'react'
import { updateProfile } from '../../api/authApi'
import { getUniversities } from '../../api/universityApi'

function StudentProfile({ user, onProfileUpdated }) {
  const [form, setForm] = useState({
    full_name: user.full_name || '',
    email: user.email || '',
    university_id: user.university_id
      ? String(user.university_id)
      : '',
  })

  const [universities, setUniversities] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const fetchUniversities = async () => {
      setLoading(true)
      try {
        const data = await getUniversities()
        setUniversities(data.universities || [])
      } catch {
        setError('Failed to load universities')
      } finally {
        setLoading(false)
      }
    }

    fetchUniversities()
  }, [])

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)

    try {
      const profileData = {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        university_id: Number(form.university_id),
      }

      const data = await updateProfile(
        profileData,
        localStorage.getItem('token')
      )

      if (!data.success) {
        throw new Error(data.message || 'Failed to update profile')
      }

      const updatedUser = data.user || data.updatedUser

      if (updatedUser) {
        onProfileUpdated(updatedUser)
        setForm({
          full_name: updatedUser.full_name || '',
          email: updatedUser.email || '',
          university_id: updatedUser.university_id
            ? String(updatedUser.university_id)
            : '',
        })
      }

      setSuccess('Profile updated successfully.')
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Failed to update profile'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="student-profile">
      <div className="profile-card">
        <h2>Edit Profile</h2>
        <p>Update your personal information</p>

        {error && <div className="auth-error">{error}</div>}
        {success && <div className="auth-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <label>Full Name</label>
          <input
            name="full_name"
            value={form.full_name}
            onChange={handleChange}
            placeholder="Enter your full name"
            required
          />

          <label>Email Address</label>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            placeholder="Enter your email"
            required
          />

          <label>University</label>
          <select
            name="university_id"
            value={form.university_id}
            onChange={handleChange}
            required
            disabled={loading}
          >
            <option value="">Select your university</option>
            {universities.map((university) => (
              <option
                key={university.university_id}
                value={university.university_id}
              >
                {university.university_name}
              </option>
            ))}
          </select>

          <button type="submit" disabled={saving || loading}>
            {saving ? 'Saving Changes...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default StudentProfile
