import { useState } from 'react'
import { loginUser } from './api'

const roles = ['Student', 'Professor', 'HOD', 'Principal']

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [selectedRole, setSelectedRole] = useState(roles[0])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!email.trim() || !password.trim()) {
      setError('Please fill in all fields')
      return
    }

    setLoading(true)
    try {
      const user = await loginUser(email, password, selectedRole)
      onLogin(user)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>Student Leave Management</h1>
        <p className="login-subtitle">Role-Based Portal</p>

        <form onSubmit={handleSubmit} className="login-form">
          <label>
            Login Role
            <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)}>
              {roles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </label>

          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </label>

          {error && <div className="login-error">{error}</div>}

          <button type="submit" className="primary-button" disabled={loading}>
            {loading ? 'Logging in...' : `Login as ${selectedRole}`}
          </button>
        </form>

        <p className="login-hint">
          Student: aarav@student.edu / student123<br />
          Professor: ramesh@college.edu / prof123<br />
          HOD: anand.hod@college.edu / hod123<br />
          Principal: principal@college.edu / principal123
        </p>
      </div>
    </div>
  )
}
