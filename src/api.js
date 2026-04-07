const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000/api'

export async function loginUser(email, password, role) {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, role }),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'Login failed.')
  return data
}

export async function fetchLeaves(role, email) {
  const params = role && email ? `?role=${encodeURIComponent(role)}&email=${encodeURIComponent(email)}` : ''
  const response = await fetch(`${API_BASE}/leaves${params}`)
  if (!response.ok) throw new Error('Failed to fetch leave requests.')
  return response.json()
}

export async function fetchProfessors() {
  const response = await fetch(`${API_BASE}/professors`)
  if (!response.ok) throw new Error('Failed to fetch professors.')
  return response.json()
}

export async function fetchHods() {
  const response = await fetch(`${API_BASE}/hods`)
  if (!response.ok) throw new Error('Failed to fetch HODs.')
  return response.json()
}

export async function createLeave(leaveRequest) {
  const response = await fetch(`${API_BASE}/leaves`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(leaveRequest),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(error?.error || 'Failed to create leave request.')
  }

  return response.json()
}

export async function submitLeaveAction(id, role, decision, actorEmail) {
  const response = await fetch(`${API_BASE}/leaves/${encodeURIComponent(id)}/action`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role, decision, actorEmail }),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(error?.error || 'Failed to update leave action.')
  }

  return response.json()
}
