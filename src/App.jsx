import { useState } from 'react'
import './App.css'
import Login from './Login'
import StudentDashboard from './StudentDashboard'
import ApprovalDashboard from './ApprovalDashboard'

function App() {
  const [user, setUser] = useState(null)

  function handleLogin(loginData) {
    setUser(loginData)
  }

  function handleLogout() {
    setUser(null)
  }

  if (!user) {
    return <Login onLogin={handleLogin} />
  }

  if (user.role === 'Student') {
    return <StudentDashboard user={user} onLogout={handleLogout} />
  }

  return <ApprovalDashboard user={user} role={user.role} onLogout={handleLogout} />
}

export default App

