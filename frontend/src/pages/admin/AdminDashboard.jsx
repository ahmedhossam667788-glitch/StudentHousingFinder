
import { useEffect, useState } from 'react'
import { getAdminStats } from '../../api/adminApi'

function AdminDashboard({ user }) {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem('token')
        const data = await getAdminStats(token)
        setStats(data.stats)
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Failed to load dashboard statistics'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  const cards = [
    {
      title: 'Total Users',
      value: stats?.total_users ?? 0,
      icon: '👥',
      color: 'purple',
    },
    {
      title: 'Students',
      value: stats?.total_students ?? 0,
      icon: '🎓',
      color: 'blue',
    },
    {
      title: 'Landlords',
      value: stats?.total_landlords ?? 0,
      icon: '🏠',
      color: 'orange',
    },
    {
      title: 'Total Listings',
      value: stats?.total_listings ?? 0,
      icon: '🏢',
      color: 'green',
    },
    {
      title: 'Pending Listings',
      value: stats?.pending_listings ?? 0,
      icon: '⏳',
      color: 'yellow',
    },
    {
      title: 'Approved Listings',
      value: stats?.approved_listings ?? 0,
      icon: '✅',
      color: 'green',
    },
    {
      title: 'Rejected Listings',
      value: stats?.rejected_listings ?? 0,
      icon: '❌',
      color: 'red',
    },
    {
      title: 'Total Reservations',
      value: stats?.total_reservations ?? 0,
      icon: '📅',
      color: 'blue',
    },
  ]

  return (
    <main className="admin-dashboard">
      <section className="admin-welcome">
        <div>
          <span className="admin-eyebrow">ADMINISTRATION</span>
          <h1>Welcome back, {user?.full_name || 'Administrator'}!</h1>
          <p>
            Here's what's happening across your Student Housing Finder
            platform.
          </p>
        </div>

        <div className="admin-welcome-icon">📊</div>
      </section>

      {loading ? (
        <div className="admin-loading">
          <div className="loading-spinner"></div>
          <p>Loading dashboard statistics...</p>
        </div>
      ) : error ? (
        <div className="admin-error">
          <span>⚠️</span>
          <p>{error}</p>
        </div>
      ) : (
        <>
          <section className="admin-overview-heading">
            <div>
              <h2>System Overview</h2>
              <p>Monitor users, room listings and reservations.</p>
            </div>
            <span className="admin-live-label">
              <span></span> Live Statistics
            </span>
          </section>

          <section className="admin-stats-grid">
            {cards.map((card) => (
              <article className="admin-stat-card" key={card.title}>
                <div className={`admin-stat-icon ${card.color}`}>
                  {card.icon}
                </div>

                <div className="admin-stat-content">
                  <p>{card.title}</p>
                  <h3>{Number(card.value).toLocaleString()}</h3>
                </div>
              </article>
            ))}
          </section>

          <section className="admin-dashboard-note">
            <div className="admin-note-icon">🛡️</div>
            <div>
              <h3>Platform Management</h3>
              <p>
                Use the administration sections to review room listings,
                manage platform users and track approval activity.
              </p>
            </div>
          </section>
        </>
      )}
    </main>
  )
}

export default AdminDashboard
