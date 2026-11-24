
import { useEffect, useState } from 'react'
import {
  getAdminUsers,
  suspendUser,
  reactivateUser,
} from '../../api/adminApi'

function ManageUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [processingId, setProcessingId] = useState(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  const fetchUsers = async () => {
    try {
      setLoading(true)
      setError('')

      const token = localStorage.getItem('token')
      const data = await getAdminUsers(token)

      setUsers(data.users || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const handleStatusChange = async (user) => {
    const isActive = user.account_status === 'active'
    const action = isActive ? 'suspend' : 'reactivate'

    if (!window.confirm(`Are you sure you want to ${action} ${user.full_name}?`)) {
      return
    }

    try {
      setProcessingId(user.user_id)
      const token = localStorage.getItem('token')

      if (isActive) {
        await suspendUser(user.user_id, token)
      } else {
        await reactivateUser(user.user_id, token)
      }

      await fetchUsers()
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${action} user`)
    } finally {
      setProcessingId(null)
    }
  }

  const filteredUsers = users.filter((user) => {
    const searchValue = search.toLowerCase()

    const matchesSearch =
      (user.full_name || '').toLowerCase().includes(searchValue) ||
      (user.email || '').toLowerCase().includes(searchValue) ||
      String(user.user_id).includes(searchValue)

    const matchesRole =
      roleFilter === 'all' || user.role === roleFilter

    const matchesStatus =
      statusFilter === 'all' || user.account_status === statusFilter

    return matchesSearch && matchesRole && matchesStatus
  })

  const activeCount = users.filter(
    (user) => user.account_status === 'active'
  ).length

  const suspendedCount = users.filter(
    (user) => user.account_status !== 'active'
  ).length

  const getInitials = (name) => {
    return (name || 'U')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase()
  }

  return (
    <main className="manage-users-page">

      <section className="manage-users-welcome">
        <div>
          <span className="admin-eyebrow">USER MANAGEMENT</span>
          <h1>Manage Platform Users</h1>
          <p>
            Monitor user accounts and control access to the
            Student Housing Finder platform.
          </p>
        </div>

        <div className="manage-users-icon">👥</div>
      </section>

      <section className="manage-users-stats">
        <article className="manage-user-stat">
          <div className="manage-user-stat-icon purple">👥</div>
          <div>
            <p>Total Users</p>
            <h3>{users.length}</h3>
          </div>
        </article>

        <article className="manage-user-stat">
          <div className="manage-user-stat-icon green">✓</div>
          <div>
            <p>Active Accounts</p>
            <h3>{activeCount}</h3>
          </div>
        </article>

        <article className="manage-user-stat">
          <div className="manage-user-stat-icon red">⊘</div>
          <div>
            <p>Suspended Accounts</p>
            <h3>{suspendedCount}</h3>
          </div>
        </article>
      </section>

      <section className="manage-users-section">
        <div className="manage-users-heading">
          <div>
            <h2>All Users</h2>
            <p>Search, filter and manage registered accounts.</p>
          </div>

          <button
            className="refresh-users-button"
            onClick={fetchUsers}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </div>

        <div className="manage-users-filters">
          <div className="users-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search by name, email or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="all">All Roles</option>
            <option value="student">Students</option>
            <option value="landlord">Landlords</option>
            <option value="admin">Admins</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        {error && (
          <div className="admin-error">
            <span>⚠️</span>
            <p>{error}</p>
          </div>
        )}

        {loading ? (
          <div className="admin-loading">
            <div className="loading-spinner"></div>
            <p>Loading users...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="empty-admin-users">
            <div>👤</div>
            <h3>No Users Found</h3>
            <p>Try changing your search or filter criteria.</p>
          </div>
        ) : (
          <div className="admin-users-table-wrapper">
            <table className="admin-users-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>ID</th>
                  <th>Role</th>
                  <th>University</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.user_id}>
                    <td>
                      <div className="managed-user-info">
                        <div className="managed-user-avatar">
                          {getInitials(user.full_name)}
                        </div>

                        <div>
                          <strong>{user.full_name}</strong>
                          <span>{user.email}</span>
                        </div>
                      </div>
                    </td>

                    <td>#{user.user_id}</td>

                    <td>
                      <span className={`user-role-badge ${user.role}`}>
                        {user.role}
                      </span>
                    </td>

                    <td>{user.university_name || '—'}</td>

                    <td>
                      <span className={`user-status ${user.account_status}`}>
                        <span></span>
                        {user.account_status}
                      </span>
                    </td>

                    <td>
                      {user.role === 'admin' ? (
                        <span className="protected-user">🛡 Protected</span>
                      ) : (
                        <button
                          className={`user-action-button ${
                            user.account_status === 'active'
                              ? 'suspend-user-button'
                              : 'reactivate-user-button'
                          }`}
                          disabled={processingId === user.user_id}
                          onClick={() => handleStatusChange(user)}
                        >
                          {processingId === user.user_id
                            ? 'Processing...'
                            : user.account_status === 'active'
                              ? 'Suspend'
                              : 'Reactivate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && (
          <div className="users-table-footer">
            Showing {filteredUsers.length} of {users.length} users
          </div>
        )}
      </section>
    </main>
  )
}

export default ManageUsers
