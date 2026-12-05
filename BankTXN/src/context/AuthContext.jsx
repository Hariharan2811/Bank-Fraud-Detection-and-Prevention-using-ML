import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext(null)

const API = 'http://localhost:8000'  // ← your FastAPI base URL

const ADMIN = {
  password: 'admin123',
  role:     'admin',
  name:     'Admin',
  email:    'admin@bank.com'
}

// ── Credit Risk Score calculator ──────────────────────────────
export function calcCreditRisk(customer) {
  let score = 0
  const email = (customer.email || '').toLowerCase()

  // Name not present in email
  const firstName = (customer.name || '').split(' ')[0].toLowerCase()
  if (firstName && !email.includes(firstName)) score += 10

  // Free email provider
  const freeProviders = ['yahoo.com','hotmail.com','outlook.com','protonmail.com','icloud.com']
  const domain = email.split('@')[1] || ''
  if (freeProviders.includes(domain)) score += 10

  // No phone number
  if (!customer.phone || customer.phone.trim() === '') score += 10

  // No address
  if (!customer.address || customer.address.trim() === '') score += 10

  return score
}

export function AuthProvider({ children }) {
  const [user,      setUser]      = useState(null)
  const [customers, setCustomers] = useState([])

  // ── Load all customers from DB on mount ──
  useEffect(() => {
    fetch(`${API}/customers`)
      .then(r => r.json())
      .then(data => setCustomers(data.customers || []))
      .catch(err => console.error('Failed to load customers:', err))
  }, [])

  // ── Login ──
  const login = async (username, password) => {
    // Admin check (local)
    if (username === 'admin' && password === ADMIN.password) {
      setUser({ username, ...ADMIN })
      return { success: true, role: 'admin' }
    }

    // Customer login via DB
    try {
      const res  = await fetch(`${API}/customers/login`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: username, password })
      })
      const data = await res.json()
      if (data.success) {
        setUser({ ...data.customer, username: data.customer.email })
        return { success: true, role: 'customer' }
      }
    } catch (err) {
      console.error('Login error:', err)
    }
    return { success: false }
  }

  const logout = () => setUser(null)

  // ── Add customer → POST to DB ──
  const addCustomer = async (customerData) => {
    const risk = calcCreditRisk(customerData)
    const payload = { ...customerData, role: 'customer', credit_risk_score: risk }

    try {
      const res  = await fetch(`${API}/customers`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload)
      })
      const data = await res.json()
      setCustomers(prev => [...prev, data.customer])
      return data.customer
    } catch (err) {
      console.error('Add customer error:', err)
    }
  }

  // ── Update customer → PUT to DB ──
  const updateCustomer = async (id, data) => {
    const updated = { ...data, credit_risk_score: calcCreditRisk(data) }

    try {
      const res    = await fetch(`${API}/customers/${id}`, {
        method:  'PUT',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(updated)
      })
      const result = await res.json()
      setCustomers(prev => prev.map(c => c.id === id ? result.customer : c))
      setUser(prev => prev?.id === id ? { ...prev, ...result.customer } : prev)
    } catch (err) {
      console.error('Update customer error:', err)
    }
  }

  // ── Delete customer → DELETE to DB ──
  const deleteCustomer = async (id) => {
    try {
      await fetch(`${API}/customers/${id}`, { method: 'DELETE' })
      setCustomers(prev => prev.filter(c => c.id !== id))
    } catch (err) {
      console.error('Delete customer error:', err)
    }
  }

  return (
    <AuthContext.Provider value={{
      user, customers, login, logout,
      addCustomer, updateCustomer, deleteCustomer
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)