import { useEffect, useState } from 'react'
import { registerUser } from '../../api/authApi'
import { getUniversities } from '../../api/universityApi'

function Register({ onSwitchToLogin }) {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: 'student',
    university_id: '',
  })

  const [universities, setUniversities] = useState([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const fetchUniversities = async () => {
      try {
        const data = await getUniversities()
        setUniversities(data.universities || [])
      } catch {
        setError('Failed to load universities')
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
    setLoading(true)

    try {
      const userData = {
        ...form,
        university_id:
          form.role === 'student' ? Number(form.university_id) : null,
      }

      const data = await registerUser(userData)

      if (!data.success) {
        throw new Error(data.message || 'Registration failed')
      }

      setSuccess('Account created successfully. You can now login.')
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Registration failed'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Create Account</h1>
        <p>Join Student Housing Finder</p>

        {error && <div className="auth-error">{error}</div>}
        {success && <div className="auth-success">{success}</div>}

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

        <label>Password</label>
        <input
          type="password"
          name="password"
          value={form.password}
          onChange={handleChange}
          placeholder="Create a password"
          minLength={8}
          required
        />

        <label>Account Type</label>
        <select name="role" value={form.role} onChange={handleChange}>
          <option value="student">Student</option>
          <option value="landlord">Landlord</option>
        </select>

        {form.role === 'student' && (
          <>
            <label>University</label>
            <select
              name="university_id"
              value={form.university_id}
              onChange={handleChange}
              required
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
          </>
        )}

        <button type="submit" disabled={loading}>
          {loading ? 'Creating Account...' : 'Register'}
        </button>

        {success && (
          <button type="button" onClick={onSwitchToLogin}>
            Go to Login
          </button>
        )}

        <p className="auth-switch">
          Already have an account?{' '}
          <button type="button" onClick={onSwitchToLogin}>
            Login
          </button>
        </p>
      </form>
    </div>
  )
}

export default Register