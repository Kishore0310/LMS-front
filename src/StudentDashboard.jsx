import { useEffect, useMemo, useState } from 'react'
import { createLeave, fetchHods, fetchLeaves, fetchProfessors } from './api'

const initialForm = {
  studentName: '',
  registerNumber: '',
  department: 'Computer Science',
  year: 'II Year',
  type: 'Medical',
  startDate: '',
  endDate: '',
  reason: '',
  assignedProfessor: '',
  assignedHod: '',
}

const leaveTypes = ['Medical', 'Personal', 'On Duty', 'Emergency', 'Family Event']
const departmentOptions = ['Computer Science', 'Electronics', 'Mechanical', 'Civil']

function getDurationLabel(startDate, endDate) {
  if (!startDate || !endDate) return 'Choose dates'
  const start = new Date(startDate)
  const end = new Date(endDate)
  const difference = end.getTime() - start.getTime()
  if (difference < 0) return 'End date must be after start date'
  const days = Math.floor(difference / (1000 * 60 * 60 * 24)) + 1
  return `${days} day${days > 1 ? 's' : ''}`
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

export default function StudentDashboard({ user, onLogout }) {
  const [form, setForm] = useState(initialForm)
  const [leaves, setLeaves] = useState([])
  const [professors, setProfessors] = useState([])
  const [hods, setHods] = useState([])
  const [flashMessage, setFlashMessage] = useState(
    'Welcome to the Student Leave Portal. Submit your leave request below.',
  )
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      try {
        const [data, profs, hodList] = await Promise.all([fetchLeaves(), fetchProfessors(), fetchHods()])
        setLeaves(data)
        setProfessors(profs)
        setHods(hodList)
        if (profs.length) setForm((f) => ({ ...f, assignedProfessor: profs[0].email }))
        if (hodList.length) setForm((f) => ({ ...f, assignedHod: hodList[0].email }))
      } catch (error) {
        setFlashMessage(error.message)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const myLeaves = useMemo(() => leaves.filter((leave) => leave.studentName === form.studentName || !form.studentName), [leaves, form.studentName])

  const stats = useMemo(() => {
    const total = myLeaves.length
    const approved = myLeaves.filter((l) => l.status === 'Approved').length
    const pending = myLeaves.filter((l) => l.status === 'Pending').length
    const rejected = myLeaves.filter((l) => l.status === 'Rejected').length
    return { total, approved, pending, rejected }
  }, [myLeaves])

  const typeCounts = useMemo(() => {
    return leaveTypes.reduce((acc, type) => {
      acc[type] = myLeaves.filter((leave) => leave.type === type).length
      return acc
    }, {})
  }, [myLeaves])

  const maxTypeCount = useMemo(() => {
    const counts = Object.values(typeCounts)
    return Math.max(...counts, 1)
  }, [typeCounts])

  const typePalette = {
    Medical: '#0d67f3',
    Personal: '#1fb892',
    'On Duty': '#7c4dff',
    Emergency: '#f57c00',
    'Family Event': '#ef476f',
  }

  const statusTrend = useMemo(() => {
    return {
      Approved: stats.approved,
      Pending: stats.pending,
      Rejected: stats.rejected,
    }
  }, [stats])

  function handleInputChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.studentName || !form.registerNumber || !form.startDate || !form.endDate || !form.reason) {
      setFlashMessage('Fill in all fields before submitting.')
      return
    }
    if (new Date(form.endDate) < new Date(form.startDate)) {
      setFlashMessage('End date cannot be before start date.')
      return
    }
    try {
      const newLeave = await createLeave(form)
      setLeaves((prev) => [newLeave, ...prev])
      setForm(initialForm)
      setFlashMessage(`Leave request ${newLeave.id} submitted successfully!`)
    } catch (error) {
      setFlashMessage(error.message)
    }
  }

  if (loading) {
    return <div className="loading">Loading...</div>
  }

  return (
    <div className="app-shell">
      <div className="ambient ambient-a" />
      <div className="ambient ambient-b" />

      <header className="dashboard-header">
        <div>
          <h1>Student Leave Portal</h1>
          <p>Welcome, {user.name}</p>
        </div>
        <button className="logout-button" onClick={onLogout}>
          Logout
        </button>
      </header>

      <section className="flash-banner">
        <span className="flash-label">Notice</span>
        <p>{flashMessage}</p>
      </section>

      <main className="dashboard-grid">
        <section className="panel form-panel">
          <div className="panel-heading">
            <h2>Submit Leave Request</h2>
            <span className="soft-chip">{getDurationLabel(form.startDate, form.endDate)}</span>
          </div>

          <form className="leave-form" onSubmit={handleSubmit}>
            <label>
              Student Name
              <input name="studentName" value={form.studentName} onChange={handleInputChange} placeholder="Your name" />
            </label>

            <label>
              Register Number
              <input
                name="registerNumber"
                value={form.registerNumber}
                onChange={handleInputChange}
                placeholder="CSE23041"
              />
            </label>

            <label>
              Department
              <select name="department" value={form.department} onChange={handleInputChange}>
                {departmentOptions.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Year
              <select name="year" value={form.year} onChange={handleInputChange}>
                <option>II Year</option>
                <option>III Year</option>
                <option>IV Year</option>
              </select>
            </label>

            <label>
              Leave Type
              <select name="type" value={form.type} onChange={handleInputChange}>
                {leaveTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Start Date
              <input type="date" name="startDate" value={form.startDate} onChange={handleInputChange} />
            </label>

            <label>
              End Date
              <input type="date" name="endDate" value={form.endDate} onChange={handleInputChange} />
            </label>

            <label>
              Assign Professor
              <select name="assignedProfessor" value={form.assignedProfessor} onChange={handleInputChange}>
                {professors.map((p) => (
                  <option key={p.email} value={p.email}>
                    {p.name} ({p.department})
                  </option>
                ))}
              </select>
            </label>

            <label>
              Assign HOD
              <select name="assignedHod" value={form.assignedHod} onChange={handleInputChange}>
                {hods.map((h) => (
                  <option key={h.email} value={h.email}>
                    {h.name} ({h.department})
                  </option>
                ))}
              </select>
            </label>

            <label className="full-width">
              Reason
              <textarea
                name="reason"
                value={form.reason}
                onChange={handleInputChange}
                rows="4"
                placeholder="Explain your leave request"
              />
            </label>

            <button type="submit" className="primary-button">
              Submit Request
            </button>
          </form>
        </section>

        <section className="panel analytics-panel">
          <div className="panel-heading">
            <h2>Your Leave Summary</h2>
          </div>

          <div className="stats-grid">
            <article className="stat-card">
              <span>Total Requests</span>
              <strong>{stats.total}</strong>
            </article>
            <article className="stat-card approved">
              <span>Approved</span>
              <strong>{stats.approved}</strong>
            </article>
            <article className="stat-card pending">
              <span>Pending</span>
              <strong>{stats.pending}</strong>
            </article>
            <article className="stat-card rejected">
              <span>Rejected</span>
              <strong>{stats.rejected}</strong>
            </article>
          </div>

          <div className="chart-panel">
            <div className="chart-card">
              <h3>Leave Type Breakdown</h3>
              {Object.entries(typeCounts).map(([type, count]) => (
                <div key={type} className="chart-row">
                  <span>{type}</span>
                  <div className="chart-bar">
                    <div
                      className="chart-fill"
                      style={{
                        width: `${Math.round((count / maxTypeCount) * 100)}%`,
                        background: typePalette[type],
                      }}
                    />
                  </div>
                  <strong>{count}</strong>
                </div>
              ))}
            </div>

            <div className="chart-card">
              <h3>Status Snapshot</h3>
              {Object.entries(statusTrend).map(([status, count]) => (
                <div key={status} className="chart-row">
                  <span>{status}</span>
                  <div className="chart-bar">
                    <div
                      className="chart-fill"
                      style={{
                        width: `${Math.round((count / Math.max(stats.total, 1)) * 100)}%`,
                        background:
                          status === 'Approved'
                            ? '#2e7d32'
                            : status === 'Pending'
                            ? '#f57c00'
                            : '#a1283d',
                      }}
                    />
                  </div>
                  <strong>{count}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="panel activity-panel">
          <div className="panel-heading">
            <h2>Your Leave Requests</h2>
          </div>

          <div className="leave-list">
            {myLeaves.length === 0 ? (
              <p style={{ textAlign: 'center', padding: '20px' }}>No leave requests yet. Submit one above!</p>
            ) : (
              myLeaves.map((leave) => (
                <article key={leave.id} className="leave-item">
                  <div className="leave-header">
                    <strong>{leave.id}</strong>
                    <span className={`badge ${leave.status.toLowerCase()}`}>{leave.status}</span>
                  </div>
                  <p>{leave.type} leave</p>
                  <small>
                    {formatDate(leave.startDate)} to {formatDate(leave.endDate)} ({getDaysCount(leave.startDate, leave.endDate)}{' '}
                    day{getDaysCount(leave.startDate, leave.endDate) > 1 ? 's' : ''})
                  </small>
                  <small>Submitted: {formatDateTime(leave.submittedAt)}</small>
                </article>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
