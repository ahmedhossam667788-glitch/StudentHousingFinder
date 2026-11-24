
import { useEffect, useState } from 'react'
import { getApprovalHistory } from '../../api/adminApi'

function ApprovalHistory() {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')

  const fetchHistory = async () => {
    try {
      setLoading(true)
      setError('')

      const token = localStorage.getItem('token')
      const data = await getApprovalHistory(token)

      setHistory(data.history || [])
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load approval history'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchHistory()
  }, [])

  const approvedCount = history.filter(
    (item) => item.decision === 'approved'
  ).length

  const rejectedCount = history.filter(
    (item) => item.decision === 'rejected'
  ).length

  const filteredHistory = history.filter((item) => {
    return filter === 'all' || item.decision === filter
  })

  const formatDate = (date) => {
    if (!date) return 'Date unavailable'

    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) return 'Invalid date'

    return parsedDate.toLocaleString()
  }

  return (
    <main className="approval-history-page">

      <section className="approval-history-welcome">
        <div>
          <span className="admin-eyebrow">ADMINISTRATION</span>
          <h1>Approval History</h1>
          <p>
            Keep track of all room listing decisions and review
            previous administrative actions.
          </p>
        </div>

        <div className="approval-history-icon">📋</div>
      </section>

      <section className="approval-history-stats">
        <article className="approval-stat-card">
          <div className="approval-stat-icon purple">📑</div>
          <div>
            <p>Total Decisions</p>
            <h3>{history.length}</h3>
          </div>
        </article>

        <article className="approval-stat-card">
          <div className="approval-stat-icon green">✓</div>
          <div>
            <p>Approved Listings</p>
            <h3>{approvedCount}</h3>
          </div>
        </article>

        <article className="approval-stat-card">
          <div className="approval-stat-icon red">✕</div>
          <div>
            <p>Rejected Listings</p>
            <h3>{rejectedCount}</h3>
          </div>
        </article>
      </section>

      <section className="approval-history-section">
        <div className="approval-history-heading">
          <div>
            <h2>Decision Records</h2>
            <p>Historical record of listing review decisions.</p>
          </div>

          <button
            className="refresh-users-button"
            onClick={fetchHistory}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </div>

        <div className="approval-history-filters">
          <button
            className={filter === 'all' ? 'active-filter' : ''}
            onClick={() => setFilter('all')}
          >
            All Decisions
          </button>

          <button
            className={filter === 'approved' ? 'active-filter' : ''}
            onClick={() => setFilter('approved')}
          >
            ✓ Approved
          </button>

          <button
            className={filter === 'rejected' ? 'active-filter' : ''}
            onClick={() => setFilter('rejected')}
          >
            ✕ Rejected
          </button>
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
            <p>Loading approval history...</p>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="empty-approval-history">
            <div>📋</div>
            <h3>No Records Found</h3>
            <p>
              {history.length === 0
                ? 'Admin decisions will appear here after reviewing listings.'
                : 'There are no records matching this filter.'}
            </p>
          </div>
        ) : (
          <div className="approval-history-table-wrapper">
            <table className="approval-history-table">
              <thead>
                <tr>
                  <th>Listing</th>
                  <th>Decision</th>
                  <th>Admin</th>
                  <th>Reason</th>
                  <th>Date & Time</th>
                </tr>
              </thead>

              <tbody>
                {filteredHistory.map((item) => (
                  <tr key={item.approval_id}>
                    <td>
                      <strong className="approval-listing-title">
                        {item.title || 'Untitled Listing'}
                      </strong>
                      <span className="approval-record-id">
                        Record #{item.approval_id}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`approval-decision-badge ${
                          item.decision === 'approved'
                            ? 'decision-approved'
                            : 'decision-rejected'
                        }`}
                      >
                        {item.decision === 'approved' ? '✓' : '✕'}
                        {item.decision}
                      </span>
                    </td>

                    <td>{item.admin_name || 'Unknown Admin'}</td>

                    <td className="approval-reason">
                      {item.reason || 'No reason provided'}
                    </td>

                    <td>{formatDate(item.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && filteredHistory.length > 0 && (
          <div className="approval-history-footer">
            Showing {filteredHistory.length} of {history.length} records
          </div>
        )}
      </section>
    </main>
  )
}

export default ApprovalHistory
