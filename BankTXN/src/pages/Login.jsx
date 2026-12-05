import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Login.css'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    await new Promise(r => setTimeout(r, 600))
    const result = login(username, password)
    if (result.success) {
      navigate(result.role === 'admin' ? '/admin' : '/home')
    } else {
      setError('Invalid username or password')
    }
    setLoading(false)
  }

  return (
    <div className="login-page">
      {/* Left Content */}
      <div className="login-left">
        <h1>Welcome to SecureBank</h1>
        <p>
          At SecureBank, your security is our top priority. Our AI-powered
          fraud detection ensures that every transaction you make is monitored
          for safety. Join thousands of satisfied customers who trust us with
          their finances.
        </p>
        <ul>
          <li>🔒 100% Secure Transactions</li>
          <li>⚡ Instant Fraud Alerts</li>
          <li>💳 Seamless Banking Experience</li>
        </ul>
      </div>

      {/* Right Login Card */}
      <div className="login-right">
        <div className="login-card">
          <div className="login-header">
            <div className="bank-logo">🏦</div>
            <h1>SecureBank</h1>
            <p>Fraud Detection System</p>
          </div>

          <form onSubmit={handleLogin} className="login-form">
            <div className="form-group">
              <label>Username / Email</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Enter username or email"
                required
              />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter password"
                required
              />
            </div>

            {error && <div className="error-msg">⚠️ {error}</div>}

            <button type="submit" className="login-btn" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}