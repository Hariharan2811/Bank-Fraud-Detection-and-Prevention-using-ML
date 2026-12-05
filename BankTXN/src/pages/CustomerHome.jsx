import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import './CustomerHome.css'

export default function CustomerHome() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const txnHistory = [
    { id:'T001', date:'2024-01-15', desc:'Online Transfer', amount:-5000,  status:'success' },
    { id:'T002', date:'2024-01-14', desc:'Salary Credit',  amount:50000,  status:'success' },
    { id:'T003', date:'2024-01-13', desc:'UPI Payment',    amount:-1200,  status:'flagged' },
    { id:'T004', date:'2024-01-12', desc:'ATM Withdrawal', amount:-3000,  status:'success' },
  ]

  return (
    <div className="customer-page">
      <nav className="customer-nav">
        <div className="nav-brand">🏦 SecureBank</div>
        <div className="nav-right">
          <span>👤 {user.name}</span>
          <button onClick={() => { logout(); navigate('/login') }}>Logout</button>
        </div>
      </nav>

      <div className="customer-content">
        <div className="welcome-banner">
          <div>
            <h2>Welcome back, {user.name}! 👋</h2>
            <p>Here's your account overview</p>
          </div>
          <button className="txn-btn" onClick={() => navigate('/transaction')}>
            + New Transaction
          </button>
        </div>

        <div className="account-cards">
          <div className="account-card primary">
            <div className="card-label">Available Balance</div>
            <div className="card-balance">₹{(user.balance||0).toLocaleString()}</div>
            <div className="card-info">Account: {user.id} • Savings</div>
          </div>
          <div className="account-card info">
            <div className="card-label">Security Status</div>
            <div className="security-badges">
              <span className="badge green">✅ Fraud Protection ON</span>
              <span className="badge blue">🛡️ ML Model Active</span>
              <span className="badge blue">📋 Rules Active</span>
            </div>
          </div>
        </div>

        <div className="quick-actions">
          <h3>Quick Actions</h3>
          <div className="action-grid">
            {[
              { icon:'💸', label:'Send Money',    action: () => navigate('/transaction') },
              { icon:'📱', label:'UPI Payment',   action: () => navigate('/transaction') },
              { icon:'🏧', label:'Withdraw',      action: () => navigate('/transaction') },
            ].map((a, i) => (
              <button key={i} className="action-card" onClick={a.action}>
                <span>{a.icon}</span>
                <span>{a.label}</span>
              </button>
            ))}
          </div>
        </div>

        
      </div>
    </div>
  )
}