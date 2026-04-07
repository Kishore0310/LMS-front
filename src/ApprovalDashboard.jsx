import { useEffect, useMemo, useState } from 'react'
import { fetchLeaves, submitLeaveAction } from './api'

const statusPalette = {
  Approved: 'approved',
  Pending: 'pending',
  Rejected: 'rejected',
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatDateTime(dateString) {
  return new Date(dateString).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getDaysCount(startDate, endDate) {
  const start = new Date(startDate)
  const end = new Date(endDate)
  return Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
}

function renderStageBadge(status) {
  return <span className={`badge ${statusPalette[status] ?? 'pending'}`}>{status}</span>
}

export default function ApprovalDashboard({ user, role, onLogout }) {
  const [leaves, setLeaves] = useState([])
  const [flashMessage, setFlashMessage] = useState(`Welcome, ${user.name}! Review leave requests below.`)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      try {
        const data = await fetchLeaves(role, user.email)
        setLeaves(data.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)))
      } catch (error) {
        setFlashMessage(error.message)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const queueForRole = useMemo(
    () => leaves.filter((leave) => leave.status === 'Pending' && leave.currentStage === role),
    [leaves, role],
  )

  const stats = useMemo(() => {
    const processed = leaves.filter((leave) => leave.approvals[role] && leave.approvals[role] !== 'Pending').length
    const pending = queueForRole.length
    const approved = leaves.filter((leave) => leave.approvals[role] === 'Approved').length
    const rejected = leaves.filter((leave) => leave.approvals[role] === 'Rejected').length
    return { processed, pending, approved, rejected }
  }, [leaves, role, queueForRole])

  const queueTypeCounts = useMemo(() => {
    return queueForRole.reduce((acc, leave) => {
      acc[leave.type] = (acc[leave.type] || 0) + 1
      return acc
    }, {})
  }, [queueForRole])

  const maxQueueType = useMemo(() => {
    const counts = Object.values(queueTypeCounts)
    return Math.max(...counts, 1)
  }, [queueTypeCounts])

  const typePalette = {
    Medical: '#0d67f3',
    Personal: '#1fb892',
    'On Duty': '#7c4dff',
    Emergency: '#f57c00',
    'Family Event': '#ef476f',
  }

  async function handleApprovalAction(id, decision) {
    try {
      const updatedLeave = await submitLeaveAction(id, role, decision, user.email)
      setLeaves((prev) => prev.map((leave) => (leave.id === id ? updatedLeave : leave)))
      setFlashMessage(
        decision === 'Approved' ? `${id} approved. Moving to next stage.` : `${id} rejected. Notifying student.`,
      )
    } catch (error) {
      setFlashMessage(error.message)
    }
  }

  if (loading) {
    return <div className="loading">Loading requests...</div>
  }

  return (
    <div className="app-shell">
      <div className="ambient ambient-a" />
      <div className="ambient ambient-b" />

      <header className="dashboard-header">
        <div>
          <h1>{role} Approval Dashboard</h1>
          <p>Welcome, {user.name}</p>
        </div>
        <button className="logout-button" onClick={onLogout}>
          Logout
        </button>
      </header>

      <section className="flash-banner">
        <span className="flash-label">Update</span>
        <p>{flashMessage}</p>
      </section>

      <main className="dashboard-grid">
        <section className="panel analytics-panel">
          <div className="panel-heading">
            <h2>Approval Metrics</h2>
          </div>

          <div className="stats-grid">
            <article className="stat-card pending">
              <span>Pending Review</span>
              <strong>{stats.pending}</strong>
            </article>
            <article className="stat-card approved">
              <span>Approved</span>
              <strong>{stats.approved}</strong>
            </article>
            <article className="stat-card rejected">
              <span>Rejected</span>
              <strong>{stats.rejected}</strong>
            </article>
            <article className="stat-card">
              <span>Total Processed</span>
              <strong>{stats.processed}</strong>
            </article>
          </div>

          <div className="chart-panel">
            <article className="chart-card">
              <h3>Pending Requests by Type</h3>
              {Object.entries(queueTypeCounts).length === 0 ? (
                <p className="chart-empty">No pending requests to visualize.</p>
              ) : (
                Object.entries(queueTypeCounts).map(([type, count]) => (
                  <div key={type} className="chart-row">
                    <span>{type}</span>
                    <div className="chart-bar">
                      <div
                        className="chart-fill"
                        style={{ width: `${Math.round((count / maxQueueType) * 100)}%`, backgroundColor: typePalette[type] }}
                      />
                    </div>
                    <strong>{count}</strong>
                  </div>
                ))
              )}
            </article>

            <article className="chart-card">
              <h3>Review Activity</h3>
              {['Approved', 'Pending', 'Rejected'].map((status) => (
                <div key={status} className="chart-row">
                  <span>{status}</span>
                  <div className="chart-bar soft">
                    <div
                      className="chart-fill"
                      style={{
                        width: `${Math.round((stats[status.toLowerCase()] / Math.max(stats.processed + stats.pending, 1)) * 100)}%`,
                        backgroundColor: status === 'Approved' ? '#0d6c4d' : status === 'Pending' ? '#f57c00' : '#a1283d',
                      }}
                    />
                  </div>
                  <strong>{stats[status.toLowerCase()]}</strong>
                </div>
              ))}
            </article>
          </div>
        </section>

        <section className="panel approvals-panel" style={{ gridColumn: '1 / -1' }}>
          <div className="panel-heading">
            <h2>Approval Queue</h2>
          </div>

          <div className="approval-list">
            {queueForRole.length === 0 ? (
              <div className="empty-state">
                <strong>No requests pending for {role}</strong>
                <p>The queue is clear. Great work!</p>
              </div>
            ) : (
              queueForRole.map((leave) => (
                <article key={leave.id} className="approval-card">
                  <div className="approval-card-top">
                    <div>
                      <h3>{leave.studentName}</h3>
                      <p>
                        {leave.registerNumber} · {leave.department} · {leave.year}
                      </p>
                    </div>
                    {renderStageBadge(leave.status)}
                  </div>

                  <div className="approval-meta">
                    <span>{leave.id}</span>
                    <span>{leave.type}</span>
                    <span>
                      {formatDate(leave.startDate)} to {formatDate(leave.endDate)}
                    </span>
                  </div>

                  <p className="reason-text">{leave.reason}</p>

                  <div className="approval-timeline">
                    <strong>Approval Progress:</strong>
                    <div className="timeline-badges">
                      {['Professor', 'HOD', 'Principal'].map((stage) => (
                        <div key={stage} className="timeline-badge">
                          <span>{stage}</span>
                          {renderStageBadge(leave.approvals[stage])}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="action-row">
                    <button className="ghost-button approve" onClick={() => handleApprovalAction(leave.id, 'Approved')}>
                      Approve
                    </button>
                    <button className="ghost-button reject" onClick={() => handleApprovalAction(leave.id, 'Rejected')}>
                      Reject
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        <section className="panel activity-panel">
          <div className="panel-heading">
            <h2>Recent Activity</h2>
          </div>

          <div className="recent-list">
            {leaves.slice(0, 10).map((leave) => (
              <article key={leave.id} className="recent-item">
                <div className="recent-header">
                  <strong>{leave.id}</strong> · {leave.studentName}
                  {renderStageBadge(leave.status)}
                </div>
                <small>
                  {leave.type} • {getDaysCount(leave.startDate, leave.endDate)} days • {formatDateTime(leave.submittedAt)}
                </small>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
